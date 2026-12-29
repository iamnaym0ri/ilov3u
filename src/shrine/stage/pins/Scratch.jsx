// "scratch card" (round 3): a silver heart with a few words under it. A finger rubs the silver away; past a little more
// than half, the rest comes off by itself in a few flecks. What this phone scratched stays scratched. Whoever made
// it sees it open. Only the heart takes the finger: beside it the page still scrolls.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { play, still, turns } from "../items/motion.js";
import { scratch } from "../taps/board.js";
import { hash, recall, remember } from "./memory.js";
import { useStir } from "./stir.js";

/** A heart in a box 100 by 90, `size` of it, its edge `rough`. */
const heartOf = (size, rough = 0) => {
  const dots = Array.from({ length: 72 }, (_, i) => {
    const t = (i / 72) * Math.PI * 2;
    const by = size * (1 + rough * (Math.sin(t * 9 + 1) * 0.6 + Math.sin(t * 17) * 0.4));
    return [50 + 3 * by * 16 * Math.sin(t) ** 3, 42.5 - 3 * by * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
  });
  // (Its tip and its cleft a little rounder, as everything here is.)
  for (let turn = 0; turn < 3; turn += 1) dots.splice(0, 72, ...dots.map(([x, y], i) => [(dots[(i + 71) % 72][0] + 2 * x + dots[(i + 1) % 72][0]) / 4, (dots[(i + 71) % 72][1] + 2 * y + dots[(i + 1) % 72][1]) / 4]));
  const mid = ([x, y], [u, v]) => `${((x + u) / 2).toFixed(1)} ${((y + v) / 2).toFixed(1)}`;
  return `M${mid(dots[71], dots[0])}${dots.map((dot, i) => `Q${dot[0].toFixed(1)} ${dot[1].toFixed(1)} ${mid(dot, dots[(i + 1) % 72])}`).join("")}Z`;
};
const HEART = heartOf(1);
/** What a rubbing finger leaves clear of it. */
const CLEAR = heartOf(0.83, 0.035);
const ENOUGH = 0.55;
const RUB = 25; // px, about a fingertip
const FLECKS = Array.from({ length: 9 }, (_, i) => ({ x: Math.round(Math.cos((i / 9) * 6.28 + 0.4) * 46), y: Math.round(Math.sin((i / 9) * 6.28 + 0.4) * 36), turn: (i * 77) % 300 }));

/** Written as big as the heart allows: no word broken, no line outside. */
function useFit(ref, words) {
  useLayoutEffect(() => {
    const fit = () => {
      const box = ref.current;
      const text = box?.firstElementChild;
      if (!box?.offsetWidth) return;
      let size = 24;
      for (; size > 11; size -= 0.5) {
        box.style.fontSize = `${size}px`;
        if (text.offsetHeight <= box.offsetHeight && text.scrollWidth <= box.offsetWidth) break;
      }
      // (Every line fits, but would a long word have been broken? Then it is written smaller.)
      const longest = Math.max(1, ...words.split(/\s+/).map((word) => [...word].length));
      box.style.fontSize = `${Math.max(10, Math.min(size, (box.offsetWidth / longest) * 1.75))}px`;
    };
    fit();
    document.fonts?.ready.then(fit);
  }, [ref, words]);
}

/** The silver itself: flat bands of light across it and small hearts pressed into it. */
function paint(canvas, w, h) {
  const sharp = Math.min(3, globalThis.devicePixelRatio || 1);
  canvas.width = Math.round(w * sharp);
  canvas.height = Math.round(h * sharp);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const css = getComputedStyle(canvas);
  const tone = (n) => css.getPropertyValue(`--i-metal-${n}`).trim() || ["#fff", "#d9dde6", "#aeb5c4", "#5a6274"][n - 1];
  ctx.setTransform((w / 100) * sharp, 0, 0, (h / 90) * sharp, 0, 0);
  const heart = new Path2D(HEART);
  ctx.save();
  ctx.clip(heart);
  ctx.fillStyle = tone(2);
  ctx.fillRect(0, 0, 100, 90);
  ctx.fillStyle = tone(1);
  ctx.globalAlpha = 0.75;
  for (const [x, wide] of [[14, 13], [32, 4], [74, 7]]) {
    ctx.beginPath();
    ctx.moveTo(x + 22, -2);
    ctx.lineTo(x + 22 + wide, -2);
    ctx.lineTo(x + wide - 22, 92);
    ctx.lineTo(x - 22, 92);
    ctx.fill();
  }
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = tone(3);
  const small = new Path2D("M0 3.4C-2.8 1.4-3.9 0-3.9-1.5A2 2 0 0 1 0-2.2 2 2 0 0 1 3.9-1.5C3.9 0 2.8 1.4 0 3.4Z");
  for (let row = 0; row < 7; row += 1)
    for (let col = 0; col < 7; col += 1) {
      ctx.save();
      ctx.translate(6 + col * 15 + (row % 2) * 7.5, 9 + row * 12.5);
      ctx.rotate(((row * 3 + col) % 3) * 0.2 - 0.2);
      ctx.fill(small);
      ctx.restore();
    }
  ctx.restore();
}

/** The heart's own places, a fine net: enough of them rubbed, and it's open. */
const NET = (() => {
  const inside = [];
  for (let y = 6; y < 86; y += 6)
    for (let x = 6; x < 96; x += 6) {
      const [u, v] = [(x - 50) / 43, (46 - y) / 38];
      if ((u * u + v * v - 0.95) ** 3 - u * u * v ** 3 < 0) inside.push([x, y]);
    }
  return inside;
})();

export function Scratch({ pin, own, spot }) {
  const words = pin.items[0] ?? "";
  const id = `${pin.id} ${hash(words)}`; // (other words: a new card)
  const [open, setOpen] = useState(() => !own || Boolean(recall("scratched", id)));
  const root = useRef(null);
  const silver = useRef(null);
  const rub = useRef(null);
  const covered = own && !open;
  const paper = useRef(null);
  useFit(paper, words);

  useLayoutEffect(() => {
    const canvas = silver.current;
    if (!covered || !canvas) return;
    const w = canvas.offsetWidth || 150;
    paint(canvas, w, canvas.offsetHeight || w * 0.9);
    rub.current = { w, done: new Set(), last: null, told: 0 };
  }, [covered]);

  const clear = () => {
    const canvas = silver.current;
    haptic("success");
    remember("scratched", id);
    root.current.querySelectorAll(".pin-scratch__fleck").forEach((fleck, i) => {
      const { x, y, turn } = FLECKS[i];
      play(fleck, [{ opacity: 1, transform: `translate(${x * 0.5}px, ${y * 0.5}px) rotate(0deg)` }, { opacity: 1, transform: `translate(${x * 1.35}px, ${y * 1.2 - 14}px) rotate(${turn * 0.6}deg)`, offset: 0.4, easing: "cubic-bezier(.5, 0, .9, .6)" }, { opacity: 0, transform: `translate(${x * 1.6}px, ${y * 1.2 + 46}px) rotate(${turn}deg)` }], { duration: 900 + i * 40, easing: "cubic-bezier(.2, .7, .4, 1)" });
    });
    play(root.current.querySelector(".pin-scratch__words"), [{ transform: "none" }, { transform: "scale(1.1)", offset: 0.35 }, { transform: "scale(.985)", offset: 0.68 }, { transform: "none" }], { duration: 620 });
    play(canvas, [{ opacity: 1, transform: "none" }, { opacity: 0, transform: "scale(1.07)" }], { duration: 300, easing: "ease-out", fill: "forwards" }).then(() => setOpen(true));
    if (still()) setOpen(true);
  };

  const at = (event) => {
    const box = silver.current.getBoundingClientRect();
    return { x: event.clientX - box.left, y: event.clientY - box.top };
  };
  const wipe = (event) => {
    const r = rub.current;
    if (!r?.last) return;
    const now = at(event);
    const ctx = silver.current.getContext("2d");
    ctx.save();
    const sharp = silver.current.width / r.w;
    ctx.setTransform(sharp, 0, 0, sharp, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.lineWidth = RUB;
    ctx.beginPath();
    ctx.moveTo(r.last.x, r.last.y);
    ctx.lineTo(now.x + 0.01, now.y);
    ctx.stroke();
    ctx.restore();
    // Which of its places the finger came over.
    const k = r.w / 100;
    const [ax, ay, dx, dy] = [r.last.x / k, r.last.y / k, (now.x - r.last.x) / k, (now.y - r.last.y) / k];
    const long = dx * dx + dy * dy || 1;
    const reach = RUB / 2 / k + 1;
    NET.forEach(([x, y], i) => {
      if (r.done.has(i)) return;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / long));
      if (Math.hypot(ax + dx * t - x, ay + dy * t - y) < reach) r.done.add(i);
    });
    r.last = now;
    if (r.done.size - r.told > 6) {
      r.told = r.done.size;
      haptic("selection");
    }
    if (r.done.size / NET.length >= ENOUGH) {
      r.last = null;
      rub.current = null;
      clear();
    }
  };
  // A light goes over the silver; opened, the card only gives a little.
  const glint = () => root.current?.querySelectorAll(".pin-scratch__glint").forEach((one, i) => play(one, [{ opacity: 0, transform: "scale(.2) rotate(-30deg)" }, { opacity: 1, transform: "scale(1) rotate(10deg)", offset: 0.4 }, { opacity: 0, transform: "scale(.3) rotate(45deg)" }], { duration: 900, delay: i * 260 }));
  const wobble = (by) => play(root.current?.querySelector(".pin-scratch__heart"), turns([0, -3 * by, 2.4 * by, -1.2 * by, 0]), { duration: 760 });
  useStir(root, () => (glint(), wobble(0.6)));
  useEffect(() => () => void (rub.current = null), []);

  return (
    <section ref={root} className="shrine-pin shrine-pin--scratch" {...spot} data-lively="own" data-open={!covered || undefined} aria-label="scratch card" onClick={(event) => event.target !== silver.current && !event.target.closest("button") && scratch(root.current, covered)}>
      <h3>{covered ? "scratch me" : own ? "you found it" : "scratch card"}</h3>
      <div className="pin-scratch__heart">
        <svg viewBox="0 0 100 90" aria-hidden="true" focusable="false">
          <path className="pin-scratch__rim" d={HEART} />
          <path className="pin-scratch__clear" d={CLEAR} />
        </svg>
        <p ref={paper} className="pin-scratch__words" aria-hidden={covered || undefined}>
          <span>{words}</span>
        </p>
        {covered && (
          <canvas
            ref={silver}
            className="pin-scratch__silver"
            data-no-turn
            aria-hidden="true"
            onPointerDown={(event) => {
              if (!rub.current) return;
              event.currentTarget.setPointerCapture?.(event.pointerId);
              haptic("light");
              rub.current.last = at(event);
              wipe(event);
            }}
            onPointerMove={wipe}
            onPointerUp={() => rub.current && (rub.current.last = null)}
            onPointerCancel={() => rub.current && (rub.current.last = null)}
          />
        )}
        <span className="pin-scratch__glints" aria-hidden="true">
          {[0, 1].map((i) => (
            <svg key={i} className="pin-scratch__glint" viewBox="0 0 16 16" focusable="false">
              <path d="M8 0c.7 5 2.3 7 8 8-5.7 1-7.3 3-8 8-.7-5-2.3-7-8-8 5.7-1 7.3-3 8-8Z" />
            </svg>
          ))}
        </span>
        <span className="pin-scratch__flecks" aria-hidden="true">
          {FLECKS.map((_, i) => (
            <i key={i} className="pin-scratch__fleck" />
          ))}
        </span>
      </div>
      {covered && (
        <button type="button" className="sr-only" onClick={clear}>
          scratch it open
        </button>
      )}
    </section>
  );
}
