// How things move in every game, so all of them move by one hand: real springs, a wind-up before a jump, a squash where
// something lands, one little late settle. Only `translate`, `rotate`, `scale` and `opacity` are touched, never `transform`,
// so a piece keeps the place its own CSS gave it. Everything runs on the browser's own animation thread and can be cut into:
// the next movement begins from where the piece is right now.
import { prefersLessMotion } from "../../../../shared/effects.js";

/** Reduce Motion, or the app's own switch: things are simply there. */
export const stillness = () => prefersLessMotion() || document.documentElement.dataset.littleMotion === "off";

/** Springs by name: [stiffness, damping] for a mass of 1. `snap` a key, `set` a piece on its place, `soft` a card, `lively` a prize. */
export const SPRINGS = { snap: [900, 46], set: [520, 27], soft: [240, 26], lively: [380, 15], heavy: [300, 19] };

const FRAME = 1000 / 60;
const kept = new Map();
/** The way of a spring from 0 to 1 as one number a frame, until nobody sees it move any more. `v`: its speed at the start (1/s). */
export function way(name = "set", v = 0) {
  const key = `${name}|${v.toFixed(1)}`;
  if (kept.has(key)) return kept.get(key);
  const [k, c] = Array.isArray(name) ? name : SPRINGS[name];
  const out = [0];
  let at = 0;
  let quiet = 0;
  for (let n = 0; n < 150 && quiet < 4; n++) {
    for (let i = 0; i < 4; i++) {
      v += ((1 - at) * k - v * c) * (FRAME / 4000);
      at += (v * FRAME) / 4000;
    }
    out.push(at);
    quiet = Math.abs(1 - at) < 0.002 && Math.abs(v) < 0.03 ? quiet + 1 : 0;
  }
  out[out.length - 1] = 1;
  if (kept.size < 60) kept.set(key, out);
  return out;
}

const NONE = { x: 0, y: 0, rotate: 0, sx: 1, sy: 1, opacity: 1 };
const full = (one = {}) => ({ ...NONE, ...(one.scale != null ? { sx: one.scale, sy: one.scale } : null), ...one });
const frame = (one, more) => ({
  translate: `${one.x.toFixed(2)}px ${one.y.toFixed(2)}px`,
  rotate: `${one.rotate.toFixed(2)}deg`,
  scale: `${one.sx.toFixed(4)} ${one.sy.toFixed(4)}`,
  ...(more ? { opacity: Math.max(0, Math.min(1, one.opacity)).toFixed(3) } : null),
});
const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, rotate: a.rotate + (b.rotate - a.rotate) * t, sx: a.sx + (b.sx - a.sx) * t, sy: a.sy + (b.sy - a.sy) * t, opacity: a.opacity + (b.opacity - a.opacity) * t });

/** Where a piece is at this moment, in the middle of whatever it's doing. */
export function now(node) {
  const css = getComputedStyle(node);
  const [x = 0, y = 0] = css.translate === "none" ? [] : css.translate.split(" ").map(parseFloat);
  const [sx = 1, sy = sx] = css.scale === "none" ? [] : css.scale.split(" ").map(parseFloat);
  return { x, y, rotate: css.rotate === "none" ? 0 : parseFloat(css.rotate), sx, sy, opacity: Number(css.opacity) };
}

const running = new WeakMap();
/** Stops what a piece is doing. It stays where its CSS puts it. */
export function stop(node) {
  running.get(node)?.cancel();
  running.delete(node);
}
/** Runs `frames` on `node` instead of whatever it was doing. Answers with a promise that's true once it's over, false when cut into. */
function run(node, frames, { ms = frames.length * FRAME, delay = 0, hold = false, easing = "linear" } = {}) {
  if (!node?.animate) return Promise.resolve(false);
  stop(node);
  const one = node.animate(frames, { duration: ms, delay, easing, fill: hold ? "both" : "backwards" });
  running.set(node, one);
  return one.finished.then(
    () => {
      if (running.get(node) === one && !hold) running.delete(node);
      return true;
    },
    () => false,
  );
}

