// How sheets and tools move (round 2). A panel stands on the bottom of the screen and is exactly as tall as
// what's in it; when that changes it glides to its new height, and what stays in it stays where the eye left
// it. Everything here is a transform, starts from wherever the last motion had got to, and is over by itself.
import { useLayoutEffect, useMemo, useRef } from "react";

export const EASE = Object.freeze({
  go: "cubic-bezier(.22, 1, .36, 1)",
  leave: "cubic-bezier(.5, 0, .75, 0)",
  // iPhone's own keyboard: what rides it goes with it (the chat's writing row does the same).
  keys: "cubic-bezier(.38, .7, .125, 1)",
});
export const TIME = Object.freeze({ small: 220, panel: 380, page: 480, out: 180, keys: 260 });

/** Little motion: the phone's setting, or the app's own switch. */
export const still = () => Boolean(globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches) || globalThis.document?.documentElement.dataset.littleMotion === "off";

/** Where a node is drawn now, mid-motion or not: `{ x, y, s }` of its own transform. */
export function drawnAt(node) {
  const t = node && globalThis.getComputedStyle ? getComputedStyle(node).transform : "none";
  if (!t || t === "none" || !globalThis.DOMMatrixReadOnly) return { x: 0, y: 0, s: 1 };
  const m = new DOMMatrixReadOnly(t);
  return { x: m.m41, y: m.m42, s: Math.hypot(m.a, m.b) || 1 };
}

/** Where a piece lies in a panel, in the layout's own measure (no motion counts). */
export function topIn(root, node) {
  let y = 0;
  for (let at = node; at && at !== root; at = at.offsetParent) y += at.offsetTop;
  return y;
}

const up = (y) => `translate3d(0, ${y}px, 0)`;

/**
 * Makes the panel `ref` glide whenever its height changes, whatever changed it. `rows`: a selector for the
 * pieces in it that hold their place on screen while it does. Returns `now()`: the same at once, for someone who
 * is about to measure where things went (editor/Picker.jsx).
 */
export function useGlide(ref, { rows = null, rest = () => false } = {}) {
  const state = useRef({ tall: 0, places: new Map(), runs: new Map() });
  const latest = useRef(rest);
  latest.current = rest;
  const glide = useMemo(() => {
    const read = (node) => {
      return new Map(rows ? [...node.querySelectorAll(rows)].map((row) => [row, topIn(node, row)]) : []);
    };
    const run = (node, from) => {
      state.current.runs.get(node)?.cancel();
      if (Math.abs(from) < 0.5) return;
      const motion = node.animate?.([{ transform: up(from) }, { transform: "none" }], { duration: TIME.panel, easing: EASE.go });
      if (!motion) return;
      state.current.runs.set(node, motion);
      motion.onfinish = () => state.current.runs.get(node) === motion && state.current.runs.delete(node);
    };
    return {
      read(node) {
        state.current.tall = node.offsetHeight;
        state.current.places = read(node);
      },
      now() {
        const node = ref.current;
        const s = state.current;
        if (!node) return;
        const tall = node.offsetHeight;
        const by = tall - s.tall;
        const before = s.places;
        const moving = s.tall > 0 && by !== 0 && !still() && !latest.current() && !document.hidden;
        const from = moving ? (s.runs.has(node) ? drawnAt(node).y : 0) + by : 0;
        s.tall = tall;
        if (moving) {
          const rowsFrom = new Map([...before.keys()].filter((row) => s.runs.has(row)).map((row) => [row, drawnAt(row).y]));
          s.places = read(node);
          run(node, from);
          for (const [row, at] of s.places) if (before.has(row)) run(row, before.get(row) - at + (rowsFrom.get(row) ?? 0));
        } else s.places = read(node);
      },
    };
  }, [ref, rows]);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    glide.read(node);
    if (typeof ResizeObserver === "undefined") return undefined;
    // (Told after layout and before anything is painted, so no frame ever shows the jump.)
    const watch = new ResizeObserver(() => glide.now());
    watch.observe(node);
    return () => watch.disconnect();
  }, [ref, glide]);
  return glide;
}

/**
 * The mark under a chosen thing, travelling from one to the next: put the returned ref on the mark, which lies
 * first in the positioned `box`. `pick`: a selector for the chosen one in it. A pill of any width keeps its round
 * ends (three pieces: an end, a stretched middle, an end); `stretch: false` only moves it.
 */
export function useTravel(box, pick, deps, { stretch = true } = {}) {
  const mark = useRef(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const node = mark.current;
    const root = box.current;
    if (!node || !root) return undefined;
    const place = (jump) => {
      const on = root.querySelector(pick);
      node.style.opacity = on ? "1" : "0";
      if (!on) return void (placed.current = false);
      let x = 0;
      let y = 0;
      for (let at = on; at && at !== root; at = at.offsetParent) {
        x += at.offsetLeft;
        y += at.offsetTop;
      }
      const [w, h] = [on.offsetWidth, on.offsetHeight];
      // (Straight there the first time, without a motion.)
      const quiet = jump || !placed.current;
      for (const piece of [node, ...node.children]) piece.style.transition = quiet ? "none" : "";
      node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      if (stretch) {
        const [, middle, end] = node.children;
        node.style.setProperty("--h", `${h}px`);
        middle.style.transform = `translate3d(${h / 2}px, 0, 0) scaleX(${Math.max(0, w - h)})`;
        end.style.transform = `translate3d(${w - h}px, 0, 0)`;
      } else Object.assign(node.style, { width: `${w}px`, height: `${h}px` });
      placed.current = true;
    };
    place(false);
    if (typeof ResizeObserver === "undefined") return undefined;
    let first = true;
    const watch = new ResizeObserver(() => (first ? (first = false) : place(true)));
    watch.observe(root);
    return () => watch.disconnect();
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps
  return mark;
}
