// A page of the open book, turned: it follows the finger and goes on as fast as the finger left it. Only one page moves.
//
// The leaves: turning back (`way` 1), the left page of the spread that's open comes up off its side and lies down on the
// right as the right page of the older one; turning on (`way` -1) it's the other way round. Each side of a leaf is a face of
// its own that lies where it belongs, turned about the fold: up to a quarter turn one sees the front, from there the back.
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { haptic } from "../../lib/native.js";
import { prefersLessMotion } from "../../shared/effects.js";

const EASE = (t) => 1 - (1 - t) ** 3; // for a page that was thrown
const SOFT = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2); // for one that was tapped
const STEPS = 16;

/** How each part looks at `p` (0: as it lay, 1: turned over). Pure. */
export function poseAt(p, way, wide) {
  const a = Math.min(180, Math.max(0, p * 180));
  const lift = Math.sin((a * Math.PI) / 180);
  const near = `perspective(${Math.round(wide * 3.4)}px)`;
  // The lifted edge is nearer to the eye, and higher: one looks from above and from the front.
  const turned = (angle, side) => ({ transform: `${near} rotateY(${angle.toFixed(2)}deg) skewY(${(side * lift * 4.2).toFixed(2)}deg)` });
  const along = Math.cos((a * Math.PI) / 180);
  const flat = (x) => `scaleX(${Math.max(0.01, Math.min(1, x)).toFixed(3)})`;
  return {
    front: { ...turned(way * Math.min(a, 90), way), opacity: a < 90 ? 1 : 0 },
    back: { ...turned(way * (Math.max(a, 90) - 180), -way), opacity: a < 90 ? 0 : 1 },
    frontBend: { opacity: a < 90 ? lift : 0 },
    backBend: { opacity: a < 90 ? 0 : lift },
    here: { transform: flat(along * 1.12), opacity: a < 90 ? 0.35 + 0.5 * along : 0 },
    there: { transform: flat(-along * 1.12), opacity: a < 90 ? 0 : 0.35 + 0.5 * -along },
  };
}

/**
 * `root`: the book. `at`: the spread that's open; `can(way)`: may it be turned that way; `fresh(way)`: does that turn up a fresh
 * page; `onNear()`: somebody is about to turn one, the pages behind had better be there; `onTurned(way)`: it lies there now.
 * Faces are found by their `data-face` ("left:0"). Answers { hold (the finger's handlers), turn(way), settle(), undo() }.
 */