/**
 * On a spring from `from` to `to` (both { x, y, rotate, scale | sx, sy, opacity }; left out: at rest). `from` null: from where it is
 * right now. `hold`: it stays there (a piece under a finger), until the next movement or `stop`.
 */
export function spring(node, from, to = {}, { kind = "set", delay = 0, v = 0, hold = false } = {}) {
  if (!node) return Promise.resolve(false);
  const b = full(to);
  if (stillness()) {
    stop(node);
    return hold ? run(node, [frame(b, true), frame(b, true)], { ms: 1, hold }) : Promise.resolve(true);
  }
  const a = from === null ? now(node) : full(from);
  const fades = a.opacity !== b.opacity;
  const steps = way(kind, v);
  // (What fades is there long before the spring has settled.)
  return run(node, steps.map((t, i) => frame({ ...between(a, b, t), opacity: a.opacity + (b.opacity - a.opacity) * Math.min(1, i / 7) }, fades)), { delay, hold });
}

/** Under the finger: a little nearer. `drop` puts it down again, from wherever it is by then. */
export const lift = (node, { scale = 1.08, y = -6, rotate = 0 } = {}) => spring(node, null, { scale, y, rotate }, { kind: "snap", hold: true });
export const drop = (node, { kind = "set" } = {}) => spring(node, null, {}, { kind });
/** A finger moves it: straight there, without a spring. */
export function hold(node, at) {
  const one = frame(full(at));
  stop(node);
  Object.assign(node.style, { translate: one.translate, rotate: one.rotate, scale: one.scale });
}
/** The finger has let go of it: its own CSS has it again, and it goes back on a spring from there. */
export function letGo(node, options) {
  const from = now(node);
  Object.assign(node.style, { translate: "", rotate: "", scale: "" });
  return spring(node, from, {}, options);
}

/** What gives way where something comes down: flat within two frames, then back on a spring that goes a touch too far, once. */
function gives(hard = 1) {
  const flat = { ...NONE, sx: 1 + 0.12 * hard, sy: 1 - 0.14 * hard };
  return [between(NONE, flat, 0.7), flat, ...way("lively").slice(1).map((t) => between(flat, NONE, t))];
}
/** Pressed flat for a moment, where something has come down on it or it has come down itself (`side`: against a wall beside it). */
export function squash(node, { hard = 1, delay = 0, side = false } = {}) {
  if (stillness()) return Promise.resolve(true);
  const all = gives(hard).map((one) => frame(side ? { ...one, sx: one.sy, sy: one.sx } : one));
  return run(node, delay ? [frame(NONE), ...all] : all, { delay }); // (while it waits it looks as ever)
}

/** Falls onto its place from `high` px above and gives way where it lands. `lean`: turned a little on the way. `hit` is called the moment it touches. */
export function land(node, { high = 34, lean = 0, hard = 1, delay = 0, hit } = {}) {
  if (stillness()) return hit?.(), Promise.resolve(true);
  const fall = Math.max(5, Math.round(Math.sqrt((2 * high) / 5200) * 60)); // (frames: as something light falls)
  const frames = [];
  for (let i = 0; i <= fall; i++) {
    const t = i / fall;
    frames.push(frame({ x: 0, y: -high * (1 - t * t), rotate: lean * (1 - t), sx: 1 - 0.05 * t * hard, sy: 1 + 0.06 * t * hard, opacity: Math.min(1, i / 3) }, true));
  }
  frames.push(...gives(hard).map((one) => frame(one, true)));
  if (hit) setTimeout(hit, delay + fall * FRAME);
  return run(node, frames, { delay });
}

