// What the little notes' envelopes are drawn with: one light from above left, shadows in each paper's own deep tone (notes.css), and a few
// small things several of them have. Plain functions, no hooks.
export const n2 = (n) => Math.round(n * 100) / 100;
export const range = (n) => Array.from({ length: n }, (_, i) => i);
/** A line in the paper's own ink. */
export const line = (width = 0.8, stroke = "var(--nl)") => ({ fill: "none", stroke, strokeWidth: width, strokeLinecap: "round", strokeLinejoin: "round" });
/** Numbers that look thrown but are the same each time. */
export const seeded = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** A gradient in the box's own units: stops are [where, colour, how thick]. */
export const Tones = ({ id, at = [0, 32, 0, 146], stops, round }) => {
  const [x1, y1, x2, y2] = at, list = stops.map(([offset, stopColor, stopOpacity = 1]) => <stop key={offset} offset={offset} stopColor={stopColor} stopOpacity={stopOpacity} />);
  return round ? <radialGradient id={id} gradientUnits="userSpaceOnUse" cx={round[0]} cy={round[1]} r={round[2]}>{list}</radialGradient> : <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>{list}</linearGradient>;
};
/** The shadow something throws on what's under it: close and soft, in the paper's deep tone. */
export const Cast = ({ d, x = 0.6, y = 2.4, deep = 0.2, tone = "var(--ne-s)" }) => (
  <g fill={tone}>
    <path d={d} transform={`translate(${x * 1.8} ${y * 1.9})`} opacity={deep * 0.45} />
    <path d={d} transform={`translate(${x} ${y})`} opacity={deep} />
  </g>
);
/**
 * A piece of paper (or cloth, or bread): its ground, the light on it and the shade towards its foot, what's printed on it, a lit rim, its
 * line. `at`: from where to where the light falls.
 */
export function Sheet({ id, d, fill = "var(--n)", at = [50, 26, 118, 152], lit = 0.6, dim = 0.2, rim = 0.9, rimAt = [0, 30, 40, 120], edge = 1.25, ink = "var(--nl)", light = "var(--ne-h)", dusk = "var(--ne-s)", children }) {
  return (
    <>
      <Tones id={`${id}l`} at={at} stops={[[0, light, lit], [0.46, light, 0], [0.54, dusk, 0], [1, dusk, dim]]} />
      <Tones id={`${id}r`} at={rimAt} stops={[[0, light, rim], [1, light, rim * 0.12]]} />
      <clipPath id={`${id}c`}><path d={d} /></clipPath>
      <path d={d} fill={fill} />
      <path d={d} fill={`url(#${id}l)`} />
      <g clipPath={`url(#${id}c)`}>
        {children}
        {rim > 0 && <path d={d} fill="none" stroke={`url(#${id}r)`} strokeWidth={edge + 2.4} strokeLinejoin="round" />}
      </g>
      {edge > 0 && <path d={d} {...line(edge, ink)} />}
    </>
  );
}
/** The inside of a pocket: darkest just under its mouth. */
export const Deep = ({ id, d, y = 32, to = 92, deep = 0.42 }) => (
  <>
    <Tones id={`${id}d`} at={[0, y, 0, to]} stops={[[0, "var(--ne-s)", deep * 0.45], [0.5, "var(--ne-s)", deep], [1, "var(--ne-s)", deep]]} />
    <path d={d} fill={`url(#${id}d)`} />
  </>
);
export const HEART = "M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z";
/** Gold, silver and brass, the same by day and by night. */
export const GOLD = { light: "#fff3c4", mid: "#f2c764", deep: "#bd7c26", line: "#99611c" };
/** A rod of metal along a path: its line, its body, its shine. */
export const Wire = ({ d, w = 2.4, metal = GOLD }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} stroke={metal.line} strokeWidth={w + 1} />
    <path d={d} stroke={metal.mid} strokeWidth={w} />
    <path d={d} stroke={metal.light} strokeWidth={w * 0.34} transform={`translate(${-w * 0.16} ${-w * 0.2})`} />
  </g>
);
/** A soft blush, round but lying flat. */
export const Blush = ({ id, x, y, r = 13, tone = "var(--nb)", deep = 0.8 }) => (
  <g transform={`translate(${x} ${y}) scale(1 .72)`}>
    <Tones id={id} round={[0, 0, r]} stops={[[0, tone, deep], [0.5, tone, deep * 0.62], [1, tone, 0]]} />
    <circle r={r} fill={`url(#${id})`} />
  </g>
);
