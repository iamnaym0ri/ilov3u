// Four in a row, drawn: the board of painted wood with its brass rings and lamps, the two sorts of pressed sweets, its feet, and the
// fair round it (tents, the big wheel, the flags, the cloth of the stall). Art for _solo/paint.jsx: plain functions of their props.
import { COLS, ROWS } from "../../../../../../shared/duo/four-in-a-row.js";
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, HEART, Metal, Round, TAU, at, dice, n, poly, rounded } from "../../../games/_solo/charms.jsx";
import { Grain, wood } from "../_tables/wood.jsx";

// ---------------------------------------------------------------- the board, 1000 wide and 6/7 as tall, its rim 40 (as the grid of pieces has it)
export const W = 1000, H = (W * 6) / 7, RIM = 40, CW = (W - 2 * RIM) / COLS, CH = (H - 2 * RIM) / ROWS, HOLE = CW * 0.41;
const HOLES = Array.from({ length: COLS * ROWS }, (_, i) => [n(RIM + ((i % COLS) + 0.5) * CW), n(RIM + (Math.floor(i / COLS) + 0.5) * CH)]);
export const LAMPS = [
  ...Array.from({ length: COLS + 1 }, (_, i) => [RIM + i * CW, RIM / 2]),
  ...Array.from({ length: ROWS - 1 }, (_, i) => [W - RIM / 2, RIM + (i + 1) * CH]),
  ...Array.from({ length: COLS + 1 }, (_, i) => [W - RIM - i * CW, H - RIM / 2]),
  ...Array.from({ length: ROWS - 1 }, (_, i) => [RIM / 2, H - RIM - (i + 1) * CH]),
].map(([x, y]) => [n(x), n(y)]);
export const BOARD = [-10, -8, 1020, 902];
const ring = (x, y, r) => `M${n(x - r)} ${y}a${r} ${r} 0 1 0 ${n(r * 2)} 0a${r} ${r} 0 1 0 ${n(-r * 2)} 0Z`;
const frame = (i, r) => `M${n(i + r)} ${i}H${n(W - i - r)}A${r} ${r} 0 0 1 ${W - i} ${n(i + r)}V${n(H - i - r)}A${r} ${r} 0 0 1 ${n(W - i - r)} ${n(H - i)}H${n(i + r)}A${r} ${r} 0 0 1 ${i} ${n(H - i - r)}V${n(i + r)}A${r} ${r} 0 0 1 ${n(i + r)} ${i}Z`;
const PAINT = {
  day: { pale: "#d6f3e8", lit: "#aee2cf", mid: "#86cdb5", low: "#5fae97", deep: "#35806c", line: "#1f5748", back: "#4f9c86", petal: "#fff6e4", leaf: "#4d9c84" },
  night: { pale: "#8fc9b7", lit: "#5fa491", mid: "#437f6f", low: "#316557", deep: "#1f493e", line: "#0c2620", back: "#234d42", petal: "#e9d9c4", leaf: "#7fbda9" },
};

/** What's behind the pieces: the board's other half, its holes a little smaller. Through them one sees the fair. */
export function BackArt({ dark }) {
  const p = dark ? PAINT.night : PAINT.day, r = HOLE - 4.500;
  return (
    <>
      <defs><Fall id="g" x1={0.5} x2={0.5} stops={[[0, p.deep], [1, p.back]]} /><Fall id="t" x1={0.35} x2={0.65} stops={[[0, dark ? "#06120f" : "#2f7563", dark ? 0.7 : 0.8], [0.5, dark ? "#06120f" : "#4f9d88", dark ? 0.55 : 0.66], [1, dark ? "#0c2620" : "#8accb7", dark ? 0.42 : 0.52]]} /></defs>
      <path d={`${frame(6, 56)}${HOLES.map(([x, y]) => ring(x, y - 2.500, r)).join("")}`} fillRule="evenodd" fill="url(#g)" />
      {HOLES.map(([x, y], i) => <g key={i}><circle cx={x} cy={y - 2.500} r={r} fill="url(#t)" /><path d={`M${n(x - r * 0.86)} ${n(y + r * 0.46)}A${r} ${r} 0 0 0 ${n(x + r * 0.86)} ${n(y + r * 0.46)}`} fill="none" stroke={p.lit} strokeWidth="3.400" strokeOpacity=".75" strokeLinecap="round" /></g>)}
    </>
  );
}

