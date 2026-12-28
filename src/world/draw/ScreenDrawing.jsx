// The partner drew on this person's screen (request 503, round 4): the ink, as big as the screen, drawing itself. In the
// open app it lies over the page they're on; opened from outside, over their own wallpaper, or on its paper when they gave
// none. There is no made-up lock screen: the real one has the card and the wallpaper.
//
// One drawn in the lock screen's card (request 574) lies where the card is. Opened from there it's as the card had it,
// goes to its own size, and draws itself.
//
// Swipe it up: the screen it lies on becomes the little phone it is in our sketchbook, the book comes down to meet it, and
// it lands on their page. One motion, that can be turned round at any point. Everything is kept there anyway; so there is
// no "keep". Two things to do: draw back, and put it on this phone's own screens again.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePartnerClock } from "../../lib/session.js";
import { putOnMyScreen, wipe } from "../../lib/drawnScreens.js";
import { haptic, setBarText } from "../../lib/native.js";
import { isStill } from "../../lib/still.js";
import { prefersLessMotion } from "../../shared/effects.js";
import { BookArt, BookPencil } from "../sketchbook/art.jsx";
import { GO, LEAVE, glide, onto, place, spotOf } from "../sketchbook/glide.js";
import InkCanvas from "../sketchbook/InkCanvas.jsx";
import { HeartArt, PencilMark } from "../sketchbook/marks.jsx";
import Phone, { EDGE, phoneTall } from "../sketchbook/Phone.jsx";
import { sheetWide } from "../sketchbook/rows.js";
import { PAGE } from "./ink.js";
import { LOCK_CARD, asOnCard, drawnInCard } from "./lockFrame.js";
import PhoneScreen from "./PhoneScreen.jsx";
// (Light on purpose: a cold start on a drawing loads this before anything else of the app.)
import "../sketchbook/section.css";
import "./arrive.css";

const quiet = () => !isStill() && prefersLessMotion();
const ENOUGH = 0.24; // how far up, of the screen, is far enough
const FOLLOW = 0.52; // it goes up by this much of the finger's way, and gets smaller for the rest
const HIGH = "translateY(-190%)"; // the book, out of sight over the top
/** What it says when it's on this phone again: only what's true. */
const again = ({ lock, wall, widget }) => (wall && lock ? "it’s on your lock screen and your wallpaper ♡" : wall ? "it’s on your wallpaper ♡" : lock ? "it’s on your lock screen ♡" : widget ? "it’s in your widget ♡" : "");
const CLOSED = "your lock screen is closed for drawings. it’s in settings";

/**
 * `screen`: this person's own wallpaper (lib/drawnScreens.js), or null. `cold`: opened from outside the app, so it lies on
 * that instead of a page. `onGone()`: it's in the book. `onDrawBack()`.
 * Put away in the open app, its card stays for when they lock the phone; opened from outside (`cold`), it goes with it.
 */
