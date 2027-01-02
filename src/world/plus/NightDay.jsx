// Free and plus as night and day: one living picture (their shrine, a letter, your chat), twice in the same places. In the evening it's
// what's free, really so: the city lights, the simple frame, a page of cream, the dark chat. Pull the thread and the day comes in with
// plus: the meadow, the blossom frame, a letter on petals, a chat in a bakery. Nothing is invented: every thing is the app's own, and
// scripts/test-plus-table.mjs holds each one against the free lists. Only behind PLUS_ON.
import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { NameArt } from "../../shrine/stage/NameArt.jsx";
import { Place } from "../../shrine/stage/Scene.jsx";
import { PortraitFrame } from "../../shrine/stage/frames.jsx";
import { Item } from "../../shrine/stage/items/gifts.jsx";
import { Shelf } from "../../shrine/stage/items/Shelf.jsx";
import { still } from "../../shared/edit/motion.js";
import { MiniBubbles } from "../chat/theme/Preview.jsx";
import "../chat/theme/index.js";
import "../chat/theme/sheet.css";
import { LetterGround, SHEET, padOf } from "../mail/papers/letterPapers.jsx";
import { WaxSeal, useArtId } from "../mail/stationery.jsx";
import { Face } from "../show/stage.jsx";
import { NIGHT_AND_DAY } from "./nightAndDay.js";
import "../../shrine/stage/scene.css";
import "../../shrine/stage/portrait.css";
import "../../shrine/stage/frames.css";
import "../../shrine/stage/items.css";
import "../../shrine/stage/nameArt.css";
import "./nightday.css";

const TALL = 430; // a letter's page, of 382 wide

const Letter = memo(function Letter({ letter, name }) {
  const id = useArtId();
  const [top, right, , left] = padOf(letter.paper);
  return (
    <div className="in-n__letter stationery" data-paper={letter.paper}>
      <svg viewBox={`0 0 ${SHEET} ${TALL}`} focusable="false"><LetterGround paper={letter.paper} h={TALL} id={id} /></svg>
      <p style={{ padding: `${(top / SHEET) * 100}% ${(right / SHEET) * 100}% 0 ${(left / SHEET) * 100}%` }}>{name}, {letter.words}</p>
      <WaxSeal seal={letter.seal} size={26} />
    </div>
  );
});

// Up there in the same spot, whichever it is.
const Moon = () => (
  <svg className="in-n__light in-n__moon" viewBox="0 0 64 64" focusable="false">
    <circle cx="32" cy="32" r="31" fill="#ffe9b8" opacity=".1" />
    <circle cx="32" cy="32" r="24" fill="#ffe9b8" opacity=".14" />
    <path d="M37.500 14.800A18 18 0 1 0 50.200 38 14.600 14.600 0 0 1 37.500 14.800Z" fill="#ffefc9" />
    <path d="M26.400 48.500A18 18 0 0 0 50.200 38c-6 6.800-15.400 10.300-23.800 10.500Z" fill="#f3d59c" />
    <circle cx="23" cy="33" r="2.600" fill="#f3d59c" />
    <circle cx="29.500" cy="42" r="1.800" fill="#f3d59c" />
    <circle cx="27" cy="24" r="1.400" fill="#f3d59c" />
  </svg>
);
const Sun = () => (
  <svg className="in-n__light in-n__sun" viewBox="0 0 64 64" focusable="false">
    <circle cx="32" cy="32" r="31" fill="#fff6d6" opacity=".55" />
    <circle cx="32" cy="32" r="23.500" fill="#ffe9a6" opacity=".8" />
    <circle cx="32" cy="32" r="16.500" fill="#ffd257" />
    <path d="M45.600 41.400A16.500 16.500 0 0 1 19 42.200c8.300 3.400 19 2.800 26.600-.8Z" fill="#f7b63c" />
    <path d="M22.800 25.600a11.600 11.600 0 0 1 6.400-5" fill="none" stroke="#fff3c4" strokeWidth="2.400" strokeLinecap="round" />
  </svg>
);

/** Everything in one of the two lights. */
const Side = memo(function Side({ side, them }) {
  const all = NIGHT_AND_DAY[side];
  return (
    <div className="in-n__side" data-side={side === "free" ? "dark" : "light"} data-of={side}>
      <div className="in-n__land"><div className="scene__fade"><Place bg={all.place} dark={side === "free"} /></div></div>
      {side === "free" ? <Moon /> : <Sun />}
      <div className="in-n__stage">
        <div className="in-n__name"><NameArt text={them.name} font={all.name.font} effect={all.name.effect} colour={all.name.colour} size={40} width={200} /></div>
        <div className="in-n__portrait">
          <PortraitFrame frame={all.frame}><span className="shrine-portrait__window"><Face who={them} /></span></PortraitFrame>
        </div>
        <div className="in-n__shelf">
          <Shelf />
          <Letter letter={all.letter} name={them.name} />
          <i className="in-n__glow" />
          <span className="in-n__thing" style={{ left: "9%" }}><Item candle={all.candle} lit offset="-3s" /></span>
          {all.gifts.map(([gift, x], i) => <span key={gift} className="in-n__thing" style={{ left: `${x}%` }}><Item gift={gift} offset={`-${i + 1}s`} /></span>)}
          <div className="in-n__phone">
            <span className="in-n__glass chat-sheet"><b>{them.name}</b><MiniBubbles theme={all.chat.theme} bubble={all.chat.bubble} background={all.chat.background} words={all.chat.words} /></span>
          </div>
        </div>
      </div>
    </div>
  );
});

const START = 0.94, REST = 0.44; // of the way across: how much is evening as it opens, and once the day has come in

