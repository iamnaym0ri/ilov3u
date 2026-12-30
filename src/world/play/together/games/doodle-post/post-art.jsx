// The post office of doodle post: the garden outside, stamps, the postmark, an airmail envelope and their letterbox. Art for
// _solo/paint.jsx: plain functions of their props. Light from above left, each thing lined in a deep tone of its own.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, Metal, Round, dice, n } from "../../../games/_solo/charms.jsx";
import { Grain, wood } from "../_tables/wood.jsx";

export const HEART = "M0 9C-6.500 4.800-10 1-10-3-10-6.200-7.700-8.400-5-8.400-2.700-8.400-.9-7.200 0-5.300.9-7.200 2.700-8.400 5-8.400 7.700-8.400 10-6.200 10-3 10 1 6.500 4.800 0 9Z";
const Heart = ({ x, y, s, id = "h" }) => <g transform={`translate(${x} ${y}) scale(${s})`}><path d={HEART} transform="translate(.8 1.700)" fill="#5a0f28" opacity=".28" /><path d={HEART} fill={`url(#${id})`} stroke="#8d1f38" strokeWidth={n(1.200 / s)} strokeLinejoin="round" /><path d="M-7-3.500C-7-5.500-6-6.300-4.300-6.300" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="1.600" strokeLinecap="round" /></g>;
const Reds = () => <Round id="h" cx={0.34} cy={0.24} r={0.9} stops={[[0, "#ff9aa6"], [0.45, "#e5485f"], [1, "#b4223f"]]} />;