export default function ScreenDrawing({ id, drawing, name, screen = null, cold = false, onGone, onDrawBack }) {
  const clock = usePartnerClock();
  const root = useRef(null);
  const ground = useRef(null);
  const lift = useRef(null);
  const flyer = useRef(null);
  const wall = useRef(null);
  const frame = useRef(null);
  const book = useRef(null);
  const slot = useRef(null);
  const foot = useRef(null);
  const was = useRef(null); // the ink as the card had it
  const [play, setPlay] = useState(quiet() ? 0 : -1);
  const [playing, setPlaying] = useState(!quiet());
  const [step, setStep] = useState("here"); // "here" → "flying" → "in" (in the book) → "gone"
  const [said, setSaid] = useState("");
  const [busy, setBusy] = useState(false);
  const [room, setRoom] = useState(() => ({ w: innerWidth, h: innerHeight }));

  // The screen's own size, and the phone whose glass is exactly that: the edge lies outside until it shrinks.
  useEffect(() => {
    const measure = () => setRoom({ w: innerWidth, h: innerHeight });
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const near = Math.abs((room.h / room.w) * PAGE - drawing.h) < 90; // drawn for a phone like this one: it fills it
  const inCard = room.w < 500 && drawnInCard(drawing);
  const fromCard = inCard && cold && !quiet();
  const glass = inCard ? room.w : (near && cold ? Math.max : Math.min)(room.w, (room.h * PAGE) / drawing.h);
  const wide = glass / (1 - EDGE * 2);
  // The card is as far from the bottom on every phone: so is the ink.
  const lower = inCard ? (room.h - (glass * drawing.h) / PAGE) / 2 : 0;

  // The iPhone's own clock stays readable on their wallpaper.
  useEffect(() => {
    setBarText(cold && screen?.tone === "light" ? "light" : "dark");
    return () => setBarText(document.documentElement.dataset.scheme === "dark" ? "dark" : "light");
  }, [cold, screen?.tone]);

  // ---------- in ----------
  useLayoutEffect(() => {
    place(ground.current, { opacity: "0" });
    place(foot.current, { opacity: "0", transform: "translateY(12px)" });
    place(book.current, { transform: HIGH });
    place(frame.current, { opacity: "0" });
    glide(ground.current, {}, { ms: cold ? 0 : 260, ease: "linear" });
    root.current?.focus({ preventScroll: true });
    if (quiet()) return undefined;
    if (fromCard) {
      const { x, y, k } = asOnCard(drawing);
      place(was.current, { transform: `translate(${(x * glass) / PAGE}px, ${(y * glass) / PAGE}px) scale(${k})` });
      glide(was.current, {}, { ms: 460, delay: 260 }).then((there) => {
        if (!there) return;
        setPlay(1);
        glide(was.current, { opacity: "0" }, { ms: 240, ease: "linear" });
      });
      return undefined;
    }
    const timer = setTimeout(() => setPlay(1), cold ? 420 : 320);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!playing) glide(foot.current, {}, { ms: 380 });
  }, [playing]);
  const skip = () => {
    if (!playing) return;
    place(was.current, { opacity: "0" });
    setPlay(0);
    setPlaying(false);
  };

  // ---------- up, and into the book ----------
  const state = useRef({ leaving: false });
  /** As far as the finger has it: `d` points up. */
  const pose = (d) => {
    const p = Math.min(1, Math.max(0, d / (room.h * 0.56)));
    const up = d < 0 ? -d * 0.2 : -d * FOLLOW;
    place(flyer.current, { transform: `translateY(${up}px) scale(${1 - 0.66 * p})` });
    place(frame.current, { opacity: String(Math.min(1, p * 5)) });
    place(wall.current, { opacity: String(1 - Math.min(1, Math.max(0, p * 5 - 0.4))) });
    place(book.current, { transform: `translateY(${-190 + 190 * Math.min(1, p * 1.7)}%)` });
    place(foot.current, { opacity: String(Math.max(0, 1 - p * 5)), transform: `translateY(${p * 20}px)` });
  };
  const back = () => {
    const ms = 420;
    glide(flyer.current, {}, { ms });
    glide(wall.current, {}, { ms: 240, ease: "linear", delay: 120 });
    glide(frame.current, { opacity: "0" }, { ms: 200, ease: "linear", delay: 240 });
    glide(book.current, { transform: HIGH }, { ms: 300, ease: LEAVE });
    glide(foot.current, {}, { ms });
  };
  const away = async () => {
    if (state.current.leaving) return;
    state.current.leaving = true;
    setStep("flying");
    setPlaying(false);
    setPlay(0);
    haptic("light");
    if (cold) wipe(id);
    const now = getComputedStyle(flyer.current).transform;
    const rest = (place(flyer.current, {}), spotOf(flyer.current));
    const bookNow = getComputedStyle(book.current).transform;
    const spot = (place(book.current, {}), spotOf(slot.current));
    place(flyer.current, { transform: now });
    place(book.current, { transform: bookNow });
    glide(foot.current, { opacity: "0", transform: "translateY(20px)" }, { ms: 140, ease: LEAVE });
    glide(frame.current, {}, { ms: 110, ease: "linear" });
    glide(wall.current, { opacity: "0" }, { ms: 200, ease: "linear", delay: 60 });
    glide(book.current, {}, { ms: 460, ease: GO });
    const there = await glide(flyer.current, { transform: onto(spot, rest) }, { ms: 640, ease: GO });
    if (!there) return;
    haptic("success");
    setStep("in");
    glide(flyer.current, { transform: onto(spot, rest), opacity: "0" }, { ms: 160, fade: [160, 60] });
    await new Promise((go) => {
      state.current.go = go;
      setTimeout(go, 1500);
    });
    setStep("gone");
    glide(ground.current, { opacity: "0" }, { ms: 340, ease: "linear", delay: cold ? 400 : 60 });
    await glide(lift.current, { transform: "translateY(-70vh)", opacity: "0" }, { ms: 380, ease: LEAVE, fade: [200, 180] });
    onGone?.();
  };

  const finger = useRef(null);
  const hold = {
    onPointerDown(event) {
      if (state.current.leaving) return state.current.go?.();
      if (finger.current || event.target.closest("button") || (event.pointerType === "mouse" && event.button !== 0)) return undefined;
      // Caught on its way back, it goes on from where it is.
      const already = -new DOMMatrix(getComputedStyle(flyer.current).transform).m42 / FOLLOW;
      finger.current = { id: event.pointerId, y: event.clientY + Math.max(0, already), already: already > 8, seen: [] };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      return undefined;
    },
    onPointerMove(event) {
      const now = finger.current;
      if (now?.id !== event.pointerId || state.current.leaving) return;
      const d = now.y - event.clientY;
      now.moved ||= now.already || Math.abs(d) > 8;
      if (!now.moved) return;
      skip();
      now.seen = [...now.seen.slice(-4), [event.timeStamp, d]];
      pose(d);
    },
    onPointerUp(event) {
      const now = finger.current;
      if (now?.id !== event.pointerId) return;
      finger.current = null;
      if (state.current.leaving) return;
      if (!now.moved) return now.already ? back() : skip();
      const [first, last] = [now.seen[0], now.seen.at(-1)];
      const speed = (last[1] - first[1]) / Math.max(16, last[0] - first[0]);
      return last[1] > room.h * ENOUGH || (speed > 0.5 && last[1] > 30) ? away() : back();
    },
    onPointerCancel() {
      finger.current = null;
      if (!state.current.leaving) back();
    },
  };

  const onMine = async () => {
    if (busy) return;
    setBusy(true);
    haptic("light");
    const where = await putOnMyScreen(id).catch(() => null);
    setBusy(false);
    const on = where ? again(where) : "";
    haptic(on ? "success" : "warning");
    return setSaid(on || (where ? CLOSED : "that didn’t work. try again?"));
  };

  return createPortal(
    <div ref={root} className="arrive" role="dialog" aria-modal="true" aria-label={`${name} drew on your screen`} tabIndex={-1} data-cold={cold ? "" : undefined} data-card={inCard ? "" : undefined} style={inCard ? { "--card-top": `${((LOCK_CARD.below + LOCK_CARD.h) * glass) / PAGE}px` } : undefined} data-step={step} onKeyDown={(event) => event.key === "Escape" && away()} {...hold}>
      <div ref={ground} className="arrive__ground" aria-hidden="true" />
      {cold && <div ref={wall} className="arrive__wall" aria-hidden="true"><PhoneScreen which={drawing.on} screen={screen} bare /></div>}
      <div ref={lift} className="arrive__lift">
        <span ref={book} className="book arrive__book" aria-hidden="true">
          <BookArt />
          <span className="book__page" data-side="left">
            <span ref={slot} className="arrive__slot" style={{ width: `${sheetWide(1 / phoneTall(drawing.h))}cqw`, aspectRatio: `1 / ${phoneTall(drawing.h)}` }}>
              <Phone which={drawing.on} screen={screen} tall={drawing.h}>
                <InkCanvas strokes={drawing.strokes} under={drawing.under} h={drawing.h} edge />
              </Phone>
              <i className="arrive__heart"><HeartArt /></i>
            </span>
          </span>
          <BookPencil />
        </span>
        <p className="arrive__in" role="status">{step === "in" || step === "gone" ? "it’s in our sketchbook ♡" : ""}</p>
        <div ref={flyer} className="arrive__flyer" style={{ width: wide, marginLeft: -wide / 2, marginTop: (-wide * phoneTall(drawing.h)) / 2 + lower }}>
          <div ref={frame} className="arrive__frame" aria-hidden="true">
            <Phone which={drawing.on} screen={screen} tall={drawing.h} bare />
          </div>
          <div className="arrive__ink" role="img" aria-label={`a drawing from ${name}`}>
            {fromCard && <span ref={was} className="arrive__was"><InkCanvas strokes={drawing.strokes} under={drawing.under} h={drawing.h} edge /></span>}
            <InkCanvas strokes={drawing.strokes} under={fromCard && play < 0 ? null : drawing.under} h={drawing.h} play={play} most={12_000} onPlayed={() => setPlaying(false)} edge />
          </div>
        </div>
      </div>
      <div ref={foot} className="arrive__foot" inert={playing || step !== "here"} data-tz={clock.tz ?? undefined}>
        <button type="button" className="arrive__up" onClick={away}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 14.500 12 8l7 6.500" /></svg>
          <span role="status">{said || "swipe it up, into our sketchbook"}</span>
        </button>
        <div>
          <button type="button" className="arrive__back" onClick={onDrawBack}><PencilMark /> draw back</button>
          <button type="button" className="arrive__again" aria-label="put it on my screen again" disabled={busy} onClick={onMine}>on my screen again</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
