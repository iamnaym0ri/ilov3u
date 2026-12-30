import { n1, through } from "./shape.js";

// Hair, strand by strand. A hairdo is made of locks: each is a ribbon along a line, wide in its middle and thin at its end, with a
// light and a dark side, fine strands that follow it, a shine where the light falls, and a soft shadow on the lock below it.

/** Twelve colours of hair as real hair: lit, shine, itself, in shade, deep inside, its lines. (By the colour's place in HAIR_COLOURS.) */
const TONES = [
  ["#3b2a4a", "#5c4675", "#b7a0d8", "#291c38", "#190f26", "#150b20"],
  ["#5a3a2e", "#80563f", "#d9ab88", "#432720", "#2d1715", "#260f10"],
  ["#8a5a44", "#b07a58", "#f3caa2", "#6b3e31", "#4b2723", "#3d1c1c"],
  ["#d9a86a", "#ecc88d", "#fff1cc", "#b97f47", "#8e5831", "#6f3f27"],
  ["#f3dfae", "#fbefcf", "#fffef4", "#dab97d", "#b48953", "#8b6139"],
  ["#f3a6c4", "#fac8db", "#fff2f7", "#dc7da5", "#b45181", "#8e3563"],
  ["#c8a6ec", "#dec9f7", "#fcf6ff", "#a680d5", "#7b56b1", "#5a3b8c"],
  ["#8fd6c0", "#b8ead9", "#f4fff9", "#63b4a7", "#3c8987", "#276569"],
  ["#4fb8b8", "#84d5d1", "#e0fcf7", "#34909d", "#23697d", "#184d61"],
  ["#d8d4e6", "#efedf7", "#ffffff", "#b4adce", "#8780aa", "#605985"],
  ["#c4505a", "#df7d7a", "#ffcdc0", "#9d3549", "#702037", "#551529"],
  ["#2f3e66", "#4c6091", "#a6bcea", "#222d51", "#161d39", "#10152c"],
];
export const HAIR_COLOURS = TONES.map((one) => one[0]);
export const hairTones = (c) => {
  const [base, lit, shine, shade, deep, line] = TONES[HAIR_COLOURS.indexOf(c)] ?? TONES[0];
  return { base, lit, shine, shade, deep, line };
};

/** The same numbers every time, from a seed. */
export const chance = (seed) => {
  let one = (seed * 48271 + 11) % 2147483647;
  return () => (one = (one * 16807) % 2147483647) / 2147483647;
};
/** Points along a smooth line, evenly by step: [{ x, y, nx, ny }], n across it to the right of its way. */
export function run(points, n = 18) {
  const spots = [], per = Math.max(3, Math.ceil(n / (points.length - 1)));
  for (let i = 0; i < points.length - 1; i++) for (let s = 0; s < per; s++) {
    const a = points[i - 1] ?? points[i], b = points[i], c = points[i + 1], e = points[i + 2] ?? c, u = s / per, u2 = u * u, u3 = u2 * u;
    spots.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * u2 + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * u3)));
  }
  spots.push(points.at(-1));
  return spots.map(([x, y], i) => {
    const q = spots[Math.min(spots.length - 1, i + 1)], o = spots[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1;
    return { x, y, nx: (q[1] - o[1]) / l, ny: -(q[0] - o[0]) / l };
  });
}
/** How wide a lock is along itself: from `root` (a share of w) to its fullest at `belly`, then to its `end`; `k`: high = blunt. Its tip is a brush's, not a needle's. */
const width = ({ w, root = 0.5, belly = 0.5, end = 0, k = 2 }) => (u) => w * (root + (1 - root) * Math.sin((Math.min(1, u / belly) * Math.PI) / 2)) * (u > belly ? end + (1 - end) * (1 - Math.min(1, (u - belly) / (1 - belly)) ** k) ** 0.72 : 1);
/** The last part of a line bends aside, the way it was bending (`hook`: how far, in units; the sign turns it round). */
function bent(spots, hook) {
  if (!hook) return spots;
  const n = spots.length - 1, a = spots[Math.floor(n * 0.55)], b = spots[Math.floor(n * 0.8)], way = Math.sign(a.nx * b.ny - a.ny * b.nx) || 1;
  const moved = spots.map(({ x, y, nx, ny }, i) => { const v = Math.max(0, (i / n - 0.62) / 0.38) ** 2.1; return [x - nx * way * hook * v, y - ny * way * hook * v]; });
  return moved.map(([x, y], i) => { const q = moved[Math.min(n, i + 1)], o = moved[Math.max(0, i - 1)], l = Math.hypot(q[0] - o[0], q[1] - o[1]) || 1; return { x, y, nx: (q[1] - o[1]) / l, ny: -(q[0] - o[0]) / l }; });
}

