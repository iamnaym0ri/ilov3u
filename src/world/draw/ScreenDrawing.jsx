// The partner drew on this person's screen (request 503): the ink over everything, full screen, drawing
// itself stroke by stroke. Opened from its notification it lies on this person's own lock or home
// screen; in the open app, straight over the page they're on. A swipe wipes it off like a wet window;
// "draw back" answers, "keep" puts it in our memories.
import { useEffect, useRef, useState } from "react";
import { SystemBars } from "@capacitor/core";
import { coreAvailable, defaultCore } from "../../lib/core.js";
import { haptic, isNativeApp } from "../../lib/native.js";
import { isStill } from "../../lib/still.js";
import PhoneScreen from "./PhoneScreen.jsx";
import { PAGE, WIPE, paintStroke, paintStrokes, pointsShown, timeline, wiper } from "./ink.js";
import "./screen.css";

const quiet = () => !isStill() && typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const statusBar = (shown) => {
  if (!isNativeApp()) return;
  try {
    Promise.resolve(shown ? SystemBars.show({ bar: "StatusBar" }) : SystemBars.hide({ bar: "StatusBar" })).catch(() => {});
  } catch {
    // A build without it: the status bar stays.
  }
};

/** `behind`: { which, picture } for this person's own screen, or null to lie over the page. */
export default function ScreenDrawing({ id, drawing, name, behind = null, onGone, onDrawBack }) {
  const canvasRef = useRef(null);
  const wipe = useRef(null);
  const map = useRef({ scale: 1, x: 0, y: 0 });
  const play = useRef({ skip: () => {} });
  const finger = useRef(null);
  const [playing, setPlaying] = useState(!quiet());
  const [gone, setGone] = useState(null); // where it's being wiped to: { x, y }
  const [kept, setKept] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!behind) return undefined;
    statusBar(false);
    return () => statusBar(true);
  }, [Boolean(behind)]); // eslint-disable-line react-hooks/exhaustive-deps

  // The page over the whole screen: as a picture of this phone fills it, or all of it in view.
  useEffect(() => {
    const canvas = canvasRef.current;
    const sharp = Math.min(window.devicePixelRatio || 1, 2.5);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    canvas.width = Math.round(w * sharp);
    canvas.height = Math.round(h * sharp);
    const scale = (behind?.picture ? Math.max : Math.min)(canvas.width / PAGE, canvas.height / drawing.h);
    map.current = { scale, x: (canvas.width - PAGE * scale) / 2, y: (canvas.height - drawing.h * scale) / 2, sharp };
    wipe.current = wiper(drawing.strokes);
    const ctx = canvas.getContext("2d");
    const page = () => ctx.setTransform(scale, 0, 0, scale, map.current.x, map.current.y);
    const layer = document.createElement("canvas");
    layer.width = canvas.width;
    layer.height = canvas.height;
    const ink = layer.getContext("2d");
    ink.setTransform(scale, 0, 0, scale, map.current.x, map.current.y);
    const { entries, total } = timeline(drawing.strokes);
    let done = 0;
    let raf = 0;
    let ended = false;
    const all = () => {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(raf);
      for (; done < entries.length; done += 1) paintStroke(ink, entries[done].stroke);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(layer, 0, 0);
      layer.width = 0;
      setPlaying(false);
    };
    play.current = { skip: all };
    if (quiet()) {
      all();
      return undefined;
    }
    const started = performance.now() + 350;
    const step = () => {
      const t = performance.now() - started;
      for (; done < entries.length && t >= entries[done].end; done += 1) paintStroke(ink, entries[done].stroke);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(layer, 0, 0);
      const entry = entries[done];
      if (entry && t >= entry.start) {
        page();
        paintStroke(ctx, entry.stroke, pointsShown(entry, t), false);
      }
      if (t < total + 16) raf = requestAnimationFrame(step);
      else all();
    };
    raf = requestAnimationFrame(step);
    return () => {
      ended = true;
      cancelAnimationFrame(raf);
      layer.width = 0;
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  const leave = (to = { x: 0, y: -1 }) => {
    if (gone) return;
    setGone(to);
    haptic("light");
    if (coreAvailable()) defaultCore().drawnWiped().catch(() => {});
    setTimeout(() => onGone?.(), quiet() ? 0 : 420);
  };

  const down = (event) => {
    if (gone || (event.pointerType === "mouse" && event.button !== 0)) return;
    play.current.skip();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY, last: null };
    rub(event.nativeEvent);
  };
  const rub = (event) => {
    const { scale, x, y, sharp } = map.current;
    const [px, py] = [event.clientX * sharp, event.clientY * sharp];
    const ctx = canvasRef.current.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = "round";
    const from = finger.current.last ?? [px - 0.1, py];
    // Soft edges, as a palm leaves on wet glass: wider and lighter, then all of it.
    for (const [width, alpha] of [[2, 0.35], [1.6, 0.6], [1.2, 1]]) {
      ctx.lineWidth = WIPE.reach * scale * width;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.moveTo(...from);
      ctx.lineTo(px, py);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    finger.current.last = [px, py];
    wipe.current.move((px - x) / scale, (py - y) / scale);
  };
  const move = (event) => {
    if (finger.current?.id !== event.pointerId || gone) return;
    const seen = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const each of seen.length ? seen : [event.nativeEvent]) rub(each);
    if (wipe.current.done()) {
      const [dx, dy] = [event.clientX - finger.current.x, event.clientY - finger.current.y];
      const far = Math.max(1, Math.hypot(dx, dy));
      leave({ x: dx / far, y: dy / far });
    }
  };
  const up = (event) => {
    if (finger.current?.id !== event.pointerId) return;
    finger.current = null;
    wipe.current.lift();
  };

  const keep = async () => {
    if (kept) return;
    setKept(true);
    try {
      await defaultCore().remember(id, true);
      haptic("success");
      setNote("in our memories ♡");
    } catch {
      setKept(false);
      setNote("that didn’t keep, try again?");
    }
  };

  return (
    <div className="on-screen" role="dialog" aria-modal="true" aria-label={`${name} drew on your screen`} data-over={behind ? undefined : ""} data-gone={gone ? "" : undefined} style={gone ? { "--wx": `${gone.x * 60}px`, "--wy": `${gone.y * 60}px` } : undefined}>
      {behind && <PhoneScreen which={behind.which} picture={behind.picture} />}
      <canvas ref={canvasRef} className="on-screen__ink" role="img" aria-label={`a drawing from ${name}`} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
      <div className="on-screen__foot" data-shown={playing ? undefined : ""} inert={playing || Boolean(gone)}>
        <p role="status">{note || "swipe to wipe it off"}</p>
        <div>
          <button type="button" onClick={onDrawBack}>draw back</button>
          <button type="button" aria-pressed={kept} onClick={keep}>{kept ? "kept ♡" : "keep"}</button>
          <button type="button" className="on-screen__wipe" aria-label="Wipe it off" onClick={() => leave()}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
}

/** Asked once, when the first one arrives: may their drawings come onto this screen? */
export function AskScreens({ name, lock = false, onAnswer }) {
  return (
    <div className="on-screen on-screen--ask" role="dialog" aria-modal="true" aria-label="Drawings on your screen">
      <div className="on-screen__card">
        <svg viewBox="0 0 64 56" aria-hidden="true"><path d="M32 51C20 42 6 33 6 19 6 6 25 2 32 15 39 2 58 6 58 19c0 14-14 23-26 32z" /></svg>
        <h2>{name} drew on your screen</h2>
        <p>want their drawings to land right on it? they lie over whatever you’re on{lock ? ", and on your lock screen," : ""} until you wipe them off. never in your quiet hours.</p>
        <button type="button" onClick={() => onAnswer(true)}>yes, surprise me</button>
        <button type="button" className="on-screen__no" onClick={() => onAnswer(false)}>no, keep them in our chat</button>
        <small>you can change it in settings</small>
      </div>
    </div>
  );
}