const crescent = (x, y, r, k) => `M${n(x - r * 0.95)} ${n(y + r * 0.31)}A${r} ${r} 0 0 1 ${n(x + r * 0.62)} ${n(y - r * 0.785)}A${n(r * k)} ${n(r * k)} 0 0 0 ${n(x - r * 0.95)} ${n(y + r * 0.31)}Z`;
/** The front: a rim of planed wood with glass lamps, and between the holes a painted panel with small flowers. */
export function FrontArt({ dark }) {
  const p = dark ? PAINT.night : PAINT.day, c = wood(dark), r = dice(19);
  const holes = HOLES.map(([x, y]) => ring(x, y, n(HOLE))).join(""), grain = dice(5);
  const rings = Array.from({ length: 8 }, (_, i) => { const d = 4 + i * 4.300 + grain(); return <path key={i} d={frame(n(d), n(62 - d))} fill="none" stroke={grain() < 0.35 ? c.top : c.deep} strokeOpacity={n(0.18 + grain() * 0.26)} strokeWidth={n(1.200 + grain() * 1.500)} strokeDasharray={`${n(200 + grain() * 500)} ${n(8 + grain() * 50)} ${n(90 + grain() * 300)} ${n(12 + grain() * 60)}`} strokeDashoffset={n(grain() * 900)} />; });
  const Flower = ({ x, y, k = 1 }) => {
    const turn = r() * 0.8;
    return (
      <g transform={`translate(${n(x)} ${n(y)}) scale(${k})`}>
        {[0, 1].map((i) => { const [lx, ly] = at(turn + 0.5 + i * Math.PI, 23, 0, 0), [mx, my] = at(turn + 0.05 + i * Math.PI, 15, 0, 0); return <path key={i} d={`M0 0Q${n(mx)} ${n(my)} ${n(lx)} ${n(ly)}Q${n(lx * 0.75 - my * 0.35)} ${n(ly * 0.75 + mx * 0.35)} 0 0Z`} fill={p.leaf} stroke={p.deep} strokeWidth="1.500" strokeLinejoin="round" />; })}
        {Array.from({ length: 5 }, (_, i) => { const [px, py] = at(turn + (i * TAU) / 5, 8.600, 0, 0); return <g key={i}><circle cx={n(px + 0.800)} cy={n(py + 1.600)} r="6.800" fill={p.line} opacity=".3" /><circle cx={n(px)} cy={n(py)} r="6.400" fill={p.petal} stroke={p.deep} strokeOpacity=".7" strokeWidth="1.300" /></g>; })}
        <circle r="5" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth="1.400" /><circle cx="-1.500" cy="-1.600" r="1.600" fill={GOLD.lit} />
      </g>
    );
  };
  return (
    <>
      <defs>
        <Fall id="w" x1={0.2} x2={0.8} stops={[[0, c.top], [0.3, c.lit], [0.7, c.mid], [1, c.low]]} /><Fall id="e" x1={0} x2={1} y2={0} stops={[[0, c.low], [0.15, c.mid], [0.45, c.lit], [0.8, c.low], [1, c.deep]]} />
        <Fall id="p" x1={0.12} x2={0.88} stops={[[0, p.lit], [0.45, p.mid], [1, mix(p.mid, p.low, 0.75)]]} />
        <Metal id="m" /><Round id="b" cx={0.36} cy={0.3} r={0.8} stops={[[0, "#ffffff"], [0.45, "#fff3cf"], [1, "#e6bb6c"]]} />
        <clipPath id="face"><path d={`${frame(40, 30)}${holes}`} clipRule="evenodd" /></clipPath><clipPath id="rim"><path d={`${frame(0, 62)}${frame(39, 31)}`} clipRule="evenodd" /></clipPath>
        <clipPath id="in"><path d={holes} /></clipPath>
      </defs>
      {/* the wood it is made of: its lower edge, then the rim */}
      <path d={`${frame(0, 62)}M40 20V${n(H - 60)}H${W - 40}V20Z`} fillRule="evenodd" transform="translate(0 24)" fill="url(#e)" /><path d={`M0 ${n(H - 90)}V${n(H - 38)}A62 62 0 0 0 62 ${n(H + 24)}H${W - 62}A62 62 0 0 0 ${W} ${n(H - 38)}V${n(H - 90)}`} fill="none" stroke={c.line} strokeWidth="6" />
      <path d={`M20 ${n(H - 22)}C30 ${n(H + 8)} 44 ${n(H + 13)} 66 ${n(H + 13)}H934C956 ${n(H + 13)} 970 ${n(H + 8)} 980 ${n(H - 22)}`} fill="none" stroke={c.deep} strokeOpacity=".5" strokeWidth="2.600" /><path d={`M150 ${n(H + 6)}H470M610 ${n(H + 7)}H860M330 ${n(H + 18)}H700`} stroke={c.deep} strokeOpacity=".4" strokeWidth="1.800" strokeLinecap="round" />
      <path d={`${frame(0, 62)}${frame(39, 31)}`} fillRule="evenodd" fill="url(#w)" /><g clipPath="url(#rim)">{rings}</g>
      <path d={frame(6, 56)} fill="none" stroke="#fff" strokeOpacity={dark ? 0.24 : 0.85} strokeWidth="4.500" strokeDasharray="1130 3000" strokeDashoffset="-2800" strokeLinecap="round" />
      <path d={`M6 ${n(H - 120)}V62A56 56 0 0 1 62 6H${W - 120}`} fill="none" stroke="#fff" strokeOpacity={dark ? 0.22 : 0.8} strokeWidth="4" strokeLinecap="round" />
      <path d={frame(0, 62)} fill="none" stroke={c.line} strokeWidth="6" />
      {/* the painted panel let into it */}
      <path d={`${frame(39, 31)}${holes}`} fillRule="evenodd" fill="url(#p)" />
      <g clipPath="url(#face)">
        <path d={`M-40 ${n(H * 0.62)}L${n(W * 0.56)} -40H${n(W * 0.76)}L-40 ${n(H * 0.86)}Z`} fill="#fff" opacity={dark ? 0.05 : 0.17} /><path d={`M-40 ${n(H * 0.92)}L${n(W * 0.82)} -40H${n(W * 0.86)}L-40 ${n(H * 0.97)}Z`} fill="#fff" opacity={dark ? 0.04 : 0.14} />
        <g opacity=".55"><Grain x={40} y={44} w={920} h={770} gap={26} seed={33} c={{ top: p.pale, deep: p.low, low: p.low }} strong={0.9} /></g>
        {[[22, 0.1], [13, 0.14], [6, 0.2]].map(([k, o]) => <path key={k} d={frame(39, 31)} fill="none" stroke={p.line} strokeOpacity={o} strokeWidth={k} transform="translate(3 5)" />)}
        {HOLES.map(([x, y], i) => <circle key={i} cx={x + 3} cy={y + 6} r={HOLE + 6} fill="none" stroke={p.line} strokeOpacity=".2" strokeWidth="9" />)}
      </g>
      <path d={frame(39, 31)} fill="none" stroke={c.line} strokeWidth="4" /><path d={frame(44, 27)} fill="none" stroke="url(#m)" strokeWidth="3.400" />
      {Array.from({ length: (COLS - 1) * (ROWS - 1) }, (_, i) => <Flower key={i} x={RIM + ((i % (COLS - 1)) + 1) * CW} y={RIM + (Math.floor(i / (COLS - 1)) + 1) * CH} />)}
      {/* each hole: a turned brass ring, the shade the board throws on what's behind it, light on its lower lip */}
      <g clipPath="url(#in)">
        {HOLES.map(([x, y], i) => <g key={i} fill={p.line}><path d={crescent(x, y, HOLE + 1, 1.180)} opacity=".18" /><path d={crescent(x, y, HOLE + 1, 1.090)} opacity=".26" /><path d={crescent(x, y, HOLE + 1, 1.040)} opacity=".34" /></g>)}
      </g>
      {HOLES.map(([x, y], i) => (
        <g key={i} fill="none">
          <circle cx={x} cy={y} r={HOLE + 3} stroke={p.line} strokeWidth="9.500" /><circle cx={x} cy={y} r={HOLE + 3.200} stroke="url(#m)" strokeWidth="5.600" />
          <path d={`M${n(x - HOLE - 1.500)} ${n(y - 14)}A${n(HOLE + 3.500)} ${n(HOLE + 3.500)} 0 0 1 ${n(x - 12)} ${n(y - HOLE - 1.500)}`} stroke={GOLD.lit} strokeWidth="2.600" strokeLinecap="round" /><path d={`M${n(x + HOLE + 9)} ${n(y + 14)}A${n(HOLE + 10)} ${n(HOLE + 10)} 0 0 1 ${n(x + 8)} ${n(y + HOLE + 9.500)}`} stroke={p.pale} strokeWidth="2.600" strokeOpacity=".8" strokeLinecap="round" />
        </g>
      ))}
      {LAMPS.map(([x, y], i) => <g key={i}><circle cx={x + 1.500} cy={y + 3.500} r="14" fill={c.line} opacity=".35" /><circle cx={x} cy={y} r="13" fill="url(#m)" stroke={GOLD.deep} strokeWidth="2.400" /><circle cx={x} cy={y} r="8.800" fill="url(#b)" stroke={GOLD.deep} strokeWidth="1.600" /><circle cx={x - 2.600} cy={y - 3} r="2.200" fill="#fff" /></g>)}
    </>
  );
}

