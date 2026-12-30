// The small moving parts every game uses: what happens one after the other (`useShow`), a finger that drags (`useDrag`), a number
// that rolls (`Roll`), something that makes way for the next (`Swap`).
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { stillness, way } from "./motion.js";

/**
 * What a game shows after a move, step by step: `show(async (rest) => { land(a); await rest(180); burst(…); })`. A new show ends the
 * one before it (its next `rest` never comes back), and so does leaving the game. A finger never waits for a show: change the game's
 * state first, show it afterwards.
 */
export function useShow() {
  const round = useRef(0);
  useEffect(() => () => void (round.current = -1), []);
  return useCallback((script) => {
    if (round.current < 0) round.current = 0; // (React's double start while developing)
    const mine = ++round.current;
    const rest = (ms) => new Promise((go) => setTimeout(() => mine === round.current && go(), stillness() ? Math.min(ms, 60) : ms));
    return script(rest);
  }, []);
}

/**
 * A finger that takes something: spread the result on it. Nothing happens until it has moved `slack` px (so a tap stays a tap), then
 * every frame `move({ x, y, dx, dy, vx, vy, event })` once, and `end` with the speed it let go with (px a second). `start` may answer
 * false: not this one. A second finger, a call or a notification ends it with `cancelled`.
 */
export function useDrag({ start, move, end, tap, slack = 5 }) {
  const now = useRef(null);
  const says = useRef({});
  says.current = { start, move, end, tap };
  const over = useCallback((event, cancelled) => {
    const one = now.current;
    if (!one || event.pointerId !== one.id) return;
    now.current = null;
    cancelAnimationFrame(one.frame);
    if (!one.on) return void (!cancelled && says.current.tap?.({ x: one.x, y: one.y, event }));
    const [first, last] = [one.path[0], one.path.at(-1)];
    const ms = Math.max(16, last[2] - first[2]);
    const fresh = event.timeStamp - last[2] < 60; // (held still before it let go: no speed)
    says.current.end?.({ x: one.x, y: one.y, dx: one.x - one.x0, dy: one.y - one.y0, vx: fresh ? ((last[0] - first[0]) / ms) * 1000 : 0, vy: fresh ? ((last[1] - first[1]) / ms) * 1000 : 0, cancelled, event });
  }, []);
  useEffect(() => () => cancelAnimationFrame(now.current?.frame), []);
  return useMemo(() => ({
    onPointerDown(event) {
      if (!event.isPrimary || (event.button ?? 0) > 0) return;
      const [x, y] = [event.clientX, event.clientY];
      now.current = { id: event.pointerId, x0: x, y0: y, x, y, on: false, path: [[x, y, event.timeStamp]], frame: 0 };
      event.currentTarget.setPointerCapture?.(event.pointerId);
    },
    onPointerMove(event) {
      const one = now.current;
      if (!one || event.pointerId !== one.id) return;
      [one.x, one.y] = [event.clientX, event.clientY];
      one.path = [...one.path.filter(([, , at]) => event.timeStamp - at < 90), [one.x, one.y, event.timeStamp]];
      if (!one.on) {
        if (Math.hypot(one.x - one.x0, one.y - one.y0) < slack) return;
        if (says.current.start?.({ x: one.x0, y: one.y0, event }) === false) return void (now.current = null);
        one.on = true;
      }
      one.frame ||= requestAnimationFrame(() => {
        one.frame = 0;
        if (now.current === one) says.current.move?.({ x: one.x, y: one.y, dx: one.x - one.x0, dy: one.y - one.y0, event });
      });
    },
    onPointerUp: (event) => over(event, false),
    onPointerCancel: (event) => over(event, true),
  }), [over, slack]);
}

/** A number that rolls to its new value instead of jumping there: each step up lifts it a little. */
export function Roll({ value, className = "", format = String }) {
  const node = useRef(null);
  const at = useRef(value);
  useLayoutEffect(() => {
    const from = at.current;
    if (from === value || !node.current) return undefined;
    at.current = value;
    if (stillness() || typeof value !== "number" || typeof from !== "number") return void (node.current.textContent = format(value));
    const start = performance.now();
    const long = Math.min(620, 140 + Math.abs(value - from) * 26);
    let frame = 0;
    const step = (time) => {
      const t = Math.max(0, Math.min(1, (time - start) / long));
      if (node.current) node.current.textContent = format(Math.round(from + (value - from) * (1 - (1 - t) ** 3)));
      if (t < 1) frame = requestAnimationFrame(step);
    };
    node.current.textContent = format(from);
    frame = requestAnimationFrame(step);
    if (value > from) node.current.animate(way("lively").map((t) => ({ translate: `0 ${(-7 * (1 - t)).toFixed(2)}px`, scale: String(1 + 0.16 * (1 - t)) })), { duration: way("lively").length * 16.7 });
    return () => {
      cancelAnimationFrame(frame);
      if (node.current) node.current.textContent = format(at.current);
    };
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <span ref={node} className={`solo-roll ${className}`.trim()}>
      {format(at.current)}
    </span>
  );
}

/**
 * Something that makes way for the next (a board for the next level, a page, a card): a new `at` lets the old one leave to one side
 * while the new one comes from the other. `way`: "on" to the left, "back" to the right, "up", "fade". Both lie on top of each other
 * for a quarter of a second; the old one hears no finger.
 */
export function Swap({ at, way: to = "on", className = "", children }) {
  const [shown, setShown] = useState([{ at, children, key: 0 }]);
  const seen = useRef(children); // (what stood there a moment ago leaves, not what it began with)
  const last = shown.at(-1);
  if (last.at !== at) setShown([{ ...last, children: seen.current, gone: true, came: false }, { at, children, key: last.key + 1, came: true }]);
  useLayoutEffect(() => void (seen.current = children));
  const top = last.at === at ? last : null;
  useEffect(() => {
    if (shown.length < 2) return undefined;
    const timer = setTimeout(() => setShown((all) => all.slice(-1)), stillness() ? 0 : 300);
    return () => clearTimeout(timer);
  }, [shown]);
  return (
    <div className={`solo-swap ${className}`.trim()} data-way={to}>
      {shown.map((one) => (
        <div key={one.key} className="solo-swap__one" data-gone={one.gone || undefined} data-came={(one.came && shown.length > 1) || undefined} inert={one.gone || undefined}>
          {one === top ? children : one.children}
        </div>
      ))}
    </div>
  );
}
