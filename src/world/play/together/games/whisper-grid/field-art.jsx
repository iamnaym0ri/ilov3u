// Whisper grid: cards of hand-made paper on a field of lavender at dawn, a blade of grass with the night's dew. Art for
// _solo/paint.jsx: plain functions of their props.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, Round, dice, n } from "../../../games/_solo/charms.jsx";
import { usePicture } from "../../../games/_solo/paint.jsx";

const GREEN = { day: ["#dcefb4", "#93c97e", "#559a5c", "#24603c"], night: ["#9dc59a", "#5f9168", "#3a6349", "#163122"] };
// light, paper, its shade, its edge, the line, what's printed
const CARD = {
  plain: { day: ["#ffffff", "#fff9ec", "#f3e5d3", "#cdb8c6", "#6a4a86", "#b9a2d3"], night: ["#fbf3f7", "#ece2ea", "#d6c6d6", "#9e8aab", "#22132f", "#a48fc0"] },
  1: ["#fff4f3", "#ffdedd", "#f5b5bb", "#d97a88", "#8a1f3a", "#d84560"], 2: ["#f1faff", "#d5ebf6", "#a5cfe4", "#6ba6c4", "#1f5674", "#3f8fb8"], 3: ["#fffbeb", "#fdebc2", "#f1cd83", "#cb9a45", "#714a0c", "#cf9026"],
  w: ["#fafbee", "#e8ecd2", "#cbd3a6", "#99a46c", "#4b5830", "#8b9a6a"], lift: ["#fffdf0", "#fff1be", "#fbd87b", "#d19c35", "#7a5110", "#d8a23a"], bloom: ["#f5fdf0", "#d2efca", "#a1d79c", "#63a867", "#1f5732", "#58a35c"],
};
const sheet = (x, y, w, h, r, seed, rough) => {
  // (torn by hand along a ruler: an edge that is never quite straight)
  const q = dice(seed), side = (ax, ay, bx, by) => { const many = Math.round(Math.hypot(bx - ax, by - ay) / 7); return Array.from({ length: many + 1 }, (_, i) => { const k = i / many, o = i && i < many ? (q() - 0.5) * rough : 0; return `L${n(ax + (bx - ax) * k + (ay === by ? 0 : o))} ${n(ay + (by - ay) * k + (ax === bx ? 0 : o))}`; }).join(""); };
  return `M${x + r} ${y}${side(x + r, y, x + w - r, y)}Q${x + w} ${y} ${x + w} ${y + r}${side(x + w, y + r, x + w, y + h - r)}Q${x + w} ${y + h} ${x + w - r} ${y + h}${side(x + w - r, y + h, x + r, y + h)}Q${x} ${y + h} ${x} ${y + h - r}${side(x, y + h - r, x, y + r)}Q${x} ${y} ${x + r} ${y}Z`;
};
/** A card, 100 by 60, cut in nine by the CSS (16 dots at each side): two sheets of paper, a pressed line, a sprig at its foot. */
export function CardArt({ kind = "plain", dark }) {
  const [lit, face, low, edge, line, print] = kind === "plain" ? CARD.plain[dark ? "night" : "day"] : CARD[kind], top = sheet(2, 1.500, 96, 51, 9, 21, 0.900), foot = sheet(2, 5, 96, 52, 9.500, 34, 0.900);
  const Sprig = () => <g fill="none" stroke={print} strokeLinecap="round"><path d="M7.500 40.500C7.500 45 9.500 47 14 47" strokeWidth="1" /><path d="M7.600 42C5.200 40.500 5.500 37.500 7.500 36.200C9.300 37.800 9.300 40.500 7.600 42ZM9 45.200C10.500 42.800 13 42.800 14.500 44.200C13 46.200 10.800 46.500 9 45.200Z" fill={print} fillOpacity=".5" strokeWidth=".6" /></g>;
  return (
    <>
      <defs><Fall id="f" x1={0.3} x2={0.7} stops={[[0, lit], [0.4, face], [1, mix(face, low, 0.8)]]} /></defs>
      <path d={foot} transform="translate(.5 1.500)" fill={dark ? "#05030c" : "#3c1d50"} opacity={dark ? 0.5 : 0.24} /><path d={foot} fill={edge} stroke={line} strokeWidth="1.300" strokeLinejoin="round" /><path d="M12 55.500H88" stroke={mix(edge, line, 0.3)} strokeWidth=".9" />
      <path d={top} fill="url(#f)" stroke={mix(line, edge, 0.35)} strokeWidth="1.100" strokeLinejoin="round" /><path d="M4 34V12Q4 3.500 12.500 3.500H87.500Q92 3.500 94 6" fill="none" stroke="#fff" strokeOpacity=".95" strokeWidth="1.500" />
      <rect x="5.500" y="5" width="89" height="44" rx="6" fill="none" stroke={print} strokeOpacity=".34" strokeWidth=".8" /><g opacity=".85"><Sprig /><g transform="translate(100 0) scale(-1 1)"><Sprig /></g></g>
    </>
  );
}
/** Where a weed was pulled out: a hole in the earth, cut in nine as well. */
export function HoleArt({ dark }) {
  const d = sheet(3, 4, 94, 51, 11, 77, 3), c = dark ? ["#1a1224", "#0f0a17", "#3b2c4c"] : ["#a28698", "#83657a", "#f3e6f6"];
  return <><defs><Fall id="h" x1={0.5} x2={0.5} stops={[[0, c[1], 0.6], [0.4, c[0], 0.4], [1, c[0], 0.3]]} /></defs><path d={d} fill="url(#h)" /><path d={d} transform="translate(0 1.200)" fill="none" stroke={c[2]} strokeOpacity=".6" strokeWidth="1.400" /><path d="M5 26V15Q5 5.500 15 5.500H86Q95 6 95 15" fill="none" stroke={c[1]} strokeOpacity=".55" strokeWidth="2.200" /></>;
}
/** A weed, 24 square: a dandelion's leaves, a root. */
export function WeedArt() {
  return <><path d="M12 15C12 18 11 20 12.500 23M12 18.500L9.500 21M12.200 19.500L14.500 21.500" fill="none" stroke="#7a5a36" strokeWidth="1.300" strokeLinecap="round" />{[[-52, 0.92], [52, 0.92], [-20, 1.080], [22, 1.040]].map(([t, k]) => <g key={t} transform={`translate(12 16) rotate(${t}) scale(${k})`}><path d="M0 0L-1.800-3.500L-4-4.500L-2.200-6L-4-9L-1.800-9.200L-2.200-12.500L0-14.500L2.200-12.500L1.800-9.200L4-9L2.200-6L4-4.500L1.800-3.500Z" fill={Math.abs(t) > 30 ? "#92a566" : "#b4c584"} stroke="#3f4d28" strokeWidth="1.100" strokeLinejoin="round" /><path d="M0-1V-12" stroke="#f0f5d4" strokeOpacity=".8" strokeWidth=".9" /></g>)}</>;
}
/** A mound of earth, 26 by 12. */
export const MoundletArt = ({ dark }) => { const c = dark ? ["#8a614a", "#5e3f30", "#241109"] : ["#c79a78", "#8d5f45", "#4d2c1d"], r = dice(5); return <><defs><Round id="m" cx={0.4} cy={0.15} r={1} stops={[[0, c[0]], [1, c[1]]]} /></defs><path d="M1.500 11C1.500 5 6.500 2 13 2S24.500 5 24.500 11Q13 12.500 1.500 11Z" fill="url(#m)" stroke={c[2]} strokeWidth="1.100" strokeLinejoin="round" />{Array.from({ length: 13 }, (_, i) => <circle key={i} cx={n(4 + r() * 18)} cy={n(5.500 + r() * 5)} r={n(0.4 + r() * 0.5)} fill={i % 2 ? c[2] : "#fff"} fillOpacity={i % 2 ? 0.5 : 0.4} />)}</>; };
/** The blade of grass, 196 by 36. */
export function BladeArt({ dark }) {
  const g = GREEN[dark ? "night" : "day"], d = "M2 27.500C46-2 118-4 194 15.500 120 2 50 6 2 27.500Z";
  return <><defs><Fall id="g" x1={0} x2={1} y2={0.1} stops={[[0, g[2]], [0.45, g[1]], [1, g[0]]]} /></defs><path d={d} fill="url(#g)" stroke={g[3]} strokeWidth="1.500" strokeLinejoin="round" /><path d="M8 23.500C50 2.500 118 0 180 11.500" stroke={g[3]} strokeOpacity=".5" strokeWidth=".9" fill="none" /><path d="M20 15.500C56 1 104-1 150 4.500" stroke="#fff" strokeOpacity=".7" strokeWidth="1.300" fill="none" strokeLinecap="round" /></>;
}
/** A drop of dew, its hold at 8, 1 of 16 by 20: the light comes in at the top and gathers at its foot. */
export const DewArt = () => <><defs><Round id="d" cx={0.42} cy={0.4} r={0.7} stops={[[0, "#eafaff"], [0.45, "#a3dcf6"], [1, "#4a9fcb"]]} /></defs><path d="M8 1C6.500 5 2.800 7.800 2.800 12a5.200 5.200 0 0 0 10.400 0C13.200 7.800 9.500 5 8 1Z" fill="url(#d)" stroke="#24678e" strokeWidth="1.200" strokeLinejoin="round" /><path d="M5 13.500C6 16 10 16 11.200 13" stroke="#f3fdff" strokeOpacity=".9" strokeWidth="1.500" fill="none" strokeLinecap="round" /><ellipse cx="6.300" cy="9.800" rx="1.100" ry="1.900" fill="#fff" transform="rotate(24 6.300 9.800)" /></>;