/** The edge of a stamp: little bites all round. */
function bites(w, h, r = 2.6) {
  const across = Math.round(w / (r * 3.2)), down = Math.round(h / (r * 3.2)), dx = w / across, dy = h / down;
  const side = (many, ux, uy, step) => Array.from({ length: many }, () => `l${n(ux * (step / 2 - r))} ${n(uy * (step / 2 - r))}a${r} ${r} 0 0 0 ${n(ux * 2 * r)} ${n(uy * 2 * r)}l${n(ux * (step / 2 - r))} ${n(uy * (step / 2 - r))}`).join("");
  return `M2 2${side(across, 1, 0, dx)}${side(down, 0, 1, dy)}${side(across, -1, 0, dx)}${side(down, 0, -1, dy)}Z`;
}
const EDGE = bites(52, 60);
const SPOTS = { 1: [[28, 30, 1.120]], 2: [[20, 25, 0.780], [36, 36, 0.780]], 3: [[28, 21, 0.660], [18, 38, 0.660], [38, 38, 0.660]] };
const PRINT = { easy: ["#eef8e6", "#bfe3bf", "#8ac795", "#5fa877", "#2f6d49"], medium: ["#fff8dc", "#fce3a0", "#f2c264", "#d99a35", "#8a5a10"], hard: ["#ffeee8", "#fbc7c2", "#f0999c", "#d9667a", "#96283f"] };
/** A stamp, 56 by 64: engraved hills and rays, a heart for every point. */
export function StampArt({ tier = "easy", hearts = 1 }) {
  const c = PRINT[tier];
  return (
    <>
      <defs><Reds /><Fall id="s" x1={0.5} x2={0.5} stops={[[0, c[1]], [1, c[0]]]} /><clipPath id="c"><rect x="8" y="8" width="40" height="48" rx="1.500" /></clipPath></defs>
      <path d={EDGE} transform="translate(1 1.800)" fill="#4a2a18" opacity=".26" /><path d={EDGE} fill="#fffdf5" stroke={mix(c[4], "#fffdf5", 0.35)} strokeWidth=".9" />
      <rect x="8" y="8" width="40" height="48" rx="1.500" fill="url(#s)" />
      <g clipPath="url(#c)">
        {Array.from({ length: 13 }, (_, i) => <path key={i} d={`M28 44L${n(28 + Math.cos(Math.PI + (i * Math.PI) / 12) * 60)} ${n(44 + Math.sin(Math.PI + (i * Math.PI) / 12) * 60)}`} stroke="#fff" strokeOpacity=".75" strokeWidth="1.300" />)}
        <path d="M4 47C14 37 26 37 34 44S46 47 52 43V60H4Z" fill={c[2]} /><path d="M4 53C16 45 32 47 52 52V60H4Z" fill={c[3]} />
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${6 + i * 5} ${n(47 + (i % 3))}q2-3 4-2.400M${8 + i * 5} ${n(54.500 + (i % 2))}q2-2 4-1`} fill="none" stroke={c[4]} strokeOpacity=".38" strokeWidth=".7" />)}
      </g>
      <rect x="8" y="8" width="40" height="48" rx="1.500" fill="none" stroke={c[4]} strokeWidth="1.100" /><rect x="9.900" y="9.900" width="36.200" height="44.200" rx="1" fill="none" stroke={c[4]} strokeOpacity=".5" strokeWidth=".5" />
      {SPOTS[hearts].map(([x, y, s]) => <Heart key={x + y} x={x} y={y} s={s} />)}
    </>
  );
}
/** The postmark, 122 by 60: ink that didn't take everywhere. */
export function MarkArt() {
  const c = "#574068", waves = [15, 25, 35, 45].map((y) => `M${y === 15 || y === 45 ? 54 : 58} ${y}c8-6 13 6 21 0s13 6 21 0 10 3 15 1`).join("");
  return (
    <g fill="none" stroke={c} strokeLinecap="round">
      <g opacity=".5"><circle cx="30" cy="30" r="26" strokeWidth="2.700" /><circle cx="30" cy="30" r="19.500" strokeWidth="1.500" /><path d={waves} strokeWidth="2.600" /></g>
      <circle cx="30" cy="30" r="26.200" strokeWidth="1.900" strokeDasharray="31 1.500 12 .8 23 2.300 9 1" /><circle cx="30" cy="30" r="19.300" strokeWidth="1" strokeDasharray="17 1.200 9 2" /><path d={waves} strokeWidth="1.800" strokeDasharray="15 1.300 8 .9 21 2" />
      {Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return <path key={i} d={`M${n(30 + Math.cos(a) * 21.800)} ${n(30 + Math.sin(a) * 21.800)}L${n(30 + Math.cos(a) * 23.700)} ${n(30 + Math.sin(a) * 23.700)}`} strokeWidth="1" />; })}
      <path d={HEART} transform="translate(30 31) scale(.95)" fill={c} fillOpacity=".78" strokeWidth="1.300" /><path d="M23 27L27 35M29 25L34 34M36 26L38 31" stroke="#fff6ec" strokeOpacity=".55" strokeWidth=".8" />
    </g>
  );
}

const PAPER = ["#fffdf6", "#fdeeda", "#ecd2b2", "#c79d74", "#7f5636"];
/** The envelope from behind, 220 by 160. `part`: "inside", "lining" (the open flap), "front", "flap" (shut, with its seal). */
export function EnvelopeArt({ part }) {
  const p = PAPER, defs = <defs><Fall id="p" x1={0.3} x2={0.7} stops={[[0, p[0]], [0.5, p[1]], [1, mix(p[1], p[2], 0.6)]]} /><Fall id="l" x1={0.5} x2={0.5} stops={[[0, "#c9e0f6"], [1, "#8fb7de"]]} /><Reds /><clipPath id="e"><path d="M8 46 102 112Q110 118 118 112L212 46V154H8Z" /></clipPath></defs>;
  if (part === "inside") return <>{defs}<path d="M8 44H212V146A8 8 0 0 1 204 154H16A8 8 0 0 1 8 146Z" fill="#7fa8d0" stroke={p[4]} strokeWidth="1.700" strokeLinejoin="round" /><path d="M9 45H211V60H9Z" fill="#2d4f78" opacity=".28" />{Array.from({ length: 34 }, (_, i) => <path key={i} d={`M${14 + (i % 17) * 12} ${54 + Math.floor(i / 17) * 11}h4m-2-2v4`} stroke="#fff" strokeOpacity=".55" strokeWidth="1.100" />)}</>;
  if (part === "lining") return <>{defs}<path d="M8 46 102 4Q110 .5 118 4L212 46Z" fill="url(#p)" stroke={p[4]} strokeWidth="1.700" strokeLinejoin="round" /><path d="M22 45 104 8.500Q110 6 116 8.500L198 45Z" fill="url(#l)" stroke="#5d86b3" strokeWidth=".9" />{[[110, 16], [98, 23], [122, 23], [86, 30], [110, 30], [134, 30], [74, 37], [98, 37], [122, 37], [146, 37], [60, 42], [160, 42]].map(([x, y]) => <path key={x + y} d={`M${x - 2} ${y}h4m-2-2v4`} stroke="#fff" strokeOpacity=".8" strokeWidth="1.100" />)}</>;
  if (part === "flap") return <>{defs}<path d="M10 50 102 110Q110 115 118 110L210 50Z" fill={p[4]} opacity=".26" /><path d="M8 46 102 104Q110 109 118 104L212 46Q211 42 206 42H14Q9 42 8 46Z" fill="url(#p)" stroke={p[4]} strokeWidth="1.700" strokeLinejoin="round" /><path d="M13 44H207" stroke="#fff" strokeWidth="1.700" /><path d="M20 49.500 103 100Q110 104 117 100L200 49.500" fill="none" stroke={p[3]} strokeOpacity=".5" strokeWidth=".9" strokeDasharray="3 2" /><path d="M110 80C122 78 129 86 128 96C130 107 121 114 110 113C99 114 90 107 92 96C91 86 98 78 110 80Z" fill="#8d1f38" opacity=".35" transform="translate(1.500 3)" /><path d="M110 79C122 77 129 85 128 95C130 106 121 113 110 112C99 113 90 106 92 95C91 85 98 77 110 79Z" fill="url(#h)" stroke="#8d1f38" strokeWidth="1.500" /><path d={HEART} transform="translate(110.600 97.200) scale(1.020)" fill="#8d1f38" opacity=".55" /><path d={HEART} transform="translate(110 96) scale(1.020)" fill="#ec5c70" stroke="#b4223f" strokeWidth=".9" /><path d="M96 90Q98 84 104 82.500" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.900" strokeLinecap="round" /></>;
  return (
    <>
      {defs}<path d="M8 46 102 112Q110 118 118 112L212 46V146A8 8 0 0 1 204 154H16A8 8 0 0 1 8 146Z" fill="url(#p)" stroke={p[4]} strokeWidth="1.700" strokeLinejoin="round" />
      <path d="M10 49 102 113.500Q110 119 118 113.500L210 49V53L118 117.500Q110 123 102 117.500L10 53Z" fill={p[2]} opacity=".55" /><g clipPath="url(#e)"><path d="M12 151 98 93Q110 85 122 93L208 151 122 97Q110 89 98 97Z" fill={p[3]} opacity=".5" /><path d="M12 151 98 91Q110 83 122 91L208 151" fill="none" stroke={p[3]} strokeWidth="1.200" /></g>
      {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${22 + i * 24} 152.800l6.500-10.500h11.500l-6.500 10.500Z`} fill={i % 2 ? "#5f93d8" : "#e0475f"} />)}{Array.from({ length: 8 }, (_, i) => <path key={i} d={`M${28.500 + i * 24} 142.300h11.500`} stroke="#fff" strokeOpacity=".4" strokeWidth="1" />)}
    </>
  );
}

