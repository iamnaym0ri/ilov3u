// Meet in the middle: a glasshouse with a garden outside it, jasmine up both sides, a wicker basket, a clay pot on the bench, paper
// packets of seed and wooden pegs. Art for _solo/paint.jsx: plain functions of their props.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, Round, dice, n } from "../../../games/_solo/charms.jsx";

// palest, light, middle, deep, line
export const LEAF = { day: ["#e3f3b8", "#a6d487", "#5fa565", "#357a50", "#1d4f38"], night: ["#a9cc9c", "#6a9d70", "#3d6e52", "#24493a", "#0f241d"] };
const OF = { a: ["#fff0ee", "#ffb9bd", "#ee7486", "#c93a57", "#7d1732"], b: ["#f7f1ff", "#d3c1fa", "#a58be6", "#7356bd", "#412c7a"] };
const ink = (dark) => LEAF[dark ? "night" : "day"];

/** One pointed leaf from 0, 0 upwards, `h` tall: two halves that take the light differently, its ribs. */
function Leaf({ x, y, t, h, w = 0.42, c, tone = 0, line = 1.1 }) {
  const b = h * w, half = (s) => `M0 0C${n(s * b * 1.25)} ${n(-h * 0.24)} ${n(s * b * 0.95)} ${n(-h * 0.68)} 0 ${n(-h)}`;
  const [lit, face, low] = tone ? [c[0], mix(c[0], c[1], 0.55), c[1]] : [c[1], mix(c[1], c[2], 0.45), c[2]];
  return (
    <g transform={`translate(${n(x)} ${n(y)}) rotate(${n(t)})`}>
      <path d={`${half(-1)}C${n(b * 0.95)} ${n(-h * 0.68)} ${n(b * 1.25)} ${n(-h * 0.24)} 0 0Z`} fill={low} stroke={c[4]} strokeWidth={line} strokeLinejoin="round" />
      <path d={`${half(-1)}Q${n(h * 0.05)} ${n(-h * 0.5)} 0 0Z`} fill={face} /><path d={`M${n(-b * 0.62)} ${n(-h * 0.3)}Q${n(-b * 0.7)} ${n(-h * 0.58)} ${n(-b * 0.2)} ${n(-h * 0.84)}`} fill="none" stroke={lit} strokeWidth={n(line * 1.3)} strokeLinecap="round" opacity=".9" />
      <path d={`M0 ${n(-h * 0.04)}Q${n(h * 0.05)} ${n(-h * 0.5)} 0 ${n(-h * 0.92)}M${n(h * 0.02)} ${n(-h * 0.3)}L${n(b * 0.55)} ${n(-h * 0.46)}M${n(h * 0.02)} ${n(-h * 0.52)}L${n(b * 0.5)} ${n(-h * 0.67)}M${n(h * 0.02)} ${n(-h * 0.3)}L${n(-b * 0.55)} ${n(-h * 0.46)}M${n(h * 0.02)} ${n(-h * 0.52)}L${n(-b * 0.46)} ${n(-h * 0.67)}`} fill="none" stroke={c[3]} strokeOpacity=".55" strokeWidth={n(line * 0.75)} strokeLinecap="round" />
    </g>
  );
}
/** A jasmine flower, five petals. */
const Star = ({ x, y, r, t = 0, dark }) => (
  <g transform={`translate(${n(x)} ${n(y)}) rotate(${t})`}>
    {[0, 1, 2, 3, 4].map((i) => <path key={i} transform={`rotate(${i * 72})`} d={`M0 0C${n(-r * 0.55)} ${n(-r * 0.35)} ${n(-r * 0.42)} ${n(-r * 0.95)} 0 ${n(-r * 1.050)}C${n(r * 0.42)} ${n(-r * 0.95)} ${n(r * 0.55)} ${n(-r * 0.35)} 0 0Z`} fill={i % 2 ? (dark ? "#d5cfe4" : "#fff4f6") : dark ? "#ebe6f4" : "#ffffff"} stroke={dark ? "#4b4266" : "#b7879c"} strokeWidth=".8" />)}
    <circle r={n(r * 0.24)} fill="#f7cf6a" stroke="#b98226" strokeWidth=".6" />
  </g>
);

