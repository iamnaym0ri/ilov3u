// Baskets that are really woven: uprights, and strands that go over one and under the next, row by row; a plaited rim, a twisted handle.
// For herb patch, the drying line (brain/herb-sequence) and petal catch. Painted once, so: no hooks.
import { light, mix } from "../../artsy/bouquet/colour.js";
import { curve, loop, say, seeded, xy } from "../../artsy/bouquet/petals.jsx";

const WILLOW = "#dcb079";
// Willow goes brown in the shade, not red like petals.
const shade = (c, t) => mix(c, "#7d4b26", Math.min(1, t)), inkOf = (c) => mix(c, "#5b3218", 0.82), lit = (c, i) => (i >= 0.62 ? light(c, Math.min(0.6, (i - 0.62) * 1.5)) : shade(c, (0.62 - i) * 1.05));
/** A place on the basket's round front: `u` 0 (left) … 1 (right), `v` 0 (rim) … 1 (foot). `sag`: how far its middle hangs lower than its sides. */
const round = ({ l, r, t, b, taper, sag }) => (u, v) => {
  const x = Math.sin((u - 0.5) * 2.9) / Math.sin(1.45);
  return [(l + r) / 2 + x * ((r - l) / 2) * (1 - taper * v), t + (b - t) * v + sag * Math.sqrt(Math.max(0, 1 - x * x)) * (1 - v * 0.35)];
};
const glow = (u) => 0.5 + 0.34 * Math.exp(-(((u - 0.3) / 0.24) ** 2)) - 0.2 * u;