/** A stem of lavender, its foot at 24, 196 of 48 by 200. */
export function LavenderArt({ dark, seed = 1 }) {
  const g = GREEN[dark ? "night" : "day"], b = dark ? ["#b79fe0", "#8067b4", "#4e3a7c", "#1c1236"] : ["#e6d8fb", "#b394e2", "#7e5cb8", "#432a72"], r = dice(seed);
  const Bud = ({ x, y, t, k, tone }) => <g transform={`translate(${n(x)} ${n(y)}) rotate(${n(t)}) scale(${n(k)})`}><path d="M0 0C-4.500-2-5-9 0-13C5-9 4.500-2 0 0Z" fill={tone ? b[1] : b[2]} stroke={b[3]} strokeWidth=".9" /><path d="M-1.800-4C-2.400-7-1.500-9.500 0-11" fill="none" stroke={b[0]} strokeWidth="1.200" strokeLinecap="round" /></g>;
  const Leaf = ({ d, v }) => <><path d={d} fill={g[1]} stroke={g[3]} strokeWidth="1" strokeLinejoin="round" /><path d={v} stroke={g[0]} strokeWidth="1" fill="none" strokeLinecap="round" /></>;
  return (
    <>
      <path d="M24 197C22 158 25 118 24 60" stroke={g[3]} strokeWidth="4" strokeLinecap="round" fill="none" /><path d="M23.600 197C21.600 158 24.600 118 23.600 60" stroke={g[1]} strokeWidth="2" strokeLinecap="round" fill="none" />
      <Leaf d="M23 176C14 170 7 158 6 144C15 150 22 162 23 176Z" v="M9 149C14 156 19 165 22 173" /><Leaf d="M25 186C33 182 40 171 41 158C33 163 26 174 25 186Z" v="M38 163C33 169 28 177 26 184" /><Leaf d="M24 142C19 138 15 131 15 123C20 127 24 134 24 142Z" v="M17 127C20 131 22 136 23 140" />
      <Bud x={22} y={104} t={-58} k={0.7} /><Bud x={26} y={103} t={56} k={0.7} tone={1} />
      {[0, 1, 2, 3, 4, 5].map((i) => { const y = 90 - i * 13.500, k = 1 - i * 0.085; return <g key={i}><path d={`M${24 - 6 * k} ${y + 2}Q24 ${y + 5} ${24 + 6 * k} ${y + 2}`} stroke={g[3]} strokeWidth="1.600" fill="none" strokeLinecap="round" />{[[-62, 0.86, 0], [60, 0.86, 0], [-34, 1, 0], [33, 1, 1], [-9, 1.040, 1], [12, 0.96, 1]].map(([t, s, tone], j) => <Bud key={j} x={24 + t * 0.045} y={y + r() * 1.500} t={t + (r() - 0.5) * 9} k={s * k} tone={tone} />)}</g>; })}
      <Bud x={24} y={14} t={-4} k={0.62} tone={1} />
    </>
  );
}
/** The field, 414 by 896: the sun behind the hills, mist, a farmhouse; the rows of lavender run up to it. Calm: there are words on it. */
export function FieldArt({ dark }) {
  const c = dark
    ? { sky: ["#1b1733", "#2c2448", "#453761"], glow: "#8a74b8", sun: ["#83719f", "#5a4b80"], cloud: "#574a7c", under: "#3c3159", hill: ["#40365f", "#352c51"], near: ["#2f4448", "#22343a"], tree: ["#33504a", "#1b2c30"], field: ["#2f2745", "#2a2240"], row: ["#3d3260", "#4a3d72", "#5a4a86"], earth: "#241d38", wall: ["#6b5f7c", "#453b58"], roof: "#4d3247", line: "#14102a", pane: "#ffcf7a" }
    : { sky: ["#dcd8f7", "#f4def0", "#ffe6d2"], glow: "#fff3c8", sun: ["#fffbe6", "#ffe39f"], cloud: "#fffafc", under: "#ebcfe2", hill: ["#d5c9ea", "#c2b4df"], near: ["#cfe4c8", "#a8cdb0"], tree: ["#8fbc97", "#5d9071"], field: ["#e2d6f0", "#dccfec"], row: ["#cdbbe6", "#bfa9de", "#ae95d3"], earth: "#e9ddf0", wall: ["#fffaf0", "#eed9cd"], roof: "#d58d7c", line: "#7b6a9a", pane: "#ffd98a" };
  const r = dice(909), Cloud = ({ x, y, k }) => <g transform={`translate(${x} ${y}) scale(${k})`}><path d="M-30 6C-38 5-38-6-28-7C-27-17-12-20-7-12C-1-20 15-18 17-8C28-11 36-1 30 6Z" transform="translate(1 2.500)" fill={c.under} opacity=".7" /><path d="M-30 6C-38 5-38-6-28-7C-27-17-12-20-7-12C-1-20 15-18 17-8C28-11 36-1 30 6Z" fill={c.cloud} /><path d="M-27-4C-24-13-13-16-8-9M-4-10C2-15 12-14 14-7" fill="none" stroke="#fff" strokeOpacity={dark ? 0.2 : 0.9} strokeWidth="1.800" strokeLinecap="round" /></g>;
  const Cypress = ({ x, y, h }) => <g><path d={`M${x} ${y - h}C${x + h * 0.2} ${n(y - h * 0.55)} ${x + h * 0.16} ${y - 2} ${x} ${y}C${x - h * 0.16} ${y - 2} ${x - h * 0.2} ${n(y - h * 0.55)} ${x} ${y - h}Z`} fill={c.tree[1]} /><path d={`M${x - 0.500} ${y - h + 1}C${x - h * 0.15} ${n(y - h * 0.5)} ${x - h * 0.12} ${y - 4} ${x - 1} ${y - 3}Z`} fill={c.tree[0]} /></g>;
  const rows = []; // clumps in perspective: from the far end at y 200 to the near one at 896
  for (let lane = -7; lane <= 7; lane++) for (let i = 0; i < 38; i++) {
    const k = (i + (lane & 1 ? 0.5 : 0)) / 38, z = k ** 1.700, y = 202 + z * 706, s = 0.16 + z * 1.250, x = 207 + lane * (17 + z * 101) + (r() - 0.5) * 5 * s;
    if (x < -40 || x > 454) continue;
    rows.push({ x, y, s, seed: r() });
  }
  rows.sort((p, q) => p.y - q.y);
  const clump = ({ x, y, s, seed }) => { const w = 29 * s, h = 33 * s, a = (seed - 0.5) * 4 * s; return `M${n(x - w)} ${n(y)}C${n(x - w * 1.150)} ${n(y - h * 0.6)} ${n(x - w * 0.5 + a)} ${n(y - h)} ${n(x + a)} ${n(y - h * 0.92)}C${n(x + w * 0.6 + a)} ${n(y - h)} ${n(x + w * 1.150)} ${n(y - h * 0.55)} ${n(x + w)} ${n(y)}Q${n(x)} ${n(y + h * 0.22)} ${n(x - w)} ${n(y)}Z`; };
  const heads = ({ x, y, s, seed }, off) => { const q = dice(Math.floor(seed * 9999) + off); let d = ""; for (let i = 0; i < 7; i++) { const px = x + (q() - 0.5) * 54 * s, py = y - (3 + q() * 27) * s, l = (4 + q() * 5) * s, t = ((px - x) / (40 * s)) * 3 * s; d += `M${n(px)} ${n(py)}l${n(t)} ${n(-l)}`; } return d; };
  return (
    <>
      <defs><Fall id="s" x1={0.5} x2={0.5} stops={[[0, c.sky[0]], [0.55, c.sky[1]], [1, c.sky[2]]]} /><Round id="g" cx={0.5} cy={0.5} r={0.5} stops={[[0, c.glow, 0.95], [0.4, c.glow, 0.5], [1, c.glow, 0]]} /><Round id="u" cx={0.45} cy={0.4} r={0.6} stops={[[0, c.sun[0]], [1, c.sun[1]]]} /><Fall id="h" x1={0.5} x2={0.5} stops={[[0, c.hill[0]], [1, c.hill[1]]]} /><Fall id="n" x1={0.5} x2={0.5} stops={[[0, c.near[0]], [1, c.near[1]]]} /><Fall id="f" x1={0.5} x2={0.5} stops={[[0, c.field[0]], [1, c.field[1]]]} /><Fall id="m" x1={0.5} x2={0.5} stops={[[0, "#ffffff", 0], [0.5, "#ffffff", dark ? 0.1 : 0.5], [1, "#ffffff", 0]]} /></defs>
      <path d="M0 0H414V230H0Z" fill="url(#s)" /><circle cx="207" cy="130" r="150" fill="url(#g)" /><circle cx="207" cy="130" r="50" fill="url(#u)" />
      <Cloud x={110} y={52} k={0.86} /><Cloud x={344} y={98} k={0.62} /><Cloud x={22} y={106} k={0.5} /><Cloud x={300} y={24} k={0.42} />
      <g transform="translate(26 -8) scale(.8)"><path d="M298 183V167H326V183Z" fill={c.wall[0]} stroke={c.line} strokeWidth=".9" /><path d="M318 167H326V183H318Z" fill={c.wall[1]} /><path d="M294 168L301 158H322L330 168Z" fill={c.roof} stroke={c.line} strokeWidth=".9" strokeLinejoin="round" /><path d="M303 171h4v5h-4ZM311 171h4v5h-4Z" fill={c.pane} stroke={c.line} strokeWidth=".7" /></g>
      <path d="M-10 196V146C38 120 84 118 128 136C162 112 216 112 250 138C296 114 366 118 434 144V200Z" fill="url(#h)" /><path d="M-10 146C38 120 84 118 128 136C162 112 216 112 250 138C296 114 366 118 434 144" fill="none" stroke="#fff" strokeOpacity={dark ? 0.16 : 0.75} strokeWidth="1.300" /><path d="M0 128H414V196H0Z" fill="url(#m)" />
      <path d="M-10 216V184C50 162 118 164 180 184C254 164 336 164 424 186V216Z" fill="url(#n)" /><path d="M-10 184C50 162 118 164 180 184C254 164 336 164 424 186" fill="none" stroke="#fff" strokeOpacity={dark ? 0.14 : 0.7} strokeWidth="1.300" />
      <Cypress x={60} y={182} h={34} /><Cypress x={72} y={183} h={25} /><Cypress x={232} y={180} h={22} />
      <path d="M-10 202C130 190 290 190 434 202V900H-10Z" fill="url(#f)" />
      {Array.from({ length: 16 }, (_, i) => { const l = i - 7.500; return <path key={i} d={`M${n(207 + l * 17 - 2)} 199L${n(207 + l * 118 - 13)} 900H${n(207 + l * 118 + 13)}L${n(207 + l * 17 + 2)} 199Z`} fill={c.earth} opacity=".6" />; })}
      {rows.map((one, i) => <g key={i}><path d={clump(one)} fill={c.row[0]} fillOpacity={dark ? 0.8 : 0.64} /><path d={heads(one, 1)} stroke={c.row[2]} strokeOpacity={dark ? 0.45 : 0.36} strokeWidth={n(2.300 * one.s + 0.2)} strokeLinecap="round" fill="none" /><path d={heads(one, 77)} stroke={dark ? c.row[1] : "#f3ebfc"} strokeOpacity={dark ? 0.7 : 0.5} strokeWidth={n(1.700 * one.s + 0.2)} strokeLinecap="round" fill="none" /></g>)}
      <path d="M0 196H414V260H0Z" fill="url(#m)" />
    </>
  );
}

export const night = () => document.documentElement.dataset.scheme === "dark";
const SOON = { soon: true };
/** The cards for whisper.css, null until the plain one is painted. */
export function useCards() {
  const dark = night(), pic = (name, art) => usePicture(`whisper:card:${name}:${dark}`, art, [0, 0, 100, 60], 100, SOON); // eslint-disable-line react-hooks/rules-of-hooks
  const got = { plain: pic("plain", <CardArt dark={dark} />), 1: pic(1, <CardArt kind={1} />), 2: pic(2, <CardArt kind={2} />), 3: pic(3, <CardArt kind={3} />), w: pic("w", <CardArt kind="w" />), lift: pic("lift", <CardArt kind="lift" />), bloom: pic("bloom", <CardArt kind="bloom" />), hole: pic("hole", <HoleArt dark={dark} />) };
  return got.plain ? Object.fromEntries(Object.entries(got).filter(([, url]) => url).map(([name, url]) => [`--wg-${name}`, `url("${url}")`])) : null;
}