/** Up one side of the glasshouse, 84 by 440, its wall at the left. */
export function JasmineArt({ dark }) {
  const c = ink(dark), r = dice(63), stem = "M12 440C30 398 4 366 16 326S34 262 14 220 34 156 18 112 32 42 14-4";
  const spots = [[17, 420], [22, 394], [13, 366], [9, 342], [17, 316], [27, 286], [26, 262], [16, 232], [15, 208], [23, 182], [27, 156], [22, 130], [18, 106], [23, 80], [27, 54], [22, 26], [15, 4]];
  return (
    <>
      <path d={stem} transform="translate(3 5)" fill="none" stroke={dark ? "#000" : "#3f6b57"} strokeOpacity=".22" strokeWidth="6" />
      <path d="M8 440C2 390 34 370 22 322S6 262 28 216 8 150 30 104 12 46 26-4" fill="none" stroke={c[3]} strokeWidth="2.200" /><path d={stem} fill="none" stroke={mix("#5d4028", c[4], dark ? 0.6 : 0.1)} strokeWidth="5" /><path d={stem} transform="translate(-.8 0)" fill="none" stroke={dark ? "#7a5f48" : "#a98058"} strokeWidth="2.400" strokeDasharray="14 5 23 4" />
      {spots.map(([x, y], i) => {
        const s = i % 2 ? -1 : 1, k = 0.86 + r() * 0.3;
        return <g key={y}><Leaf x={x} y={y} t={s > 0 ? 62 + r() * 20 : -40 - r() * 26} h={31 * k} c={c} tone={i % 3 === 1 ? 1 : 0} />{i % 2 === 0 && <Leaf x={x + 2} y={y - 8} t={24 + r() * 16} h={23 * k} c={c} tone={i % 4 === 0 ? 1 : 0} />}</g>;
      })}
      {[[42, 386, 7], [50, 372, 5.500], [44, 268, 7.500], [54, 281, 5.500], [46, 150, 7], [38, 138, 5.500], [45, 62, 7], [52, 48, 5]].map(([x, y, k], i) => <Star key={x + y} x={x} y={y} r={k} t={i * 27} dark={dark} />)}
      {[[58, 262], [34, 126], [59, 60], [57, 388]].map(([x, y]) => <path key={x + y} d={`M${x - 8} ${y + 8}Q${x - 5} ${y + 1} ${x} ${y}`} fill="none" stroke={c[3]} strokeWidth="1.300" />)}{[[58, 262], [34, 126], [59, 60], [57, 388]].map(([x, y]) => <ellipse key={y} cx={x} cy={y} rx="2" ry="3.400" transform={`rotate(48 ${x} ${y})`} fill={dark ? "#c3a9c4" : "#ffdbe4"} stroke={dark ? "#4b4266" : "#b7879c"} strokeWidth=".8" />)}
    </>
  );
}

