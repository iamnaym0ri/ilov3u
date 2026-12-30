// What cloth is made of here, without a single element: the tones of a colour in light and in shadow, smooth lines, lines that
// swell and taper, and `drape`: a piece of cloth that hangs, with folds that lie over each other. sew.jsx draws with it.

// ---------------------------------------------------------------- tones
const toLin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toHex = (v) => Math.round(Math.min(1, Math.max(0, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)) * 255).toString(16).padStart(2, "0");
/** Lightness, strength and hue as an eye sees them (OKLCH). */
export function lch(hex) {
  const n = parseInt(hex.slice(1), 16), [r, g, b] = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255].map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
export function hex(L, C, h) {
  for (let c = Math.max(0, C); ; c -= 0.008) {
    const a = Math.max(0, c) * Math.cos((h * Math.PI) / 180), b = Math.max(0, c) * Math.sin((h * Math.PI) / 180);
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
    if (c <= 0 || rgb.every((v) => v > -0.002 && v < 1.002)) return `#${rgb.map(toHex).join("")}`;
  }
}
/** The way shadows turn: pink and red to raspberry, yellow to amber, green to teal, blue to indigo. */
const turned = (h, by) => {
  const goal = h >= 325 || h < 25 ? 6 : h < 112 ? 36 : h < 205 ? 192 : h < 285 ? 284 : 312;
  const way = ((goal - h + 540) % 360) - 180;
  return (h + Math.sign(way) * Math.min(by, Math.abs(way)) + 360) % 360;
};
const known = new Map();
const keep = (key, make) => known.get(key) ?? (known.set(key, make()), known.get(key));
/** A tone in shadow: t = 0 the colour itself, 1 the deepest fold. */
export const dusk = (c, t) =>
  keep(`d${c}${t}`, () => {
    const [L, C, h] = lch(c);
    if (L < 0.42) return hex(L * (1 - 0.5 * t), C * (1 - 0.1 * t), turned(h, 10 * t));
    if (L > 0.9 && C < 0.07 && h > 40 && h < 112) return hex(L - 0.27 * t, C + 0.055 * t, h + (32 - h) * Math.min(1, 0.45 + t * 0.55)); // (cream: peach in its folds)
    if (C < 0.03) return hex(L - 0.34 * t, C + 0.062 * Math.min(1, t * 1.25), L > 0.9 && C > 0.012 && h > 45 && h < 110 ? 28 : 318);
    return hex(L * (1 - 0.4 * t), C * (1 + 0.42 * t) + 0.012 * t, turned(h, 26 * t));
  });
/** A tone in the light: t = 1 almost the light itself. */
export const glow = (c, t) =>
  keep(`g${c}${t}`, () => {
    const [L, C, h] = lch(c);
    if (L < 0.42) return hex(L + 0.42 * t, C * (1 - 0.15 * t) + 0.024 * t, C < 0.05 ? 318 : h);
    return hex(L + (1 - L) * 0.86 * t, C * (1 - 0.72 * t), h);
  });
/** The thread of a colour: a deep tone of its own for lines. */
export const threadOf = (c) =>
  keep(`t${c}`, () => {
    const [L, C, h] = lch(c);
    if (L < 0.42) return hex(L * 0.42, C * 0.8, h);
    if (L > 0.9 && C < 0.07 && h > 40 && h < 112) return hex(0.53, 0.082, 32);
    if (C < 0.03) return hex(0.555, 0.062, C > 0.012 && h > 45 && h < 110 ? 22 : 335);
    return hex(0.3 + L * 0.19, Math.min(0.15, C * 1.05 + 0.035), turned(h, 24));
  });
export const isDark = (c) => lch(c)[0] < 0.42;
export const isPale = (c) => lch(c)[0] > 0.93;
export const blend = (a, b, t) =>
  keep(`b${a}${b}${t}`, () => {
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    return `#${[16, 8, 0].map((s) => Math.round(((x >> s) & 255) + (((y >> s) & 255) - ((x >> s) & 255)) * t).toString(16).padStart(2, "0")).join("")}`;
  });

