// A string of small lights between two things that really carry it (the garden where the two of them are together): tied round
// one end and through the ring at the other, each with a small knot and a loose end. The cord hangs as a cord does: it's drawn
// down where the heart hangs, and has a little belly on both sides of it. The lights hang straight down from it on short
// wires: plain glass by day, warm at night, with their light on what's under them.
import { memo } from "react";
import { between as mixed } from "./sky.js";

const r = (n) => Math.round(n * 10) / 10;
/** The cord from `a` to `b` with something hanging in its middle, `drop` under the line between them: its path, and any point of it. */
export function cordOf(a, b, drop = 12) {
  const heart = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + drop];
  // Each half: a quadratic whose middle lies a little under the straight line.
  const belly = ([x1, y1], [x2, y2]) => [(x1 + x2) / 2, (y1 + y2) / 2 + drop * 0.34];
  const halves = [[a, belly(a, heart), heart], [heart, belly(heart, b), b]];
  const point = (t) => { const [p, m, q] = halves[t < 0.5 ? 0 : 1]; const u = t < 0.5 ? t * 2 : t * 2 - 1; return [0, 1].map((k) => (1 - u) ** 2 * p[k] + 2 * (1 - u) * u * m[k] + u * u * q[k]); };
  const d = `M${a.map(r).join(" ")}${halves.map(([, m, q]) => `Q${m.map(r).join(" ")} ${q.map(r).join(" ")}`).join("")}`;
  return { d, at: point, heart };
}

const SPOTS = [0.085, 0.185, 0.29, 0.395, 0.605, 0.71, 0.815, 0.915];
const RED = "#c92a48", DEEP = "#8a1a34";
/** `from` and `to`: where it's tied; `lies`: how the bough lies at the first end (degrees); `lit`: how dark it is, 0 to 1; `floor`: how high the ground is. */
export const LightString = memo(function LightString({ id, cord, from, to, lies = 0, lit, floor }) {
  const on = lit > 0.3;
  const night = Math.max(0, Math.min(1, (lit - 0.25) / 0.6));
  const [red, deep] = [mixed(RED, "#e2566c", night * 0.7), mixed(DEEP, "#6a1a3a", night)];
  const [mx] = cord.heart, wide = Math.abs(to[0] - from[0]) / 2;
  const way = Math.sign(to[0] - from[0]) || 1;
  const both = (d, w = 1.5) => <><path d={d} stroke={deep} strokeWidth={w + 1.100} /><path d={d} stroke={red} strokeWidth={w} /></>;
  return (
    <>
      <defs>
        <radialGradient id={`${id}-bulb`}><stop offset="0" stopColor="#ffe9ad" stopOpacity=".78" /><stop offset=".38" stopColor="#ffdc93" stopOpacity=".34" /><stop offset="1" stopColor="#ffd184" stopOpacity="0" /></radialGradient>
        <radialGradient id={`${id}-warm`}><stop offset="0" stopColor="#ffd98c" stopOpacity=".5" /><stop offset=".55" stopColor="#ffcf80" stopOpacity=".2" /><stop offset="1" stopColor="#ffc873" stopOpacity="0" /></radialGradient>
      </defs>
      {on && (
        <>
          <ellipse cx={r(mx)} cy={floor - 40} rx={r(wide * 1.080)} ry="62" fill={`url(#${id}-warm)`} opacity={r(night * 5) / 10} />
          <ellipse cx={r(mx)} cy={floor + 6} rx={r(wide * 1.150)} ry="17" fill={`url(#${id}-warm)`} opacity={r(night * 9) / 10} />
        </>
      )}
      {SPOTS.map((t, i) => {
        const [x, y] = cord.at(t);
        const other = i % 2;
        return (
          <g key={i} transform={`translate(${r(x)} ${r(y)})`}>
            {on && <circle cy="7.400" r="11" fill={`url(#${id}-bulb)`} opacity={r(0.35 + night * 0.65)} />}
            <path d="M0 0V3.400" stroke={deep} strokeWidth="1" />
            <path d="M0 4.900C3.300 6 3.100 9.700 0 11.900-3.100 9.700-3.300 6 0 4.900Z" fill={on ? (other ? "#ffd79c" : "#fff0bb") : other ? "#f2c3b4" : "#f8ecd0"} stroke={on ? "#c98a4e" : "#8a5a52"} strokeWidth=".8" strokeLinejoin="round" />
            {on ? <path d="M0 6.800C1.300 7.500 1.200 9 0 10-1.200 9-1.300 7.500 0 6.800Z" fill="#fffbe8" /> : <path d="M-1.300 7.200C-1.600 8-1.300 9-.8 9.600" fill="none" stroke="#fff" strokeWidth=".8" strokeLinecap="round" />}
            <path d="M-1.400 3.100H1.400V5.400H-1.400Z" fill={mixed("#6b3a48", "#4a2a4e", night)} />
          </g>
        );
      })}
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {both(cord.d, 1.400)}
        {/* Twice round the bough, a knot under it, and what was left over. */}
        <g transform={`translate(${r(from[0])} ${r(from[1])})`}>
          {both(`M${way * 0.6} 1.800C${way * -0.4} 4.500 ${way * -2.600} 6 ${way * -1.700} 9.800`, 1.100)}
          <g transform={`rotate(${r(lies)})`}>{both("M-2.300-2.700C-1.300-3.600-.7 2-1.700 2.900M.6-2.800C1.600-3.500 2 1.900 1 2.800", 1.300)}</g>
          <circle cx={way * 0.5} cy="2.100" r="1.700" fill={red} stroke={deep} strokeWidth=".8" />
        </g>
        {/* Through the ring, a knot before it. */}
        <g transform={`translate(${r(to[0])} ${r(to[1])})`}>
          {both(`M${way * -2.200} 1.200C${way * -3.200} 4.500 ${way * -1.200} 6.500 ${way * -2.800} 9.600`, 1.100)}
          {both(`M${way * -2.600} .6C${way * -1.400} -1.600 ${way * 0.9} -1.500 ${way * 0.8} .3S${way * -1.200} 1.900 ${way * -2.600} .6`, 1.100)}
          <circle cx={way * -2.600} cy=".9" r="1.700" fill={red} stroke={deep} strokeWidth=".8" />
        </g>
      </g>
    </>
  );
});