/** Glad: ducks, hops, lands. */
export function hop(node, { high = 16, lean = 0, delay = 0 } = {}) {
  if (stillness()) return Promise.resolve(true);
  const frames = [];
  for (let i = 0; i <= 5; i++) frames.push(frame({ ...NONE, sx: 1 + 0.07 * Math.sin((i / 5) * 1.571), sy: 1 - 0.09 * Math.sin((i / 5) * 1.571) }));
  const up = Math.max(14, Math.round(Math.sqrt((8 * high) / 2600) * 60));
  for (let i = 1; i <= up; i++) {
    const t = i / up;
    const s = 0.06 * (1 - 4 * t * (1 - t));
    frames.push(frame({ ...NONE, y: -high * 4 * t * (1 - t), rotate: lean * Math.sin(Math.PI * t), sx: 1 - s, sy: 1 + s }));
  }
  const flat = { ...NONE, sx: 1.08, sy: 0.91 };
  frames.push(frame(flat));
  for (const t of way("lively").slice(1)) frames.push(frame(between(flat, NONE, t)));
  return run(node, frames, { delay });
}

/** Not that one: it shakes its head, softly, and is itself again. Never red, never loud. */
export function nope(node, { far = 7 } = {}) {
  if (stillness()) return Promise.resolve(true);
  return run(node, Array.from({ length: 27 }, (_, i) => frame({ ...NONE, x: Math.sin(i * 0.74) * far * Math.exp(-i / 8.5), rotate: Math.sin(i * 0.74) * far * 0.22 * Math.exp(-i / 8.5) })));
}

/** Something that hangs or stands on one point, pushed: it swings out to `far` degrees and comes to rest. Its CSS says where it hangs (`transform-origin`). `beat`: seconds for once there and back. */
export function swing(node, { far = 8, beat = 0.72, beats = 3, delay = 0 } = {}) {
  if (stillness()) return Promise.resolve(true);
  const n = Math.round((beat * beats * 1000) / FRAME);
  return run(node, Array.from({ length: n + 1 }, (_, i) => frame({ ...NONE, rotate: far * 1.28 * Math.sin((i / n) * beats * 6.283) * Math.exp((-3.6 * i) / n) * Math.min(1, (n - i) / 8) })), { delay });
}

/** Something that hangs gets a push: it swings out and comes to rest (`much`: degrees; its `transform-origin` is where it hangs). */
export function sway(node, much = 2.4, { beat = 640, beats = 3, delay = 0 } = {}) {
  if (stillness()) return Promise.resolve(true);
  const n = Math.round((beat * beats) / FRAME);
  return run(node, Array.from({ length: n + 1 }, (_, i) => frame({ ...NONE, rotate: much * Math.sin((i / n) * beats * 6.283) * Math.exp((-3.2 * i) / n) * (1 - i / n) })), { delay });
}

/** That's the one: a quick swell from the middle, once. */
export const swell = (node, { much = 0.12, delay = 0 } = {}) => (stillness() ? Promise.resolve(true) : run(node, [0, 0.5, 0.86, 1].map((t) => frame({ ...NONE, sx: 1 + much * t, sy: 1 + much * t })).concat(way("set").slice(1).map((t) => frame({ ...NONE, sx: 1 + much * (1 - t), sy: 1 + much * (1 - t) }))), { delay }));

/**
 * Pieces come onto the board one after the other. `from`: where each starts ({ x, y, rotate, scale }) or (i) => that. All of them
 * together never take longer than `most` ms, however many there are: nobody waits for a board.
 */
export function deal(nodes, { from = { y: 18, scale: 0.8, opacity: 0 }, step = 34, most = 420, kind = "set", delay = 0 } = {}) {
  const all = [...nodes].filter(Boolean);
  const gap = Math.min(step, most / Math.max(1, all.length));
  return Promise.all(all.map((node, i) => spring(node, { opacity: 0, ...(typeof from === "function" ? from(i, node) : from) }, {}, { kind, delay: delay + i * gap })));
}
/** And off it again, quicker than they came. They stay gone (`stop` brings them back). */
export function clear(nodes, { to = { y: 14, scale: 0.7, opacity: 0 }, step = 16, most = 180, ms = 170, delay = 0 } = {}) {
  const all = [...nodes].filter(Boolean);
  if (stillness()) return Promise.resolve(true);
  const gap = Math.min(step, most / Math.max(1, all.length));
  return Promise.all(all.map((node, i) => run(node, [frame(now(node), true), frame(full({ opacity: 0, ...(typeof to === "function" ? to(i, node) : to) }), true)], { ms, delay: delay + i * gap, hold: true, easing: "cubic-bezier(.5, 0, .75, 0)" })));
}