/** One of its two feet, 66 by 26, turned and with a brass shoe; its shade lies on the counter. */
export function FootArt({ dark }) {
  const c = wood(dark);
  return (
    <>
      <defs><Fall id="w" x1={0} x2={1} y2={0} stops={[[0, c.low], [0.2, c.lit], [0.5, c.mid], [0.85, c.low], [1, c.deep]]} /><Fall id="b" x1={0} x2={1} y2={0} stops={[[0, GOLD.low], [0.25, GOLD.lit], [0.55, GOLD.mid], [1, GOLD.deep]]} /></defs>
      <ellipse cx="36" cy="19.500" rx="38" ry="5" fill={dark ? "#0a0406" : "#5c2f1c"} opacity=".2" /><ellipse cx="34" cy="19" rx="31" ry="3.400" fill={dark ? "#0a0406" : "#5c2f1c"} opacity=".3" />
      <path d="M3 0H63C64 5 60 7 59 11C58.500 15 57 18.500 50 18.500H16C9 18.500 7.500 15 7 11C6 7 2 5 3 0Z" fill="url(#w)" stroke={c.line} strokeWidth="1.600" strokeLinejoin="round" /><path d="M6 6.500H60" stroke={c.deep} strokeOpacity=".5" strokeWidth=".9" /><path d="M7.400 12H58.600C58 16 56.500 18.500 50 18.500H16C9.500 18.500 8 16 7.400 12Z" fill="url(#b)" stroke={GOLD.deep} strokeWidth="1" />
      <path d="M3 0H63C63.200 1.800 62.800 3 62 4.200H4C3.200 3 2.800 1.800 3 0Z" fill={c.line} opacity=".4" /><path d="M13 14H30" stroke="#fff" strokeOpacity=".85" strokeWidth="1.200" strokeLinecap="round" />
    </>
  );
}