/** One plump strand along a line of points, `w` thick. */
function Strand({ a, m, b, w, c, i }) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, n = [-dy / l, dx / l], q = (p, k) => [p[0] + n[0] * k, p[1] + n[1] * k], between = (p, r) => [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2];
  const [p, r] = [between(a, m), between(m, b)], d = loop([a, q(p, -w * 0.46), q(m, -w / 2), q(r, -w * 0.46), b, q(r, w * 0.46), q(m, w / 2), q(p, w * 0.46)]);
  return <g><path d={d} fill={lit(c, i)} /><path d={curve([q(p, w * 0.2), q(m, w * 0.27), q(r, w * 0.2)])} fill="none" stroke={shade(c, 0.7)} strokeOpacity="0.4" strokeWidth={say(w * 0.26)} strokeLinecap="round" /><path d={curve([q(p, -w * 0.18), q(m, -w * 0.24), q(r, -w * 0.18)])} fill="none" stroke="#fff" strokeOpacity={say(0.2 + i * 0.5)} strokeWidth={say(w * 0.15)} strokeLinecap="round" /><path d={d} fill="none" stroke={inkOf(c)} strokeWidth="0.6" strokeLinejoin="round" /></g>;
}
/** A rope of two strands along `points` (many, close together): each turn lies over the last. */
function Plait({ points, w, c = WILLOW, light: how = () => 0.62, every = 3 }) {
  const turns = [];
  for (let i = 0; i + every < points.length; i += every - 1) turns.push([points[i], points[i + every], i / points.length]);
  return <g><path d={curve(points)} fill="none" stroke={inkOf(c)} strokeWidth={say(w + 1.2)} strokeLinecap="round" /><path d={curve(points)} fill="none" stroke={shade(c, 0.5)} strokeWidth={w} strokeLinecap="round" />{turns.map(([a, b, f], i) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, n = [(-dy / l) * w * 0.34, (dx / l) * w * 0.34], from = [a[0] + n[0], a[1] + n[1]], to = [b[0] - n[0], b[1] - n[1]]; return <Strand key={i} a={from} m={[(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]} b={to} w={w * 0.66} c={c} i={how(f)} />; })}</g>;
}
/** The handle, from one side over the top to the other. */
export function Arch({ from, over, to, w = 6, c = "#c99a62" }) {
  const [cx, cy] = [(from[0] + to[0]) / 2, from[1]], points = Array.from({ length: 41 }, (_, i) => { const a = Math.PI * (1 - i / 40); return [cx + (Math.cos(a) * (to[0] - from[0])) / 2, cy - Math.sin(a) ** 0.86 * (cy - over[1])]; });
  return <Plait points={points} w={w} c={c} light={(f) => 0.78 - 0.42 * f} />;
}
/** The dark inside and the rim behind. */
export function WickerBack(shape) {
  const { l, r, t, c = WILLOW } = shape, deep = shape.deep ?? 7, cx = (l + r) / 2, rx = (r - l) / 2, ring = (k) => Array.from({ length: 37 }, (_, i) => { const a = Math.PI * (1 + i / 36); return [cx + Math.cos(a) * rx * 0.985, t + Math.sin(a) * deep * k]; });
  const inside = shade(c, 0.85);
  return (
    <g>
      <defs><linearGradient id="wb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={mix(inside, "#3b1a10", 0.35)} /><stop offset="1" stopColor={mix(inside, "#ffd79a", 0.16)} /></linearGradient></defs>
      <ellipse cx={cx} cy={t} rx={rx} ry={deep} fill="url(#wb)" stroke={inkOf(c)} strokeWidth="1" />
      <path d={Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.1 + i * 0.1); return `M${xy([cx + Math.cos(a) * rx, t + Math.sin(a) * deep])}v${say(deep * 0.9)}`; }).join("")} stroke={inkOf(c)} strokeOpacity="0.45" strokeWidth="1.200" fill="none" />
      <Plait points={ring(1)} w={shape.rim ?? 4.2} c={shade(c, 0.16)} light={(f) => 0.5 + 0.2 * f} />
    </g>
  );
}
/** Its woven front, with the rim over it. */
export function WickerFront(shape) {
  const { rows, cols, c = WILLOW } = shape, at = round(shape), next = seeded(rows * 7 + cols), ink = inkOf(c), step = 1 / rows, thick = ((shape.b - shape.t) / rows) * 1.06;
  const side = (u, a, b) => Array.from({ length: 5 }, (_, i) => at(u, a + ((b - a) * i) / 4)), foot = Array.from({ length: 9 }, (_, i) => at(1 - i / 8, 1)), top = Array.from({ length: 9 }, (_, i) => at(i / 8, 0));
  const whole = `${curve(top)}${curve(side(1, 0, 1), true)}${curve(foot, true)}${curve(side(0, 1, 0), true)}Z`;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <path d={whole} fill={shade(c, 0.8)} stroke={ink} strokeWidth="1.200" />
      {Array.from({ length: cols + 1 }, (_, j) => <g key={j} fill="none"><path d={curve(side(j / cols, 0, 1))} stroke={ink} strokeWidth="3.200" /><path d={curve(side(j / cols, 0, 1))} stroke={lit(shade(c, 0.22), glow(j / cols))} strokeWidth="2.200" /></g>)}
      {Array.from({ length: rows }, (_, row) => Array.from({ length: cols + 1 }, (_, j) => {
        if ((row + j) % 2 || j === 0 || j === cols) return null;
        const v = (row + 0.5) * step, [a, m, b] = [(j - 0.86) / cols, j / cols, (j + 0.86) / cols].map((u) => at(Math.min(1.004, Math.max(-0.004, u)), v));
        return <Strand key={`${row}.${j}`} a={a} m={m} b={b} w={thick * (0.98 + next.by(0.05))} c={mix(c, shade(c, 0.3), next() * 0.5)} i={glow(j / cols) - (row / rows) * 0.12} />;
      }))}
      {/* its foot in shadow, and a band round it */}
      <Plait points={Array.from({ length: 25 }, (_, i) => at(i / 24, 0.985))} w={(shape.rim ?? 4.2) * 0.8} c={shade(c, 0.1)} light={(f) => glow(f) - 0.06} />
      <path d={curve(Array.from({ length: 9 }, (_, i) => { const p = at(i / 8, 0); return [p[0], p[1] + 3.600]; }))} fill="none" stroke={ink} strokeOpacity="0.28" strokeWidth="3" />
      <Plait points={Array.from({ length: 41 }, (_, i) => at(i / 40, 0))} w={shape.rim ?? 4.8} c={c} light={(f) => glow(f) + 0.08} />
    </g>
  );
}