/**
 * From one place on the screen to another (points or boxes), in a bow. `arc`: how high it goes over the straight line, px. `lands`:
 * it comes down there and gives way (so hard); `hit` is called the moment it does.
 */
export function fly(node, a, b, { arc = 60, ms = 420, scale = [1, 1], spin = 0, delay = 0, lands = 0, hit, hold: stay = false } = {}) {
  if (stillness()) return hit?.(), Promise.resolve(true);
  const mid = (r) => (r.width != null ? [r.left + r.width / 2, r.top + r.height / 2] : [r.x, r.y]);
  const here = node.getBoundingClientRect();
  const [ax, ay] = mid(a), [bx, by] = mid(b), [hx, hy] = mid(here);
  const n = Math.max(8, Math.round(ms / FRAME));
  const frames = Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    // (Something that lands comes down with its speed; what's only carried over slows down before it's there.)
    const e = lands ? t * (0.82 + 0.18 * t) : t < 0.5 ? 2 * t * t * 0.9 + t * 0.1 : 1 - (2 * (1 - t) * (1 - t) * 0.9 + (1 - t) * 0.1);
    const s = scale[0] + (scale[1] - scale[0]) * e;
    return frame({ ...NONE, x: ax - hx + (bx - ax) * e, y: ay - hy + (by - ay) * e - arc * 4 * e * (1 - e), rotate: spin * e, sx: s, sy: s });
  });
  if (lands) frames.push(...gives(lands).map((one) => frame({ ...one, x: bx - hx, y: by - hy, sx: one.sx * scale[1], sy: one.sy * scale[1] })));
  if (hit) setTimeout(hit, delay + n * FRAME);
  return run(node, frames, { delay, hold: stay });
}
/** Before the layout changes: `const was = places(nodes)`; after it: `settle(was)`, and each goes over from where it stood. */
export const places = (nodes) => new Map([...nodes].filter(Boolean).map((node) => [node, node.getBoundingClientRect()]));
export function settle(was, { kind = "set", step = 0 } = {}) {
  let i = 0;
  return Promise.all([...was].map(([node, a]) => {
    if (!node.isConnected) return false;
    const b = node.getBoundingClientRect();
    if (Math.abs(a.left - b.left) + Math.abs(a.top - b.top) + Math.abs(a.width - b.width) < 1) return true;
    return spring(node, { x: a.left + a.width / 2 - b.left - b.width / 2, y: a.top + a.height / 2 - b.top - b.height / 2, sx: a.width / (b.width || 1), sy: a.height / (b.height || 1) }, {}, { kind, delay: i++ * step });
  }));
}

