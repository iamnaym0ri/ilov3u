// The charms: small precious things of gold, enamel, stone and silk, the same ones in every game that has charms. Art for paint.jsx:
// plain functions of their props, 100 × 100, light from above left. `Charm` shows one, `CHARM` has them by name.
import { mix } from "../artsy/bouquet/colour.js";
import { Painted } from "./paint.jsx";

// ---------------------------------------------------------------- lines
export const n = (v) => Math.round(v * 100) / 100;
export const TAU = Math.PI * 2;
/** Chance from a seed: the same charm looks the same each time. */
export const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
export const at = (a, r, x = 50, y = 50) => [x + Math.sin(a) * r, y - Math.cos(a) * r];
export const poly = (points) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z`;
/** A closed shape with its corners rounded; `by`: how far before a corner the curve begins (one number, or one for each). */
export function rounded(points, by) {
  const from = (a, b, r) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(0.5, r / l); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
  return `${points.map((p, i) => {
    const r = Array.isArray(by) ? by[i % by.length] : by;
    const a = from(p, points[(i + points.length - 1) % points.length], r), b = from(p, points[(i + 1) % points.length], r);
    return `${i ? "L" : "M"}${n(a[0])} ${n(a[1])}Q${n(p[0])} ${n(p[1])} ${n(b[0])} ${n(b[1])}`;
  }).join("")}Z`;
}

// ---------------------------------------------------------------- what they're made of
export const GOLD = { lit: "#fffbe2", pale: "#ffe795", mid: "#f3bd45", low: "#cf8a1f", deep: "#8d5310", back: "#ffd873" };
export const SILVER = { lit: "#ffffff", pale: "#eef3ff", mid: "#c3cfe8", low: "#8d9cc4", deep: "#4f5d8c", back: "#e2e9fb" };
/** Polished metal as a gradient: it shows the light, the room, a dark edge and the light coming back from below. */
export const Metal = ({ id, m = GOLD, x1 = 0.1, y1 = 0, x2 = 0.9, y2 = 1 }) => (
  <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
    {[[0, m.pale], [0.16, m.lit], [0.3, m.pale], [0.48, m.mid], [0.66, m.low], [0.8, m.mid], [0.91, m.back], [1, m.low]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}
  </linearGradient>
);
export const Round = ({ id, stops, cx = 0.36, cy = 0.28, r = 0.85 }) => <radialGradient id={id} cx={cx} cy={cy} r={r}>{stops.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}</radialGradient>;
export const Fall = ({ id, stops, x1 = 0.2, y1 = 0, x2 = 0.8, y2 = 1 }) => <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>{stops.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}</linearGradient>;
/** The soft shadow a thing throws on what's under it. */
export const Under = ({ d, c = "#4c1f3f" }) => [[2.2, 3.6, 0.1, 5], [1.7, 2.7, 0.12, 2.4], [1.1, 1.8, 0.16, 0]].map(([x, y, o, w]) => <path key={w} d={d} transform={`translate(${x} ${y})`} fill={c} stroke={c} strokeWidth={w} strokeLinejoin="round" opacity={o} />);

/**
 * A field of enamel in a rim of metal, a little lower than the rim: the rim throws its shadow into it from above left, and the light
 * comes back at the lower right. `c`: its colour; `children` lie under the glaze.
 */
export function Enamel({ d, id, c, m = GOLD, rim = 4.6, shade = "#6b0f35", children, gloss }) {
  return (
    <>
      <defs>
        <Metal id={`${id}m`} m={m} />
        <Round id={`${id}e`} cx={0.4} cy={0.3} r={0.8} stops={[[0, mix(c, "#ffffff", 0.34)], [0.42, c], [0.78, mix(c, shade, 0.3)], [1, mix(c, shade, 0.52)]]} />
        <Fall id={`${id}g`} x1={0.25} y1={0} x2={0.45} y2={1} stops={[[0, "#fff", 0.92], [0.55, "#fff", 0.34], [1, "#fff", 0.02]]} />
        <clipPath id={`${id}c`}><path d={d} /></clipPath>
      </defs>
      <Under d={d} />
      <path d={d} fill={m.deep} stroke={m.deep} strokeWidth={rim + 2} strokeLinejoin="round" />
      <path d={d} fill="none" stroke={`url(#${id}m)`} strokeWidth={rim} strokeLinejoin="round" />
      <path d={d} fill={`url(#${id}e)`} />
      <g clipPath={`url(#${id}c)`}>
        {children}
        <path d={d} fill="none" stroke={mix(c, shade, 0.75)} strokeWidth="5.5" strokeOpacity="0.2" transform="translate(1.4 1.8)" />
        <path d={d} fill="none" stroke={mix(c, shade, 0.85)} strokeWidth="2.6" strokeOpacity="0.42" transform="translate(.6 .8)" />
        <path d={d} fill="none" stroke={mix(c, "#ffffff", 0.7)} strokeWidth="2.4" strokeOpacity="0.55" transform="translate(-1.3 -1.6)" />
        {gloss && <path d={gloss} fill={`url(#${id}g)`} />}
      </g>
      <path d={d} fill="none" stroke={m.deep} strokeWidth="0.7" strokeOpacity="0.75" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={m.lit} strokeWidth="0.8" strokeOpacity="0.85" strokeLinejoin="round" transform="translate(-.9 -1.1)" strokeDasharray="46 9 30 200" />
    </>
  );
}
/** Four thin points of light. */
export const Glint = ({ x, y, r = 5, o = 1 }) => <path d={`M${x} ${n(y - r)}Q${n(x + r * 0.1)} ${n(y - r * 0.1)} ${n(x + r)} ${y}Q${n(x + r * 0.1)} ${n(y + r * 0.1)} ${x} ${n(y + r)}Q${n(x - r * 0.1)} ${n(y + r * 0.1)} ${n(x - r)} ${y}Q${n(x - r * 0.1)} ${n(y - r * 0.1)} ${x} ${n(y - r)}Z`} fill="#fff" opacity={o} />;
export function Pearl({ x, y, r, id, c = "#fff4ee" }) {
  return (
    <>
      <defs><Round id={id} cx={0.34} cy={0.28} r={0.86} stops={[[0, "#ffffff"], [0.24, mix(c, "#ffffff", 0.6)], [0.52, mix(c, "#f3b9cf", 0.36)], [0.74, mix(c, "#a99be0", 0.5)], [0.9, mix(c, "#7f79c4", 0.55)], [1, "#efe2ff"]]} /></defs>
      <circle cx={n(x + r * 0.12)} cy={n(y + r * 0.2)} r={n(r * 1.06)} fill="#4c1f3f" opacity="0.28" />
      <circle cx={x} cy={y} r={r} fill={`url(#${id})`} stroke="#8b6f9f" strokeWidth={n(Math.min(0.8, r * 0.09))} />
      <ellipse cx={n(x - r * 0.34)} cy={n(y - r * 0.4)} rx={n(r * 0.24)} ry={n(r * 0.17)} transform={`rotate(-38 ${n(x - r * 0.34)} ${n(y - r * 0.4)})`} fill="#fff" />
    </>
  );
}
/** A small cut stone in its setting. */
export function Stone({ x, y, r, c, id, m = GOLD }) {
  const outer = Array.from({ length: 8 }, (_, i) => at((i + 0.5) * (TAU / 8), r, x, y)), table = outer.map(([a, b]) => [x + (a - x) * 0.52, y + (b - y) * 0.52]);
  return (
    <>
      <defs><Metal id={id} m={m} /></defs>
      <circle cx={x} cy={y} r={n(r * 1.34)} fill={`url(#${id})`} stroke={m.deep} strokeWidth="0.7" />
      {outer.map((p, i) => { const q = outer[(i + 1) % 8], lit = Math.cos(((i + 1) * TAU) / 8 + 0.7); return <path key={i} d={poly([p, q, table[(i + 1) % 8], table[i]])} fill={lit > 0 ? mix(c, "#ffffff", 0.12 + lit * 0.5) : mix(c, "#3d0a33", -lit * 0.5)} />; })}
      <path d={poly(table)} fill={mix(c, "#ffffff", 0.18)} />
      <path d={poly([table[7], table[0], table[2], table[5]])} fill="#fff" opacity="0.32" />
      <circle cx={n(x - r * 0.34)} cy={n(y - r * 0.42)} r={n(r * 0.17)} fill="#fff" />
    </>
  );
}