// ---------------------------------------------------------------- lines
export const n2 = (v) => Math.round(v * 100) / 100;
export const p2 = (x, y) => `${n2(x)} ${n2(y)}`;
/** The same chance every time, on both phones. */
export const chance = (seed) => {
  let s = (Math.abs(Math.round(seed * 7919)) % 2147483646) + 1;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = (t) => { const x = clamp(t); return x * x * (3 - 2 * x); };
// Paths are written short: from point to point (relative), no zeros or spaces that aren't needed. A dress is thousands of numbers, and all
// of them have to be read once by the phone before it can paint.
const short = (v, k) => { const s = String(Math.round(v * k) / k); return s.startsWith("0.") ? s.slice(1) : s.startsWith("-0.") ? `-${s.slice(2)}` : s; };
const pack = (list) => { let out = "", dot = true; for (const s of list) { out += (out && s[0] !== "-" && !(s[0] === "." && dot) ? " " : "") + s; dot = s.includes("."); } return out; };
/** A path from absolute points: road([["M", p], ["Q", c, p], ["C", a, b, p], ["L", p], ["Z"]]), written short. fine: two places after the point. */
export function road(moves, fine = true) {
  const k = fine ? 100 : 10;
  let d = "", x = 0, y = 0;
  for (const [cmd, ...pts] of moves) {
    if (cmd === "Z") { d += "z"; continue; }
    if (cmd === "M") { [x, y] = pts[0].map((v) => Math.round(v * k) / k); d += `M${pack([short(x, k), short(y, k)])}`; continue; }
    const rel = pts.flatMap(([a, b]) => [short(a - x, k), short(b - y, k)]);
    d += cmd.toLowerCase() + pack(rel);
    x += Number(rel.at(-2)); y += Number(rel.at(-1));
  }
  return d;
}
/** A smooth line through points (Catmull-Rom as curves). */
export function through(points, first = true, closed = false) {
  const n = points.length, get = (i) => (closed ? points[(i + n) % n] : points[Math.min(n - 1, Math.max(0, i))]);
  let far = 0;
  for (let i = 1; i < n; i++) far += Math.abs(points[i][0] - points[i - 1][0]) + Math.abs(points[i][1] - points[i - 1][1]);
  const k = far / Math.max(1, n - 1) > 2.6 ? 10 : 100;
  let [x, y] = points[0].map((v) => Math.round(v * 100) / 100);
  const head = `${first ? "M" : "L"}${pack([short(x, 100), short(y, 100)])}`, out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = get(i - 1), b = get(i), c = get(i + 1), e = get(i + 2);
    const rel = [b[0] + (c[0] - a[0]) / 6 - x, b[1] + (c[1] - a[1]) / 6 - y, c[0] - (e[0] - b[0]) / 6 - x, c[1] - (e[1] - b[1]) / 6 - y, c[0] - x, c[1] - y].map((v) => short(v, k));
    out.push(...rel);
    x += Number(rel[4]); y += Number(rel[5]);
  }
  return `${head}${out.length ? `c${pack(out)}` : ""}${closed ? "Z" : ""}`;
}
/** The area between two lines that run the same way. */
export const between = (a, b) => `${through(a)}${through([...b].reverse(), false)}Z`;
/** Steps from a to b. */
export const steps = (n, a = 0, b = 1) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
/** Points of a bezier path "M… C… Q… L…" (absolute, or `through`'s own c), `per` of them for each piece. */
export function trace(d, per = 8) {
  const out = [];
  let at = [0, 0];
  for (const [, cmd, rest] of d.matchAll(/([MLQCHVc])([^MLQCHVZc]*)/g)) {
    const v = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (cmd === "M") { for (let i = 0; i < v.length; i += 2) out.push((at = [v[i], v[i + 1]])); continue; }
    const size = { L: 2, Q: 4, C: 6, c: 6, H: 1, V: 1 }[cmd];
    for (let i = 0; i < v.length; i += size) {
      const from = at, s = v.slice(i, i + size).map((q, j) => (cmd === "c" ? q + from[j % 2] : q));
      const end = cmd === "H" ? [s[0], from[1]] : cmd === "V" ? [from[0], s[0]] : [s[size - 2], s[size - 1]];
      const many = size < 4 ? Math.max(2, Math.round(per / 2)) : per;
      for (let k = 1; k <= many; k++) {
        const t = k / many, m = 1 - t;
        if (cmd === "Q") out.push([m * m * from[0] + 2 * m * t * s[0] + t * t * s[2], m * m * from[1] + 2 * m * t * s[1] + t * t * s[3]]);
        else if (size === 6) out.push([m ** 3 * from[0] + 3 * m * m * t * s[0] + 3 * m * t * t * s[2] + t ** 3 * s[4], m ** 3 * from[1] + 3 * m * m * t * s[1] + 3 * m * t * t * s[3] + t ** 3 * s[5]]);
        else out.push([lerp(from[0], end[0], t), lerp(from[1], end[1], t)]);
      }
      at = end;
    }
  }
  return out;
}
/** The same number of steps of the same length along a line. */
export function evenly(points, n) {
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const all = far.at(-1) || 1;
  let k = 0;
  return Array.from({ length: n + 1 }, (_, i) => {
    const want = (all * i) / n;
    while (k < far.length - 2 && far[k + 1] < want) k++;
    const t = clamp((want - far[k]) / (far[k + 1] - far[k] || 1));
    return [lerp(points[k][0], points[k + 1][0], t), lerp(points[k][1], points[k + 1][1], t)];
  });
}
export const lengthOf = (points) => points.reduce((sum, p, i) => (i ? sum + Math.hypot(p[0] - points[i - 1][0], p[1] - points[i - 1][1]) : 0), 0);
/** The way a line runs at each of its points. */
export const headings = (points) =>
  points.map((_, i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(points.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  });
/** The line pushed to its right-hand side (of someone walking along it on the page) by `by` (a number, or a function of 0…1). */
export function beside(points, by) {
  const ways = headings(points), n = points.length - 1;
  return points.map(([x, y], i) => { const w = typeof by === "function" ? by(i / n) : by; return [x - ways[i][1] * w, y + ways[i][0] * w]; });
}
/** A pen line: thin at `from`, thick in the middle, thin at `to` (shares of the width). */
export function pen(points, width, from = 0, to = 0, most = 0.5) {
  let bends = 0;
  const ways = headings(points);
  for (let i = 1; i < ways.length; i++) bends += Math.abs(ways[i][0] * ways[i - 1][1] - ways[i][1] * ways[i - 1][0]);
  const n = 3 + Math.ceil(bends / 0.8), quiet = bends < 1.1, pts = quiet ? evenly(points, 3) : points.length - 1 > n ? evenly(points, n) : points;
  const w = (t) => (width / 2) * (t < most ? lerp(from, 1, ease(t / most)) : lerp(1, to, ease((t - most) / (1 - most))));
  if (!quiet) return between(beside(pts, (t) => -w(t)), beside(pts, w));
  const a = beside(pts, (t) => -w(t)), b = beside(pts, w).reverse(), sharp = to * width < 0.12;
  return road([["M", a[0]], curve3(a), ...(sharp ? [] : [["L", b[0]]]), curve3(sharp ? [a[3], ...b.slice(1)] : b), ["Z"]]);
}
/** One curve through four points of a line (at 0, 1/3, 2/3 and 1): what a `road` needs after its first point. */
function curve3([a, b, c, d]) { return ["C", [(-5 * a[0] + 18 * b[0] - 9 * c[0] + 2 * d[0]) / 6, (-5 * a[1] + 18 * b[1] - 9 * c[1] + 2 * d[1]) / 6], [(2 * a[0] - 9 * b[0] + 18 * c[0] - 5 * d[0]) / 6, (2 * a[1] - 9 * b[1] + 18 * c[1] - 5 * d[1]) / 6], d]; }
/** The area between two quiet lines, given as functions of t = 0…1: one curve for each. */
export function strip(a, b, fine = false) {
  const p = [0, 1 / 3, 2 / 3, 1].map(a), q = [1, 2 / 3, 1 / 3, 0].map(b), near = Math.hypot(p[3][0] - q[0][0], p[3][1] - q[0][1]) < 0.12;
  return road([["M", p[0]], curve3(p), ...(near ? [] : [["L", q[0]]]), curve3(near ? [p[3], ...q.slice(1)] : q), ["Z"]], fine);
}
/** A long line with only as many points as its bends need (for soft things). */
export function calm(points) {
  let bends = 0;
  const ways = headings(points);
  for (let i = 1; i < ways.length; i++) bends += Math.abs(ways[i][0] * ways[i - 1][1] - ways[i][1] * ways[i - 1][0]);
  return evenly(points, Math.min(points.length - 1, 4 + Math.ceil(bends / 0.6)));
}
/** The smallest pen line: wide at a, a point at b, bent by `bow`. */
export function nick(a, b, width, bow = 0) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  if (!bow) return road([["M", [a[0] - (dy / l) * width * 0.5, a[1] + (dx / l) * width * 0.5]], ["L", b], ["L", [a[0] + (dy / l) * width * 0.5, a[1] - (dx / l) * width * 0.5]], ["Z"]]);
  const nx = -dy / l, ny = dx / l, m = [(a[0] + b[0]) / 2 + nx * bow, (a[1] + b[1]) / 2 + ny * bow], h = width / 2;
  return road([["M", [a[0] + nx * h, a[1] + ny * h]], ["Q", [m[0] + nx * h * 0.6, m[1] + ny * h * 0.6], b], ["Q", [m[0] - nx * h * 0.6, m[1] - ny * h * 0.6], [a[0] - nx * h, a[1] - ny * h]], ["Z"]]);
}
/** Moved, turned and scaled points. */
export const put = (points, x, y, turn = 0, s = 1, sy = s) => {
  const c = Math.cos((turn * Math.PI) / 180), k = Math.sin((turn * Math.PI) / 180);
  return points.map(([a, b]) => [x + a * s * c - b * sy * k, y + a * s * k + b * sy * c]);
};

