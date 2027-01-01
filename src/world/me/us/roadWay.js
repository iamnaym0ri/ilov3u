// The lines of the whole road (round 5; round 6: hills of many heights, and points along the way for what stands beside it
// and runs along it). Everything lies in a box 390 wide, one hill for every place. Pure: no React.
const r = (n) => Math.round(n * 10) / 10;
export const WIDE = 390;

/** The top of a hill: a soft wave, each with its own swing; the higher ones lean to one side. */
export const crestOf = (i) => {
  const [a, b, lean] = [4.2 + ((i * 5) % 4) * 1.3, 1.2 + ((i * 3) % 3) * 0.7, (((i * 7) % 5) - 2) * 1.7];
  return (x) => Math.sin(x / (58 + ((i * 11) % 4) * 9) + i * 2.1) * a + Math.sin(x / 27 + i * 1.3) * b + (x / WIDE - 0.5) * lean;
};
export const hill = (i, foot) => {
  const y = crestOf(i);
  let d = `M-2 ${r(y(-2))}`;
  for (let x = 28; x <= WIDE + 30; x += 30) d += `Q${x - 15} ${r(2 * y(x - 15) - (y(x - 30) + y(x)) / 2)} ${x} ${r(y(x))}`;
  return foot == null ? d : `${d}V${foot}H-2Z`;
};

// How tall a place's hill is: the days that count have room around them, between them the country is plain.
const TALL = { year: 304, half: 222, hundred: 212, valentine: 212, sweetheart: 206, birthday: 212, newyear: 210, halloween: 208, christmas: 212, own: 172, victory: 156 };
/** How large a place itself is drawn: { w, h, foot }, `foot`: so far under the line it stands on. (`given`: landmarkSize of landmarks.jsx.) */
export const sizeOf = (row, given = null) => {
  if (given) return { foot: given.w * 0.08, h: given.w * 0.92, ...given };
  const w = row.big ? (row.mood === "year" ? 124 : row.mood === "own" ? 100 : 112) : 66;
  return { w, h: w * 0.92, foot: w * 0.08 };
};
/** `ford`: a stream runs along its top, `brook`: along its foot (roadRows.js). */
export const tallOf = ({ nth, fold, big, mood, size, ford, brook }) => {
  if (fold) return 176;
  const own = TALL[mood] ?? (big ? 160 : 116);
  const [w, high] = [size?.w ?? 0, size?.h ?? 0];
  // (The road comes over the hill above what stands there, never behind it: the larger the place, the more hill over it.)
  return Math.max(own, high + (big ? 84 : 58), w > 118 ? high + w * 0.72 : 0) + ((nth * 3) % 4) * (TALL[mood] ? 4 : 6) + (ford ? 40 : 0) + (brook ? 58 : 0);
};
/** Where the road is on a hill, from one side to the other, never quite the same bend twice. */
export const sideOf = ({ nth, kept, size }) => {
  const out = kept?.length ? 2 : (size?.w ?? 0) > 104 ? 14 + (nth % 2) * 3 : ((nth * 5) % 4) * 5; // (a photo needs its room)
  return nth % 2 ? 276 + out : 114 - out;
};
/** From the middle of the road to the middle of the place beside it, and to the first of its words. */
export const besideOf = (row) => (row.fold ? 0 : 17 + row.size.w / 2);
export const wordsFrom = (row) => (row.fold ? 126 : 19 + row.size.w);
const LONG = 52;
/** (Off the long bridge it goes straight down first.) */
export const lowOf = (row) => (row?.fold ? LONG : 0);