/** Their letterbox, 170 by 210. `part`: "post" (with its arm), "letter", "box", "flag". */
export function BoxArt({ part, dark }) {
  const w = wood(dark), r = dark ? ["#e58593", "#c4445b", "#9c2b42", "#6f1a2e", "#3a0b18"] : ["#ffb1b8", "#ee5b70", "#cf3650", "#9c2039", "#6b1529"], face = dark ? ["#d9c3b4", "#a98b7c"] : ["#fff0e0", "#e2bfa4"];
  const body = "M46 30H120C142 30 154 46 154 66V120H46Z", door = "M28 120V66C28 50 36 39 47 39S66 50 66 66V120Z", front = "M20 120V64C20 44 31 30 47 30S74 44 74 64V120Z";
  const defs = <defs><Fall id="w" x1={0} x2={1} y2={0} stops={[[0, w.lit], [0.5, w.mid], [1, w.low]]} /><Fall id="b" x1={0.5} x2={0.5} stops={[[0, r[1]], [0.14, r[0]], [0.34, r[1]], [0.8, r[2]], [1, r[3]]]} /><Fall id="d" x1={0} x2={1} stops={[[0, r[0]], [0.4, r[1]], [1, r[2]]]} /><Fall id="f" x1={0} x2={1} stops={[[0, face[0]], [1, face[1]]]} /><Metal id="g" m={GOLD} /><Reds /><clipPath id="c"><path d="M78 118H100V210H78Z" /></clipPath></defs>;
  if (part === "post") return <>{defs}<path d="M78 118H100V212H78Z" fill="url(#w)" stroke={w.line} strokeWidth="1.700" /><g clipPath="url(#c)"><g transform="translate(206 0) rotate(90)"><Grain x={118} y={106} w={92} h={22} seed={14} gap={3} c={w} knots={[[168, 116, 2.600]]} /></g><path d="M78 126H100V134H78Z" fill={w.line} opacity=".34" /></g><path d="M56 118H124L116 128H64Z" fill="url(#w)" stroke={w.line} strokeWidth="1.700" strokeLinejoin="round" /><path d="M60 120H120" stroke={w.top} strokeWidth="1.300" /><circle cx="84" cy="123" r="1.300" fill={w.line} /><circle cx="95" cy="123" r="1.300" fill={w.line} /></>;
  if (part === "letter") return <>{defs}<path d="M4 58 58 50V96L4 104Z" fill="#fff5e6" stroke={PAPER[4]} strokeWidth="1.500" strokeLinejoin="round" /><path d="M5 60 32 82 58 52" fill="none" stroke={PAPER[2]} strokeWidth="3" /><path d="M4 58 32 80 58 50" fill="none" stroke={PAPER[3]} strokeWidth="1.300" /><path d="M4 104 24 76M58 96 41 72" stroke={PAPER[3]} strokeOpacity=".6" strokeWidth="1" /><Heart x={31} y={80} s={0.620} /></>;
  if (part === "flag") return <>{defs}<path d="M128 84V33" stroke="#6b430d" strokeWidth="6" strokeLinecap="round" /><path d="M128 84V33" stroke="url(#g)" strokeWidth="3.600" strokeLinecap="round" /><path d="M127.300 82V34" stroke="#fffbe2" strokeWidth="1.100" strokeLinecap="round" /><path d="M128 31.500H155L149 41 155 50.500H128Z" fill="url(#g)" stroke="#8f5b13" strokeWidth="1.600" strokeLinejoin="round" /><path d="M130 33.500H151" stroke="#fffbe2" strokeWidth="1.500" strokeLinecap="round" /><path d={HEART} transform="translate(137.500 41.200) scale(.5)" fill="#c9354e" /></>;
  return (
    <>
      {defs}<path d={body} fill="url(#b)" stroke={r[4]} strokeWidth="1.900" strokeLinejoin="round" />
      <path d="M62 35.500H118Q132 36 141 45" fill="none" stroke="#fff" strokeOpacity={dark ? 0.4 : 0.75} strokeWidth="2.600" strokeLinecap="round" /><path d="M147 58Q149 64 149.500 74V100" fill="none" stroke={r[0]} strokeOpacity=".5" strokeWidth="1.600" strokeLinecap="round" /><path d="M75 111H153V119H75Z" fill={r[3]} opacity=".6" /><path d="M75 110.500H153" stroke={r[0]} strokeOpacity=".6" strokeWidth="1" />
      {[[82, 115], [100, 115], [118, 115], [136, 115], [149, 115]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="1.700" fill={r[1]} stroke={r[4]} strokeWidth=".7" /><circle cx={x - 0.500} cy={y - 0.600} r=".6" fill="#fff" opacity=".8" /></g>)}
      <path d={front} fill="url(#f)" stroke={r[4]} strokeWidth="1.900" strokeLinejoin="round" /><path d="M24 112V64C24 49 33 34 47 33.500" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="1.500" /><path d={door} transform="translate(1.200 1.500)" fill={r[4]} opacity=".3" /><path d={door} fill="url(#d)" stroke={r[4]} strokeWidth="1.700" strokeLinejoin="round" /><path d="M32 114V67C32 54 39 43.500 47 43.500" fill="none" stroke="#fff" strokeOpacity={dark ? 0.35 : 0.65} strokeWidth="1.700" strokeLinecap="round" />
      <path d={HEART} transform="translate(47.600 93.300) scale(.9)" fill={r[4]} opacity=".5" /><path d={HEART} transform="translate(47 92) scale(.9)" fill={r[1]} stroke={r[3]} strokeWidth="1.200" /><path d="M41 90Q41 87 43.500 86.300" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="1.300" strokeLinecap="round" />
      <circle cx="47.500" cy="71" r="5" fill={r[4]} opacity=".4" /><circle cx="47" cy="69.500" r="4.600" fill="url(#g)" stroke="#8f5b13" strokeWidth="1.200" /><circle cx="45.600" cy="68" r="1.300" fill="#fff" /><circle cx="128" cy="85" r="6" fill={r[4]} opacity=".4" /><circle cx="128" cy="84" r="4.800" fill="url(#g)" stroke="#8f5b13" strokeWidth="1.200" /><path d="M125 86L131 82" stroke="#8f5b13" strokeWidth="1" />
    </>
  );
}