/** A lock's own geometry: `at(u, f)`: the point at u (0 root, 1 end) and f (-1 its left edge … 1 its right edge, as one looks along it). */
export function ribbon(points, options, seed = 1) {
  const spots = bent(run(points, options.n ?? 20), options.hook ?? 0), wide = width(options), last = spots.length - 1, wob = options.wob ?? 0.05;
  const at = (u, f) => {
    const i = Math.min(last - 1, Math.floor(u * last)), v = u * last - i, a = spots[i], b = spots[i + 1];
    const r = wide(u) * (1 + wob * Math.sin(u * 9 + seed * 2.3 + f));
    return [a.x + (b.x - a.x) * v + (a.nx + (b.nx - a.nx) * v) * r * f, a.y + (b.y - a.y) * v + (a.ny + (b.ny - a.ny) * v) * r * f];
  };
  const edge = (f, u0 = 0, u1 = 1, n = 12) => Array.from({ length: n + 1 }, (_, i) => at(u0 + ((u1 - u0) * i) / n, f));
  /** The part between two lines along it. */
  const strip = (f0, f1, u0 = 0, u1 = 1, n = 12) => `${through(edge(f0, u0, u1, n))}${through(edge(f1, u0, u1, n).reverse(), false)}Z`;
  /** A sliver along one edge, `f0`, as deep as `f1`, that comes and goes softly. */
  const sliver = (f0, f1, u0, u1, n = 12) => `${through(edge(f0, u0, u1, n))}${through(Array.from({ length: n + 1 }, (_, i) => { const v = i / n; return at(u0 + (u1 - u0) * v, f0 + (f1 - f0) * Math.min(1, v * 3.2, (1 - v) * 2.6 + 0.15)); }).reverse(), false)}Z`;
  return { at, edge, strip, sliver, shape: strip(-1, 1), spots };
}
const lines = (rib, next, count, u0, u1) => {
  let d = "";
  for (let i = 0; i < count; i++) {
    const f = -0.82 + (1.64 * (i + 0.5)) / count + (next() - 0.5) * 0.2, a = u0 + next() * 0.18, b = u1 - next() * 0.3;
    d += through(rib.edge(f, a, Math.max(a + 0.15, b), 6));
  }
  return d;
};
const own = (s, extra) => ({ stroke: s, strokeLinejoin: "round", strokeLinecap: "round", fill: "none", ...extra });

/** Slender lights along a lock (pointed at both ends). `at(u, f)`; from, to: where on it; `n`: how many side by side. */
export function gleam(at, next, n, from, to, thick, f0 = -0.8, f1 = 0.7) {
  let d = "", drift = next() * 6;
  for (let i = 0; i < n; i++) {
    const f = f0 + ((f1 - f0) * (i + 0.5)) / n, wave = 0.5 + 0.5 * Math.sin(drift + i * 1.7), long = (to - from) * (0.45 + 0.75 * wave * next() + 0.2 * next());
    const mid = (from + to) / 2 + (wave - 0.5) * (to - from) * 0.35, u0 = Math.max(0, mid - long / 2), u1 = Math.min(1, mid + long / 2);
    const [ax, ay] = at(u0, f), [bx, by] = at(u1, f), [mx, my] = at((u0 + u1) / 2, f), l = Math.hypot(bx - ax, by - ay) || 1, w = thick * (0.6 + next() * 0.7);
    const nx = ((by - ay) / l) * w, ny = (-(bx - ax) / l) * w;
    d += `M${n1(ax)} ${n1(ay)}Q${n1(mx + nx)} ${n1(my + ny)} ${n1(bx)} ${n1(by)}Q${n1(mx - nx)} ${n1(my - ny)} ${n1(ax)} ${n1(ay)}Z`;
  }
  return d;
}

