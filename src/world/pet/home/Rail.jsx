// A wooden rail with pegs, and on every peg something for it: whole collars, bands, tags, small extras. Push it along and they swing;
// what it wears right now isn't there, its peg is empty. Each is drawn once (body/collar.js); only the swinging moves, as transforms.
import { memo, useEffect, useRef } from "react";
import { haptic } from "../../../lib/native.js";
import { still } from "../../../shared/edit/motion.js";
import { collarOf } from "../../../lib/petWear.js";
import { drawCollar } from "../body/collar.js";
import { Paw } from "../Note.jsx";

/** Where the peg is on a place of the rail, and how big things are there. */
const EACH = 88, WIDE = 116, TALL = 148, PEG = 17, SCALE = 2.55;
const HOW = {
  collar: { hung: true, scale: SCALE, at: [0, 0] },
  band: { hung: true, only: "band", scale: SCALE * 1.06, at: [0, 0] },
  // (By a loop of thread from the peg.)
  tag: { only: "tag", scale: 3.400, at: [-15 * 0.22, 11], thread: 14.5 },
  charm: { only: "charm", scale: 4, at: [15 * 0.46, 9.400], thread: 11.5 },
};

const Hung = memo(function Hung({ wear, tag, what }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current, dpr = Math.min(3, Math.max(2, window.devicePixelRatio || 1)), ctx = el.getContext("2d"), how = HOW[what], k = how.scale * dpr;
    el.width = WIDE * dpr;
    el.height = TALL * dpr;
    ctx.setTransform(k, 0, 0, k, (WIDE / 2) * dpr, PEG * dpr);
    if (how.thread) {
      for (const [width, color] of [[2.100, "#46152a"], [0.9, "#e0475b"]]) {
        ctx.beginPath(), ctx.moveTo(-1.500, -0.500), ctx.quadraticCurveTo(-2.200, how.thread * 0.6, 0, how.thread), ctx.quadraticCurveTo(2.200, how.thread * 0.6, 1.500, -0.500);
        (ctx.strokeStyle = color), (ctx.lineWidth = width), ctx.stroke();
      }
    }
    const collar = collarOf(wear);
    drawCollar(ctx, { x: how.at[0], y: how.at[1], w: 15, deg: 0, k: 1, swing: 0, pen: 0.86 }, { collar: what === "charm" ? { ...collar, tag: "heart", style: "plain" } : what === "tag" ? { ...collar, style: "plain" } : collar, tag, only: how.only, hung: how.hung, close: true, font: getComputedStyle(document.body).fontFamily });
  }, [wear, tag, what]);
  return <canvas ref={canvas} style={{ width: WIDE, height: TALL }} aria-hidden="true" />;
});
const Peg = () => (
  <svg className="ph-peg" viewBox="0 0 22 22" width="22" height="22" aria-hidden="true" focusable="false">
    <circle cx="11" cy="11" r="8.400" fill="var(--pt-wood, #d9a173)" stroke="#46152a" strokeWidth="2.200" />
    <path d="M5.600 14.400a6.400 6.400 0 0 0 10.800 0" fill="none" stroke="var(--pt-wood-deep, #a96f46)" strokeWidth="1.800" strokeLinecap="round" />
    <path d="M7 8.600c.9-1.700 2.300-2.600 4-2.700" fill="none" stroke="#fff" strokeWidth="1.700" strokeLinecap="round" opacity=".65" />
  </svg>
);

/** What hangs there swings when the rail is pushed along: each a little different, and all of them come to rest. */
function useSwing(rail) {
  useEffect(() => {
    const el = rail.current;
    if (!el || still()) return undefined;
    let was = el.scrollLeft, frame = 0, last = 0;
    const all = [...el.querySelectorAll(".ph-hang")].map((node, i) => ({ node, at: 0, v: 0, stiff: 62 + ((i * 37) % 11) * 2.400 }));
    const step = (now) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016);
      last = now;
      let calm = true;
      for (const one of all) {
        one.v += (-one.stiff * one.at - 2.900 * one.v) * dt;
        one.at += one.v * dt;
        if (Math.abs(one.at) > 0.08 || Math.abs(one.v) > 0.8) calm = false;
        one.node.style.transform = `rotate(${one.at.toFixed(2)}deg)`;
      }
      if (calm) for (const one of all) (one.at = one.v = 0), (one.node.style.transform = "");
      frame = calm ? 0 : requestAnimationFrame(step);
    };
    const push = (by, only) => {
      for (const one of only ? [all[only.index]] : all) if (one) one.v = Math.max(-150, Math.min(150, one.v + by));
      if (!frame) (last = performance.now()), (frame = requestAnimationFrame(step));
    };
    const moved = () => {
      const by = el.scrollLeft - was;
      was = el.scrollLeft;
      if (by) push(by * 1.500);
    };
    el.addEventListener("scroll", moved, { passive: true });
    el.ph = push;
    return () => (el.removeEventListener("scroll", moved), cancelAnimationFrame(frame), delete el.ph);
  });
}

/** `all`: [[key, its words, short words, what it's drawn from (petWear.js text)]], `what`: a key of HOW. */
export default function Rail({ label, all, value, what, tag, onPick, name }) {
  const rail = useRef(null);
  useSwing(rail);
  // What it wears is in sight to begin with.
  useEffect(() => {
    const i = all.findIndex(([key]) => key === value);
    if (i > 2) rail.current.scrollLeft = (i - 1.500) * EACH;
  }, [what]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (key, i) => {
    haptic("selection");
    const now = all.findIndex(([one]) => one === value);
    onPick(key);
    // (The rail feels it: what hangs beside it swings too, and what comes back swings longest.)
    for (const [index, by] of [[i - 1, 46], [i + 1, -46], [now, 90]]) if (index >= 0 && index < all.length) rail.current?.ph?.(by, { index });
  };
  return (
    <div className="ph-rail" ref={rail} role="radiogroup" aria-label={label} data-sheet-no-drag="">
      <div className="ph-rail__in" style={{ width: all.length * EACH }}>
        <i className="ph-rail__bar" aria-hidden="true" />
        {all.map(([key, words, short, wear], i) => {
          const on = key === value;
          return (
            <button key={key} type="button" role="radio" aria-checked={on} aria-label={words} className="ph-place" data-none={key === "none" || undefined} onClick={() => pick(key, i)}>
              <span className="ph-hang">{key !== "none" && <Hung wear={wear} tag={tag} what={what} />}</span>
              <Peg />
              <span className="ph-place__says">
                {on && <Paw size={10} />}
                {short}
              </span>
              {on && key !== "none" && <span className="ph-place__on">{name ? `on ${name}` : "on it"}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