// ---------------------------------------------------------------- hanging cloth
/** A smooth function through [at, value] pairs. */
function spline(xs, ys) {
  const last = xs.length - 1;
  if (!last) return () => ys[0];
  const slope = xs.map((_, i) => (i === 0 ? (ys[1] - ys[0]) / (xs[1] - xs[0]) : i === last ? (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]) : ((ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]) + (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1])) / 2));
  return (v) => {
    let i = 0;
    while (i < last - 1 && v > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], t = (v - xs[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * ys[i] + (t3 - 2 * t2 + t) * h * slope[i] + (-2 * t3 + 3 * t2) * ys[i + 1] + (t3 - t2) * h * slope[i + 1];
  };
}
const along = (points) => { const vs = steps(points.length - 1), x = spline(vs, points.map((p) => p[0])), y = spline(vs, points.map((p) => p[1])); return (v) => [x(v), y(v)]; };
/**
 * A piece of cloth from its upper edge (v = 0) to its hem (v = 1), across from its left edge (u = 0) to its right one (u = 1).
 * rows: [[y, left, right, sag], …] from top to bottom: how wide it is at each height, and how much lower its middle hangs than its sides
 *   (one sees her from a little above). tilt: how much lower the right end of the hem is, tiltTop: of the upper edge.
 * Or `edges`: [left, right], two lines of points that run down (a sleeve, a trouser leg), with `sag`: [[v, sag], …].
 * curvy: its sides swell and come in again (a bubble). close: how many times closer its sides are followed (a trouser leg over waist, hip and calf).
 * folds: where one fold's edge lies over the next, [[u, from, deep], …]: `from` 0…1 the height where it starts, deep in units.
 *   Or a number: so many, spread by `seed`. over: how far an edge lies over its neighbour at the hem.
 */
export function drape({ rows, edges: sides, sag: bow = [[0, 0], [1, 0]], folds = 6, seed = 1, deep = 3, over = 3, tilt = 0, tiltTop = 0, from = [0.05, 0.4], bend = 1.5, sway = 0, uneven = 0.5, curvy = false, close = 1 }) {
  const next = chance(seed * 3.7 + 1);
  let left, right, sag;
  if (rows) {
    const top = rows[0][0], tall = rows.at(-1)[0] - top, vs = rows.map((r) => (r[0] - top) / tall);
    const l = spline(vs, rows.map((r) => r[1])), r = spline(vs, rows.map((one) => one[2])), slant = (v) => (tiltTop + (tilt - tiltTop) * v) / 2;
    left = (v) => [l(v), top + tall * v - slant(v)];
    right = (v) => [r(v), top + tall * v + slant(v)];
    sag = spline(vs, rows.map((one) => one[3] ?? 0));
  } else {
    left = along(evenly(sides[0], Math.round(14 * close)));
    right = along(evenly(sides[1], Math.round(14 * close)));
    sag = spline(bow.map((b) => b[0]), bow.map((b) => b[1]));
  }
  const cuts = (Array.isArray(folds) ? folds : steps(Math.max(1, folds), 0, 1).slice(1, -1).map((u) => [u + ((next() - 0.5) * uneven) / folds, lerp(from[0], from[1], next()), deep * lerp(0.65, 1.25, next())]))
    .map(([u, v0 = 0.1, d = deep]) => ({ u, v0, d, lean: (next() - 0.5) * sway }));
  const ramp = (edge, v) => clamp((v - edge.v0) / (1 - edge.v0)) ** bend;
  const frame = (v) => { const [ax, ay] = left(v), [bx, by] = right(v), l = Math.hypot(bx - ax, by - ay) || 1; return { m: [(ax + bx) / 2, (ay + by) / 2], h: [(bx - ax) / 2, (by - ay) / 2], w: [(bx - ax) / l, (by - ay) / l] }; };
  const flat = (u, v) => {
    const a = (u - 0.5) * Math.PI, { m, h, w } = frame(v), s = Math.sin(a), c = sag(v) * Math.cos(a);
    return [m[0] + h[0] * s - w[1] * c, m[1] + h[1] * s + w[0] * c];
  };
  const wall = [{ u: 0, v0: 0, d: 0, lean: 0 }, ...cuts, { u: 1, v0: 0, d: 0, lean: 0 }];
  /** A point of fold `i` (0 the leftmost), s = 0…1 across it, v = 0…1 down. */
  const at = (i, s, v) => {
    const a = wall[i], b = wall[i + 1], ra = ramp(a, v), rb = ramp(b, v), near = Math.max(0, s);
    const [x, y] = flat(lerp(a.u + a.lean * v, b.u + b.lean * v, s), v), { w } = frame(v);
    const wave = (1 - Math.cos(Math.PI * near ** 0.85)) / 2;
    const round = i + 1 < wall.length - 1 ? ease((s - 0.72) / 0.28) : 0; // (the edge itself turns under)
    const across = rb * over * (b.d / (deep || 1)) * near ** 3 - ra * over * 0.55 * (a.d / (deep || 1)) * (1 - near) ** 2, down = lerp(-ra * a.d, rb * b.d, wave) - round * rb * b.d * 0.42 * ease((v - 0.8) / 0.2);
    return [x + w[0] * across - w[1] * down, y + w[1] * across + w[0] * down];
  };
  const count = wall.length - 1;
  const parts = Array.from({ length: count }, (_, i) => ({ i, a: wall[i], b: wall[i + 1] }));
  const side = (i, s, v0 = 0, v1 = 1, n = 9) => steps(n, v0, v1).map((v) => at(i, s, v));
  const row = (i, v, s0 = 0, s1 = 1, n = 9) => steps(n, s0, s1).map((s) => at(i, s, v));
  const many = (n) => Math.round(n * close);
  const shape = (i, v0 = 0, v1 = 1, s0 = 0) => `${through(side(i, s0, v0, v1, many(11)))}${through(row(i, v1, s0, 1, 10), false)}${through(side(i, 1, v0, v1, many(11)).reverse(), false)}${through(row(i, v0, s0, 1, 4).reverse(), false)}Z`;
  /** Edge `k` as one sees it: 0 the left side, `count` the right one, between them the edges of the folds. */
  const edge = (k, v0 = 0, v1 = 1, n = 5) => (k === 0 ? side(0, 0, v0, v1, n) : side(k - 1, 1, v0, v1, n));
  /** Where fold i comes out from under its neighbour at height v (as s). */
  const out = (i, v) => { if (!i) return 0; const e = at(i - 1, 1, v), { w } = frame(v); let s = 0; while (s < 0.6) { const p = at(i, s, v); if ((p[0] - e[0]) * w[0] + (p[1] - e[1]) * w[1] > 0) break; s += 0.04; } return s; };
  /** The line at height v on fold i, only what one sees of it. */
  const seen = (i, v, n = 5) => row(i, v, out(i, v), 1, n);
  /** Fold i, only what one sees of it, as a path. */
  const visible = (i) => `${through(edge(i, 0, 1, many(3)))}${through(seen(i, 1, 4), false)}${through(edge(i + 1, 0, 1, many(3)).reverse(), false)}${through(row(i, 0, 0, 1, 2).reverse(), false)}Z`;
  /** All of it, as one path. */
  const whole = () => `${through(edge(0, 0, 1, many(7)))}${parts.map(({ i }) => through(seen(i, 1, count > 1 ? 5 : 8), false)).join("")}${through(edge(count, 0, 1, many(7)).reverse(), false)}${through(steps(4, 1, 0).map((u) => flat(u, 0)), false)}Z`;
  /** The whole hem (or the line at height v), fold after fold, as points. */
  const hem = (v = 1, n = 8) => parts.flatMap(({ i }) => row(i, v, 0, 1, n));
  /** Where on the page the cloth is at u (0…1 across everything) and v. */
  const spot = (u, v) => { let i = 0; while (i < count - 1 && u > wall[i + 1].u) i++; return at(i, clamp((u - wall[i].u) / (wall[i + 1].u - wall[i].u)), v); };
  /** A line on the cloth from (u0, v0) to (u1, v1): a seam, a dart. */
  const line = (u0, v0, u1, v1, n = 8) => steps(n).map((t) => spot(lerp(u0, u1, t), lerp(v0, v1, t)));
  /** A quiet line round it at height v, without the folds: a waistband, a border. */
  const round = (v, n = 12, u0 = 0, u1 = 1) => steps(n, u0, u1).map((u) => flat(u, v));
  const tall = Math.max(1, (lengthOf(steps(6).map(left)) + lengthOf(steps(6).map(right))) / 2);
  const all = [...steps(8).map(left), ...steps(8).map(right)], xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
  return { at, flat, parts, side, row, edge, out, seen, visible, whole, frame, shape, hem, spot, line, round, count, tall, left, right, over, deep, curvy, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], outline: () => parts.map(({ i }) => shape(i)).join("") };
}