/** The basket under the shelf, 130 by 160: wicker, moss, a trailing plant, hung on three cords. */
export function BasketArt({ dark }) {
  const c = ink(dark), w = dark ? ["#c79c6e", "#93694a", "#5d3f2c", "#26160e"] : ["#f8dfb0", "#dba968", "#a06c39", "#5f3a1c"], r = dice(18), weave = [];
  for (let row = 0; row < 6; row++) { const y = 88 + row * 6.200, half = 42 * Math.sqrt(Math.max(0.1, 1 - ((row + 0.2) / 6.900) ** 2)), many = Math.max(4, Math.round((half * 2) / 10)); for (let i = 0; i < many; i++) { const x = 65 - half + ((i + (row & 1 ? 0.5 : 0)) * half * 2) / many; weave.push(<path key={`${row}-${i}`} d={`M${n(x)} ${n(y)}q${n(half / many)} -3.600 ${n((half * 2) / many)} 0`} stroke={i % 3 ? w[1] : w[0]} strokeWidth="4.200" strokeLinecap="round" /> ); } }
  const trail = (d, spots) => <><path d={d} fill="none" stroke={c[3]} strokeWidth="1.800" strokeLinecap="round" />{spots.map(([x, y, t, h, tone]) => <Leaf key={x + y} x={x} y={y} t={t} h={h} w={0.52} c={c} tone={tone} line={1} />)}</>;
  return (
    <>
      <defs><clipPath id="c"><path d="M20 84H110C110 112 92 130 65 130S20 112 20 84Z" /></clipPath><Fall id="s" x1={0} x2={1} y2={0.4} stops={[[0, "#fff", 0.2], [0.4, "#fff", 0], [1, w[3], 0.55]]} /></defs>
      {["M65-2 24 84", "M65-2 106 84", "M65-2V72"].map((d) => <g key={d} fill="none"><path d={d} stroke={w[3]} strokeWidth="2.600" /><path d={d} stroke={w[0]} strokeWidth="1.300" strokeDasharray="3 2" /></g>)}
      {[[38, 82, -40, 34, 0], [92, 82, 40, 34, 0], [50, 80, -20, 40, 1], [80, 80, 20, 40, 0], [65, 80, 2, 46, 0], [58, 82, -8, 32, 0], [73, 82, 11, 33, 1]].map(([x, y, t, h, tone]) => <Leaf key={x} x={x} y={y} t={t} h={h} w={0.34} c={c} tone={tone} />)}
      <path d="M20 84H110C110 112 92 130 65 130S20 112 20 84Z" fill={w[2]} stroke={w[3]} strokeWidth="3" strokeLinejoin="round" /><g clipPath="url(#c)" fill="none">{weave}{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${n(24 + i * 10.250)} 84Q${n(28 + i * 9.250)} 112 ${n(46 + i * 4.750)} 131`} stroke={w[3]} strokeOpacity=".42" strokeWidth="1.300" />)}<path d="M20 84H110C110 112 92 130 65 130S20 112 20 84Z" fill="url(#s)" /></g>
      <path d="M17 85Q41 80 65 84.500T113 84" fill="none" stroke={w[3]} strokeWidth="8" strokeLinecap="round" /><path d="M17 84.500Q41 79.500 65 84T113 83.500" fill="none" stroke={w[1]} strokeWidth="5" strokeLinecap="round" /><path d="M17 83.500Q41 78.500 65 83T113 82.500" fill="none" stroke={w[0]} strokeWidth="2.400" strokeDasharray="6 3" />
      {Array.from({ length: 26 }, (_, i) => <ellipse key={i} cx={n(22 + i * 3.450)} cy={n(79 + r() * 3)} rx={n(2.600 + r() * 1.800)} ry={n(2 + r() * 1.600)} fill={[c[1], c[2], c[3]][i % 3]} />)}
      {trail("M26 80C12 84 10 104 14 126", [[17, 88, -112, 17, 1], [11.500, 100, 128, 17, 0], [12, 110, -128, 16, 0], [13.500, 122, 160, 18, 1]])}{trail("M104 80C119 85 121 108 114 138", [[113, 86, 112, 17, 0], [119, 98, -126, 17, 1], [118.500, 112, 128, 16, 0], [116.500, 125, -140, 16, 0], [114, 135, 176, 18, 1]])}{trail("M42 82C36 92 38 104 36 114", [[38.500, 90, -120, 14, 0], [37, 102, 130, 14, 1], [36, 111, -172, 15, 0]])}
      <Star x={34} y={77} r={6.500} dark={dark} /><Star x={95} y={76} r={7} t={30} dark={dark} /><Star x={71} y={78} r={5.500} t={12} dark={dark} />
    </>
  );
}

/** The clay pot, 120 by 60 (it stands at 78 to 138 of the plant's own picture), a paper label on it. */
export function PotArt({ dark }) {
  const c = dark ? ["#d79772", "#ab6242", "#7c4029", "#4c2417", "#2a110a"] : ["#ffcfa9", "#e0905f", "#bd6a40", "#8f4826", "#5f2a13"], r = dice(29);
  const body = "M29 14H91L84.500 53Q83.800 57.500 79 57.500H41Q36.200 57.500 35.500 53Z", rim = "M22 3Q22 0 25 0H95Q98 0 98 3V14Q98 17.500 94.500 17.500H25.500Q22 17.500 22 14Z";
  return (
    <>
      <defs><Fall id="b" x1={0} x2={1} y2={0} stops={[[0, c[2]], [0.18, c[1]], [0.34, c[0]], [0.52, c[1]], [0.82, c[2]], [1, c[3]]]} /><Fall id="l" x1={0.2} x2={0.8} stops={[[0, "#ffffff"], [0.3, "#fff8ea"], [1, "#f0dfc4"]]} /><clipPath id="c"><path d={body} /></clipPath><clipPath id="r"><path d={rim} /></clipPath></defs>
      <path d={body} fill="url(#b)" /><g clipPath="url(#c)"><path d="M24 15H96V21Q60 25 24 21Z" fill={c[4]} opacity=".36" />{Array.from({ length: 34 }, (_, i) => <circle key={i} cx={n(32 + r() * 58)} cy={n(20 + r() * 36)} r={n(0.3 + r() * 0.8)} fill={i % 3 ? c[3] : c[0]} opacity=".55" />)}<path d="M33 47Q38 42 43 50T52 58H34Z" fill={dark ? "#d6c3b6" : "#fff3e4"} opacity=".28" /><path d="M34 40Q60 44 88 39M33 28Q60 32 90 27" fill="none" stroke={c[3]} strokeOpacity=".28" strokeWidth="1" /></g><path d={body} fill="none" stroke={c[4]} strokeWidth="1.700" strokeLinejoin="round" />
      <path d={rim} fill="url(#b)" /><g clipPath="url(#r)"><path d="M22 1.500H98" stroke={c[0]} strokeWidth="2.600" /><path d="M22 15.500H98" stroke={c[3]} strokeOpacity=".6" strokeWidth="3" />{Array.from({ length: 16 }, (_, i) => <circle key={i} cx={n(24 + r() * 72)} cy={n(4 + r() * 10)} r={n(0.3 + r() * 0.7)} fill={i % 3 ? c[3] : c[0]} opacity=".55" />)}<path d="M84 0Q92 6 98 5V0Z" fill={dark ? "#5b7f57" : "#a9c77c"} opacity=".8" /></g><path d={rim} fill="none" stroke={c[4]} strokeWidth="1.700" strokeLinejoin="round" />
      <path d="M44.500 25.500H79.500V53.500H44.500Z" fill={c[4]} opacity=".34" /><path d="M43 24Q60 23 77 24V52Q60 52.800 43 52Z" fill="url(#l)" stroke="#8a6335" strokeWidth="1.200" strokeLinejoin="round" /><path d="M45.200 26.200Q60 25.200 74.800 26.200V49.800Q60 50.600 45.200 49.800Z" fill="none" stroke="#c49a62" strokeWidth=".7" strokeDasharray="1.800 1.500" />
    </>
  );
}
/** The earth in the pot, 80 by 10. */
export const EarthArt = ({ dark }) => { const r = dice(12), c = dark ? ["#6b4a37", "#2d1a12"] : ["#a27452", "#4d2d1d"]; return <><path d="M4 9Q8 2 20 3.500T42 1.500T62 3T76 9Z" fill={c[1]} />{Array.from({ length: 30 }, (_, i) => <ellipse key={i} cx={n(8 + r() * 64)} cy={n(4.500 + r() * 4)} rx={n(0.8 + r() * 1.600)} ry={n(0.6 + r() * 0.8)} fill={c[0]} opacity={n(0.35 + r() * 0.5)} />)}</>; };
/** A leaf on the plant's stem, from 24, 24 to the upper left of 26 square. */
export const TwigArt = ({ tone, dark }) => <Leaf x={24} y={23} t={-58} h={24} w={0.44} c={ink(dark)} tone={tone} line={1.300} />;
/** The bud, 32 by 38: a petal of each of them, still closed, in its green cup. */
export function BudArt({ dark }) {
  const c = ink(dark), a = OF.a, b = OF.b;
  return (
    <>
      <path d="M16 34C2 29 2 13 16 2C12 14 13 26 16 34Z" fill={a[3]} stroke={a[4]} strokeWidth="1.300" strokeLinejoin="round" /><path d="M16 34C30 29 30 13 16 2C20 14 19 26 16 34Z" fill={b[3]} stroke={b[4]} strokeWidth="1.300" strokeLinejoin="round" />
      <path d="M16 34C5 26 8 12 16 2C17.500 13 19 24 16 34Z" fill={a[2]} stroke={a[4]} strokeWidth="1.200" strokeLinejoin="round" /><path d="M16 34C27 26 24 12 16 2C13 14 13 24 16 34Z" fill={b[2]} stroke={b[4]} strokeWidth="1.200" strokeLinejoin="round" />
      <path d="M9.500 21Q9.500 13 13.500 8" fill="none" stroke={a[0]} strokeWidth="1.700" strokeLinecap="round" /><path d="M18.500 24Q21.500 15 18.500 9" fill="none" stroke={b[1]} strokeWidth="1.500" strokeLinecap="round" />
      <path d="M16 37C7 36 4.500 30 4 22C8 25 10 28 11.500 30C12.500 27 14 25 16 22C18 25 19.500 27 20.500 30C22 28 24 25 28 22C27.500 30 25 36 16 37Z" fill={c[2]} stroke={c[4]} strokeWidth="1.200" strokeLinejoin="round" /><path d="M6.500 26.500Q9 32.500 14 34" fill="none" stroke={c[0]} strokeWidth="1.300" strokeLinecap="round" />
    </>
  );
}
/** A petal of the flower, 40 by 52, held at 20, 51. */
export function PetalArt({ of = "a" }) {
  const c = OF[of], d = "M20 51C4 38 1 16 20 2C39 16 36 38 20 51Z";
  return (
    <>
      <defs><Round id="p" cx={0.5} cy={1} r={1.050} stops={[[0, c[3]], [0.35, c[2]], [0.75, c[1]], [1, c[0]]]} /></defs>
      <path d={d} fill="url(#p)" stroke={c[4]} strokeWidth="1" strokeLinejoin="round" /><path d="M20 49C27 38 29 20 20 5C30 17 33 36 20 49Z" fill={c[3]} opacity=".28" />
      <path d="M20 47C19 34 20 22 20 9M17 44C12 34 10 26 11 18M23 44C28 34 30 26 29 18M18.500 45C16 34 15 24 15.500 13M21.500 45C24 34 25 24 24.500 13" fill="none" stroke={c[3]} strokeOpacity=".5" strokeWidth=".7" strokeLinecap="round" /><path d="M7.500 28C6.500 19 11 11 17 6.500" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.300" strokeLinecap="round" />
    </>
  );
}
/** A packet of seed, 48 by 62: folded paper in its owner's colour, a printed sprig, a label where the page puts the mark. */
export function PacketArt({ of = "a" }) {
  const c = OF[of], r = dice(of === "a" ? 3 : 4);
  return (
    <>
      <defs><Fall id="p" x1={0.1} x2={0.9} stops={[[0, c[1]], [0.35, c[2]], [1, c[3]]]} /><Fall id="f" x1={0.4} x2={0.6} stops={[[0, c[0]], [1, c[1]]]} /></defs>
      <path d="M4 7H44L44.500 57.500Q44.500 60 42 60H6Q3.500 60 3.500 57.500Z" fill="url(#p)" stroke={c[4]} strokeWidth="1.500" strokeLinejoin="round" /><path d="M7 14V57M41 14V57" stroke={c[4]} strokeOpacity=".28" strokeWidth=".9" /><path d="M4 56.500H44" stroke={c[4]} strokeOpacity=".4" strokeWidth=".9" strokeDasharray="2 1.500" /><path d="M5.400 16V55" stroke="#fff" strokeOpacity=".5" strokeWidth="1.200" />
      {Array.from({ length: 12 }, (_, i) => <circle key={i} cx={n(9 + r() * 30)} cy={n(52 + r() * 3.500)} r=".7" fill={c[0]} opacity=".7" />)}
      <ellipse cx="24.600" cy="36.400" rx="14.600" ry="15.800" fill={c[4]} opacity=".35" /><ellipse cx="24" cy="35.300" rx="14.500" ry="15.700" fill="#fffaf0" stroke={c[4]} strokeWidth="1.200" /><ellipse cx="24" cy="35.300" rx="12.400" ry="13.600" fill="none" stroke={c[2]} strokeWidth=".8" strokeDasharray="1.600 1.500" />
      <path d="M4 3.500Q4 2 5.500 2H42.500Q44 2 44 3.500L43.500 12L36 14.500L28 13.500L20 15L12 13.500L4.500 14Z" fill={c[4]} opacity=".3" transform="translate(0 1.800)" /><path d="M4 3.500Q4 2 5.500 2H42.500Q44 2 44 3.500L43.500 12L36 14L28 13L20 14.500L12 13L4.500 13.500Z" fill="url(#f)" stroke={c[4]} strokeWidth="1.300" strokeLinejoin="round" /><path d="M5 5H43" stroke={c[3]} strokeOpacity=".4" strokeWidth=".8" /><path d="M20 8.500H28" stroke={c[3]} strokeWidth="1.500" strokeLinecap="round" />
    </>
  );
}
/** The glasshouse, 414 by 960 from -64; the shelf lies at 129. Outside: hills, a garden; lower down all is mist, for what's written there. */
export function GlassArt({ dark }) {
  const c = dark
    ? { sky: ["#142a31", "#1f3d42", "#2c5350"], sun: "#cfe3dc", hill: ["#27494a", "#1f3f3f"], tree: ["#2f5a4c", "#234a40", "#1a3a33"], lit: "#4c7a64", mist: "#22403a", bar: ["#86a596", "#5d7f70", "#3a584d", "#122721"], shine: 0.07, dots: ["#c98ba2", "#a894cf", "#d9c9a0"] }
    : { sky: ["#d8f0ef", "#e6f6ea", "#fdf6dc"], sun: "#fff6cf", hill: ["#cbe6d3", "#b9dcc6"], tree: ["#b3dab4", "#9ccda6", "#84bd96"], lit: "#dcf0c4", mist: "#e2f2e8", bar: ["#ffffff", "#f6f3e4", "#cfdccb", "#7fa38c"], shine: 0.5, dots: ["#f3a5b8", "#c3b0ec", "#fff6dc"] };
  const r = dice(404);
  const Tree = ({ x, y, k, tone }) => { let d = ""; const lobes = 13; for (let i = 0; i <= lobes; i++) { const a = Math.PI + (i / lobes) * Math.PI, q = k * (0.92 + r() * 0.2); d += `${i ? `Q${n(x + Math.cos(a - Math.PI / lobes / 2) * q * 1.220)} ${n(y + Math.sin(a - Math.PI / lobes / 2) * q * 1.260)} ` : "M"}${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k)}`; } return <><path d={`${d}V${y + k}H${x - k}Z`} fill={c.tree[tone]} />{Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1.050 + r() * 0.5), q = k * (0.25 + r() * 0.6), s = k * 0.12; return <path key={i} d={`M${n(x + Math.cos(a) * q - s)} ${n(y + Math.sin(a) * q)}q${n(s)} ${n(-s * 1.300)} ${n(s * 2)} 0`} fill="none" stroke={c.lit} strokeOpacity=".55" strokeWidth="1.600" strokeLinecap="round" />; })}</>; };
  const bar = (x, wide = 9) => <g key={x}><rect x={x - wide / 2 + 3} y="129" width={wide} height="767" fill={c.bar[3]} opacity=".18" /><rect x={x - wide / 2} y="129" width={wide} height="767" fill={c.bar[1]} stroke={c.bar[3]} strokeWidth="1" /><rect x={x - wide / 2 + 1} y="129" width="2.200" height="767" fill={c.bar[0]} /><rect x={x + wide / 2 - 3} y="129" width="2.400" height="767" fill={c.bar[2]} /></g>;
  const beam = (y, tall = 9) => <g key={y}><rect x="0" y={y + 3} width="414" height={tall} fill={c.bar[3]} opacity=".18" /><rect x="-2" y={y} width="418" height={tall} fill={c.bar[1]} stroke={c.bar[3]} strokeWidth="1" /><rect x="0" y={y + 1} width="414" height="2" fill={c.bar[0]} /><rect x="0" y={y + tall - 2.800} width="414" height="2.200" fill={c.bar[2]} /></g>;
  return (
    <>
      <defs><Fall id="s" x1={0.5} x2={0.5} stops={[[0, c.sky[0]], [0.6, c.sky[1]], [1, c.sky[2]]]} /><Round id="u" cx={0.5} cy={0.5} r={0.5} stops={[[0, c.sun, dark ? 0.5 : 1], [0.3, c.sun, dark ? 0.2 : 0.7], [1, c.sun, 0]]} /><Fall id="m" x1={0.5} x2={0.5} stops={[[0, c.mist, 0], [0.42, c.mist, 0.86], [0.62, c.mist, 1], [1, c.mist, 1]]} /><Fall id="g" x1={0.5} x2={0.5} stops={[[0, "#ffffff", c.shine], [1, "#ffffff", 0]]} /><Fall id="k" x1={0.5} x2={0.5} stops={[[0, dark ? "#04100d" : "#3f6b57", 0.34], [1, dark ? "#04100d" : "#3f6b57", 0]]} /></defs>
      <rect x="0" y="-64" width="414" height="960" fill="url(#s)" /><circle cx="318" cy="232" r="150" fill="url(#u)" />
      <path d="M0 386C70 330 150 342 214 372C280 330 356 336 414 362V640H0Z" fill={c.hill[0]} /><path d="M0 424C90 392 170 398 246 420C310 398 372 402 414 414V660H0Z" fill={c.hill[1]} />
      <Tree x={62} y={446} k={44} tone={0} /><Tree x={352} y={440} k={52} tone={0} /><Tree x={226} y={452} k={34} tone={0} /><Tree x={128} y={474} k={48} tone={1} /><Tree x={288} y={480} k={44} tone={1} /><Tree x={14} y={500} k={52} tone={2} /><Tree x={402} y={506} k={50} tone={2} /><Tree x={206} y={522} k={52} tone={2} />
      <path d="M-4 528Q40 512 84 520T170 524T262 520T350 526T418 518V680H-4Z" fill={c.tree[2]} /><path d="M-4 528Q40 512 84 520T170 524T262 520T350 526T418 518" fill="none" stroke={c.lit} strokeOpacity=".6" strokeWidth="1.500" />
      {Array.from({ length: 58 }, (_, i) => { const x = r() * 414, y = 500 + r() * 96; return <g key={i}><path d={`M${n(x)} ${n(y + 18)}Q${n(x + 2)} ${n(y + 8)} ${n(x)} ${n(y)}`} fill="none" stroke={c.lit} strokeOpacity=".7" strokeWidth="1.300" /><circle cx={n(x)} cy={n(y)} r={n(2 + r() * 2.200)} fill={c.dots[i % 3]} opacity=".85" /></g>; })}
      <rect x="0" y="396" width="414" height="500" fill="url(#m)" />
      <path d="M-20 520L150 129H214L20 560ZM170 560L372 129H394L204 560ZM330 600L520 160V230L372 600Z" fill="url(#g)" />
      {[69, 138, 276, 345].map((x) => <path key={x} d={`M${x} 129L${n(207 + (x - 207) * 0.58)}-66`} stroke={c.bar[1]} strokeOpacity={dark ? 0.35 : 0.95} strokeWidth="4" />)}{[69, 138, 276, 345].map((x) => <path key={x} d={`M${x + 2.300} 129L${n(207 + (x - 207) * 0.58 + 2.300)}-66`} stroke={c.bar[3]} strokeOpacity={dark ? 0.6 : 0.4} strokeWidth="1" />)}
      {bar(125)}{bar(289)}{beam(332, 8)}
      {[[125, 336], [289, 336]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="2.400" fill={c.bar[2]} stroke={c.bar[3]} strokeWidth=".9" /><path d={`M${x - 1.300} ${y + 1.300}L${x + 1.300} ${y - 1.300}`} stroke={c.bar[3]} strokeWidth=".9" /></g>)}
      <rect x="0" y="129" width="414" height="34" fill="url(#k)" /><rect x="0" y="500" width="414" height="396" fill="url(#m)" />
    </>
  );
}
export const night = () => document.documentElement.dataset.scheme === "dark";