// ---------------------------------------------------------------- the pieces, 100 by 100
const SWEET = {
  a: { pale: "#ffb9c4", lit: "#f4637f", mid: "#d92f55", low: "#ab1641", deep: "#6d0a2b", sugar: ["#fffaf5", "#ffe1e1", "#e58c9e"] },
  b: { pale: "#e6d8ff", lit: "#b294ee", mid: "#8d68d2", low: "#6544a8", deep: "#372068", sugar: ["#fffdfa", "#efe4ff", "#a98fdc"] },
};
const STAR = rounded(Array.from({ length: 10 }, (_, i) => at((i * TAU) / 10, i % 2 ? 11.500 : 23.500, 50, 48.500)), [5, 4]);
/** A pressed sweet in its owner's colour: a fluted edge, a glazed dome, a heart or a star of sugar on it. `ring`: it was the last one, or one of the four. */
export function SweetArt({ owner, ring: on }) {
  const c = SWEET[owner], heart = owner === "a";
  const mark = heart ? { d: HEART, move: "translate(24.500 23.500) scale(.51)", k: 1 / 0.51 } : { d: STAR, move: undefined, k: 1 };
  const flutes = Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * TAU, lit = Math.cos(a + 0.7); return <path key={i} d={`M${at(a, 38.500, 50, 48).map(n).join(" ")}L${at(a, 45.600, 50, 48).map(n).join(" ")}`} stroke={lit > 0 ? c.pale : c.deep} strokeOpacity={n(0.3 + Math.abs(lit) * 0.45)} strokeWidth="2.200" strokeLinecap="round" />; });
  return (
    <>
      <defs>
        <Round id="r" cx={0.32} cy={0.24} r={0.95} stops={[[0, c.pale], [0.3, c.lit], [0.68, c.mid], [1, c.low]]} /><Round id="d" cx={0.36} cy={0.28} r={0.82} stops={[[0, mix(c.lit, "#ffffff", 0.34)], [0.35, c.lit], [0.72, c.mid], [1, c.low]]} />
        <Fall id="s" x1={0.3} x2={0.7} stops={[[0, c.sugar[0]], [0.6, mix(c.sugar[0], c.sugar[1], 0.7)], [1, c.sugar[1]]]} /><Fall id="g" x1={0.3} x2={0.5} stops={[[0, "#fff", 0.95], [1, "#fff", 0.12]]} /><Metal id="m" />
      </defs>
      <circle cx="50" cy="51.500" r="47" fill={c.deep} /><circle cx="50" cy="48" r="47" fill={c.deep} /><circle cx="50" cy="48" r="45.600" fill="url(#r)" />
      <path d="M7.500 62A45.600 45.600 0 0 0 92.500 62" fill="none" stroke={c.pale} strokeOpacity=".28" strokeWidth="1.600" transform="translate(0 2.400)" />
      {flutes}
      <circle cx="50.800" cy="49.200" r="37.800" fill={c.deep} opacity=".55" /><circle cx="50" cy="48" r="36.600" fill="url(#d)" stroke={c.deep} strokeOpacity=".55" strokeWidth="1.300" />
      <path d="M18.500 62A34.500 34.500 0 0 0 81.500 62" fill="none" stroke={c.pale} strokeOpacity=".55" strokeWidth="2.600" strokeLinecap="round" />
      {on ? <><circle cx="50" cy="48" r="32.600" fill="none" stroke={c.deep} strokeWidth="5.800" /><circle cx="50" cy="48" r="32.600" fill="none" stroke="url(#m)" strokeWidth="4" /><path d="M20 38A32.600 32.600 0 0 1 40 17" fill="none" stroke={GOLD.lit} strokeWidth="2.200" strokeLinecap="round" /></> : Array.from({ length: 28 }, (_, i) => { const [x, y] = at((i / 28) * TAU, 31.600, 50, 48); return <circle key={i} cx={n(x)} cy={n(y)} r="1.250" fill={c.sugar[1]} opacity=".72" />; })}
      <g transform={mark.move}>
        <path d={mark.d} transform={`translate(${n(1.600 * mark.k)} ${n(2.800 * mark.k)})`} fill={c.deep} stroke={c.deep} strokeWidth={n(2.400 * mark.k)} strokeLinejoin="round" opacity=".42" />
        <path d={mark.d} fill="url(#s)" stroke={c.low} strokeWidth={n(1.200 * mark.k)} strokeLinejoin="round" />
        {heart ? <path d="M79 38C79 53 65 66 50 77" fill="none" stroke={c.sugar[2]} strokeOpacity=".7" strokeWidth="5" strokeLinecap="round" /> : <path d={[1, 2, 3, 4, 5, 6, 7].map((i) => `M50 48.500L${at(((i + 0) * TAU) / 10, i % 2 ? 11.300 : 19.500, 50, 48.500).map(n).join(" ")}`).join("")} stroke={c.sugar[2]} strokeOpacity=".5" strokeWidth="1" strokeLinecap="round" />}
      </g>
      <path d="M17.500 44C18 27 30 14.500 46.500 13.500C48.500 13.500 49 16 47 16.700C34 19.500 25 28 21.500 44.500C21 47 17.500 46.500 17.500 44Z" fill="url(#g)" /><ellipse cx="72.500" cy="22.500" rx="4.600" ry="2.100" transform="rotate(38 72.500 22.500)" fill="#fff" opacity=".7" />
    </>
  );
}