/** `them`: { name, picture } or a drawn one. `onPull`: they took the thread in hand. */
export default function NightDay({ them, onPull }) {
  const root = useRef(null), cut = useRef(null), inner = useRef(null), thread = useRef(null);
  const at = useRef(still() ? REST : START), goal = useRef(at.current), frame = useRef(0), hold = useRef(null);
  const [said, setSaid] = useState(Math.round((1 - REST) * 100));
  const [pulled, setPulled] = useState(false);

  // One number moves it all: two layers and the thread, by transform alone.
  const put = (part) => {
    const wide = root.current?.offsetWidth ?? 0, x = Math.round(wide * part * 2) / 2;
    at.current = part;
    cut.current.style.transform = `translate3d(${x}px, 0, 0)`;
    inner.current.style.transform = `translate3d(${-x}px, 0, 0)`;
    thread.current.style.transform = `translate3d(${x}px, 0, 0)`;
  };
  const glide = (to, ms, then) => {
    cancelAnimationFrame(frame.current);
    goal.current = to;
    if (still() || !ms) return void (put(to), then?.());
    const from = at.current;
    let since = 0;
    const step = (now) => {
      since ||= now;
      const t = Math.min(1, (now - since) / ms);
      put(from + (to - from) * (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2));
      if (t < 1) frame.current = requestAnimationFrame(step);
      else then?.();
    };
    frame.current = requestAnimationFrame(step);
  };
  useLayoutEffect(() => {
    put(at.current);
    // (The page it's on opens a moment after it's made: only then it has a width.)
    const watch = new ResizeObserver(() => put(at.current));
    watch.observe(root.current);
    return () => (watch.disconnect(), cancelAnimationFrame(frame.current));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Once it stands, the day comes in by itself, all the way, and back to where both can be seen.
  useEffect(() => {
    if (still()) return undefined;
    const timer = setTimeout(() => !hold.current && glide(0.06, 1500, () => !hold.current && glide(REST, 1000)), 700);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const part = (event) => {
    const box = root.current.getBoundingClientRect();
    return (event.clientX - box.left) / box.width;
  };
  const clamp = (n) => Math.min(0.97, Math.max(0.03, n));
  const tell = (n) => setSaid(Math.round((1 - n) * 100));
  const down = (event) => {
    if (hold.current) return;
    hold.current = { id: event.pointerId, x: event.clientX, y: event.clientY, off: at.current - part(event), on: false };
  };
  const move = (event) => {
    const h = hold.current;
    if (h?.id !== event.pointerId) return;
    if (!h.on) {
      if (Math.abs(event.clientX - h.x) < 4) return;
      h.on = true;
      root.current.setPointerCapture?.(h.id);
      // (Near the thread it's pulled; further away it comes to the finger first.)
      if (Math.abs(h.off) > 0.14) h.off *= 0.25;
      haptic("light");
      setPulled(true);
      onPull?.();
    }
    const was = at.current, now = clamp(part(event) + h.off);
    cancelAnimationFrame(frame.current);
    put(now);
    if ((was > 0.5) !== (now > 0.5)) haptic("selection");
  };
  const up = (event) => {
    const h = hold.current;
    if (h?.id !== event.pointerId) return;
    hold.current = null;
    if (!h.on && event.type === "pointerup") {
      // A tap anywhere: the light goes over to there.
      setPulled(true);
      onPull?.();
      haptic("light");
      glide(part(event) < at.current ? 0.08 : 0.92, 620, () => tell(at.current));
      return;
    }
    tell(at.current);
  };
  const keys = (event) => {
    const by = { ArrowLeft: -0.1, ArrowDown: -0.1, ArrowRight: 0.1, ArrowUp: 0.1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const to = clamp(goal.current - by);
    setPulled(true);
    glide(to, 200);
    tell(to);
  };

  return (
    <div ref={root} className="in-n" data-pulled={pulled || undefined} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <div aria-hidden="true">
        <Side side="free" them={them} />
        <b className="in-n__tag in-n__tag--free">free</b>
        <div ref={cut} className="in-n__cut">
          <div ref={inner} className="in-n__inner">
            <Side side="plus" them={them} />
            <b className="in-n__tag in-n__tag--plus">plus</b>
          </div>
        </div>
      </div>
      <div ref={thread} className="in-n__thread">
        <svg viewBox="-20 0 40 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
          <path d={THREAD} className="in-n__shine" />
          <path d={THREAD} />
        </svg>
        <span
          className="in-n__knot"
          role="slider"
          tabIndex={0}
          aria-label="free and plus, side by side: their shrine, a letter and your chat"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={said}
          aria-valuetext={said > 60 ? "mostly plus: a sunny meadow, a blossom frame, a letter on petals, your chat in a bakery" : said < 40 ? "mostly free: the city at night, a simple frame, a cream letter, the dark chat" : "half free, half plus"}
          onKeyDown={keys}
        >
          <i>
            <svg viewBox="0 0 44 44" aria-hidden="true" focusable="false">
              <path className="in-n__ways" d="M8.500 17.500 4 22l4.500 4.500M35.500 17.500 40 22l-4.500 4.500" />
              <path className="in-n__heart" d="M22 31.500S12 25.200 12 18.700A5.300 5.300 0 0 1 22 16.300a5.300 5.300 0 0 1 10 2.400c0 6.500-10 12.800-10 12.800Z" />
            </svg>
          </i>
        </span>
      </div>
    </div>
  );
}
// A thread that hangs: nearly straight, never quite.
const THREAD = "M0-4C2.200 40-2.200 82 .4 126S-1.800 186 0 200 2 262-.4 300 1.800 366 0 404";
