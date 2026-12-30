// Flowers in the paper are never quite stiff: put one in and the ones beside it make way and come back, carry one and it hangs, a
// breath of air goes through all of them. Each has a small spring of its own; a stem always ends where its head is.
import { useCallback, useEffect, useMemo, useRef } from "react";
import { stillness } from "../../_solo/motion.js";
import { flowerById, footOf } from "./flowers.jsx";
import { headTransform, lookOf, seat, stemPath } from "./logic.js";

const PARTS = ["x", "y", "t", "s"];
const HARD = { x: [250, 17], y: [250, 17], t: [150, 9], s: [420, 22] }; // [how strong, how damped]
const still = () => ({ x: 0, y: 0, t: 0, s: 0, vx: 0, vy: 0, vt: 0, vs: 0, aim: 0, wait: 0, hit: null, gone: false });

/** `items`: what's in the paper now; `held.current`: the one under a finger as it is this moment (or null); `after(item)`: a drawn one. */
export function useSway(items, held, after) {
  const nodes = useRef(new Map());
  const all = useRef(new Map());
  const list = useRef(items);
  list.current = items;
  const frame = useRef(0);
  const last = useRef(0);
  const says = useRef(after);
  says.current = after;

  const register = useCallback((id, part, el) => {
    if (el) {
      nodes.current.set(`${id}:${part}`, el);
      if (part !== "head" && all.current.get(id)?.gone) el.style.opacity = "0"; // (its head is still in the air)
    }
    else nodes.current.delete(`${id}:${part}`);
  }, []);
  const one = (id) => all.current.get(id) ?? all.current.set(id, still()).get(id);
  const draw = useCallback((item, off = null) => {
    const flower = flowerById(item.kind);
    const [head, stem, leaf] = ["head", "stem", "leaf"].map((part) => nodes.current.get(`${item.id}:${part}`));
    if (!flower || !head) return;
    item = seat(item);
    const now = off ? { ...item, x: item.x + off.x, y: item.y + off.y, t: (item.t ?? 0) + off.t, s: (item.s ?? 1) * (1 + off.s) } : item;
    const place = headTransform(now);
    head.setAttribute("transform", place);
    leaf?.setAttribute("transform", place);
    if (stem) for (const path of stem.children) path.setAttribute("d", stemPath(now, footOf(flower, lookOf(item.id))));
    const hide = off?.gone ? "0" : "";
    if (head.style.opacity !== hide) head.style.opacity = hide;
    for (const part of [stem, leaf]) if (part && part.style.opacity !== hide) part.style.opacity = hide;
  }, []);

  const tick = useCallback((time) => {
    const went = last.current ? time - last.current : 16;
    const dt = Math.min(0.026, went / 1000);
    last.current = time;
    let busy = false;
    for (const item of list.current) {
      const off = all.current.get(item.id);
      if (!off) continue;
      const now = held.current?.id === item.id ? held.current : item;
      if (off.wait === Infinity) continue;
      if (off.wait > 0) {
        off.wait -= went;
        busy = true;
        if (off.wait > 0) continue;
        off.gone = false;
      }
      for (let step = 0; step < 2; step++)
        for (const part of PARTS) {
          const [k, c] = HARD[part];
          const goal = part === "s" ? off.aim : 0;
          off[`v${part}`] += ((goal - off[part]) * k - off[`v${part}`] * c) * (dt / 2);
          off[part] += off[`v${part}`] * (dt / 2);
        }
      if (off.hit && off.y > -3) {
        const say = off.hit;
        off.hit = null;
        say();
      }
      const calm = PARTS.every((part) => Math.abs(off[part] - (part === "s" ? off.aim : 0)) < (part === "s" ? 0.003 : 0.12) && Math.abs(off[`v${part}`]) < (part === "s" ? 0.03 : 1.2));
      if (calm && held.current?.id !== item.id) {
        all.current.delete(item.id);
        draw(now);
      } else {
        busy = true;
        draw(now, off);
      }
      says.current?.(now, calm ? null : off);
    }
    frame.current = busy ? requestAnimationFrame(tick) : 0;
    if (!busy) last.current = 0;
  }, [draw, held]);
  const wake = useCallback(() => {
    if (!frame.current && !stillness()) frame.current = requestAnimationFrame(tick);
  }, [tick]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  return useMemo(() => ({
    register,
    draw,
    at: (id) => all.current.get(id) ?? null,
    /** A push: { x, y, t, s } as speeds, { from: {…} } where it starts, `wait` ms (unseen meanwhile), `hit` once it's down. */
    push(id, { from = null, x = 0, y = 0, t = 0, s = 0, wait = 0, hit = null } = {}) {
      if (stillness()) return void hit?.();
      const off = one(id);
      if (from) Object.assign(off, from);
      off.vx += x;
      off.vy += y;
      off.vt += t;
      off.vs += s;
      Object.assign(off, { wait, gone: wait > 0 });
      if (hit) off.hit = hit;
      const item = list.current.find((each) => each.id === id);
      if (item) draw(item, off);
      wake();
    },
    /** Not to be seen until it's pushed: it's still in the air. */
    hide(id) {
      Object.assign(one(id), { wait: Infinity, gone: true });
      const item = list.current.find((each) => each.id === id);
      if (item) draw(item, one(id));
    },
    /** The ones near (x, y) make way for `id`: as far as they're near, never more than nine of them. */
    makeWay(x, y, id = null, hard = 1, far = 64) {
      if (stillness()) return;
      list.current
        .map((item) => [item, Math.hypot(item.x - x, item.y - y) || 1])
        .filter(([item, d]) => item.id !== id && d < far)
        .sort((a, b) => a[1] - b[1])
        .slice(0, 9)
        .forEach(([item, d]) => {
          const off = one(item.id);
          const much = (1 - d / far) * hard;
          off.vx += ((item.x - x) / d) * 150 * much;
          off.vy += ((item.y - y) / d) * 90 * much + 30 * much;
          off.vt += ((item.x - x) / d) * 260 * much;
        });
      wake();
    },
    /** Under a finger: a little nearer. */
    grow(id, aim) {
      one(id).aim = aim;
      wake();
    },
    /** All of them, a little: the air, or the ribbon pulled tight. `way(item)`: the push for each. */
    all(way) {
      if (stillness()) return;
      for (const item of list.current) {
        const push = way(item);
        const off = one(item.id);
        off.vx += push.x ?? 0;
        off.vy += push.y ?? 0;
        off.vt += push.t ?? 0;
        off.vs += push.s ?? 0;
      }
      wake();
    },
    forget: () => all.current.clear(),
  }), [register, draw, wake]);
}