// ---------------------------------------------------------------- the fair
const FAIR = {
  day: { cloth: "#fffaf0", cloth2: "#f3e2d2", stripe: "#f4a795", stripe2: "#dd8478", shade: "#b0607c", line: "#b9745a", trim: "#f7cf7c", iron: "#dca680", ironLit: "#ffe9cf", cloud: "#ffffff", cloud2: "#ffe3cf", flags: ["#e8707f", "#f9cf7d", "#b093e0", "#85cbb2"], hill: "#f6d2ad", tree: "#dfc79b" },
  night: { cloth: "#8b7192", cloth2: "#5f4a70", stripe: "#8a4d6b", stripe2: "#643553", shade: "#1d1230", line: "#20152f", trim: "#d9a65c", iron: "#6b5a8c", ironLit: "#a493c6", cloud: "#4a4169", cloud2: "#383056", flags: ["#c4566a", "#e5b765", "#8c70c4", "#4f957f"], hill: "#332a4a", tree: "#2c2442" },
};
export const FLAGS = 4;

function Tent({ id, x, y, R, high, foot, c, dark, panels = 9 }) {
  const eave = Array.from({ length: panels + 1 }, (_, i) => { const a = (i / panels - 0.5) * Math.PI, s = Math.sin(a); return [x + R * s, y + high - 13 + 15 * Math.cos(a), s]; });
  const rib = ([ex, ey]) => `C${n(x + (ex - x) * 0.075)} ${n(y + high * 0.5)} ${n(x + (ex - x) * 0.4)} ${n(y + high * 0.82)} ${n(ex)} ${n(ey)}`;
  const back = ([ex, ey]) => `L${n(ex)} ${n(ey)}C${n(x + (ex - x) * 0.4)} ${n(y + high * 0.82)} ${n(x + (ex - x) * 0.075)} ${n(y + high * 0.5)} ${x} ${y}Z`;
  const drop = R * 0.17;
  return (
    <>
      <defs><Fall id={`${id}v`} x1={0.5} x2={0.5} stops={[[0, c.shade, dark ? 0.6 : 0.34], [0.3, c.shade, 0.12], [1, c.shade, 0]]} /><Fall id={`${id}s`} x1={0} x2={1} y2={0} stops={[[0, "#fff", dark ? 0.1 : 0.5], [0.4, "#fff", 0], [0.62, c.shade, 0.05], [1, c.shade, dark ? 0.5 : 0.36]]} /></defs>
      {/* the walls: each length of cloth hangs in folds */}
      {eave.slice(0, -1).map((p, i) => {
        const q = eave[i + 1], w = q[0] - p[0], on = i % 2;
        return (
          <g key={i}>
            <path d={`M${n(p[0])} ${n(p[1])}L${n(q[0] + 0.3)} ${n(q[1])}V${foot}H${n(p[0])}Z`} fill={on ? c.stripe : c.cloth} />
            {[0.24, 0.6, 0.86].map((t, k) => <path key={k} d={`M${n(p[0] + w * t)} ${n(p[1])}Q${n(p[0] + w * (t + (k - 1) * 0.1))} ${n(p[1] + 60)} ${n(p[0] + w * t)} ${foot}`} fill="none" stroke={on ? c.stripe2 : c.cloth2} strokeWidth={n(w * [0.16, 0.24, 0.12][k])} strokeOpacity=".7" />)}
          </g>
        );
      })}
      <path d={`M${n(eave[0][0])} ${n(eave[0][1])}${eave.slice(1).map((p) => `L${n(p[0])} ${n(p[1])}`).join("")}V${n(y + high + 44)}H${n(eave[0][0])}Z`} fill={`url(#${id}v)`} />
      <rect x={x - R} y={y + high - 14} width={R * 2} height={foot - y - high + 14} fill={`url(#${id}s)`} />
      {/* the roof: lengths of cloth from the pole down to the eaves */}
      {eave.slice(0, -1).map((p, i) => <path key={i} d={`M${x} ${y}${rib(p)}${back(eave[i + 1])}`} fill={i % 2 ? c.stripe : c.cloth} stroke={i % 2 ? c.stripe : c.cloth} strokeWidth=".5" />)}
      {eave.slice(0, -1).map((p, i) => { const q = eave[i + 1], m = [(p[0] * 0.35 + q[0] * 0.65), (p[1] + q[1]) / 2 + 1]; return <path key={i} d={`M${x} ${y}${rib(m)}${back(q)}`} fill={i % 2 ? c.stripe2 : c.cloth2} opacity={n(0.3 + 0.45 * Math.max(0, (p[2] + 1) / 2))} />; })}
      {eave.slice(1, -1).map((p, i) => <path key={i} d={`M${x} ${y}${rib(p)}`} fill="none" stroke={c.line} strokeOpacity=".42" strokeWidth=".9" />)}
      <path d={`M${x} ${y}${rib([x - R * 0.62, y + high - 1])}${back([x - R * 0.36, y + high + 1])}`} fill="#fff" opacity={dark ? 0.1 : 0.5} />
      <path d={`M${x} ${y}${rib(eave[panels])}M${x} ${y}${rib(eave[0])}`} fill="none" stroke={c.line} strokeWidth="1.800" strokeLinecap="round" />
      {/* the valance: a scallop for every length, bound in gold, its shade on the wall */}
      {eave.slice(0, -1).map((p, i) => {
        const q = eave[i + 1], w = q[0] - p[0], my = (p[1] + q[1]) / 2, d = `M${n(p[0])} ${n(p[1])}V${n(p[1] + drop * 0.5)}Q${n(p[0] + w * 0.06)} ${n(my + drop)} ${n(p[0] + w / 2)} ${n(my + drop)}Q${n(q[0] - w * 0.06)} ${n(my + drop)} ${n(q[0])} ${n(q[1] + drop * 0.5)}V${n(q[1])}Z`;
        return <g key={i}><path d={d} transform="translate(1.500 3)" fill={c.shade} opacity=".22" /><path d={d} fill={i % 2 ? mix(c.stripe, "#ffffff", dark ? 0.06 : 0.12) : c.cloth} stroke={c.line} strokeWidth="1.300" strokeLinejoin="round" /><path d={`M${n(p[0] + w * 0.08)} ${n(p[1] + drop * 0.42)}Q${n(p[0] + w * 0.12)} ${n(my + drop * 0.82)} ${n(p[0] + w / 2)} ${n(my + drop * 0.82)}Q${n(q[0] - w * 0.12)} ${n(my + drop * 0.82)} ${n(q[0] - w * 0.08)} ${n(q[1] + drop * 0.42)}`} fill="none" stroke={c.trim} strokeWidth={n(Math.min(2.200, w * 0.12))} strokeLinecap="round" /></g>;
      })}
      <path d={`M${n(eave[0][0])} ${n(eave[0][1])}${eave.slice(1).map((p, i) => `Q${n((eave[i][0] + p[0]) / 2)} ${n((eave[i][1] + p[1]) / 2 + 0.6)} ${n(p[0])} ${n(p[1])}`).join("")}`} fill="none" stroke={c.trim} strokeWidth="2.600" /><path d={`M${n(eave[0][0])} ${n(eave[0][1] + 1.600)}${eave.slice(1).map((p) => `L${n(p[0])} ${n(p[1] + 1.600)}`).join("")}`} fill="none" stroke={c.line} strokeOpacity=".5" strokeWidth=".9" />
    </>
  );
}
const Pennant = ({ x, y, c, k = 1, to }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <path d="M0 24V-3" stroke={to.line} strokeWidth="3.400" strokeLinecap="round" /><path d="M-.5 24V-2" stroke={to.trim} strokeWidth="1.500" strokeLinecap="round" />
    <path d="M1 0C8-5 14 5 21 1C24-.5 26-1 29 0C27 4 27 9 29 14C24 12.500 22 14 19 15C13 17 8 9 1 13Z" fill={c} stroke={to.line} strokeWidth="1.500" strokeLinejoin="round" /><path d="M9-1.400C12 0 13.500 2 17 2.200C16 7 16 11 16.500 15C13 15 11 11.500 8 11.300C9.500 7 9.500 3 9-1.400Z" fill={mix(c, to.shade, 0.32)} opacity=".6" /><path d="M2.500 2.500C5 1 7 .6 8.500 1" stroke="#fff" strokeOpacity=".6" strokeWidth="1.300" fill="none" strokeLinecap="round" />
    <circle cy="-5" r="3" fill={to.trim} stroke={to.line} strokeWidth="1.200" /><circle cx="-.9" cy="-6" r=".9" fill="#fff" />
  </g>
);
/** The ground of the fair, 414 by 300: soft clouds, far trees, two tents. */
export function TentsArt({ dark }) {
  const c = dark ? FAIR.night : FAIR.day, r = dice(9);
  const Cloud = ({ x, y, k }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-34 10C-42 9-43-2-34-4C-34-14-20-18-13-11C-8-21 9-21 13-10C21-15 33-9 31-1C39 0 39 10 31 10Z" fill={c.cloud2} transform="translate(1 3)" /><path d="M-34 10C-42 9-43-2-34-4C-34-14-20-18-13-11C-8-21 9-21 13-10C21-15 33-9 31-1C39 0 39 10 31 10Z" fill={c.cloud} opacity=".95" /><path d="M-12-9C-9-3-3-1 3-3M14-9C13-4 16-1 21-1" stroke={c.cloud2} strokeWidth="2.200" fill="none" strokeLinecap="round" /></g>;
  return (
    <>
      <Cloud x={206} y={22} k={0.62} /><Cloud x={18} y={34} k={0.5} /><Cloud x={330} y={-2} k={0.44} />
      {Array.from({ length: 22 }, (_, i) => { const x = i * 20 - 6 + r() * 8, k = 11 + r() * 9; return <g key={i}><circle cx={n(x)} cy={n(178 - k * 0.3)} r={n(k)} fill={c.tree} /><path d={`M${n(x - k * 0.7)} ${n(174 - k * 0.5)}A${n(k * 0.9)} ${n(k * 0.9)} 0 0 1 ${n(x + k * 0.2)} ${n(178 - k * 1.150)}`} fill="none" stroke={mix(c.tree, "#ffffff", dark ? 0.1 : 0.4)} strokeWidth="2" strokeLinecap="round" /></g>; })}
      <rect x="-60" y="176" width="540" height="130" fill={c.tree} />
      <Tent id="b" x={366} y={98} R={66} high={56} foot={310} c={c} dark={dark} panels={7} /><Pennant x={366} y={80} k={0.78} c={c.flags[2]} to={c} />
      <Tent id="a" x={92} y={44} R={100} high={78} foot={310} c={c} dark={dark} /><Pennant x={92} y={21} c={c.flags[0]} to={c} />
    </>
  );
}
/** The big wheel, 270 across: two hoops with their struts, spokes, a rosette, ten round cabins. It turns as one picture. */
export function WheelArt({ dark }) {
  const c = dark ? FAIR.night : FAIR.day, dot = (a, r) => at(a, r, 0, 0).map(n).join(" ");
  const zig = Array.from({ length: 60 }, (_, i) => `${i ? "L" : "M"}${dot((i / 60) * TAU, i % 2 ? 88 : 99)}`).join("") + "Z";
  return (
    <g fill="none" strokeLinecap="round">
      <path d={zig} stroke={c.iron} strokeWidth="1.300" />
      {Array.from({ length: 20 }, (_, i) => { const a = (Math.floor(i / 2) / 10) * TAU + (i % 2 ? 0.045 : -0.045); return <path key={i} d={`M${dot(a * 1, 8)}L${dot((Math.floor(i / 2) / 10) * TAU + (i % 2 ? 0.02 : -0.02), 88)}`} stroke={c.iron} strokeWidth="1.700" />; })}
      {Array.from({ length: 10 }, (_, i) => <path key={i} d={`M${dot((i / 10) * TAU, 44)}Q${dot(((i + 0.5) / 10) * TAU, 40)} ${dot(((i + 1) / 10) * TAU, 44)}`} stroke={c.iron} strokeWidth="1.200" />)}
      {[[100, 5], [87, 4]].map(([r, w]) => <g key={r}><circle r={r} stroke={mix(c.iron, c.line, 0.45)} strokeWidth={w} /><circle r={r} stroke={c.iron} strokeWidth={w - 1.700} /><circle r={r + w * 0.14} stroke={c.ironLit} strokeWidth="1" strokeOpacity=".9" /></g>)}
      {Array.from({ length: 40 }, (_, i) => { const [x, y] = at(((i + 0.5) / 40) * TAU, 100, 0, 0); return i % 4 === 1 || i % 4 === 2 ? <circle key={i} cx={n(x)} cy={n(y)} r="1.900" fill={dark ? "#ffe3a1" : "#fff7dd"} stroke={mix(c.iron, c.line, 0.5)} strokeWidth=".7" /> : null; })}
      <circle r="15" fill={c.cloth} stroke={mix(c.iron, c.line, 0.55)} strokeWidth="2.200" />{Array.from({ length: 10 }, (_, i) => { const [x, y] = at((i / 10) * TAU, 9.500, 0, 0); return <circle key={i} cx={n(x)} cy={n(y)} r="3.300" fill={c.flags[i % 2 ? 1 : 0]} opacity=".85" />; })}<circle r="5.500" fill={c.trim} stroke={c.line} strokeWidth="1.200" />
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * TAU, [x, y] = at(a, 106, 0, 0), k = c.flags[i % 4];
        return (
          <g key={i} transform={`translate(${n(x)} ${n(y)}) rotate(${n((a * 360) / TAU)})`}>
            <circle r="15.500" fill={mix(k, dark ? "#160c26" : "#8a4460", 0.5)} /><circle r="14" fill={k} /><path d="M-14 0A14 14 0 0 1 14 0C7 3-7 3-14 0Z" fill={mix(k, "#ffffff", dark ? 0.12 : 0.32)} />
            {[-1, 0, 1].map((s) => <path key={s} d={`M${s * 5.500} -12.400Q${s * 9.500} 0 ${s * 5.500} 12.400`} stroke={mix(k, dark ? "#160c26" : "#8a4460", 0.35)} strokeWidth="1.100" />)}
            <path d="M-12.500 1.200C-6 4 6 4 12.500 1.200" stroke={c.trim} strokeWidth="2" /><path d="M-9.500-6C-7.500-9.500-4-11.500 0-12" stroke="#fff" strokeOpacity=".75" strokeWidth="1.800" /><circle cy="0" r="2.600" fill={c.trim} stroke={mix(k, "#5a2038", 0.6)} strokeWidth=".9" />
          </g>
        );
      })}
    </g>
  );
}
/** What the wheel hangs in, 200 by 190: two legs of iron, its axle at 100, 8. */
export function StandArt({ dark }) {
  const c = dark ? FAIR.night : FAIR.day, edge = mix(c.iron, c.line, 0.5);
  return (
    <g fill="none" strokeLinecap="round">
      {[-1, 1].map((s) => <g key={s}><path d={`M100 8L${100 + s * 46} 188`} stroke={edge} strokeWidth="8.500" /><path d={`M100 8L${100 + s * 46} 188`} stroke={c.iron} strokeWidth="5.800" /><path d={`M${100 - 1.800} 8L${98.200 + s * 46} 188`} stroke={c.ironLit} strokeWidth="1.400" strokeOpacity=".8" /></g>)}
      <path d="M84 72H116M75 108H125M66 144H134M84 72L125 108L66 144M116 72L75 108L134 144" stroke={c.iron} strokeWidth="2" />
    </g>
  );
}
/** Two lengths of string with cloth flags, 414 by 70. */
export function FlagsArt({ dark }) {
  const c = dark ? FAIR.night : FAIR.day;
  const Length = ({ x0, x1, low, many, from = 0 }) => {
    const on = (t) => [x0 + (x1 - x0) * t, 4 * low * t * (1 - t) + 1.500];
    return (
      <>
        {Array.from({ length: many }, (_, i) => {
          const a = on((i + 0.12) / many), b = on((i + 0.88) / many), k = c.flags[(i + from) % 4], slant = b[1] - a[1], tip = [(a[0] + b[0]) / 2 - slant * 0.9 + ((i * 7) % 3) - 1, (a[1] + b[1]) / 2 + 25], away = mix(k, c.shade, 0.35);
          const d = `M${n(a[0])} ${n(a[1])}L${n(b[0])} ${n(b[1])}Q${n(b[0] - 4)} ${n(b[1] + 12)} ${n(tip[0])} ${n(tip[1])}Q${n(a[0] + 5)} ${n(a[1] + 13)} ${n(a[0])} ${n(a[1])}Z`, on2 = (t, s) => [n(a[0] + (b[0] - a[0]) * t + (tip[0] - (a[0] + (b[0] - a[0]) * t)) * s), n(a[1] + slant * t + (tip[1] - a[1] - slant * t) * s)];
          return (
            <g key={i}>
              <path d={d} transform="translate(2 4)" fill={c.shade} opacity=".14" /><path d={d} fill={k} stroke={away} strokeWidth="1.200" strokeLinejoin="round" />
              <path d={`M${on2(0.62, 0).join(" ")}L${n(b[0])} ${n(b[1])}Q${n(b[0] - 4)} ${n(b[1] + 12)} ${n(tip[0])} ${n(tip[1])}Z`} fill={away} opacity=".32" />
              {i % 2 ? [[0.5, 0.26], [0.3, 0.24], [0.72, 0.24], [0.42, 0.5], [0.62, 0.5], [0.5, 0.72]].map(([t, s]) => { const [x, y] = on2(t, s); return <circle key={`${t}${s}`} cx={x} cy={y} r="1.300" fill="#fff" opacity={dark ? 0.5 : 0.85} />; }) : <path d={[0.32, 0.56].map((s) => `M${on2(0.05, s).join(" ")}L${on2(0.95, s).join(" ")}`).join("")} stroke="#fff" strokeOpacity={dark ? 0.35 : 0.7} strokeWidth="1.700" />}
              <path d={`M${n(a[0] - 0.8)} ${n(a[1] - 0.6)}L${n(b[0] + 0.8)} ${n(b[1] - 0.6)}L${n(b[0] - 0.4)} ${n(b[1] + 4)}L${n(a[0] + 0.6)} ${n(a[1] + 4)}Z`} fill={mix(k, "#ffffff", dark ? 0.12 : 0.35)} stroke={away} strokeWidth=".8" /><path d={`M${n(a[0] + 2)} ${n(a[1] + 2.600)}L${n(b[0] - 2)} ${n(b[1] + 2.600)}`} stroke={away} strokeWidth=".8" strokeDasharray="1.600 1.600" />
            </g>
          );
        })}
        <path d={`M${x0} 1Q${(x0 + x1) / 2} ${low * 2 + 1} ${x1} 1`} fill="none" stroke={c.line} strokeWidth="2.400" /><path d={`M${x0} .6Q${(x0 + x1) / 2} ${low * 2 + 0.6} ${x1} .6`} fill="none" stroke={c.trim} strokeWidth="1.100" strokeDasharray="2 1.600" />
      </>
    );
  };
  return <><Length x0={-14} x1={208} low={21} many={8} /><Length x0={208} x1={428} low={25} many={8} from={2} /></>;
}
/** The cloth of the stall, 92 by 130, laid side by side: two stripes, hanging in soft folds. */
export function ClothArt({ dark }) {
  const [a, b, fold, lit] = dark ? ["#3c2c38", "#473442", "#1a0f18", "#8a6a80"] : ["#fff7ea", "#ffebd3", "#d98f6a", "#ffffff"];
  return (
    <>
      <defs><Fall id="a" x1={0} x2={1} y2={0} stops={[[0, fold, dark ? 0.3 : 0.12], [0.16, fold, 0], [0.42, lit, dark ? 0.07 : 0.5], [0.7, fold, 0], [1, fold, dark ? 0.3 : 0.12]]} /></defs>
      <rect x="-1" y="-1" width="47.500" height="132" fill={a} /><rect x="46" y="-1" width="47" height="132" fill={b} />
      <rect x="-1" y="-1" width="47" height="132" fill="url(#a)" /><rect x="46" y="-1" width="47" height="132" fill="url(#a)" />
      <path d="M46 0V130M92 0V130M0 0V130" stroke={fold} strokeOpacity={dark ? 0.5 : 0.2} strokeWidth=".8" />
    </>
  );
}