/**
 * One lock. `id`: its own name within the piece; `p`: the points of its line, root first; `w`: half its width; `t`: the tones;
 * `dim` 0 … 1: how much it lies in shade; `shine`: where along it the light falls ([from, to], null: nowhere); `strands`: how many;
 * `grown`: its root melts into the hair above it, up to there (0 … 1), its edge starts there.
 */
export function Lock({ id, p, t, seed = 1, dim = 0, shine = [0.3, 0.44], strands = 5, shadow = 0.26, edge = 0.6, grown = 0, ...form }) {
  const next = chance(seed * 131 + 7), rib = ribbon(p, form, seed), [a, b] = [rib.spots[0], rib.spots.at(-1)];
  const tone = dim > 0.66 ? [t.deep, t.shade, t.shade, t.deep] : dim > 0.3 ? [t.deep, t.shade, t.base, t.shade] : [t.shade, t.base, t.lit, t.shade];
  const mid = shine ? (shine[0] + shine[1]) / 2 : 0.4, from = Math.max(0.02, grown * 0.8), veil = grown ? 0 : 1;
  return (
    <g>
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={n1(a.x)} y1={n1(a.y)} x2={n1(b.x)} y2={n1(b.y)}>
          {grown ? <stop offset="0" stopColor={tone[1]} stopOpacity="0" /> : <stop offset="0" stopColor={tone[0]} />}
          <stop offset={n1(Math.max(grown, mid * 0.6))} stopColor={tone[1]} />{!grown && <stop offset={n1(mid)} stopColor={tone[2]} />}<stop offset={n1(Math.max(grown + 0.1, mid + (1 - mid) * 0.42))} stopColor={tone[1]} /><stop offset="1" stopColor={tone[3]} />
        </linearGradient>
      </defs>
      {shadow > 0 && <path d={rib.strip(-0.98, 1, grown, 1)} transform="translate(0.600 1.500)" fill={t.deep} opacity={shadow} />}
      <path d={rib.shape} fill={`url(#${id})`} />
      <path d={rib.sliver(1, 0.4, from, 0.98)} fill={dim > 0.3 ? t.deep : t.shade} opacity="0.4" />
      <path d={rib.sliver(1, 0.72, from, 0.98)} fill={t.deep} opacity="0.25" />
      <path d={rib.sliver(-0.96, -0.5, Math.max(0.08, from), 0.9)} fill={t.lit} opacity={dim > 0.66 ? 0.1 : 0.42 - dim * 0.3} />
      <path d={lines(rib, next, strands, from, 0.98)} {...own(dim > 0.3 ? t.line : t.deep, { strokeWidth: 0.4, strokeOpacity: 0.5 })} />
      <path d={lines(rib, next, Math.max(2, strands - 2), Math.max(0.1, from), 0.92)} {...own(t.lit, { strokeWidth: 0.4, strokeOpacity: 0.6 - dim * 0.4 })} />
      {shine && dim < 0.67 && <path d={gleam(rib.at, next, strands + 2, shine[0], shine[1], Math.min(0.8, (form.w * 0.62) / strands))} fill={t.shine} opacity={(0.72 - dim * 0.5)} />}
      <path d={grown ? `${through(rib.edge(-1, grown, 1))}${through(rib.edge(1, grown, 1).reverse(), false)}` : rib.shape} {...own(t.line, { strokeWidth: edge, strokeOpacity: 0.85 * (veil || 1) })} />
    </g>
  );
}
/** Fine hairs that have come loose. */
export const Loose = ({ t, list, o = 0.75 }) => <path d={list.map((points) => through(points)).join("")} {...own(t.line, { strokeWidth: 0.4, strokeOpacity: o })} />;
export const flip = (points) => points.map(([x, y]) => [240 - x, y]);
export { own, through, n1 };
