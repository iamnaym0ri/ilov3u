// "let them draw on your phone" (round 4): one short film, permissions first. A little phone, this person's own, stays in the
// middle and acts out each step; the words under it change, and there is one button. What the iPhone has to be asked is
// asked by that button, at once. Every step can wait ("later"), is remembered, and is found again in the settings.
//
//   let        notifications, by iOS's own question
//   allow      the card on the lock screen: iOS asks that one on the lock screen itself, so the phone shows how
//   wallpaper  the photo that is their wallpaper, for the partner to draw on
//   add, start, try   Apple's Shortcuts app, which puts the drawing on the real wallpaper
//   done       what's open now
// (which steps there are, and which are done: ../doors.js)
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { useNames } from "../../../lib/account.js";
import { haptic, registerForPush } from "../../../lib/native.js";
import { askLockScreen, sayAllowed, openShortcuts, screenSize, testDrawing, toneOf, useDoors, useGiveWallpaper, useScreens, useSetDrawnPrefs } from "../../../lib/drawnScreens.js";
import { mayI, onReturn, refused } from "../../../shared/ask/index.js";
import { prefersLessMotion } from "../../../shared/effects.js";
import { HELLO } from "../../sketchbook/hello.js";
import { GO, LEAVE, MOVE, glide, onto, place, spotOf } from "../../sketchbook/glide.js";
import { ontoPhone } from "../../sketchbook/strokes.js";
import { CloseMark } from "../../sketchbook/Colours.jsx";
import InkCanvas from "../../sketchbook/InkCanvas.jsx";
import Phone, { phoneTall } from "../../sketchbook/Phone.jsx";
import { SCREEN_TALL } from "../ink.js";
import { cutOf, nextStep, openDoors, stepsOf } from "../doors.js";
import { Allow, Lands, Scene, Shortcut, Taps, taps } from "./scenes.jsx";
import { keepSetup, readSetup } from "./useSetup.jsx";
import "./setup.css";

const CHAPTER = { let: 0, allow: 0, wallpaper: 1, add: 2, start: 2, try: 2, done: 3 };
const TRYING = 30_000; // how long a test drawing may take before the film says so