/** From one place to the next. Two on the same side: the road still swings out between them. */
function bend(x0, y0, x1, y1) {
  if (Math.abs(x1 - x0) > 60) {
    const a = (y1 - y0) * 0.56;
    return [[x0, y0, x0, y0 + a, x1, y1 - a, x1, y1]];
  }
  // (Soon back again: what stands beside the road at `y1` is on the side it swings out to.)
  const mid = (x0 + x1) / 2;
  const [mx, my] = [mid + (mid > WIDE / 2 ? -44 : 44), y0 + (y1 - y0) * 0.36];
  const [a, b] = [(my - y0) * 0.52, (y1 - my) * 0.5];
  return [[x0, y0, x0, y0 + a, mx, my - a, mx, my], [mx, my, mx, my + b, x1, y1 - b, x1, y1]];
}
const curve = ([, , ...rest]) => `C${rest.map(r).join(" ")}`;
/**
 * The road by one place, all the way from the place above it to the one below: each hill draws the whole of both bends and
 * shows only what lies on it, so the road goes on over the edge without a seam. `before`, `after`: { x, h, low, high } of
 * those two; `low`: so far it goes straight down after a place (off a long bridge), `high`: so far before it (past
 * something tall).
 */
export function wayOf(x, h, low, before, after, high = 0) {
  const [y, up, down] = [h / 2, -before.h / 2, h + after.h / 2 - (after.high ?? 0)];
  return `M${before.x} ${r(up)}v${before.low}${bend(before.x, up + before.low, x, y - high).map(curve).join("")}v${r(high + low)}${bend(x, y + low, after.x, down).map(curve).join("")}`;
}
/** The very same way as points, every `step` or so: [x, y, and which way is left of it], from its top (`from`) to its foot. */
export function pointsOf(x, h, low, before, after, step = 9, from = -14, high = 0) {
  const [y, up, down] = [h / 2, -before.h / 2, h + after.h / 2 - (after.high ?? 0)];
  const straight = (x0, y0, y1) => (y1 > y0 ? [[x0, y0, x0, y0, x0, y1, x0, y1]] : []);
  const all = [];
  for (const [x0, y0, x1, y1, x2, y2, x3, y3] of [...straight(before.x, up, up + before.low), ...bend(before.x, up + before.low, x, y - high), ...straight(x, y - high, y + low), ...bend(x, y + low, after.x, down)]) {
    const n = Math.max(4, Math.round(Math.hypot(x3 - x0, y3 - y0) / step));
    for (let i = 0; i < n; i += 1) {
      const [t, s] = [i / n, 1 - i / n];
      const [a, b, c, d] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
      const [dx, dy] = [3 * s * s * (x1 - x0) + 6 * s * t * (x2 - x1) + 3 * t * t * (x3 - x2), 3 * s * s * (y1 - y0) + 6 * s * t * (y2 - y1) + 3 * t * t * (y3 - y2)];
      const l = Math.hypot(dx, dy) || 1;
      all.push([a * x0 + b * x1 + c * x2 + d * x3, a * y0 + b * y1 + c * y2 + d * y3, dy / l, -dx / l]);
    }
  }
  return all.filter((p) => p[1] >= from && p[1] <= h + 8);
}
/** Spots beside the road, `apart` from each other and `off` from its middle: [x, y] (`off` < 0: the other side). */
export function edgeOf(points, off, apart, from = 0) {
  const spots = [];
  let gone = -from;
  let was = null;
  for (const [x, y, nx, ny] of points) {
    const [ex, ey] = [x + nx * off, y + ny * off];
    if (was) gone += Math.hypot(ex - was[0], ey - was[1]);
    was = [ex, ey];
    if (gone < apart && spots.length) continue;
    if (gone < 0) continue;
    spots.push([r(ex), r(ey)]);
    gone = 0;
  }
  return spots;
}
/** Where the road comes over the edge, at `y`. */
export const crossing = (points, y) => (points.reduce((best, p) => (Math.abs(p[1] - y) < Math.abs(best[1] - y) ? p : best), points[0] ?? [WIDE / 2, 0]))[0];
/** The place above or below, from "x h low high" (a word, so nothing is drawn again for it). */
export const placeIn = (words) => (([x, h, low, high]) => ({ x, h, low, high }))(words.split(" ").map(Number));
