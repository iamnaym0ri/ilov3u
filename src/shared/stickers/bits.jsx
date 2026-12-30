// Small things several stickers have: a place, eyes, a glossy heart, flowers and leaves. Each with an `id`, so it can stand there twice.
import { mix } from "../../world/play/games/artsy/bouquet/colour.js";
import { Fall, HEART, Round, dice, n } from "../../world/play/games/_solo/charms.jsx";

export const At = ({ x = 0, y = 0, s = 1, turn = 0, children }) => <g transform={`translate(${x} ${y})${turn ? ` rotate(${turn})` : ""}${s === 1 ? "" : ` scale(${s})`}`}>{children}</g>;
export const Eyes = ({ x, y, wide, r = 4.200, c = "#3a1f2e" }) => [-1, 1].map((k) => <g key={k} transform={`translate(${x + k * wide} ${y})`}><ellipse rx={r} ry={n(r * 1.180)} fill={c} /><ellipse cy={n(r * 0.45)} rx={n(r * 0.7)} ry={n(r * 0.6)} fill="#8a5a5e" opacity=".5" /><circle cx={n(-r * 0.34)} cy={n(-r * 0.45)} r={n(r * 0.4)} fill="#fff" /><circle cx={n(r * 0.36)} cy={n(r * 0.42)} r={n(r * 0.18)} fill="#fff" opacity=".9" /></g>);
/** `s`: its width. */
export const Heart = ({ x, y, s, id, c = "#e8315a", line = mix(c, "#4a0520", 0.55), turn = 0 }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${n(s / 75)}) translate(-50 -50)`}>
    <defs><Round id={id} cx={0.3} cy={0.2} r={0.95} stops={[[0, mix(c, "#ffffff", 0.55)], [0.4, c], [1, mix(c, "#5a0526", 0.45)]]} /></defs>
    <path d={HEART} fill={`url(#${id})`} stroke={line} strokeWidth={n(82 / s + 1)} strokeLinejoin="round" /><path d="M22 41C20 30 26 22.500 35 22" stroke="#fff" strokeWidth="7" strokeOpacity=".9" fill="none" strokeLinecap="round" />
  </g>
);
export const Leaf = ({ x, y, s = 1, turn = 0, id, c = "#6cb67a" }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
    <defs><Fall id={id} x1={0} x2={1} y2={0.4} stops={[[0, mix(c, "#f2ffd2", 0.5)], [0.5, c], [1, mix(c, "#0e4030", 0.35)]]} /></defs>
    <path d="M0 0C-9 -4 -10.500 -15 0 -26C10.500 -15 9 -4 0 0Z" fill={`url(#${id})`} stroke={mix(c, "#0c3a26", 0.65)} strokeWidth="1.200" strokeLinejoin="round" /><path d="M0 -1V-21M0 -6L-4.500 -10.500M0 -6L4.500 -10.500M0 -12L-4 -16.500M0 -12L4 -16.500" stroke={mix(c, "#f6ffe0", 0.7)} strokeWidth=".8" fill="none" strokeLinecap="round" />
  </g>
);
/** A rose from above, 26 across: petal round petal, each a little deeper. */
export const Rose = ({ x, y, s = 1, id, c = "#ef6d92", turn = 0 }) => {
  const line = mix(c, "#4a0a30", 0.55), ring = [[0, 12.500, 5], [36, 8.400, 5], [10, 4.600, 3]];
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <defs><Round id={id} cx={0.4} cy={0.15} r={1} stops={[[0, mix(c, "#ffffff", 0.65)], [0.5, c], [1, mix(c, "#7a1040", 0.4)]]} /></defs>
      {ring.map(([from, r, many]) => Array.from({ length: many }, (_, i) => <path key={`${r}${i}`} transform={`rotate(${from + (i * 360) / many})`} d={`M${n(-r * 0.62)} ${n(-r * 0.3)}C${n(-r * 0.95)} ${n(-r * 0.95)} ${n(-r * 0.35)} ${n(-r * 1.12)} 0 ${n(-r * 1.04)}C${n(r * 0.35)} ${n(-r * 1.12)} ${n(r * 0.95)} ${n(-r * 0.95)} ${n(r * 0.62)} ${n(-r * 0.3)}C${n(r * 0.3)} 0 ${n(-r * 0.3)} 0 ${n(-r * 0.62)} ${n(-r * 0.3)}Z`} fill={`url(#${id})`} stroke={line} strokeWidth=".9" strokeLinejoin="round" />))}
      <path d="M-2 .5C-2 -2.500 2.300 -2.700 2.300 .2C2.300 2.300 -.4 2.400 -.5 .6" stroke={line} strokeWidth="1" fill="none" strokeLinecap="round" /><path d="M-8.500 -6.500C-7 -9 -4.500 -10.500 -2 -11" stroke="#fff" strokeWidth="1.400" strokeOpacity=".8" fill="none" strokeLinecap="round" />
    </g>
  );
};
/** A daisy, 24 across. */
export const Daisy = ({ x, y, s = 1, id, c = "#fff6ec", heart = "#f5b93c", turn = 0, petals = 11 }) => {
  const line = mix(c, "#7a4a6a", 0.55), r = dice(petals * 7 + 3);
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      <defs><linearGradient id={id} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="-2" y2="-12"><stop offset="0" stopColor={mix(c, "#b06a90", 0.45)} /><stop offset=".55" stopColor={c} /><stop offset="1" stopColor={mix(c, "#ffffff", 0.6)} /></linearGradient><Round id={`${id}c`} stops={[[0, mix(heart, "#ffffff", 0.6)], [0.55, heart], [1, mix(heart, "#6a2a00", 0.45)]]} /></defs>
      {Array.from({ length: petals }, (_, i) => <path key={i} d={`M0 -2C-3.600 -5 -3.700 ${n(-10 - r())} 0 ${n(-11.400 - r() * 1.200)}C3.700 -10.400 3.600 -5 0 -2Z`} transform={`rotate(${n((i * 360) / petals + r() * 7)})`} fill={`url(#${id})`} stroke={line} strokeWidth=".8" strokeLinejoin="round" />)}
      <circle r="4" fill={`url(#${id}c)`} stroke={mix(heart, "#4a1a00", 0.6)} strokeWidth=".9" />{[0, 1, 2, 3, 4, 5].map((i) => <circle key={i} cx={n(Math.cos(i * 1.050) * 2.200)} cy={n(Math.sin(i * 1.050) * 2.200)} r=".55" fill={mix(heart, "#4a1a00", 0.55)} />)}
    </g>
  );
};
/** A sprig of lavender, 44 tall, its foot at 0, 0. */
export const Lavender = ({ x, y, s = 1, turn = 0, c = "#9a7be0" }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
    <path d="M0 0V-26" stroke="#3f7a4d" strokeWidth="1.800" strokeLinecap="round" />
    {[0, 1, 2, 3, 4, 5].map((i) => [-1, 1].map((k) => <ellipse key={`${i}${k}`} cx={k * (3 - i * 0.35)} cy={-19 - i * 4.100} rx="2.700" ry="3.300" transform={`rotate(${k * 28} ${k * (3 - i * 0.35)} ${-19 - i * 4.100})`} fill={i % 2 ? c : mix(c, "#ffffff", 0.3)} stroke={mix(c, "#24104a", 0.6)} strokeWidth=".8" />))}<ellipse cy="-43" rx="2.200" ry="3.200" fill={mix(c, "#ffffff", 0.35)} stroke={mix(c, "#24104a", 0.6)} strokeWidth=".8" />
  </g>
);
