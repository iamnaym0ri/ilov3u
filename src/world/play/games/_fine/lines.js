// What finely drawn things need, without a page (tests read this in Node): colours whose shadows turn warm or cool instead of grey,
// smooth lines through points, a seeded chance (the same thing looks the same on both phones). draw.js adds the elements.

// ---------------------------------------------------------------- numbers
/** Chance with a memory: the same seed, the same row of numbers. */
export function rand(seed = 1) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** `n` of something, each with its own chance: `many(5, 7, (i, r) => …)`. */
export const many = (n, seed, make) => {
  const r = rand(seed);
  return Array.from({ length: n }, (_, i) => make(i, r));
};
export const f = (n) => Math.round(n * 100) / 100;
export const lerp = (a, b, t) => a + (b - a) * t;

// ---------------------------------------------------------------- colours
const parse = (c) => (c.length === 4 ? [1, 2, 3].map((i) => parseInt(c[i] + c[i], 16)) : [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
const hex = (rgb) => `#${rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("")}`;
export const mix = (a, b, t) => {
  const [x, y] = [parse(a), parse(b)];
  return hex(x.map((v, i) => v + (y[i] - v) * t));
};
export const pale = (c, t = 0.4) => mix(c, "#fffaf2", t);
/** Darker, and towards what a shadow of that colour really is: reds to wine, yellows to amber, greens and blues to ink. */
export const deep = (c, t = 0.35) => {
  const [r, g, b] = parse(c);
  const to = r > 200 && g > 160 && b < 170 ? "#8a4a12" : r >= g && r >= b ? "#5a1030" : g >= r && g >= b ? "#123d3c" : "#231a55";
  return mix(c, to, t);
};
// (In a space where equal steps look equal; a colour halfway keeps its strength instead of going grey.)
const toLab = (c) => { const [r, g, b] = parse(c).map((v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); const [l, m, s] = [0.4122 * r + 0.5363 * g + 0.0515 * b, 0.2119 * r + 0.6807 * g + 0.1074 * b, 0.0883 * r + 0.2817 * g + 0.63 * b].map(Math.cbrt); return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s]; };
const fromLab = ([L, a, b]) => { const [l, m, s] = [L + 0.3963 * a + 0.2158 * b, L - 0.1056 * a - 0.0639 * b, L - 0.0895 * a - 1.2915 * b].map((v) => v ** 3); return hex([4.0767 * l - 3.3077 * m + 0.231 * s, -1.2685 * l + 2.6098 * m - 0.3413 * s, -0.0042 * l - 0.7034 * m + 1.7076 * s].map((v) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055))); };
export const blend = (a, b, t, keep = 0.7) => {
  const [x, y] = [toLab(a), toLab(b)], m = x.map((v, i) => v + (y[i] - v) * t);
  const now = Math.hypot(m[1], m[2]), want = lerp(Math.hypot(x[1], x[2]), Math.hypot(y[1], y[2]), t), k = now > 0.01 ? 1 + (want / now - 1) * keep : 1;
  return fromLab([m[0], m[1] * Math.min(k, 3), m[2] * Math.min(k, 3)]);
};
export const alpha = (c, a) => `rgba(${parse(c).join(",")},${a})`;

// ---------------------------------------------------------------- lines
/** A smooth line through points. */
export function through(points, first = true, pull = 6) {
  let d = first ? `M${f(points[0][0])} ${f(points[0][1])}` : "";
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i - 1] ?? points[i], b = points[i], c = points[i + 1], e = points[i + 2] ?? c;
    d += `C${f(b[0] + (c[0] - a[0]) / pull)} ${f(b[1] + (c[1] - a[1]) / pull)} ${f(c[0] - (e[0] - b[0]) / pull)} ${f(c[1] - (e[1] - b[1]) / pull)} ${f(c[0])} ${f(c[1])}`;
  }
  return d;
}
/** The same, closed: no corner where it meets itself. */
export function round(points, pull = 6) {
  const n = points.length, at = (i) => points[(i + n) % n];
  let d = `M${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < n; i++) {
    const [a, b, c, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    d += `C${f(b[0] + (c[0] - a[0]) / pull)} ${f(b[1] + (c[1] - a[1]) / pull)} ${f(c[0] - (e[0] - b[0]) / pull)} ${f(c[1] - (e[1] - b[1]) / pull)} ${f(c[0])} ${f(c[1])}`;
  }
  return `${d}Z`;
}
/** A round thing that isn't quite round (a stone, a puff of leaves). */
export const blob = (cx, cy, rx, ry, seed = 1, rough = 0.12, n = 10) => round(many(n, seed, (i, r) => { const a = (i / n) * 6.283 + (r() - 0.5) * 0.2, k = 1 + (r() - 0.5) * 2 * rough; return [cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]; }));
/** A crescent of light along a circle: thick in the middle, gone at both ends. Angles in turns (0 right, clockwise), `w` its thickness. */
export function crescent(cx, cy, r, from, to, w) {
  const n = 14, out = [], back = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, a = (from + (to - from) * t) * 6.28318, k = (w / 2) * Math.sin(Math.PI * t) ** 0.6;
    out.push([cx + Math.cos(a) * (r + k), cy + Math.sin(a) * (r + k)]);
    back.unshift([cx + Math.cos(a) * (r - k), cy + Math.sin(a) * (r - k)]);
  }
  return `${through(out)}L${f(back[0][0])} ${f(back[0][1])}${through(back, false)}Z`;
}
/** A tapered stroke (hair, grass, a brush): thick at the start, thin at the end. */
export function taper(points, w0, w1 = 0) {
  const n = points.length, up = [], down = [];
  points.forEach(([x, y], i) => {
    const a = points[Math.max(0, i - 1)], b = points[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const w = lerp(w0, w1, i / (n - 1)) / 2, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l;
    up.push([x + nx * w, y + ny * w]);
    down.unshift([x - nx * w, y - ny * w]);
  });
  return `${through(up)}L${f(down[0][0])} ${f(down[0][1])}${through(down, false)}Z`;
}
