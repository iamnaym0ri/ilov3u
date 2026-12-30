// What everything drawn of a cat shares: the line, its colours, a few strokes. Outside a thick dark line round the whole animal,
// inside thin ones in the colour of its coat: `edge` first, for everything that belongs together, then the fillings, which cover
// what of it lies inside, then `inner` where one part lies over another.
import { clamp, mix } from "../bones.js";

export const INK = "#46152a";
/** `k`: small on the screen its lines are a touch finer (drawPet's `fine`); `ink`: the line round this one, its coat's darkest colour. */
export const pen = { k: 1, ink: INK };
export const OUT = 2;
export const IN = 1.2;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hex = (c) => `#${c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("")}`;
const dim = new Map();
/** Its coat when nobody looked after it: the same colour, greyer. */
export function dulled(color, by) {
  if (!by || color?.[0] !== "#" || color.length !== 7) return color; // (some have no socks: null)
  const key = color + by;
  if (!dim.has(key)) {
    const c = rgb(color);
    const grey = c[0] * 0.35 + c[1] * 0.5 + c[2] * 0.15;
    dim.set(key, hex(c.map((v, i) => mix(v, grey * 0.94 + [6, 3, 4][i], by))));
  }
  return dim.get(key);
}

export const fill = (ctx, path, color) => {
  ctx.fillStyle = color;
  ctx.fill(path);
};
export const line = (ctx, path, color, width = IN) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = width * pen.k;
  ctx.stroke(path);
};
/** The thick line round it (what's inside is painted over). */
export const edge = (ctx, path) => line(ctx, path, pen.ink, OUT * 2);
/** The thin one where it lies over something else of the same cat; on the thick line it isn't seen. */
export const inner = (ctx, path, color, width = IN) => {
  ctx.globalCompositeOperation = "darken";
  line(ctx, path, color, width * 2);
  ctx.globalCompositeOperation = "source-over";
};
export const oval = (ctx, x, y, rx, ry, turn = 0) => {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), turn, 0, 6.2832);
};
export const dot = (ctx, x, y, rx, ry, color, turn = 0) => {
  oval(ctx, x, y, rx, ry, turn);
  ctx.fillStyle = color;
  ctx.fill();
};
const made = {};
/** A path that never changes, made once. */
export const still = (d) => (made[d] ??= new Path2D(d));
