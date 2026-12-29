// From one kind of memories to the next (round 7): the old ones go and the new ones come in one breath, in the direction of
// the tab, and the line under the tabs travels with them. A finger sideways does the same. The kinds one has seen stay in
// the page, so nothing loads twice and nothing blinks.
//
// What's seen moves a little (never a whole screen's width: a tall layer that's only moved isn't painted by an iPhone), and
// the page is scrolled for real: the new kind starts at its top, right under the tabs, while the old one still stands where it was.
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { haptic } from "../../../lib/native.js";
import { still } from "../../../shared/edit/motion.js";

// The old ones are nearly gone when the new ones show: two lots of words are never read through each other.
const OUT = 110, LATE = 70, IN = 210, FAR = 40; // ms, ms, ms, px
const DECIDE = 9; // px before the direction counts
const EDGE = 22; // px at the screen's side that belong to the phone
const EASE = "cubic-bezier(.22, 1, .36, 1)";
const slide = (x) => `translate3d(${x.toFixed(1)}px, 0, 0)`;

/**
 * `keys`: the tabs in order, `at`: the one that's on, `onTurn(key)`: draw that one. `under`: what scrolls away under the
 * tabs, `stage`: the panels' place (each `[data-panel="<key>"]`). Returns `turn(key)`.
 */
export function useShelfTurn({ tabs, under, stage, keys, at, onTurn }) {
  const going = useRef(null); // the turn that waits for React to have drawn the new panel
  const stop = useRef(null);
  const latest = useRef({});
  latest.current = { keys, at, onTurn };
  const panel = (key) => stage.current?.querySelector(`:scope > [data-panel="${key}"]`);

  const turn = useCallback((key, from = { x: 0, opacity: 1 }) => {
    const now = latest.current;
    if (key === now.at || !stage.current) return;
    stop.current?.();
    const hidden = Math.max(0, Math.round(tabs.current.getBoundingClientRect().bottom - under.current.getBoundingClientRect().top));
    going.current = { was: now.at, way: Math.sign(now.keys.indexOf(key) - now.keys.indexOf(now.at)), hidden, to: window.scrollY - hidden, from };
    now.onTurn(key);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    const go = going.current;
    going.current = null;
    const box = stage.current;
    const next = panel(at);
    if (!go || !next) return;
    const old = panel(go.was);
    next.style.transform = next.style.opacity = "";
    // (To a place, not by a way: a shorter kind may already have pulled the page up.)
    if (go.hidden) window.scrollTo({ top: go.to, behavior: "instant" });
    if (!old || still()) return void (old && (old.style.transform = old.style.opacity = ""));
    // (The old one is taken out of the page's height and left where it is on the screen.)
    Object.assign(old.style, { transform: "", opacity: "", top: `${-go.hidden}px` });
    old.dataset.going = "";
    box.dataset.turning = "";
    const runs = [
      old.animate([{ transform: slide(go.from.x), opacity: go.from.opacity }, { transform: slide(go.from.x - go.way * FAR), opacity: 0 }], { duration: OUT, easing: "ease-in", fill: "forwards" }),
      next.animate([{ opacity: 0 }, { opacity: 1 }], { duration: IN * 0.7, delay: LATE, easing: "linear", fill: "backwards" }),
      next.animate([{ transform: slide(go.way * FAR) }, { transform: slide(0) }], { duration: IN, delay: LATE, easing: EASE, fill: "backwards" }),
    ];
    const done = () => {
      if (stop.current !== done) return;
      stop.current = null;
      runs.forEach((run) => run.cancel());
      delete old.dataset.going;
      delete box.dataset.turning;
      old.style.top = "";
    };
    stop.current = done;
    runs[2].finished.then(done, () => {});
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => stop.current?.(), []);

  // A finger sideways. Nothing is prevented and nothing appears: the page's own scrolling keeps every other way.
  useEffect(() => {
    const box = stage.current;
    if (!box) return undefined;
    let start = null, side = false, x = 0, t = 0, speed = 0;
    const pull = (share) => {
      tabs.current.toggleAttribute("data-held", share !== null);
      if (share === null) tabs.current.style.removeProperty("--pull");
      else tabs.current.style.setProperty("--pull", share.toFixed(3));
    };
    const down = (event) => {
      start = null;
      const [one] = event.touches;
      if (event.touches.length !== 1 || one.clientX < EDGE || one.clientX > window.innerWidth - EDGE) return;
      if (event.target.closest(".mm-reel, .vn__wave")) return;
      start = { x: one.clientX, y: one.clientY };
      side = false;
      x = speed = 0;
      t = event.timeStamp;
    };
    const next = (dx) => latest.current.keys[latest.current.keys.indexOf(latest.current.at) + (dx < 0 ? 1 : -1)];
    const move = (event) => {
      if (!start) return;
      if (event.touches.length !== 1) return void up(event, true);
      const dx = event.touches[0].clientX - start.x, dy = event.touches[0].clientY - start.y;
      if (!side) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < DECIDE) return;
        if (Math.abs(dx) < Math.abs(dy) * 1.6) return void (start = null); // (the page's own scrolling)
        side = true;
        stop.current?.();
      }
      const span = Math.max(1, event.timeStamp - t);
      speed = speed * 0.4 + ((dx - x) / span) * 0.6;
      x = dx;
      t = event.timeStamp;
      const free = Boolean(next(dx));
      const seen = free ? Math.sign(dx) * 96 * (1 - Math.exp(-Math.abs(dx) / 150)) : dx * 0.1;
      const node = panel(latest.current.at);
      node.style.transform = slide(seen);
      node.style.opacity = free ? String(1 - Math.min(0.45, Math.abs(seen) / 190)) : "";
      pull(free ? -seen / 170 : 0);
    };
    const up = (event, lost = false) => {
      if (!start) return;
      start = null;
      if (!side) return;
      side = false;
      const node = panel(latest.current.at);
      const key = next(x);
      const from = { x: Number(/translate3d\((-?[\d.]+)/.exec(node.style.transform)?.[1] ?? 0), opacity: Number(node.style.opacity || 1) };
      pull(null);
      if (!lost && key && (Math.abs(x) > 84 || (Math.abs(x) > 26 && Math.abs(speed) > 0.35 && Math.sign(speed) === Math.sign(x)))) {
        haptic("light");
        return void turn(key, from);
      }
      node.style.transform = node.style.opacity = "";
      if (!still()) node.animate([{ transform: slide(from.x), opacity: from.opacity }, { transform: slide(0), opacity: 1 }], { duration: 240, easing: EASE });
    };
    const lost = (event) => up(event, true);
    const quiet = { passive: true };
    box.addEventListener("touchstart", down, quiet);
    box.addEventListener("touchmove", move, quiet);
    box.addEventListener("touchend", up, quiet);
    box.addEventListener("touchcancel", lost, quiet);
    return () => {
      box.removeEventListener("touchstart", down);
      box.removeEventListener("touchmove", move);
      box.removeEventListener("touchend", up);
      box.removeEventListener("touchcancel", lost);
    };
  }, [turn]); // eslint-disable-line react-hooks/exhaustive-deps
  return turn;
}