export default function Setup({ from = null, start = null, strokes = null, arrived = false, home = false, once = false, goesOn = false, onClose }) {
  const queryClient = useQueryClient();
  const { partner } = useNames();
  const name = partner === "your partner" ? "your person" : partner;
  const screens = useScreens().data;
  const mine = screens?.mine.lock ?? null;
  const setPrefs = useSetDrawnPrefs();
  const give = useGiveWallpaper();
  const [at, setAt] = useState(null);
  const [tried, setTried] = useState(0); // when the test drawing was asked for
  const doors = useDoors({ watch: at === "allow" || tried > 0 }).data;
  const [busy, setBusy] = useState(false);
  const [trouble, setTrouble] = useState("");
  const [yes, setYes] = useState(false); // the lock screen has just said yes
  const [late, setLate] = useState(false); // the test drawing should have been there by now
  const [went, setWent] = useState({}); // the steps whose button led out of the app
  const [photo, setPhoto] = useState(null); // the picked one: { file, url, slack }
  const [along, setAlong] = useState(0.5);
  const [both, setBoth] = useState(true); // the same photo on the home screen
  const [second, setSecond] = useState(home); // now picking the home screen's own
  const [old, setOld] = useState(null); // "my iPhone has iOS 26"
  const [tap, setTap] = useState(0);
  const root = useRef(null);
  const ground = useRef(null);
  const flyer = useRef(null);
  const words = useRef(null);
  const bar = useRef(null);
  const input = useRef(null);
  const leaving = useRef(false);
  const steps = stepsOf(doors);
  const index = steps.indexOf(at);
  const wallpaper = Boolean(mine?.wall);
  const known = Boolean(doors && screens);

  // ---------- which step ----------
  useEffect(() => {
    if (!known || at) return;
    if (!doors.available) return void onClose();
    keepSetup({ seen: true });
    // What was put off waits for somebody to come for it themselves.
    setAt(steps.includes(start) ? start : nextStep(doors, { wallpaper, later: arrived || goesOn ? readSetup().later : [] }));
  }, [known]); // eslint-disable-line react-hooks/exhaustive-deps
  const live = useRef({});
  live.current = { at, doors, wallpaper };
  /** On to the next one that's still open. */
  const next = (has = {}) => {
    setTrouble("");
    setAt(nextStep(live.current.doors, { after: live.current.at, wallpaper: has.wallpaper ?? live.current.wallpaper }));
  };
  const later = () => {
    haptic("light");
    keepSetup({ later: [...new Set([...readSetup().later, ...(["add", "start", "try"].includes(at) ? ["add", "start", "try"] : [at])])] });
    // "no" to the first one is a no to all of it, for now.
    if (at === "let" || once) return close();
    if (["add", "start", "try"].includes(at)) return setAt("done");
    return next();
  };
  const back = () => {
    haptic("light");
    setTrouble("");
    setSecond(false);
    setPhoto(null);
    // (Past the lock screen's yes: that one goes on by itself.)
    setAt(steps.slice(0, index).findLast((step) => step !== "allow" || doors.card !== "on") ?? steps[0]);
  };

  // ---------- in, and out the same way ----------
  const opened = useRef(false);
  useLayoutEffect(() => {
    if (!at || opened.current) return;
    opened.current = true;
    const spot = prefersLessMotion() ? null : spotOf(from);
    place(ground.current, { opacity: "0" });
    place(words.current, { opacity: "0", transform: "translateY(22px)" });
    place(bar.current, { opacity: "0" });
    glide(bar.current, {}, { ms: 240, ease: "linear", delay: 220 });
    const rest = spotOf(flyer.current);
    place(flyer.current, spot && rest ? { transform: onto(spot, rest) } : { transform: "translateY(46px) scale(.94)", opacity: "0" });
    if (spot) from.style.visibility = "hidden";
    glide(ground.current, {}, { ms: 240, ease: "linear" });
    glide(flyer.current, {}, { ms: 560, ease: spot ? MOVE : GO, fade: [160, 0] });
    glide(words.current, {}, { ms: 420, delay: 200, fade: [220, 200] });
    root.current?.focus({ preventScroll: true });
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = async () => {
    if (leaving.current) return;
    leaving.current = true;
    const spot = prefersLessMotion() ? null : spotOf(from);
    const now = getComputedStyle(flyer.current).transform;
    const rest = (place(flyer.current, {}), spotOf(flyer.current));
    place(flyer.current, { transform: now });
    glide(words.current, { opacity: "0", transform: "translateY(16px)" }, { ms: 180, ease: LEAVE });
    glide(bar.current, { opacity: "0" }, { ms: 140, ease: "linear" });
    glide(ground.current, { opacity: "0" }, { ms: 280, ease: "linear", delay: spot ? 130 : 0 });
    if (spot && rest) await glide(flyer.current, { transform: onto(spot, rest) }, { ms: 440, ease: MOVE });
    else await glide(flyer.current, { transform: "translateY(40px) scale(.95)", opacity: "0" }, { ms: 240, ease: LEAVE });
    if (from) from.style.visibility = "";
    onClose();
  };
  useEffect(() => {
    const swipe = (enabled) => window.webkit?.messageHandlers?.appSwipeBack?.postMessage(enabled);
    swipe(false);
    document.documentElement.classList.add("setup-open");
    const before = document.activeElement;
    return () => {
      swipe(true);
      document.documentElement.classList.remove("setup-open");
      if (from) from.style.visibility = "";
      before?.focus?.({ preventScroll: true });
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- the phone answers by itself ----------
  const hello = useRef(false); // the small hello is on the lock screen, for iOS to ask under it
  useEffect(() => {
    if (at !== "allow" || !doors) return undefined;
    if (["ask", "waiting"].includes(doors.card)) {
      if (hello.current) return undefined;
      hello.current = true;
      askLockScreen()
        .catch(() => {})
        .finally(() => queryClient.invalidateQueries({ queryKey: ["screen-doors"] }));
      return undefined;
    }
    if (doors.card !== "on") return undefined;
    haptic("success");
    setYes(true);
    const timer = setTimeout(() => next(), 1500);
    return () => clearTimeout(timer);
  }, [at, doors?.card]); // eslint-disable-line react-hooks/exhaustive-deps
  // They locked it and came back, and iOS says nothing: then they say it themselves.
  const [returned, setReturned] = useState(false);
  useEffect(() => {
    if (at !== "allow") return setReturned(false);
    let timer = 0;
    const stop = onReturn(() => (timer = setTimeout(() => setReturned(true), 1200)));
    return () => (stop?.(), clearTimeout(timer));
  }, [at]);
  const allowed = () => {
    haptic("light");
    sayAllowed();
    queryClient.invalidateQueries({ queryKey: ["screen-doors"] });
  };
  const ran = tried > 0 && (doors?.ranAt ?? 0) >= tried;
  useEffect(() => {
    if (!tried || at !== "try") return undefined;
    if (ran) {
      haptic("success");
      const timer = setTimeout(() => setAt("done"), 1300);
      return () => clearTimeout(timer);
    }
    const timer = setTimeout(() => setLate(true), TRYING);
    return () => clearTimeout(timer);
  }, [tried, ran, at]);
  // Back from Shortcuts after "add": the next picture is there already.
  useEffect(() => {
    if (at !== "add" || !went.add) return undefined;
    return onReturn(() => setAt("start"));
  }, [at, went.add]);
  // The four taps show themselves one after the other, until somebody holds one.
  const held = useRef(false);
  useEffect(() => {
    if (at !== "start") return undefined;
    held.current = false;
    setTap(0);
    if (prefersLessMotion()) return undefined;
    const timer = setInterval(() => !held.current && setTap((n) => (n + 1) % 4), 3600);
    return () => clearInterval(timer);
  }, [at]);

  // ---------- the buttons ----------
  const attempt = async (work) => {
    setBusy(true);
    setTrouble("");
    try {
      await work();
    } catch (error) {
      setTrouble(error?.message || "that didn’t work. try again?");
    } finally {
      setBusy(false);
    }
  };
  const letThem = () =>
    attempt(async () => {
      haptic("light");
      await setPrefs.mutateAsync({ on: true });
      if ((await mayI("notifications")) !== "off") await registerForPush({ ask: true }).catch(() => {});
      await queryClient.invalidateQueries({ queryKey: ["screen-doors"] });
      next();
    });
  const pick = async (event) => {
    const [file] = event.target.files;
    event.target.value = "";
    if (!file) return;
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) return void setTrouble("that picture couldn’t be read. try another?");
    const cut = cutOf(bitmap, screenSize());
    const { w, h } = cut;
    const slack = Math.max(1 - w / bitmap.width, 1 - h / bitmap.height);
    setTrouble("");
    setAlong(0.5);
    setPhoto({ file, url: URL.createObjectURL(file), slack: slack > 0.03 ? { sideways: 1 - w / bitmap.width > 0.03, by: slack } : null, tone: toneOf(bitmap, cut) });
    bitmap.close?.();
  };
  useEffect(() => () => photo && URL.revokeObjectURL(photo.url), [photo]);
  const giveIt = () =>
    attempt(async () => {
      haptic("light");
      await give.mutateAsync({ which: second ? "home" : "lock", file: photo.file, at: along });
      haptic("success");
      if (!second && both && !once && screens?.mine.home && screens.mine.home.id !== mine?.id) await give.mutateAsync({ which: "home", file: null });
      if (!second && !both && !once) {
        setPhoto(null);
        setSecond(true);
        return;
      }
      if (once) return void close();
      next({ wallpaper: true });
    });
  const lead = (step) => {
    haptic("light");
    setWent((now) => ({ ...now, [step]: true }));
    openShortcuts(step === "add" ? "add" : "automation").catch(() => setTrouble("Shortcuts didn’t open. it’s Apple’s own app, on every iPhone."));
  };
  const test = () =>
    attempt(async () => {
      haptic("light");
      setLate(false);
      const now = Date.now();
      await testDrawing().catch(() => {
        throw new Error("that didn’t go. try again?");
      });
      setTried(now);
    });
  const shut = doors?.card === "off";
  const five = old ?? (doors?.ios > 0 && doors.ios < 27);
  const open = openDoors(doors);
  const MAIN = {
    let: { label: arrived ? "yes, let it land" : `yes, let ${name} draw`, run: letThem },
    allow: shut ? { label: "open settings", run: () => refused("lockscreen") } : yes || !returned ? { label: yes ? "thank you ♡" : "waiting for your lock screen", waits: true } : { label: "i tapped allow", run: allowed },
    wallpaper: photo ? { label: give.isPending ? "sealing it…" : second ? "that’s my home screen" : "that’s my wallpaper", run: giveIt } : { label: second ? "pick that photo" : "pick the photo", run: () => input.current?.click() },
    add: { label: "add our shortcut", run: () => lead("add") },
    start: went.start ? { label: "done, all four", run: () => next() } : { label: "open Shortcuts", run: () => lead("start") },
    try: late ? { label: "show me the four taps", run: () => (setTried(0), setLate(false), setAt("start")) } : tried ? { label: ran ? "there it is ♡" : "lock your phone and look", waits: true } : { label: "send me a test drawing", run: test },
    done: { label: goesOn ? `draw ${name} something` : "done", run: close },
  };
  const QUIET = {
    let: { label: "not now", run: later },
    allow: yes ? null : { label: "later", run: later },
    wallpaper: photo ? { label: "another photo", run: () => input.current?.click() } : { label: "later", run: later },
    add: { label: went.add ? "it’s added, go on" : "later", run: went.add ? () => setAt("start") : later },
    start: went.start ? { label: "open Shortcuts again", run: () => lead("start") } : { label: "later", run: later },
    try: ran ? null : { label: tried && !late ? "stop waiting" : "later", run: later },
    done: null,
  };
  const TEXT = {
    let: arrived ? [`${name} drew on your phone`, "shall it land right there? on your lock screen, all by itself. swipe it up, and it’s in our sketchbook."] : [`let ${name} draw on your phone`, "a drawing lands on your lock screen all by itself. swipe it up, and it’s in our sketchbook."],
    allow: shut ? ["your lock screen said no", "one switch in Settings opens it again. then this goes on by itself."] : yes ? ["it said yes ♡", `your lock screen is open for ${name}.`] : ["lock your phone once, and tap allow", "your iPhone asks that one right on the lock screen. come back after."],
    wallpaper: second ? ["and your home screen", `the photo behind your apps. ${name} draws between them.`] : photo ? ["is that it?", photo.slack ? "drag it to where it sits on yours." : `${name} sees it with your clock on it.`] : [`show ${name} your wallpaper`, `then ${name} draws right on it. it’s sealed before it leaves your phone.`],
    add: ["now the real wallpaper", "Apple’s Shortcuts app can change it when a drawing comes, and put yours back after. you set it up once."],
    start: ["let it start by itself", null],
    try: late ? ["nothing yet?", "sometimes one of the four taps is missing. have another look."] : tried ? [ran ? "it works ♡" : "it’s on its way", ran ? "that was your real wallpaper." : "lock your phone now. a small drawing lands in a few seconds."] : ["try it", "we send your own phone a small drawing, the whole way a real one takes."],
    done: Object.keys(open).length ? ["all set ♡", `${name} can draw on ${open.wall ? "your lock screen and your real wallpaper" : "your lock screen"}. you can change it in settings.`] : ["all right", `${name}’s drawings wait in our chat and our sketchbook. it’s all in settings if you change your mind.`],
  };

  // ---------- the phone's picture ----------
  const own = useMemo(() => Math.round((screenSize().height / screenSize().width) * 1000), []);
  const tall = mine?.tall ?? own;
  const ink = useMemo(() => strokes ?? ontoPhone({ strokes: HELLO, h: SCREEN_TALL, on: "lock" }, tall), [strokes, tall]);
  const on = at === "wallpaper" && second ? "home" : "lock";
  const shown = photo ? { url: photo.url, wall: true, tone: photo.tone } : second ? (screens?.mine.home ?? null) : mine;
  const drag = useRef(null);
  const hold = (photo?.slack || undefined) && {
    onPointerDown: (event) => {
      event.currentTarget.setPointerCapture?.(event.pointerId);
      drag.current = { id: event.pointerId, from: photo.slack.sideways ? event.clientX : event.clientY, along };
    },
    onPointerMove: (event) => {
      if (drag.current?.id !== event.pointerId) return;
      const box = event.currentTarget.getBoundingClientRect();
      const side = photo.slack.sideways ? box.width : box.height;
      const over = (side * photo.slack.by) / (1 - photo.slack.by);
      setAlong(Math.min(1, Math.max(0, drag.current.along - ((photo.slack.sideways ? event.clientX : event.clientY) - drag.current.from) / over)));
    },
    onPointerUp: () => (drag.current = null),
    onPointerCancel: () => (drag.current = null),
  };

  if (!at) return null;
  const main = MAIN[at];
  const quiet = QUIET[at];
  return createPortal(
    <div ref={root} className="setup" data-step={at} role="dialog" aria-modal="true" aria-label={`let ${name} draw on your phone`} tabIndex={-1} onKeyDown={(event) => event.key === "Escape" && close()}>
      <div ref={ground} className="setup__ground" aria-hidden="true" />
      <header ref={bar} className="setup__bar">
        <button type="button" className="setup__round" aria-label="Back" data-hidden={index > 0 && at !== "done" && !once ? undefined : ""} inert={index <= 0 || at === "done" || once} onClick={back}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.500 5.500 8 12l6.500 6.500" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        {once ? <span /> : <Thread chapter={CHAPTER[at]} />}
        <button type="button" className="setup__round" aria-label="Close, and go on later" onClick={close}><CloseMark /></button>
      </header>

      <div className="setup__stage" style={{ "--ratio": phoneTall(tall) }}>
        <div ref={flyer} className="setup__flyer">
          <div className="setup__phone" aria-hidden="true">
            <span className="setup__key" />
            <Phone which={on} screen={shown} tall={tall} style={photo ? { "--along": photo.slack?.sideways === false ? `50% ${along * 100}%` : `${along * 100}% 50%` } : undefined}>
              <Scene here={at === "let"}><Lands strokes={ink} name={name} /></Scene>
              <Scene here={at === "allow"}><Allow strokes={ink} name={name} yes={yes} /></Scene>
              <Scene here={at === "wallpaper" && !photo}><Album /></Scene>
              <Scene here={at === "add" || at === "start"}><span className="short short--app" /></Scene>
              <Scene here={at === "add"}><Shortcut /></Scene>
              <Scene here={at === "start"}><Taps at={tap} old={five} /></Scene>
              <Scene here={at === "try" || at === "done"}><span className="setup__ink" data-there={(at === "try" && ran) || (at === "done" && Object.keys(open).length > 0) ? "" : undefined}><InkCanvas strokes={ink} h={tall} edge play={at === "done" ? 0 : ran ? 1 : -1} most={1000} /></span></Scene>
            </Phone>
            {photo && <span className="setup__hold" data-free={photo.slack ? "" : undefined} {...hold} />}
          </div>
        </div>
        <Scene here={at === "start"} side="after" className="setup__taps">
          <ol>
            {taps(five).map((one, i) => (
              <li key={one.said} data-on={tap === i ? "" : undefined}>
                <button type="button" onClick={() => ((held.current = true), setTap(i), haptic("selection"))}><i>{i + 1}</i><span>{one.words}</span></button>
              </li>
            ))}
          </ol>
          <button type="button" className="setup__old" onClick={() => setOld(!five)}>{five ? "my iPhone has iOS 27" : "my iPhone has iOS 26"}</button>
        </Scene>
      </div>

      <div ref={words} className="setup__foot">
        <div className="setup__words" aria-live="polite">
          {steps.map((step, i) => (
            <Scene key={step} here={at === step} side={i < index ? "before" : "after"} className="setup__text">
              <h1>{TEXT[step][0]}</h1>
              <p>{step === "start" ? (five ? "on iOS 26 your wallpaper changes when you open ilov3u, not by itself." : "four taps in Apple’s Shortcuts app, once.") : TEXT[step][1]}</p>
              {step === "wallpaper" && photo && !second && !once && (
                <button type="button" className="setup__both" role="checkbox" aria-checked={both} onClick={() => (setBoth(!both), haptic("selection"))}>
                  <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="6" /><path d="M7.500 12.300 11 15.600 16.800 8.800" /></svg>
                  the same one on my home screen
                </button>
              )}
            </Scene>
          ))}
        </div>
        <p className="setup__trouble" role="alert">{trouble}</p>
        <button type="button" className="setup__go" data-waits={main.waits ? "" : undefined} disabled={busy || main.waits} onClick={main.run}>
          <span key={main.label}>{main.label}</span>
        </button>
        <button type="button" className="setup__later" data-hidden={quiet ? undefined : ""} inert={!quiet} disabled={busy} onClick={quiet?.run}>{quiet?.label ?? "later"}</button>
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
    </div>,
    document.body,
  );
}

/** How far: the red thread, knot by knot. */
function Thread({ chapter }) {
  return (
    <svg className="setup__thread" viewBox="0 0 132 16" role="img" aria-label={`part ${Math.min(3, chapter + 1)} of 3`}>
      <path d="M8 8h116" stroke="currentColor" strokeWidth="1.600" strokeLinecap="round" opacity=".24" />
      <path className="setup__done" d="M8 8h116" pathLength="1" style={{ transform: `scaleX(${chapter / 3})` }} />
      {[0, 1, 2, 3].map((i) => (
        <g key={i} className="setup__knot" data-on={i <= chapter ? "" : undefined} style={{ transform: `translate(${8 + i * 38.67}px, 8px)` }}>
          {i === 3 ? <path d="M0 5.200C-4.200 2.200-6 .2-6-2A3.100 3.100 0 0 1 0-3.300 3.100 3.100 0 0 1 6-2C6 .2 4.200 2.200 0 5.200Z" /> : <circle r="3.600" />}
        </g>
      ))}
    </svg>
  );
}

/** Before one is picked: a photo out of their library comes up to the glass, and goes back. */
const Album = () => (
  <span className="pickone" aria-hidden="true">
    {["#9fd0ee,#5d9c78", "#fbd9a0,#e98b7b", "#cdb9e8,#7a86b8"].map((pair, i) => {
      const [sky, land] = pair.split(",");
      return (
        <svg key={pair} viewBox="0 0 60 84" className="pickone__photo" data-n={i}>
          <rect width="60" height="84" rx="3" fill="#fffaf2" /><rect x="4" y="4" width="52" height="66" fill={sky} />
          <circle cx={i === 1 ? 20 : 42} cy="22" r="7.500" fill="#fff6dc" /><path d="M4 54q14-14 28-5t24-6v27H4Z" fill={land} />
        </svg>
      );
    })}
  </span>
);
