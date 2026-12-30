// The outer paper a bouquet is given in, drawn like the bouquet itself (artsy/bouquet: one light from above left, creases that really
// run together at the tie and at the neck). Painted once (_solo/paint.jsx), so: no hooks in here.
import { inkOf, light, mix, shade } from "../../../games/artsy/bouquet/colour.js";
import { curve, say, seeded, xy } from "../../../games/artsy/bouquet/petals.jsx";

export const LEAF_BOX = [36, 72, 164, 250];
export const CROWN_BOX = [104, 32, 92, 72];
export const CORD_BOX = [108, 72, 84, 76];

// A leaf's two edges, from the tie up to the neck: the outer one swells out round the flowers, the inner one lies across them.
const OUT = [[150, 312], [110, 264], [66, 230], [47, 204], [56, 158], [88, 114], [135, 88]];
const IN = [[150, 312], [169, 286], [180, 260], [188, 220], [189, 176], [180, 128], [161, 88]];
/** The left leaf (the right one is it, mirrored): pleats between its two edges, the inner edge turned back. */
export function OuterLeaf({ main, turned, under = false }) {
  const next = seeded(under ? 5 : 9), ink = inkOf(main), at = (f) => OUT.map((p, i) => [p[0] + (IN[i][0] - p[0]) * f, p[1] + (IN[i][1] - p[1]) * f]);
  const folds = [0, 0.13, 0.27, 0.4, 0.55, 0.68, 0.83, 1].map((f, i) => (i % 7 ? f + next.by(0.025) : f)).map(at), last = folds.length - 1;
  const whole = `${curve(OUT)}${curve([...IN].reverse(), true)}Z`, turn = at(0.9).map(([x, y], i) => [x - (i % 2 ? 1 : -0.6), y]), lip = `${curve(IN)}${curve([...turn].reverse(), true)}Z`;
  const id = under ? "ou" : "oo";
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${id}g`} gradientUnits="userSpaceOnUse" x1="54" y1="130" x2="196" y2="246"><stop offset="0" stopColor="#fff" stopOpacity="0.46" /><stop offset="0.42" stopColor="#fff" stopOpacity="0.06" /><stop offset="0.62" stopColor={shade(main, 0.8)} stopOpacity="0.06" /><stop offset="1" stopColor={shade(main, 0.9)} stopOpacity="0.4" /></linearGradient>
        <linearGradient id={`${id}v`} gradientUnits="userSpaceOnUse" x1="150" y1="86" x2="150" y2="312"><stop offset="0" stopColor={shade(main, 0.9)} stopOpacity="0.42" /><stop offset="0.16" stopColor={shade(main, 0.9)} stopOpacity="0" /><stop offset="0.62" stopColor={shade(main, 0.9)} stopOpacity="0" /><stop offset="1" stopColor={shade(main, 0.95)} stopOpacity="0.55" /></linearGradient>
      </defs>
      <path d={whole} transform="translate(2 3.500)" fill={shade(main, 1)} opacity="0.2" />
      <path d={whole} fill={main} />
      {folds.slice(0, last).map((from, i) => <path key={i} d={`${curve(from)}${curve([...folds[i + 1]].reverse(), true)}Z`} fill={i % 2 ? shade(main, 0.8) : "#fff"} opacity={say((i % 2 ? 0.16 : 0.24) + next.by(0.05))} />)}
      <path d={whole} fill={`url(#${id}g)`} /><path d={whole} fill={`url(#${id}v)`} />
      {folds.slice(1, last).map((fold, i) => <g key={i} fill="none"><path d={curve(fold)} stroke={ink} strokeOpacity={i % 2 ? 0.42 : 0.26} strokeWidth="0.6" /><path d={curve(fold.map(([x, y]) => [x - 1, y + 0.2]))} stroke="#fff" strokeOpacity="0.5" strokeWidth="0.8" /></g>)}
      {/* small crinkles, where it was pressed */}
      <path d={Array.from({ length: 13 }, () => { const f = next(), i = 2 + Math.floor(next() * 3), [x, y] = at(f)[i], a = next.by(1); return `M${xy([x, y + next.by(16)])}q${say(4 + a * 3)} ${say(a * 4)} ${say(8 + next() * 8)} ${say(next.by(9))}`; }).join("")} fill="none" stroke={ink} strokeOpacity="0.2" strokeWidth="0.5" />
      <path d={lip} transform="translate(-1.800 1.200)" fill={shade(main, 0.95)} opacity="0.26" />
      <path d={lip} fill={mix(main, light(turned, 0.2), 0.62)} /><path d={curve(at(0.95))} fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="2.200" />
      <path d={lip} fill="none" stroke={ink} strokeOpacity="0.8" strokeWidth="0.6" />
      <path d={whole} fill="none" stroke={ink} strokeOpacity="0.92" strokeWidth="0.850" />
      <path d={curve(OUT.slice(2).map(([x, y]) => [x + 1.800, y + 1.200]))} fill="none" stroke="#fff" strokeOpacity="0.7" strokeWidth="1.400" />
    </g>
  );
}