/** The desk from above, a piece of 480 by 252 that goes on without a seam: three planks. Calm: words are written on it. */
export function DeskArt({ dark }) {
  const c = wood(dark);
  return (
    <>
      <rect x="0" y="0" width="480" height="252" fill={c.mid} />
      {[0, 1, 2].map((i) => <g key={i}><rect x="0" y={i * 84} width="480" height="84" fill={[c.lit, c.mid, c.low][i]} opacity={[0.28, 0.4, 0.14][i]} /><Grain w={480} y={i * 84 + 3} h={78} gap={6} seed={51 + i * 17} c={c} loop knots={[[[92, 40, 5]], [[372, 122, 4]], [[210, 212, 4.500]]][i]} strong={0.5} /><rect x="0" y={i * 84} width="480" height="1.100" fill={c.line} opacity=".2" /><rect x="0" y={i * 84 + 1.300} width="480" height="1.300" fill={c.top} opacity=".4" /><rect x="0" y={i * 84 + 82} width="480" height="2" fill={c.deep} opacity=".14" /></g>)}
    </>
  );
}

/** Outside the window, 414 by 896: the garden with the lane to the letterbox. */
export function GardenArt({ dark }) {
  const c = dark
    ? { sky: ["#1c2744", "#2a3657", "#454a6b"], cloud: ["#4d5a79", "#394462"], far: ["#33475a", "#2b3d4e"], mid: ["#2b444a", "#23383f"], near: ["#264240", "#1c3230"], blade: "#3f665a", lane: ["#4c5259", "#3c4249"], stone: "#69707a", tree: ["#36584f", "#264540", "#182f2e"], wall: ["#625a70", "#453f54"], roof: ["#7d4a62", "#56324a"], line: "#121a2c", pane: "#ffd98a", petal: ["#c9c0d8", "#b9829a", "#a694c9"], fence: ["#8d8798", "#5d5870"], moon: ["#fdf3d2", "#dcc894"] }
    : { sky: ["#dcecff", "#ecf0fc", "#fff0e8"], cloud: ["#ffffff", "#dfe4f4"], far: ["#dcf0dc", "#c4e3cd"], mid: ["#cde9c5", "#addaae"], near: ["#c0e3b6", "#9ccf9f"], blade: "#7dbb83", lane: ["#faf0db", "#e8d5b2"], stone: "#cfb78d", tree: ["#b7dda4", "#84c08a", "#56996c"], wall: ["#fffaf0", "#eed7c6"], roof: ["#ef9d9b", "#c96a76"], line: "#7a6172", pane: "#bfe0f3", petal: ["#fffdf4", "#f7a3b6", "#c6abea"], fence: ["#fffdf6", "#d9cdb9"], moon: null };
  const r = dice(777);
  const Cloud = ({ x, y, k }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-30 6C-38 5-38-6-28-7C-27-17-12-20-7-12C-1-20 15-18 17-8C28-11 36-1 30 6Z" transform="translate(1 2.500)" fill={c.cloud[1]} /><path d="M-30 6C-38 5-38-6-28-7C-27-17-12-20-7-12C-1-20 15-18 17-8C28-11 36-1 30 6Z" fill={c.cloud[0]} /></g>;
  const crown = (x, y, k, seed) => { const q = dice(seed), lobes = 11; let d = ""; for (let i = 0; i <= lobes; i++) { const a = (i / lobes) * Math.PI * 2 + 0.3; d += i ? `Q${n(x + Math.cos(a - Math.PI / lobes) * k * (1.200 + q() * 0.12))} ${n(y + Math.sin(a - Math.PI / lobes) * k * (1.120 + q() * 0.12))} ${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k * 0.92)}` : `M${n(x + Math.cos(a) * k)} ${n(y + Math.sin(a) * k * 0.92)}`; } return `${d}Z`; };
  const Bush = ({ x, y, k, seed, trunk }) => { const q = dice(seed); return <g>{trunk && <path d={`M${x - k * 0.1} ${y + k * 1.700}Q${x - k * 0.05} ${y + k} ${x} ${y}Q${x + k * 0.06} ${y + k} ${x + k * 0.14} ${y + k * 1.700}Z`} fill={dark ? "#3a2c30" : "#a57a58"} />}<ellipse cx={x + 2} cy={y + k * (trunk ? 1.720 : 0.96)} rx={k * 1.050} ry={k * 0.14} fill={c.line} opacity=".16" /><path d={crown(x, y, k, seed)} fill={c.tree[2]} /><path d={crown(x - k * 0.1, y - k * 0.13, k * 0.86, seed + 1)} fill={c.tree[1]} /><path d={crown(x - k * 0.24, y - k * 0.3, k * 0.5, seed + 2)} fill={c.tree[0]} opacity=".8" />{Array.from({ length: 11 }, (_, i) => { const a = q() * 6.280, d = q() * k * 0.78, s = k * 0.1 + 0.8; return <path key={i} d={`M${n(x + Math.cos(a) * d - s)} ${n(y + Math.sin(a) * d)}q${n(s)} ${n(-s * 1.200)} ${n(s * 2)} 0`} fill="none" stroke={i % 2 ? c.tree[0] : c.tree[2]} strokeWidth="1.200" strokeLinecap="round" />; })}</g>; };
  const inLane = (x, y) => { const t = Math.max(0, (y - 566) / 330), mid = 342 - 60 * t - 50 * Math.sin(t * 3.100), half = 10 + 88 * t; return Math.abs(x - mid) < half + 14; };
  return (
    <>
      <defs><Fall id="s" x1={0.5} x2={0.5} stops={[[0, c.sky[0]], [0.62, c.sky[1]], [1, c.sky[2]]]} />{["far", "mid", "near", "lane"].map((k) => <Fall key={k} id={k} x1={0.5} x2={0.5} stops={[[0, c[k][0]], [1, c[k][1]]]} />)}<Round id="o" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#fdf3d2", 0.3], [0.4, "#fdf3d2", 0.12], [1, "#fdf3d2", 0]]} /><Fall id="w" x1={0} x2={1} stops={[[0, c.wall[0]], [1, c.wall[1]]]} /><Fall id="r" x1={0.5} x2={0.5} stops={[[0, c.roof[0]], [1, c.roof[1]]]} /></defs>
      <rect width="414" height="600" fill="url(#s)" />
      {dark && <><circle cx="350" cy="372" r="78" fill="url(#o)" /><path d="M352 350a27 27 0 1 0 25 38 21 21 0 0 1-25-38Z" fill={c.moon[0]} stroke={c.moon[1]} strokeWidth="1.200" />{[[52, 226, 1.600], [118, 262, 2.200], [176, 212, 1.500], [246, 248, 2], [368, 262, 1.500], [396, 318, 2.200], [28, 330, 1.700], [206, 332, 1.400], [96, 392, 1.600], [276, 380, 1.700]].map(([x, y, s]) => <path key={x} d={`M${x} ${y - s * 2.200}Q${x} ${y} ${x + s * 2.200} ${y}Q${x} ${y} ${x} ${y + s * 2.200}Q${x} ${y} ${x - s * 2.200} ${y}Q${x} ${y} ${x} ${y - s * 2.200}Z`} fill="#fbe7b4" />)}</>}
      <g opacity={dark ? 0.6 : 1}><Cloud x={72} y={284} k={1.250} /><Cloud x={334} y={346 + (dark ? 74 : 0)} k={1} /><Cloud x={210} y={424} k={0.7} /><Cloud x={28} y={466} k={0.6} /></g>
      <path d="M-10 566C50 512 112 520 168 552S300 588 424 520V896H-10Z" fill="url(#far)" /><path d="M-10 566C50 512 112 520 168 552S300 588 424 520" fill="none" stroke="#fff" strokeOpacity={dark ? 0.14 : 0.8} strokeWidth="1.400" />
      {[[12, 548, 9], [28, 538, 11], [48, 530, 9], [130, 533, 8], [286, 566, 9], [302, 566, 11], [396, 532, 10], [410, 526, 12]].map(([x, y, k], i) => <Bush key={x} x={x} y={y - k * 0.5} k={k} seed={90 + i * 3} />)}
      <g transform="translate(0 11)"><path d="M223 505V494H229V510Z" fill={c.roof[1]} stroke={c.line} strokeWidth="1" /><path d="M186 551V518L209 498 232 518V551Z" fill="url(#w)" stroke={c.line} strokeWidth="1.200" strokeLinejoin="round" /><path d="M179 521 209 494 239 521 234 527 209 505 184 527Z" fill="url(#r)" stroke={c.line} strokeWidth="1.200" strokeLinejoin="round" /><path d="M186 520 209 499.500 232 520" fill="none" stroke="#fff" strokeOpacity=".5" strokeWidth="1" /><path d="M191 526H201V538H191ZM217 526H227V538H217Z" fill={c.pane} stroke={c.line} strokeWidth="1" /><path d="M196 526V538M191 532H201M222 526V538M217 532H227" stroke={c.wall[0]} strokeWidth="1" /><path d="M204.500 551V536Q209 531 213.500 536V551Z" fill={c.roof[1]} stroke={c.line} strokeWidth="1" /><circle cx="211.500" cy="544" r=".8" fill="#f5c451" />
      <Bush x={184} y={547} k={7} seed={31} /><Bush x={236} y={547} k={8} seed={41} /><Bush x={258} y={530} k={16} seed={61} trunk /></g>
      <path d="M-10 604C84 560 168 566 250 590S372 600 424 574V896H-10Z" fill="url(#mid)" /><path d="M-10 604C84 560 168 566 250 590S372 600 424 574" fill="none" stroke="#fff" strokeOpacity={dark ? 0.12 : 0.7} strokeWidth="1.400" />
      <path d="M338 562C322 578 352 588 330 606S246 632 262 660 206 730 150 896H330C330 800 300 700 312 660S366 606 352 584 350 566 346 562Z" fill="url(#lane)" /><path d="M338 562C322 578 352 588 330 606S246 632 262 660 206 730 150 896M330 896C330 800 300 700 312 660S366 606 352 584 350 566 346 562" fill="none" stroke={c.stone} strokeOpacity=".75" strokeWidth="1.600" strokeDasharray="7 3 12 4" />
      <path d="M342 566C334 582 350 592 336 608S262 640 276 664 236 750 196 896M345 566C342 580 356 594 344 612S286 650 298 672 288 780 290 896" fill="none" stroke={c.stone} strokeOpacity=".3" strokeWidth="4" strokeLinecap="round" />
      {Array.from({ length: 40 }, (_, i) => { const t = r(), y = 650 + t * 240, mid = 288 - t * 48, s = 0.8 + t * 2.400; return <ellipse key={i} cx={n(mid + (r() - 0.5) * (30 + t * 130))} cy={n(y)} rx={n(s * (1 + r()))} ry={n(s * 0.6)} fill={i % 3 ? c.stone : c.lane[0]} opacity=".55" />; })}
      <path d="M-10 668C54 636 126 640 186 668 160 740 130 820 118 896H-10Z" fill="url(#near)" /><path d="M-10 668C54 636 126 640 186 668" fill="none" stroke="#fff" strokeOpacity={dark ? 0.12 : 0.65} strokeWidth="1.500" />
      <Bush x={56} y={582} k={25} seed={71} /><Bush x={94} y={592} k={15} seed={74} /><Bush x={186} y={582} k={14} seed={78} />
      {[356, 374, 392, 410].map((x, i) => <g key={x}><path d={`M${x} ${612 + i * 3}V${636 + i * 4}`} stroke={c.line} strokeOpacity=".7" strokeWidth="6" strokeLinecap="round" /><path d={`M${x} ${612 + i * 3}V${636 + i * 4}`} stroke={c.fence[0]} strokeWidth="4.200" strokeLinecap="round" /></g>)}<path d="M350 618L418 629M350 627L418 639" stroke={c.line} strokeOpacity=".6" strokeWidth="4.600" /><path d="M350 618L418 629M350 627L418 639" stroke={c.fence[0]} strokeWidth="3" />
      {Array.from({ length: 150 }, (_, i) => { const x = r() * 414, y = 606 + r() ** 0.8 * 286; if (inLane(x, y)) return null; const s = 2 + ((y - 600) / 290) * 5; return <path key={i} d={`M${n(x - s * 0.4)} ${n(y)}q${n(-s * 0.2)} ${n(-s * 0.7)} ${n(-s * 0.6)} ${n(-s)}M${n(x)} ${n(y)}v${n(-s * 1.300)}M${n(x + s * 0.4)} ${n(y)}q${n(s * 0.2)} ${n(-s * 0.7)} ${n(s * 0.6)} ${n(-s)}`} fill="none" stroke={c.blade} strokeOpacity=".5" strokeWidth={n(0.7 + s * 0.08)} strokeLinecap="round" />; })}
      {Array.from({ length: 46 }, (_, i) => { const x = r() * 414, y = 640 + r() * 250; if (inLane(x, y) || (y > 690 && x > 48 && x < 330)) return null; /* (words lie there) */ const s = 1.500 + ((y - 640) / 250) * 2.600, tone = c.petal[i % 3]; return <g key={i}>{[0, 1, 2, 3, 4].map((k) => <circle key={k} cx={n(x + Math.cos(k * 1.257) * s * 0.8)} cy={n(y + Math.sin(k * 1.257) * s * 0.75)} r={n(s * 0.56)} fill={tone} stroke={dark ? "none" : mix(tone, "#7a5a78", 0.3)} strokeWidth=".4" />)}<circle cx={n(x)} cy={n(y)} r={n(s * 0.42)} fill="#f3bd45" /></g>; })}
    </>
  );
}
export const night = () => document.documentElement.dataset.scheme === "dark";