// ---------- a few small things that fly up ----------
const SHAPES = {
  heart: '<path d="M12 20.500S3 14.700 3 8.600A4.900 4.900 0 0 1 12 6.200a4.900 4.900 0 0 1 9 2.400c0 6.100-9 11.900-9 11.900Z"/>',
  star: '<path d="M12 2.600c1 0 2.300 4.700 3.200 5.400s5.700.8 6 1.800-3.700 3.700-4 4.800 1.200 5.700.4 6.300S12.900 18.200 12 18.200s-4.800 3.300-5.600 2.700.7-5.200.4-6.300-4.300-3.800-4-4.800 5.100-1.100 6-1.800S11 2.600 12 2.600Z"/>',
  petal: '<path d="M12 21.500C6.500 17.500 5 11.500 7.600 5.600 8.600 3.400 10.600 3 12 4.800c1.400-1.800 3.400-1.400 4.400.8C19 11.500 17.500 17.500 12 21.500Z"/>',
  spark: '<path d="M12 2c.9 6.400 3.200 9 9.500 10-6.300 1-8.600 3.600-9.500 10-.9-6.400-3.200-9-9.500-10C8.800 11 11.100 8.400 12 2Z"/>',
  dot: '<circle cx="12" cy="12" r="7"/>',
};
const COLOURS = { heart: ["#dc2f51", "#f08a9f"], star: ["#f5c451", "#f7d98a"], petal: ["#f5a3bb", "#fbd0db"], spark: ["#f5c451", "#fff1c4"], dot: ["#b79bea", "#f5a3bb"] };
/**
 * A handful of them out of (x, y), counted in `host` (it must be positioned). Six are plenty: it marks a moment, it isn't confetti.
 * `kinds`: which, `far`: how far they go, `up`: how much of it goes up.
 */
export function burst(host, x, y, { count = 6, kinds = ["heart"], far = 46, up = 0.35, size = 15, delay = 0 } = {}) {
  if (!host || stillness()) return;
  const turn = Math.random() * 6.283;
  for (let i = 0; i < Math.min(count, 14); i++) {
    const kind = kinds[i % kinds.length];
    const bit = document.createElement("i");
    const big = size * (0.72 + Math.random() * 0.5);
    bit.setAttribute("aria-hidden", "true");
    bit.style.cssText = `position:absolute;left:${x - big / 2}px;top:${y - big / 2}px;width:${big}px;height:${big}px;z-index:12;pointer-events:none`;
    bit.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="${COLOURS[kind][i % 2]}" stroke="#7a1f3a" stroke-opacity=".5" stroke-width="1.400">${SHAPES[kind]}</svg>`;
    host.append(bit);
    const a = turn + (i / count) * 6.283 + (Math.random() - 0.5) * 0.5;
    const d = far * (0.7 + Math.random() * 0.5);
    const [dx, dy, spin] = [Math.cos(a) * d, Math.sin(a) * d - far * up, (Math.random() - 0.5) * 160];
    const n = 34;
    const frames = Array.from({ length: n + 1 }, (_, k) => {
      const t = k / n;
      const out = 1 - (1 - t) ** 3; // (thrown: fast, then it hangs, then it falls)
      const s = t < 0.14 ? 0.3 + (t / 0.14) * 0.8 : 1.1 - Math.max(0, t - 0.55) * 1.6;
      return { ...frame({ ...NONE, x: dx * out, y: dy * out + 30 * t * t, rotate: spin * out, sx: s, sy: s }), opacity: t > 0.7 ? 1 - (t - 0.7) / 0.3 : 1 };
    });
    bit.animate(frames, { duration: 560 + Math.random() * 160, delay, fill: "both" }).finished.finally(() => bit.remove());
  }
}
/** A short word that comes out of the thing it's about ("+3", "sweet"), and goes up. */
export function word(host, x, y, text, { delay = 0, size = 24 } = {}) {
  if (!host || stillness()) return;
  const tag = document.createElement("b");
  tag.className = "solo-word";
  tag.setAttribute("aria-hidden", "true");
  tag.textContent = text;
  tag.style.cssText = `left:${x}px;top:${y}px;font-size:${size}px`;
  host.append(tag);
  const rise = way("lively").slice(0, 26).map((t, i) => ({ translate: `-50% calc(-50% - ${(Math.min(1, i / 18) * 20).toFixed(1)}px)`, scale: String(0.4 + 0.6 * t), opacity: Math.min(1, i / 3) }));
  for (let i = 1; i <= 16; i++) rise.push({ translate: `-50% calc(-50% - ${(20 + i * 0.8).toFixed(1)}px)`, scale: "1", opacity: i > 6 ? 1 - (i - 6) / 10 : 1 });
  tag.animate(rise, { duration: rise.length * FRAME, delay, fill: "both" }).finished.finally(() => tag.remove());
}
