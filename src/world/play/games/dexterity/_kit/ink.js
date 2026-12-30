// What finely drawn sprites are made with (svg strings for sprites.js): gradients, lines through points, fur, grain. Everything comes
// from a seed: the same drawing looks the same each time.
export const n = (v) => Math.round(v * 100) / 100;
export const TAU = Math.PI * 2;
export const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

const stop = ([at, colour, o]) => `<stop offset="${at}" stop-color="${colour}"${o == null ? "" : ` stop-opacity="${o}"`}/>`;
/** Colours along a line; `at` in parts of the shape, or in the drawing's own units with `user`. */
export const fall = (id, stops, [x1, y1, x2, y2] = [0.2, 0, 0.8, 1], user = false) =>
  `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"${user ? ' gradientUnits="userSpaceOnUse"' : ""}>${stops.map(stop).join("")}</linearGradient>`;
/** Colours round a light, above left unless said otherwise. */
export const round = (id, stops, [cx, cy, r] = [0.36, 0.28, 0.85], user = false) =>
  `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${user ? ' gradientUnits="userSpaceOnUse"' : ""}>${stops.map(stop).join("")}</radialGradient>`;
export const clip = (id, inside) => `<clipPath id="${id}">${inside}</clipPath>`;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return `#${p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, "0")).join("")}`; };

/** Points evenly spaced on a soft line through `points`: [x, y, tx, ty], `t` the way it's going. */
export function along(points, step = 2, closed = true) {
  const N = points.length, P = (i) => (closed ? points[(i + N) % N] : points[Math.max(0, Math.min(N - 1, i))]), fine = [];
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    for (let k = 0; k < 12; k++) {
      const t = k / 12, u = t * t, v = u * t;
      fine.push([0, 1].map((e) => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * u + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * v)));
    }
  }
  fine.push(closed ? fine[0] : points[N - 1]);
  const out = [];
  let left = 0;
  for (let i = 1; i < fine.length; i++) {
    const [x0, y0] = fine[i - 1], [x1, y1] = fine[i], l = Math.hypot(x1 - x0, y1 - y0) || 1e-6;
    for (; left < l; left += step) out.push([x0 + ((x1 - x0) * left) / l, y0 + ((y1 - y0) * left) / l, (x1 - x0) / l, (y1 - y0) / l]);
    left -= l;
  }
  return out;
}
/** A soft line through points, as a path. */
export function line(points, closed = false) {
  const N = points.length, P = (i) => (closed ? points[(i + N) % N] : points[Math.max(0, Math.min(N - 1, i))]);
  let d = `M${n(points[0][0])} ${n(points[0][1])}`;
  for (let i = 0; i < (closed ? N : N - 1); i++) {
    const [a, b, c, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) / 6)} ${n(b[1] + (c[1] - a[1]) / 6)} ${n(c[0] - (e[0] - b[0]) / 6)} ${n(c[1] - (e[1] - b[1]) / 6)} ${n(c[0])} ${n(c[1])}`;
  }
  return closed ? `${d}Z` : d;
}
/** A line that is thick in its middle and ends in points: a whisker, a crease, a blade of grass. */
export function blade([x0, y0], [cx, cy], [x1, y1], wide, from = 0.5) {
  const l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (-(y1 - y0) / l) * wide, ny = ((x1 - x0) / l) * wide;
  return `M${n(x0 + nx * from)} ${n(y0 + ny * from)}Q${n(cx + nx)} ${n(cy + ny)} ${n(x1)} ${n(y1)}Q${n(cx - nx)} ${n(cy - ny)} ${n(x0 - nx * from)} ${n(y0 - ny * from)}Z`;
}
/**
 * A closed shape whose edge is fur: `points` go round it clockwise, `flow(x, y)`: which way the hair lies there. Where the hair points
 * outwards it stands over the edge in small tufts (`long`: how far, a number or by place), where it points inwards the edge stays smooth.
 */
export function furry(points, flow, { seed = 5, long = 3, step = 2.2, stand = 0.45 } = {}) {
  const r = dice(seed), edge = along(points, step);
  let d = `M${n(edge[0][0])} ${n(edge[0][1])}`;
  for (let i = 0; i < edge.length; i++) {
    const [x, y, tx, ty] = edge[i], [ex, ey] = edge[(i + 1) % edge.length], a = flow(x, y), out = [ty, -tx];
    let vx = Math.cos(a) * (1 - stand) + out[0] * stand, vy = Math.sin(a) * (1 - stand) + out[1] * stand;
    const l = Math.hypot(vx, vy) || 1, free = Math.max(0, (Math.cos(a) * out[0] + Math.sin(a) * out[1] + 0.35) / 1.35), k = (typeof long === "function" ? long(x, y) : long) * free * (0.35 + r() * 0.9);
    (vx /= l), (vy /= l);
    if (k < 0.5) d += `L${n(ex)} ${n(ey)}`;
    else {
      const px = (x + ex) / 2 + vx * k, py = (y + ey) / 2 + vy * k;
      d += `Q${n(x + vx * k * 0.6 + out[0] * 0.3)} ${n(y + vy * k * 0.6 + out[1] * 0.3)} ${n(px)} ${n(py)}Q${n(ex + vx * k * 0.35)} ${n(ey + vy * k * 0.35)} ${n(ex)} ${n(ey)}`;
    }
  }
  return `${d}Z`;
}
/** Single hairs as one path: `where(r)` answers a place (or null), `flow` its way, `long` [least, most]. */
export function hairs(count, where, flow, { seed = 9, long = [2.5, 5], bend = 0.25 } = {}) {
  const r = dice(seed);
  let d = "";
  for (let i = 0; i < count; i++) {
    const at = where(r);
    if (!at) continue;
    const [x, y] = at, a = flow(x, y) + (r() - 0.5) * 0.35, l = long[0] + r() * (long[1] - long[0]), b = (r() - 0.5) * 2 * bend;
    d += `M${n(x)} ${n(y)}q${n(Math.cos(a + b) * l * 0.5)} ${n(Math.sin(a + b) * l * 0.5)} ${n(Math.cos(a) * l)} ${n(Math.sin(a) * l)}`;
  }
  return d;
}
/** Four thin points of light. */
export const glint = (x, y, r = 5, o = 1) =>
  `<path d="M${n(x)} ${n(y - r)}Q${n(x + r * 0.1)} ${n(y - r * 0.1)} ${n(x + r)} ${n(y)}Q${n(x + r * 0.1)} ${n(y + r * 0.1)} ${n(x)} ${n(y + r)}Q${n(x - r * 0.1)} ${n(y + r * 0.1)} ${n(x - r)} ${n(y)}Q${n(x - r * 0.1)} ${n(y - r * 0.1)} ${n(x)} ${n(y - r)}Z" fill="#fff" opacity="${o}"/>`;