/** What stands up over the neck: the same paper, gathered into pleats that fan out. */
export function OuterCrown({ main, turned }) {
  const next = seeded(12), n = 9, ink = inkOf(main);
  const row = (wide, high, wave) => Array.from({ length: n + 1 }, (_, i) => { const u = (2 * i) / n - 1; return [150 + u * wide + next.by(1.6), high + u * u * 13 + (i % 2 ? wave : -wave) + next.by(1.6)]; });
  const foot = Array.from({ length: n + 1 }, (_, i) => [137.5 + (25 * i) / n, 93 + 2 * Math.sin((Math.PI * i) / n)]);
  const fan = (top, c, dark, key) => {
    const rim = top.flatMap((p, i) => (i < n ? [p, [(p[0] + top[i + 1][0]) / 2, (p[1] + top[i + 1][1]) / 2 + next.by(1.4)]] : [p])), whole = `${curve(rim)}L${xy(foot[n])}${curve([...foot].reverse(), true)}Z`;
    return (
      <g key={key}>
        <path d={whole} fill={c} />
        {top.slice(0, n).map((p, i) => <path key={i} d={`M${xy(p)}L${xy(top[i + 1])}L${xy(foot[i + 1])}L${xy(foot[i])}Z`} fill={i % 2 ? shade(c, 0.85) : "#fff"} opacity={say((i % 2 ? 0.2 : 0.26) + dark * (i / n))} />)}
        <path d={whole} fill="url(#cr)" />
        <path d={top.slice(1, n).map((p, i) => `M${xy(p)}L${xy(foot[i + 1])}`).join("")} fill="none" stroke={ink} strokeOpacity="0.42" strokeWidth="0.550" />
        <path d={curve(rim.map(([x, y]) => [x, y + 1.300]))} fill="none" stroke="#fff" strokeOpacity="0.8" strokeWidth="1.200" /><path d={whole} fill="none" stroke={ink} strokeOpacity="0.92" strokeWidth="0.750" />
      </g>
    );
  };
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      <defs><linearGradient id="cr" gradientUnits="userSpaceOnUse" x1="150" y1="50" x2="150" y2="95"><stop offset="0.2" stopColor={shade(main, 0.9)} stopOpacity="0" /><stop offset="1" stopColor={shade(main, 0.95)} stopOpacity="0.62" /></linearGradient></defs>
      {fan(row(35, 47, 3), light(turned, 0.18), 0.1, "b")}{fan(row(29, 60, 3.4), main, 0.16, "f")}
    </g>
  );
}

/** The red thread round the neck: a twisted cord, wound twice, in a bow. */
export function Cord({ c = "#d93a5a" }) {
  const ink = inkOf(c), strand = (d, w = 3) => <g key={d} fill="none"><path d={d} transform="translate(0.8 1.500)" stroke={ink} strokeOpacity="0.24" strokeWidth={w + 0.6} /><path d={d} stroke={ink} strokeWidth={w + 0.9} /><path d={d} stroke={c} strokeWidth={w} /><path d={d} stroke={light(c, 0.5)} strokeWidth={w * 0.72} strokeDasharray="1 1.900" strokeLinecap="butt" opacity="0.8" /><path d={d} transform="translate(-0.300 -0.500)" stroke="#fff" strokeOpacity="0.35" strokeWidth="0.6" /></g>;
  const tail = (x, y, a) => <g key={x} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M-1.800-1.500h3.600v2.600h-3.600Z" fill={shade(c, 0.4)} stroke={ink} strokeWidth="0.5" /><path d="M-1.500 1.200-2.300 6M-0.500 1.200-0.700 6.800M0.600 1.200 0.800 6.500M1.500 1.200 2.500 5.800" stroke={c} strokeWidth="0.7" fill="none" /></g>;
  return (
    <g strokeLinejoin="round" strokeLinecap="round">
      {strand("M149 94C141 104 143 116 133 127")}{strand("M152 94C160 105 156 119 167 131")}{tail(132.500, 128, 38)}{tail(167.800, 132, -34)}
      {strand("M136.500 88.500Q150 93.500 163.500 88.500", 2.800)}{strand("M136 92.500Q150 98 164 92.500", 2.800)}
      {strand("M150 92C140 77 119 78 121 89C123 99 141 98 150 92")}{strand("M150 92C160 77 181 78 179 89C177 99 159 98 150 92")}
      <path d="M145.500 90.500C146 87.500 154 87.500 154.500 90.500C155 94 153.500 96.500 150 96.500S145 94 145.500 90.500Z" fill={c} stroke={ink} strokeWidth="0.7" /><path d="M147 90.300C148.500 89.200 151 89.200 152.500 90M146.900 92.900C149 91.600 152 91.900 153.300 93" fill="none" stroke={light(c, 0.55)} strokeWidth="0.8" />
    </g>
  );
}