export function useTurning({ root, at, can, fresh, onNear, onTurned }) {
  const live = useRef({});
  Object.assign(live.current, { at, can, fresh, onNear, onTurned });
  const now = useRef(null); // { way, parts, p, runs }
  const finger = useRef(null);
  const swallow = useRef(false);

  const clear = (turn) => {
    turn?.runs?.forEach((run) => run.cancel());
    for (const node of turn ? [...Object.values(turn.parts), turn.under] : []) node?.removeAttribute("style");
  };
  // Once React has the new spread, nothing of the turning is left on the nodes.
  useLayoutEffect(() => {
    if (!now.current?.done) return;
    clear(now.current);
    now.current = null;
  }, [at]);
  useEffect(() => () => clear(now.current), []);

  const begin = (way) => {
    const book = root.current, { at: here } = live.current;
    const wide = book.offsetWidth; // (read before anything is changed: afterwards it lays out the whole page)
    const face = (side, i) => book.querySelector(`[data-face="${side}:${i}"]`);
    const [from, to] = way > 0 ? ["left", "right"] : ["right", "left"];
    const front = face(from, here), back = face(to, here + way), under = face(from, here + way);
    if (!front || !back || !under) return null;
    const parts = { front, back, frontBend: front.querySelector(".sb-bend"), backBend: back.querySelector(".sb-bend"), here: book.querySelector(`.sb-cast[data-side="${from}"]`), there: book.querySelector(`.sb-cast[data-side="${to}"]`) };
    under.style.visibility = "visible";
    for (const node of [front, back]) Object.assign(node.style, { visibility: "visible", zIndex: "3", willChange: "transform" });
    for (const node of [parts.here, parts.there]) node && Object.assign(node.style, { visibility: "visible" });
    return (now.current = { way, parts, under, p: 0, wide, runs: null });
  };
  const put = (turn, p) => {
    turn.p = p;
    const pose = poseAt(p, turn.way, turn.wide);
    for (const [name, node] of Object.entries(turn.parts)) if (node) Object.assign(node.style, pose[name]);
  };
  /** From where it is to 0 or 1. */
  const finish = (turn, to, { ms, ease = EASE } = {}) => {
    const from = turn.p;
    const time = ms ?? Math.round(170 + 260 * Math.abs(to - from));
    const poses = Array.from({ length: STEPS + 1 }, (_, i) => poseAt(from + (to - from) * ease(i / STEPS), turn.way, turn.wide));
    put(turn, to);
    // A fresh page is what the canvas opens out of: it's called while the page is still on its way over, so nobody waits.
    const fresh = to === 1 && live.current.fresh(turn.way);
    if (fresh) setTimeout(() => now.current === turn && live.current.onTurned(turn.way), time * 0.45);
    turn.runs = Object.entries(turn.parts).filter(([, node]) => node).map(([name, node]) => node.animate(poses.map((pose) => pose[name]), { duration: time, easing: "linear" }));
    return Promise.all(turn.runs.map((run) => run.finished)).then(
      () => {
        if (now.current !== turn) return;
        turn.runs = null;
        if (to === 1) {
          turn.done = true;
          haptic("selection");
          if (!fresh) live.current.onTurned(turn.way);
        } else {
          clear(turn);
          now.current = null;
        }
      },
      () => {},
    );
  };

  /** Turned by itself: a tap on a corner. */
  const turn = useCallback((way) => {
    if (now.current || !live.current.can(way)) return false;
    if (prefersLessMotion()) return live.current.onTurned(way), true;
    const next = begin(way);
    if (!next) return live.current.onTurned(way), true;
    finish(next, 1, { ms: 520, ease: SOFT });
    return true;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const hold = {
    onPointerDown(event) {
      swallow.current = false;
      if (finger.current || now.current?.done || (event.pointerType === "mouse" && event.button !== 0)) return;
      finger.current = { id: event.pointerId, x: event.clientX, y: event.clientY, axis: null, seen: [] };
    },
    onPointerMove(event) {
      const f = finger.current;
      if (f?.id !== event.pointerId) return;
      const [mx, my] = [event.clientX - f.x, event.clientY - f.y];
      if (!f.axis) {
        if (Math.hypot(mx, my) < 7) return;
        if (Math.abs(mx) < Math.abs(my) * 1.1) return void (finger.current = null);
        f.axis = "x";
        f.way = Math.sign(mx);
        f.x += f.way * 6;
        swallow.current = true;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        // (Never on the touch itself: iOS then drops the tap.)
        live.current.onNear?.();
        // One that's still falling lies down at once: the next flick has its page.
        if (now.current?.runs) now.current.runs.forEach((run) => run.finish());
        f.calm = prefersLessMotion();
      }
      f.seen = [...f.seen.slice(-5), [event.timeStamp, event.clientX]];
      if (!f.turn && !f.calm && !now.current) {
        f.free = live.current.can(f.way);
        f.turn = begin(f.way);
      }
      if (!f.turn) return;
      // The page's edge goes with the finger, a little ahead of it.
      const gone = Math.max(0, (event.clientX - f.x) * f.way) / (f.turn.wide * 0.474);
      const p = Math.acos(Math.max(-1, 1 - gone * 1.3)) / Math.PI;
      put(f.turn, f.free ? p : Math.min(0.16, p * 0.4));
    },
    onPointerUp(event) {
      const f = finger.current;
      if (f?.id !== event.pointerId) return;
      finger.current = null;
      if (!f.turn) {
        // With less motion, or quicker than the page: it's simply the next one.
        if (f.axis && !now.current && (event.clientX - f.x) * f.way > 30 && live.current.can(f.way)) live.current.onTurned(f.way);
        return;
      }
      const [first, last] = [f.seen[0], f.seen.at(-1)];
      const speed = ((last[1] - first[1]) / Math.max(16, last[0] - first[0])) * f.way;
      finish(f.turn, f.free && (speed > 0.25 || (speed > -0.15 && f.turn.p > 0.36)) ? 1 : 0);
    },
    onPointerCancel(event) {
      const f = finger.current;
      if (f?.id !== event.pointerId) return;
      finger.current = null;
      if (f.turn) finish(f.turn, 0);
    },
    // What was a swipe isn't a tap on what lay under the finger.
    onClickCapture(event) {
      if (!swallow.current) return;
      swallow.current = false;
      event.preventDefault();
      event.stopPropagation();
    },
  };
  /** Back as it lay, at once: behind the canvas, when something was drawn. */
  const settle = useCallback(() => {
    if (!now.current?.done) return;
    clear(now.current);
    now.current = null;
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  /** Nothing was drawn on the fresh page: it turns back by itself. */
  const undo = useCallback(() => {
    const turned = now.current;
    if (!turned?.done) return;
    if (prefersLessMotion()) return settle();
    turned.done = false;
    finish(turned, 0, { ms: 480, ease: SOFT });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return { hold, turn, settle, undo };
}
