// Where the floating button rests, and how it gets there (Float.jsx): it can be thrown anywhere, glides to the nearest side and stays
// clear of the bars and, where it can, of the pet. Pure: scripts/test-float.mjs. Everything in points of the screen, `x` `y` its
// top left corner; `spot` is what this phone keeps: { side: "left" | "right", at: 0 to 1, how far down }.

export const SIZE = 64; // what a finger meets; what's seen of it is a little smaller
const SIDE = 7; // from the edge of the screen …
const TOP = 6; // … from the top bar …
const FOOT = 10; // … and from the bar below
export const FIRST = Object.freeze({ side: "right", at: 0.74 });

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
/** Where it may be on a screen `width` wide, between `top` and `bottom`: { x0, x1, y0, y1 }. */
export const fieldOf = ({ width, top, bottom }) => ({ x0: SIDE, x1: width - SIZE - SIDE, y0: top + TOP, y1: Math.max(top + TOP, bottom - SIZE - FOOT) });
export const placeOf = (spot, field) => ({ x: spot?.side === "left" ? field.x0 : field.x1, y: field.y0 + clamp(Number.isFinite(spot?.at) ? spot.at : FIRST.at, 0, 1) * (field.y1 - field.y0) });
export const spotAt = ({ x, y }, field) => ({ side: x <= (field.x0 + field.x1) / 2 ? "left" : "right", at: field.y1 > field.y0 ? Math.round(clamp((y - field.y0) / (field.y1 - field.y0), 0, 1) * 1000) / 1000 : 0 });

/** How far it would still go by itself (`v`: points a ms). */
const REACH = 190;
/** Let go at `x`, `y` with `vx`, `vy`: where it comes to rest. A throw counts more than the place. */
export function landing({ x, y, vx = 0, vy = 0 }, field) {
  const to = { x: x + vx * REACH, y: y + vy * REACH };
  const middle = (field.x0 + field.x1) / 2;
  return { x: to.x <= middle ? field.x0 : field.x1, y: clamp(to.y, field.y0, field.y1) };
}
/** Does the throw go through the round of `r` at `at` (the x it's thrown onto)? All points are middles. */
export function hits({ x, y, vx = 0, vy = 0 }, at, r) {
  const [dx, dy] = [vx * REACH, vy * REACH];
  const long = dx * dx + dy * dy;
  const t = long ? clamp(((at.x - x) * dx + (at.y - y) * dy) / long, 0, 1) : 0;
  return Math.hypot(x + dx * t - at.x, y + dy * t - at.y) < r;
}

/**
 * Up or down from `y` until it covers none of `boxes` ([left, top, right, bottom]), as little as it can, and never out of its field.
 * No room at all: it stays where it was.
 */
export function clearOf({ x, y }, boxes, field, gap = 6) {
  const meets = (at) => boxes.find(([l, t, r, b]) => l < x + SIZE && r > x && t - gap < at + SIZE && b + gap > at);
  if (!meets(y)) return { x, y };
  const tries = boxes.flatMap(([, t, , b]) => [t - gap - SIZE, b + gap]).filter((at) => at >= field.y0 && at <= field.y1 && !meets(at));
  return tries.length ? { x, y: tries.sort((a, b) => Math.abs(a - y) - Math.abs(b - y))[0] } : { x, y };
}

/**
 * A spring from `from` to `to` that sets off with `v` (points a ms), as a list of places one frame apart. `tight`: how strongly it
 * pulls (1 a second), `calm`: 1 it just doesn't swing past.
 */
export function springing(from, to, v = 0, { tight = 15, calm = 0.78, most = 900 } = {}) {
  const out = [];
  const step = 1000 / 60;
  let [at, fast] = [from - to, v * 1000];
  for (let t = 0; t <= most; t += step) {
    out.push(at + to);
    if (t > 120 && Math.abs(at) < 0.3 && Math.abs(fast) < 12) break;
    for (let i = 0; i < 4; i += 1) {
      const dt = step / 4000;
      fast += (-tight * tight * at - 2 * calm * tight * fast) * dt;
      at += fast * dt;
    }
  }
  out.push(to);
  return out;
}