// ---------------------------------------------------------------- the charms
export const HEART = "M50 87C37 76.500 12.500 59 12.500 36.500C12.500 23 22 14.500 33 14.500C41 14.500 47 19 50 25.500C53 19 59 14.500 67 14.500C78 14.500 87.500 23 87.500 36.500C87.500 59 63 76.500 50 87Z";
/** Red glaze over rays cut into the gold under it. */
function Heart({ c = "#ec2f57" }) {
  const rays = Array.from({ length: 58 }, (_, i) => {
    const a = (i / 58) * TAU, p = Array.from({ length: 7 }, (_, k) => at(a + Math.sin(k * 1.6) * 0.035, 4 + k * 9, 50, 45));
    return `M${p.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}`;
  });
  return (
    <Enamel d={HEART} id="h" c={c} gloss="M20.500 36C20 26 26.500 20 34 20.200C41 20.500 45 26 46.500 31.500C38 30 27.500 33 22.500 44C21.200 41.500 20.600 39 20.500 36Z">
      <path d={rays.filter((_, i) => i % 2).join("")} stroke="#fff" strokeOpacity="0.2" strokeWidth="1.5" fill="none" />
      <path d={rays.filter((_, i) => !(i % 2)).join("")} stroke="#6b0f35" strokeOpacity="0.17" strokeWidth="1.300" fill="none" />
      <circle cx="50" cy="45" r="9" fill="#ff8fa6" opacity="0.4" />
      <ellipse cx="68" cy="25" rx="7" ry="3.200" transform="rotate(28 68 25)" fill="#fff" opacity="0.6" />
      <path d="M62 71C71 63 78 54.500 80.500 44" stroke="#ffc0cc" strokeOpacity="0.6" strokeWidth="2.600" strokeLinecap="round" fill="none" />
    </Enamel>
  );
}
/** Polished gold, cut along its ridges. */
function Star() {
  const tips = Array.from({ length: 10 }, (_, i) => at((i * TAU) / 10, i % 2 ? 21.5 : 43.5, 50, 53));
  const d = rounded(tips, [9, 5]), inner = tips.map(([x, y]) => [50 + (x - 50) * 0.8, 53 + (y - 53) * 0.8]);
  return (
    <>
      <defs>
        <Metal id="sm" />
        <clipPath id="sc"><path d={rounded(inner, [7, 4])} /></clipPath>
        <Round id="sg" cx={0.35} cy={0.25} r={0.8} stops={[[0, "#fff", 0.6], [0.5, "#fff", 0], [1, "#a85e08", 0.35]]} />
      </defs>
      <Under d={d} />
      <path d={d} fill={GOLD.deep} stroke={GOLD.deep} strokeWidth="2.200" strokeLinejoin="round" />
      <path d={d} fill="url(#sm)" />
      <g clipPath="url(#sc)">
        {inner.map((p, i) => {
          const q = inner[(i + 1) % 10], a = ((i + 0.5) * TAU) / 10 + (i % 2 ? -1 : 1) * 0.9, lit = Math.cos(a + 0.75);
          return <path key={i} d={poly([[50, 53], p, q])} fill={lit > 0 ? mix("#f9c440", "#fffbe0", lit * 0.85) : mix("#f4b233", "#a35a0c", -lit * 0.72)} />;
        })}
        {inner.map(([x, y], i) => <path key={i} d={`M50 53L${n(x)} ${n(y)}`} stroke={i % 2 ? "#8d5310" : "#fffbe2"} strokeOpacity={i % 2 ? 0.45 : 0.9} strokeWidth={i % 2 ? 0.6 : 0.8} />)}
        <path d={d} fill="url(#sg)" />
      </g>
      <path d={rounded(inner, [7, 4])} fill="none" stroke="#8d5310" strokeOpacity="0.6" strokeWidth="0.7" />
      <path d={rounded(inner, [7, 4])} fill="none" stroke="#fffbe2" strokeOpacity="0.8" strokeWidth="0.7" transform="translate(.7 .9)" />
      <Stone x={50} y={53} r={6.2} c="#ff8a5c" id="ss" />
      <Glint x={39} y={36} r={8} />
      <Glint x={69} y={63} r={4} o={0.85} />
    </>
  );
}
const MOON = "M61 10.500C36 7.500 12 26 12 52C12 75.500 31 91 53 89.500C69 88.500 81.500 79.500 87 67C67.500 73 47 60 46 39.500C45.500 27 51.500 16.500 61 10.500Z";
/** Moonstone in silver, with a small star on a chain. */
function Moon() {
  const next = dice(41);
  const star = rounded(Array.from({ length: 10 }, (_, i) => at((i * TAU) / 10, i % 2 ? 4.4 : 9.4, 72, 45)), [2, 1]);
  return (
    <>
      <path d="M62 13C67.500 19 71 27 71.800 35.500" stroke={SILVER.deep} strokeWidth="1.900" fill="none" />
      <path d="M62 13C67.500 19 71 27 71.800 35.500" stroke={SILVER.pale} strokeWidth="1.100" strokeDasharray="1.700 1.100" fill="none" />
      <Enamel d={MOON} id="m" c="#6e9bf2" m={SILVER} shade="#24226b" gloss="M20 50C20 35 29 22 43 17C37 25 33 35 34 46C26 44 21.500 46 20 50Z">
        <path d="M12 62C28 48 40 60 50 72C60 82 74 80 90 66V96H12Z" fill="#b9f0ff" opacity="0.32" />
        <path d="M14 40C22 60 40 76 74 78" stroke="#f3e9ff" strokeWidth="9" strokeOpacity="0.28" fill="none" strokeLinecap="round" />
        <path d="M18 34C24 58 42 72 70 75" stroke="#fff" strokeWidth="3" strokeOpacity="0.42" fill="none" strokeLinecap="round" />
        {Array.from({ length: 26 }, (_, i) => <circle key={i} cx={n(16 + next() * 60)} cy={n(24 + next() * 62)} r={n(0.4 + next() * 0.8)} fill="#fff" opacity={n(0.3 + next() * 0.5)} />)}
        {[[27, 62, 5], [40, 74, 3.4], [22, 46, 2.600]].map(([x, y, r]) => <g key={x}><circle cx={x} cy={y} r={r} fill="#2f4fb0" opacity="0.2" /><path d={`M${x - r} ${y}A${r} ${r} 0 0 0 ${x + r} ${y}`} stroke="#fff" strokeOpacity="0.45" strokeWidth="0.900" fill="none" /></g>)}
      </Enamel>
      <defs><Metal id="mt" /></defs>
      <path d={star} transform="translate(1 1.600)" fill="#4c1f3f" opacity="0.25" />
      <path d={star} fill="url(#mt)" stroke={GOLD.deep} strokeWidth="1" strokeLinejoin="round" />
      <circle cx="69.500" cy="42" r="1.300" fill="#fff" />
    </>
  );
}
/** Five panes of violet glass between gold wires, a pearl in the middle. */
function Blossom({ c = "#a267e6" }) {
  const petal = "M50 47C40 42 31.500 28 36 17.500C38.500 11.500 45.500 10.500 50 16.500C54.500 10.500 61.500 11.500 64 17.500C68.500 28 60 42 50 47Z";
  return (
    <>
      {[0, 1, 2, 3, 4].map((i) => <g key={i} transform={`rotate(${i * 72} 50 52)`}><path d={petal} fill={GOLD.deep} stroke={GOLD.deep} strokeWidth="6.600" strokeLinejoin="round" transform="translate(0 .4)" /></g>)}
      <defs>
        <Metal id="bm" />
        <Fall id="bp" x1={0.5} y1={1} x2={0.5} y2={0} stops={[[0, mix(c, "#3a0f7a", 0.55)], [0.4, c], [0.8, mix(c, "#ffd9ff", 0.42)], [1, mix(c, "#ffffff", 0.6)]]} />
      </defs>
      {[3, 2, 4, 1, 0].map((i) => {
        const lit = Math.cos((i * TAU) / 5 + 0.7);
        return (
          <g key={i} transform={`rotate(${i * 72} 50 52)`}>
            <path d={petal} fill="url(#bp)" stroke={GOLD.mid} strokeWidth="4" strokeLinejoin="round" />
            <path d={petal} fill={lit > 0 ? "#fff" : "#2f0a66"} opacity={n(Math.abs(lit) * (lit > 0 ? 0.2 : 0.24))} />
            <path d="M50 45V24M50 39C46 35 42.500 30 41.500 24M50 39C54 35 57.500 30 58.500 24" stroke={GOLD.pale} strokeWidth="0.900" strokeOpacity="0.9" fill="none" strokeLinecap="round" />
            <path d="M50 45.400V24.400" stroke={GOLD.deep} strokeWidth="0.500" strokeOpacity="0.5" fill="none" />
            <path d="M39.500 27C38.300 22 39.800 18 42.500 16.800C44 18.500 42.500 23 39.500 27Z" fill="#fff" opacity="0.72" />
            <path d={petal} fill="none" stroke={GOLD.lit} strokeWidth="0.900" strokeOpacity={lit > 0 ? 0.95 : 0.4} strokeLinejoin="round" transform="scale(1.025) translate(-1.200 -.8)" />
            <path d={petal} fill="none" stroke={GOLD.deep} strokeWidth="0.600" strokeOpacity="0.6" transform="translate(5 4.500) scale(.9)" />
          </g>
        );
      })}
      {Array.from({ length: 12 }, (_, i) => { const [x, y] = at((i * TAU) / 12, 10.8, 50, 52); return <circle key={i} cx={n(x)} cy={n(y)} r="1.900" fill="url(#bm)" stroke={GOLD.deep} strokeWidth="0.500" />; })}
      <Pearl x={50} y={52} r={8.6} id="bq" />
    </>
  );
}
/** One big pearl on the red thread. */
function Bead() {
  return (
    <>
      <path d="M-2 52C8 57 12 57 20 53M80 53C88 57 92 57 102 52" stroke="#8a1533" strokeWidth="4.600" fill="none" />
      <path d="M-2 51.500C8 56.500 12 56.500 20 52.500M80 52.500C88 56.500 92 56.500 102 51.500" stroke="#e23556" strokeWidth="3" fill="none" />
      <path d="M-2 50.800C8 55.800 12 55.800 20 51.800M80 51.800C88 55.800 92 55.800 102 50.800" stroke="#ff9aae" strokeWidth="0.900" strokeDasharray="2 1.500" fill="none" />
      <defs>
        <Metal id="pm" x1={0.3} x2={0.7} />
        <Round id="pb" cx={0.36} cy={0.3} r={0.82} stops={[[0, "#ffffff"], [0.22, "#fdf3ff"], [0.44, "#e9d8fb"], [0.64, "#c9aef0"], [0.82, "#9c80d6"], [0.94, "#8a74cc"], [1, "#d5c6fb"]]} />
        <Fall id="pi" x1={0} y1={0.2} x2={1} y2={0.9} stops={[[0, "#ffd3e6", 0.55], [0.35, "#fff3c9", 0.3], [0.6, "#bff3ea", 0.38], [1, "#c3b4ff", 0.1]]} />
      </defs>
      <Under d="M50 18A32 32 0 1 1 49.900 18Z" />
      {[-1, 1].map((s) => <path key={s} d={`M${50 + s * 27} 34C${50 + s * 38} 40 ${50 + s * 38} 60 ${50 + s * 27} 66Z`} fill="url(#pm)" stroke={GOLD.deep} strokeWidth="1.300" strokeLinejoin="round" />)}
      <circle cx="50" cy="50" r="32" fill="url(#pb)" stroke="#7a62b4" strokeWidth="1" />
      <circle cx="50" cy="50" r="30" fill="url(#pi)" />
      <path d="M26 62C36 78 62 80 75 60C66 70 42 73 26 62Z" fill="#fff" opacity="0.34" />
      <ellipse cx="38" cy="35" rx="9.500" ry="6" transform="rotate(-36 38 35)" fill="#fff" opacity="0.95" />
      <ellipse cx="51" cy="26.500" rx="3" ry="1.700" transform="rotate(-8 51 26.500)" fill="#fff" opacity="0.8" />
    </>
  );
}
/** A brilliant, from the side: every facet with a light of its own. */
function Gem({ c = "#26b7a4" }) {
  const next = dice(73);
  const top = [[29, 16], [42, 16], [58, 16], [71, 16]], belt = [[7, 40], [21, 40], [36, 40], [50, 40], [64, 40], [79, 40], [93, 40]], tip = [50, 90], mids = [[22, 58], [39, 63], [61, 63], [78, 58]];
  const facets = [
    [belt[0], top[0], belt[1]], [top[0], belt[1], belt[2]], [top[0], top[1], belt[2]], [top[1], belt[2], belt[3]], [top[1], top[2], belt[3]], [top[2], belt[3], belt[4]], [top[2], top[3], belt[4]], [top[3], belt[4], belt[5]], [top[3], belt[5], belt[6]],
    [belt[0], belt[1], mids[0]], [belt[1], belt[2], mids[0]], [belt[2], mids[0], mids[1]], [belt[2], belt[3], mids[1]], [belt[3], mids[1], mids[2]], [belt[3], belt[4], mids[2]], [belt[4], mids[2], mids[3]], [belt[4], belt[5], mids[3]], [belt[5], belt[6], mids[3]],
    [mids[0], mids[1], tip], [mids[1], mids[2], tip], [mids[2], mids[3], tip],
  ];
  const LIGHT = [0.5, 0.75, 0.92, 0.35, 0.7, 0.1, 0.45, -0.1, -0.25, -0.1, 0.55, -0.35, 0.25, 0.8, -0.2, 0.35, -0.45, -0.3, -0.05, 0.42, -0.5];
  const d = rounded([top[0], top[3], belt[6], tip, belt[0]], [3, 3, 3.4, 4, 3.4]);
  return (
    <>
      <defs><clipPath id="gc"><path d={d} /></clipPath><Fall id="gl" stops={[[0, "#fff", 0.5], [0.4, "#fff", 0], [0.75, "#032f3c", 0.16], [1, "#8ffff0", 0.4]]} /></defs>
      <Under d={d} c="#0c3a4a" />
      <path d={d} fill={mix(c, "#04303a", 0.7)} stroke={mix(c, "#04303a", 0.78)} strokeWidth="2.600" strokeLinejoin="round" />
      <g clipPath="url(#gc)">
        {facets.map((f, i) => { const l = LIGHT[i]; return <path key={i} d={poly(f)} fill={l > 0 ? mix(c, "#f2fffb", l) : mix(c, "#053a5a", -l * 1.3)} />; })}
        {facets.slice(9).map((f, i) => { const w = [next(), next(), next()], s = w[0] + w[1] + w[2], q = [0, 1].map((k) => (f[0][k] * w[0] + f[1][k] * w[1] + f[2][k] * w[2]) / s); return <path key={i} d={poly([f[i % 3], f[(i + 1) % 3], q])} fill={i % 2 ? "#e8fffa" : "#066a78"} opacity={i % 2 ? 0.36 : 0.26} />; })}
        <path d={facets.map(poly).join("")} fill="none" stroke="#f4fffd" strokeWidth="0.700" strokeOpacity="0.75" />
        <path d={d} fill="url(#gl)" />
        <path d="M7 40H93" stroke="#fff" strokeWidth="1.300" strokeOpacity="0.8" />
        <path d="M7 41.200H93" stroke="#064e5c" strokeWidth="0.700" strokeOpacity="0.5" />
      </g>
      <Glint x={33} y={26} r={9} />
      <Glint x={71} y={52} r={5} o={0.9} />
    </>
  );
}
/** A small bell of rose gold, with a band of beads and a heart struck into it. */
function Bell() {
  const m = { lit: "#fff6e4", pale: "#ffd3a1", mid: "#f09a4e", low: "#c4602a", deep: "#7b3110", back: "#ffbe86" };
  const d = "M50 16C66 16 73.500 28 74 43C74.500 58 78 64 85 70.500C88.500 74 87 79 82 79H18C13 79 11.500 74 15 70.500C22 64 25.500 58 26 43C26.500 28 34 16 50 16Z";
  return (
    <>
      <defs>
        <linearGradient id="lb" x1="0" y1="0.150" x2="1" y2="0">{[[0, m.low], [0.12, m.mid], [0.27, m.lit], [0.38, m.pale], [0.55, m.mid], [0.76, m.low], [0.88, mix(m.low, m.deep, 0.5)], [0.96, m.back], [1, m.mid]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
        <Metal id="lm" m={m} />
        <clipPath id="lc"><path d={d} /></clipPath>
        <Fall id="ld" x1={0.5} x2={0.5} stops={[[0, "#fff", 0.35], [0.3, "#fff", 0], [0.72, m.deep, 0], [1, m.deep, 0.42]]} />
      </defs>
      <Under d={d} />
      <circle cx="50" cy="11" r="6" fill="none" stroke={m.deep} strokeWidth="5" />
      <circle cx="50" cy="11" r="6" fill="none" stroke="url(#lm)" strokeWidth="3" />
      <ellipse cx="50" cy="80" rx="13" ry="10" fill={m.deep} />
      <circle cx="50" cy="83" r="8" fill="url(#lm)" stroke={m.deep} strokeWidth="1.300" />
      <ellipse cx="47" cy="80" rx="2.400" ry="1.500" fill="#fff" opacity="0.9" />
      <path d={d} fill="url(#lb)" stroke={m.deep} strokeWidth="2" strokeLinejoin="round" />
      <g clipPath="url(#lc)">
        <path d={d} fill="url(#ld)" />
        <path d="M10 66.500C30 72.500 70 72.500 90 66.500V80H10Z" fill="url(#lb)" />
        <path d="M10 66.500C30 72.500 70 72.500 90 66.500" stroke={m.deep} strokeWidth="1.100" strokeOpacity="0.8" fill="none" />
        <path d="M10 67.900C30 73.900 70 73.900 90 67.900" stroke={m.lit} strokeWidth="0.900" strokeOpacity="0.9" fill="none" />
        <path d="M22 30C34 34.500 66 34.500 78 30" stroke={m.deep} strokeWidth="0.900" strokeOpacity="0.6" fill="none" />
        <path d="M22 31.200C34 35.700 66 35.700 78 31.200" stroke={m.lit} strokeWidth="0.700" strokeOpacity="0.8" fill="none" />
        {Array.from({ length: 13 }, (_, i) => { const t = (i - 6) / 6, x = 50 + 24.5 * Math.sin(t * 1.35), y = 63.6 - 3.6 * t * t; return <g key={i}><circle cx={n(x + 0.4)} cy={n(y + 0.6)} r={n(1.9 * Math.cos(t) ** 0.5 + 0.2)} fill={m.deep} opacity="0.55" /><circle cx={n(x)} cy={n(y)} r={n(1.7 * Math.cos(t) ** 0.5)} fill={m.pale} /><circle cx={n(x - 0.5)} cy={n(y - 0.6)} r="0.600" fill="#fff" /></g>; })}
        <path d="M33 26C30.500 36 31 48 28 60" stroke="#fff" strokeWidth="4" strokeOpacity="0.55" strokeLinecap="round" fill="none" />
      </g>
      <g transform="translate(43 38) scale(.18)">
        <path d={HEART} fill={m.deep} transform="translate(-3 -4)" opacity="0.8" />
        <path d={HEART} fill="#ff6d84" stroke={m.lit} strokeWidth="5" />
        <path d="M24 34C25 26 31 23 38 25" stroke="#fff" strokeWidth="7" strokeLinecap="round" fill="none" />
      </g>
    </>
  );
}
/** A bow of satin: loops one sees into, folds that run out from the knot. */
function Bow({ c = "#f56f9f" }) {
  const deep = mix(c, "#8a0f4c", 0.55), dark = mix(c, "#7a0b45", 0.78), pale = mix(c, "#ffffff", 0.62);
  const loop = "M46 41C36 24 17 14 8.500 21C3 26 3.500 50 9 57C16 64 36 58 46 50Z", hole = "M41 43.500C32 32 19 25 13.500 28.500C10 32 11 45 15 48.500C21 52 33 49.500 41 46.500Z", tail = "M46 49C39 60 32 73 23.500 83.500L36.500 81L42 92C48 80 51.500 66 53 52Z";
  const side = (k) => (
    <g key={k} transform={k ? "matrix(-1 0 0 1 100 0)" : undefined}>
      <path d={tail} fill={`url(#wt${k})`} stroke={dark} strokeWidth="1.200" strokeLinejoin="round" />
      <path d="M47.500 54C43 65 37 75 31.500 81.500M50 56C47.500 68 44 79 41 86" stroke={deep} strokeWidth="1.100" strokeOpacity="0.6" fill="none" />
      <path d="M45 58C41 67 35.500 75 30 80.500" stroke={pale} strokeWidth="2.200" strokeOpacity={k ? 0.35 : 0.75} fill="none" strokeLinecap="round" />
      <path d={loop} fill={`url(#wl${k})`} stroke={dark} strokeWidth="1.200" strokeLinejoin="round" />
      <path d={hole} fill="url(#wh)" stroke={dark} strokeWidth="0.700" strokeOpacity="0.7" />
      <path d="M40 45C32 38 23 33.500 14.500 33M40 45.500C31 42.500 22 41 13 42.500" stroke={dark} strokeWidth="0.800" strokeOpacity="0.55" fill="none" />
      <path d="M45 43C35 29 20 19 11 22.500M45.500 45C34 27.500 18 20.500 9 28" stroke={pale} strokeWidth="1.500" strokeOpacity={k ? 0.5 : 0.9} fill="none" strokeLinecap="round" />
      <path d="M46 48C36 54.500 20 59 11.500 54.500M46 49.200C38 55.500 28 58.800 18 59" stroke={deep} strokeWidth="1" strokeOpacity="0.65" fill="none" />
      <path d="M44 48C34 53 22 55.500 13.500 52" stroke={pale} strokeWidth="1.200" strokeOpacity="0.6" fill="none" strokeLinecap="round" />
    </g>
  );
  const all = `${loop}${tail}M54 41C64 24 83 14 91.500 21C97 26 96.500 50 91 57C84 64 64 58 54 50ZM54 49C61 60 68 73 76.500 83.500L63.500 81L58 92C52 80 48.500 66 47 52Z`;
  return (
    <>
      <defs>
        {[0, 1].map((k) => (
          <g key={k}>
            <Fall id={`wl${k}`} x1={0.15} y1={0} x2={0.6} y2={1} stops={[[0, mix(c, "#ffffff", k ? 0.36 : 0.5)], [0.35, c], [0.62, mix(c, deep, k ? 0.6 : 0.4)], [0.82, mix(c, "#ffffff", 0.2)], [1, deep]]} />
            <Fall id={`wt${k}`} x1={0.7} y1={0} x2={0.3} y2={1} stops={[[0, dark], [0.25, deep], [0.6, mix(c, "#ffffff", k ? 0.05 : 0.25)], [1, mix(c, deep, 0.3)]]} />
          </g>
        ))}
        <Fall id="wh" x1={0} y1={0} x2={1} y2={0.4} stops={[[0, mix(c, deep, 0.5)], [0.5, deep], [1, dark]]} />
        <Fall id="wk" x1={0.1} y1={0} x2={0.7} y2={1} stops={[[0, pale], [0.4, c], [1, deep]]} />
      </defs>
      <Under d={all} />
      {side(0)}
      {side(1)}
      <path d="M42.500 37C46 34.500 54 34.500 57.500 37C60 42 60 49 57.500 54C54 56.500 46 56.500 42.500 54C40 49 40 42 42.500 37Z" fill="url(#wk)" stroke={dark} strokeWidth="1.200" />
      <path d="M45.500 38C44.300 43 44.300 48 45.500 53M50.500 37C49.800 43 49.800 48 50.500 54M55 38C55.600 43 55.600 48 55 53" stroke={deep} strokeWidth="0.900" strokeOpacity="0.6" fill="none" />
      <path d="M43.800 40C43.200 43 43.200 46 43.700 49" stroke="#fff" strokeWidth="1.700" strokeOpacity="0.85" strokeLinecap="round" fill="none" />
    </>
  );
}
/** The crown: gold over red velvet, stones in the band, pearls on the points. `top`: a charm it carries. */
function Crown({ stone = "#e8315a", velvet = "#c21f45" }) {
  const front = "M15.500 74L8.500 35.500C16 43.500 24 50 29 50.500C32 42.500 34 34.500 34.500 27.500C38 38.500 43.500 46 50 46.500C56.500 46 62 38.500 65.500 27.500C66 34.500 68 42.500 71 50.500C76 50 84 43.500 91.500 35.500L84.500 74C64 81 36 81 15.500 74Z";
  const band = "M14 69.500C35 77 65 77 86 69.500L84.200 82.500C64 90.500 36 90.500 15.800 82.500Z";
  return (
    <>
      <defs>
        <Metal id="cm" x1={0} y1={0} x2={1} y2={0.7} />
        <linearGradient id="cb" x1="0" x2="1" y1="0" y2="0">{[[0, GOLD.low], [0.14, GOLD.mid], [0.3, GOLD.lit], [0.44, GOLD.pale], [0.62, GOLD.mid], [0.84, GOLD.low], [0.95, GOLD.back], [1, GOLD.mid]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
        <Round id="cv" cx={0.4} cy={0.3} r={0.8} stops={[[0, mix(velvet, "#ff8fa3", 0.5)], [0.5, velvet], [1, mix(velvet, "#3d0220", 0.6)]]} />
        <clipPath id="cc"><path d={front} /></clipPath>
      </defs>
      <Under d={`${front}${band}`} />
      <path d="M22 72C16 44 34 33 50 33C66 33 84 44 78 72Z" fill="url(#cv)" stroke={mix(velvet, "#3d0220", 0.7)} strokeWidth="1" />
      <path d="M36 37C31 46 30 58 32 70M64 37C69 46 70 58 68 70M50 33V68" stroke={mix(velvet, "#3d0220", 0.55)} strokeWidth="1.600" strokeOpacity="0.5" fill="none" />
      <path d={front} fill="url(#cm)" stroke={GOLD.deep} strokeWidth="2" strokeLinejoin="round" />
      <g clipPath="url(#cc)">
        <path d="M50 45V80M29 50L26 80M71 50L74 80" stroke={GOLD.deep} strokeWidth="0.800" strokeOpacity="0.45" />
        <path d="M34.500 27C38 38 43.500 44.500 50 45L48 80H28L29 50C32 42 34 34 34.500 27Z" fill="#fff" opacity="0.28" />
        <path d="M65.500 27C66 34 68 42 71 50L73 80H88L91.500 37.500C84 45 76 50.500 71 50Z" fill={GOLD.low} opacity="0.32" />
        {[[34.5, 55.5], [50, 61.5], [65.5, 55.5]].map(([x, y], i) => <path key={i} d={`M${x} ${y - 6}C${x + 5} ${y - 2} ${x + 5} ${y + 3} ${x} ${y + 8}C${x - 5} ${y + 3} ${x - 5} ${y - 2} ${x} ${y - 6}Z`} fill={GOLD.pale} stroke={GOLD.deep} strokeWidth="0.700" strokeOpacity="0.7" />)}
      </g>
      <path d={front} fill="none" stroke={GOLD.lit} strokeWidth="0.900" strokeOpacity="0.9" transform="translate(.9 1.300)" strokeDasharray="60 16 40 400" />
      <path d={band} fill="url(#cb)" stroke={GOLD.deep} strokeWidth="1.800" strokeLinejoin="round" />
      <path d="M15.500 71.600C36 78.600 64 78.600 84.500 71.600M16.600 80.600C36 87.800 64 87.800 83.400 80.600" stroke={GOLD.lit} strokeWidth="0.800" strokeOpacity="0.85" fill="none" />
      {[[34.500, 56, 3.200], [50, 62, 3.600], [65.500, 56, 3.200]].map(([x, y, r], i) => <Stone key={i} x={x} y={y} r={r} c={i === 1 ? stone : "#5aa9f2"} id={`cs${i}`} />)}
      {[[23.500, 79, 2.600, "#39c0a0"], [36.500, 81.800, 2.900, stone], [50, 82.700, 3.400, "#5aa9f2"], [63.500, 81.800, 2.900, stone], [76.500, 79, 2.600, "#39c0a0"]].map(([x, y, r, c], i) => <Stone key={i} x={x} y={y} r={r} c={c} id={`ct${i}`} />)}
      {[[8.500, 32.500, 4.200], [34.500, 23.500, 5], [65.500, 23.500, 5], [91.500, 32.500, 4.200]].map(([x, y, r], i) => <Pearl key={i} x={x} y={y} r={r} id={`cp${i}`} />)}
      <Glint x={29} y={60} r={6} />
    </>
  );
}
const KITTY = "M21 46L17.500 16.500C17 12 20.500 10.500 23.800 13L39 24.500C46 22.500 54 22.500 61 24.500L76.200 13C79.500 10.500 83 12 82.500 16.500L79 46C84 53 86 59 85 66C82.500 80 68 87.500 50 87.500C32 87.500 17.500 80 15 66C14 59 16 53 21 46Z";
/** A cat's face in glaze and gold wire. */
function Kitty({ c = "#f79a45" }) {
  const brown = "#5a2410";
  return (
    <Enamel d={KITTY} id="k" c={c} shade="#8a2f0a" gloss="M26 47C31 35 42 29.500 54 30.500C45 34 36 40 32 52C28 53 25.500 51 26 47Z">
      <path d="M22 18L25.500 38L36 27ZM78 18L74.500 38L64 27Z" fill="#ffc9cf" stroke={GOLD.mid} strokeWidth="1.200" strokeLinejoin="round" />
      <path d="M46.500 22C46 29 47.500 35 50 39.500C52.500 35 54 29 53.500 22ZM37 24C37.500 30 39.500 34 42.500 36.500C43 32 42.500 27 41.500 23ZM63 24C62.500 30 60.500 34 57.500 36.500C57 32 57.500 27 58.500 23Z" fill="#d8621f" stroke={GOLD.pale} strokeWidth="0.900" strokeLinejoin="round" />
      <path d="M13 56L27 58.500M14 65L27 64.500M87 56L73 58.500M86 65L73 64.500" stroke="#d8621f" strokeWidth="3.400" strokeLinecap="round" />
      <path d="M50 60C57 60 60 63.500 66 67C69 70 67 77 62 81C58 84 54 85 50 85C46 85 42 84 38 81C33 77 31 70 34 67C40 63.500 43 60 50 60Z" fill="#fff4e4" />
      <ellipse cx="25.500" cy="69" rx="6" ry="3.800" fill="#ff7d86" opacity="0.55" />
      <ellipse cx="74.500" cy="69" rx="6" ry="3.800" fill="#ff7d86" opacity="0.55" />
      {[34.500, 65.500].map((x) => <g key={x}><ellipse cx={x} cy="56" rx="5.200" ry="6.400" fill={brown} /><ellipse cx={x} cy="59.600" rx="3" ry="1.800" fill="#9a4a20" /><circle cx={x - 1.700} cy="53.400" r="2" fill="#fff" /><circle cx={x + 1.900} cy="58.600" r="0.900" fill="#fff" /></g>)}
      <path d="M46.600 64.500C48.500 63.400 51.500 63.400 53.400 64.500C53 67 51.500 68.500 50 69C48.500 68.500 47 67 46.600 64.500Z" fill="#e8476a" stroke={brown} strokeWidth="0.800" />
      <path d="M50 69V71.500C49 75.500 44.500 76 42.500 73.500M50 71.500C51 75.500 55.500 76 57.500 73.500" stroke={brown} strokeWidth="1.700" strokeLinecap="round" fill="none" />
    </Enamel>
  );
}
/** Four leaves of jade in gold, one drop on them. */
function Clover({ c = "#3fae68" }) {
  const leaf = "M50 47C36 41.500 26.500 28.500 31.500 19C35 12 45.500 12 50 21.500C54.500 12 65 12 68.500 19C73.500 28.500 64 41.500 50 47Z";
  return (
    <>
      <defs><Fall id="vl" x1={0.3} y1={0} x2={0.6} y2={1} stops={[[0, mix(c, "#f3ffd9", 0.6)], [0.45, c], [1, mix(c, "#04402f", 0.62)]]} /><Metal id="vm" /></defs>
      <path d="M51 52C52 66 57 80 68 91" stroke={GOLD.deep} strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M51 52C52 66 57 80 68 91" stroke="url(#vm)" strokeWidth="4" strokeLinecap="round" fill="none" />
      {[0, 1, 2, 3].map((i) => <g key={i} transform={`rotate(${i * 90 - 8} 50 50)`}><path d={leaf} fill="#4c1f3f" opacity="0.14" stroke="#4c1f3f" strokeWidth="6" transform={["translate(1.600 2.600)", "translate(2.600 -1.600)", "translate(-1.600 -2.600)", "translate(-2.600 1.600)"][i]} /></g>)}
      {[2, 1, 3, 0].map((i) => (
        <g key={i} transform={`rotate(${i * 90 - 8} 50 50)`}>
          <path d={leaf} fill={GOLD.deep} stroke={GOLD.deep} strokeWidth="5.400" strokeLinejoin="round" />
          <path d={leaf} fill="url(#vl)" stroke={GOLD.mid} strokeWidth="3.600" strokeLinejoin="round" />
          <path d={leaf} fill={[1, 0, 0, 1][i] ? "#fff" : "#04402f"} opacity={[0.1, 0.12, 0.2, 0.08][i]} />
          <path d="M50 45V24M50 40C44 36.500 39 31.500 36.500 24.500M50 40C56 36.500 61 31.500 63.500 24.500M50 33C46.500 30.500 44 26.500 43 21.500M50 33C53.500 30.500 56 26.500 57 21.500" stroke={mix(c, "#f3ffd9", 0.75)} strokeOpacity="0.75" strokeWidth="1" fill="none" strokeLinecap="round" />
          <path d={leaf} fill="none" stroke={GOLD.lit} strokeOpacity="0.8" strokeWidth="0.800" transform="translate(-1 -.6) scale(1.018)" strokeDasharray="40 60" />
          <path d={leaf} fill="none" stroke={GOLD.deep} strokeOpacity="0.6" strokeWidth="0.600" transform="translate(4.500 3.200) scale(.91)" />
        </g>
      ))}
      <path d="M34 24.500C32.500 21 34 17.500 37.500 17C41 17.500 40 23 34 24.500Z" fill="#fff" opacity="0.85" />
      <circle cx="50" cy="50" r="4.600" fill="url(#vm)" stroke={GOLD.deep} strokeWidth="0.900" />
      <circle cx="48.600" cy="48.400" r="1.300" fill="#fff" />
      <defs><Round id="vd" cx={0.62} cy={0.7} r={0.7} stops={[[0, "#fff", 0.85], [0.5, "#d8fff0", 0.35], [1, "#04402f", 0.35]]} /></defs>
      <path d="M71 36C75 36 77.500 39 77 42.500C76.500 46 73 48 69.500 47C66.500 46 65.500 42.500 67 39.500C68 37.500 69.500 36 71 36Z" fill="url(#vd)" stroke="#04402f" strokeOpacity="0.4" strokeWidth="0.600" />
      <circle cx="69.800" cy="39.800" r="1.400" fill="#fff" />
    </>
  );
}

export const CHARM = { heart: Heart, star: Star, moon: Moon, blossom: Blossom, kitty: Kitty, clover: Clover, bead: Bead, bell: Bell, bow: Bow, gem: Gem, crown: Crown };
/** For looking at all of them. */
export const One = ({ of, ...rest }) => { const Art = CHARM[of]; return <Art {...rest} />; };
/** A charm on the page. `kind`: its name in `CHARM`; `look`: other colours. */
export function Charm({ kind, size = 48, look, className = "", now = false }) {
  return <Painted id={`charm:${kind}${look ? JSON.stringify(look) : ""}`} box={[0, 0, 100, 100]} width={size} className={className} now={now}><One of={kind} {...look} /></Painted>;
}
