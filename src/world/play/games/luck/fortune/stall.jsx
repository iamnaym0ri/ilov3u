// The fortune stall's things: a cloth awning, a round window with a branch before it, the enamelled tin, paper slips, a satin bow.
// Art for paint.jsx.
import { mix } from "../../artsy/bouquet/colour.js";
import { Fall, GOLD, Glint, HEART, Metal, Round, Stone, dice, n } from "../../_solo/charms.jsx";

const GREEN = { pale: "#d5f0d0", lit: "#9fd6a6", mid: "#5fae7c", low: "#2f7d58", deep: "#1c5540", line: "#0f3a2c" };
const Blossom = ({ x, y, s = 1, turn = 0, c = "#ffc1d2", edge = "#d86a90" }) => (
  <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
    {[0, 72, 144, 216, 288].map((a) => <g key={a} transform={`rotate(${a})`}><path d="M0 -.8C-4 -3 -4.800 -7.500 -2.200 -10C-1.300 -10.800 -.5 -10 0 -8.800C.5 -10 1.300 -10.800 2.200 -10C4.800 -7.500 4 -3 0 -.8Z" fill={c} stroke={edge} strokeWidth=".55" strokeLinejoin="round" /><path d="M0 -1V-5" stroke={edge} strokeWidth=".7" strokeLinecap="round" /></g>)}
    {[18, 54, 90, 126, 162, 198, 234, 270, 306, 342].map((a, i) => <circle key={a} cy={i % 2 ? -3.900 : -2.800} r=".55" fill="#f2b632" transform={`rotate(${a})`} />)}<circle r="1.300" fill="#ffe9a6" />
  </g>
);

/** Two stripes of the awning, 92 by 62; they stand side by side, as many as the phone is wide. */
export function AwningArt({ dark }) {
  const cloth = dark ? [["#74604f", "#5c4a3f", "#423329"], ["#4f8061", "#376049", "#234233"]] : [["#ffffff", "#fff6e6", "#ecd9bd"], ["#a8dcb0", "#7fc191", "#569a70"]];
  const line = dark ? "#121f18" : "#2f6446";
  return (
    <>
      <defs>{cloth.map((c, i) => <linearGradient key={i} id={`c${i}`} x1="0" x2="1" y1="0" y2="0">{[[0, c[2]], [0.14, c[1]], [0.42, c[0]], [0.7, c[1]], [1, c[2]]].map(([o, k]) => <stop key={o} offset={o} stopColor={k} />)}</linearGradient>)}<Fall id="s" x1={0.5} x2={0.5} stops={[[0, "#20140c", 0.42], [0.2, "#20140c", 0.12], [0.55, "#fff", 0.1], [0.72, "#20140c", 0.12], [1, "#20140c", 0]]} /><Fall id="r" x1={0.5} x2={0.5} stops={dark ? [[0, "#9a6a43"], [1, "#4a2a15"]] : [[0, "#f3d3a8"], [0.45, "#d8a470"], [1, "#a06a3c"]]} /></defs>
      {[0, 46].map((x, i) => { const d = `M${x} 5H${x + 46}V39C${x + 46} 58 ${x} 58 ${x} 39Z`; return <g key={x}><path d={d} fill={`url(#c${i})`} /><path d={d} fill="url(#s)" />
        <path d={`M${x + 1.500} 41C${x + 3} 55 ${x + 43} 55 ${x + 44.500} 41`} fill="none" stroke={i ? "#fff6e6" : cloth[1][1]} strokeWidth="1.300" strokeDasharray="3 2.200" strokeOpacity=".9" /><path d={`M${x} 39C${x} 58 ${x + 46} 58 ${x + 46} 39`} fill="none" stroke={line} strokeWidth="1.400" /><path d={`M${x + 46} 5V39M${x} 5V39`} stroke={line} strokeWidth=".9" strokeOpacity=".7" />
        <path d={`M${x + 13} 9C${x + 12} 22 ${x + 14} 34 ${x + 12} 46`} stroke="#fff" strokeWidth="2.400" strokeOpacity={dark ? 0.12 : 0.55} fill="none" strokeLinecap="round" /><path d={`M${x + 34} 9C${x + 35} 20 ${x + 32.500} 32 ${x + 34} 47`} stroke={cloth[i][2]} strokeWidth="2" strokeOpacity=".55" fill="none" strokeLinecap="round" /></g>; })}
      {[0, 46, 92].map((x) => <g key={x}><path d={`M${x - 1.700} 42H${x + 1.700}L${x + 2.300} 51C${x + 1} 50 ${x} 52.500 ${x - 2.300} 51Z`} fill="#e23c5b" stroke="#7d1230" strokeWidth=".7" /><circle cx={x} cy="41" r="2.300" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth=".7" /></g>)}
      <rect x="-4" y="-1" width="100" height="10" fill="url(#r)" /><path d="M-4 9.300H96" stroke={dark ? "#20110a" : "#6a3d1c"} strokeWidth="1.400" /><path d="M-4 1.500H96" stroke="#fff" strokeOpacity={dark ? 0.2 : 0.7} strokeWidth="1.200" />
      {[23, 69].map((x) => <g key={x}><circle cx={x} cy="5" r="2.100" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth=".7" /><circle cx={x - 0.600} cy="4.400" r=".7" fill="#fff" /></g>)}
    </>
  );
}

/** A round window in the stall's back wall, 240 by 240: hills in the mist, a moon, a blossoming branch close by. */
export function RoundWindowArt({ dark }) {
  const c = dark ? { sky: [[0, "#1c2250"], [0.6, "#4a4480"], [1, "#80618c"]], hill: ["#4a4878", "#343766", "#23274f"], moon: "#fff0c0", wood: ["#a06f47", "#6d4526", "#35190b", "#c4915f"], bark: ["#6f4a3c", "#2e1710"], pet: "#e2a5bd", edge: "#8f4a6b", mist: "#a884a0" }
    : { sky: [[0, "#bfe0ee"], [0.55, "#fbeee0"], [1, "#ffd9cb"]], hill: ["#bcd6d6", "#96c0b4", "#74a892"], moon: "#fff8e4", wood: ["#d8a673", "#a9723f", "#5a3216", "#f6dbb4"], bark: ["#8a5d49", "#4a281c"], pet: "#ffc3d4", edge: "#d8688f", mist: "#fff4e6" };
  const r = dice(17), spots = [[72, 92, 1.050], [90, 78, 1.250], [108, 88, 0.9], [122, 70, 1.200], [140, 80, 0.850], [152, 60, 1.100], [58, 108, 0.850], [132, 96, 0.750], [168, 70, 0.8], [96, 104, 0.7], [178, 52, 0.850], [44, 118, 1]];
  return (
    <>
      <defs><Fall id="s" x1={0.5} x2={0.5} stops={c.sky} /><clipPath id="c"><circle cx="120" cy="120" r="96" /></clipPath><Fall id="w" x1={0.15} x2={0.85} stops={[[0, c.wood[3]], [0.3, c.wood[0]], [0.7, c.wood[1]], [1, c.wood[2]]]} /><Fall id="wi" x1={0.85} y1={1} x2={0.15} y2={0} stops={[[0, c.wood[3]], [0.4, c.wood[0]], [1, c.wood[2]]]} /><Fall id="m" x1={0.5} x2={0.5} stops={[[0, c.mist, 0], [0.5, c.mist, 0.75], [1, c.mist, 0]]} /><Round id="mo" stops={[[0, "#fff"], [1, c.moon]]} /><Fall id="b" x1={0.4} x2={0.6} stops={[[0, c.bark[0]], [1, c.bark[1]]]} /></defs>
      <circle cx="123" cy="126" r="110" fill="#2a1a10" opacity={dark ? 0.35 : 0.13} /><circle cx="120" cy="120" r="110" fill="url(#w)" stroke={c.wood[2]} strokeWidth="1.600" /><circle cx="120" cy="120" r="103" fill="none" stroke={c.wood[2]} strokeOpacity=".4" strokeWidth="1" /><circle cx="120" cy="120" r="98.500" fill="url(#wi)" />
      <path d="M28 88A98 98 0 0 1 92 20" stroke="#fff" strokeOpacity={dark ? 0.25 : 0.65} strokeWidth="2.200" fill="none" strokeLinecap="round" transform="translate(-6 -6)" />
      <g clipPath="url(#c)">
        <rect x="20" y="20" width="200" height="200" fill="url(#s)" /><circle cx="78" cy="68" r="30" fill={c.moon} opacity=".28" /><circle cx="78" cy="68" r="19" fill="url(#mo)" />
        <path d="M20 150C46 142 58 112 78 108C92 106 100 126 118 128C140 128 152 100 172 98C192 98 204 128 224 136V224H20Z" fill={c.hill[0]} /><rect x="20" y="124" width="200" height="40" fill="url(#m)" />
        <path d="M20 170C52 150 92 152 124 162C160 172 188 154 224 152V224H20Z" fill={c.hill[1]} /><rect x="20" y="152" width="200" height="34" fill="url(#m)" /><path d="M20 192C68 176 160 180 224 194V224H20Z" fill={c.hill[2]} />
        {Array.from({ length: 13 }, (_, i) => { const x = 28 + i * 15 + r() * 7, y = 188 + r() * 5, h = 11 + r() * 12; return <path key={i} d={`M${n(x)} ${n(y - h)}L${n(x + h * 0.26)} ${n(y)}H${n(x - h * 0.26)}Z`} fill={mix(c.hill[2], c.hill[1], 0.15)} />; })}
        {[[44, 52], [166, 44]].map(([x, y]) => <path key={x} d={`M${x} ${y}q4 -5 7 0q3 -5 7 0`} stroke={c.hill[2]} strokeWidth="1.300" fill="none" strokeLinecap="round" transform={`translate(${x > 100 ? -50 : 0} ${x > 100 ? 58 : 60})`} />)}
        <path d="M20 26C34 24 70 22 100 22L120 24A96 96 0 0 0 26 104Z" fill="#fff" opacity={dark ? 0.04 : 0.14} />
        {/* the branch */}
        <path d="M14 134C32 120 48 116 66 104C82 92 92 88 108 88C126 86 134 80 146 72C158 63 168 60 184 50C170 64 160 70 150 80C140 88 128 94 112 96C96 97 88 102 72 114C54 126 36 132 18 146Z" fill="url(#b)" stroke={c.bark[1]} strokeWidth="1" strokeLinejoin="round" />
        <path d="M82 96C84 86 88 80 92 74M112 90C116 82 118 76 122 68M132 84C134 92 134 96 131 101M100 92C100 98 98 104 95 108M150 74C152 66 153 62 153 56" stroke={c.bark[1]} strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M24 132C44 120 62 112 80 99M104 90C120 89 132 85 144 76" stroke="#fff" strokeOpacity=".28" strokeWidth="1.300" fill="none" strokeLinecap="round" />
        {spots.map(([x, y, s], i) => <Blossom key={i} x={x} y={y} s={s * 0.95} turn={i * 47} c={i % 3 ? c.pet : mix(c.pet, "#ffffff", 0.4)} edge={c.edge} />)}
        {[[114, 78], [162, 78], [80, 116], [188, 46], [146, 92], [64, 96]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="2.700" fill={c.pet} stroke={c.edge} strokeWidth=".6" /><path d={`M${x - 1.600} ${y + 2}L${x} ${y + 3.600}L${x + 1.600} ${y + 2}`} stroke={c.bark[1]} strokeWidth="1" fill="none" /></g>)}
        {[[152, 128, 20], [112, 142, 70], [176, 152, 120], [70, 158, 10], [134, 182, 45]].map(([x, y, a]) => <path key={x} d="M0 0C3 -2.500 6 -2 7.500 .5C5 2.500 2 2.500 0 0Z" fill={c.pet} stroke={c.edge} strokeWidth=".4" transform={`translate(${x} ${y}) rotate(${a})`} />)}
      </g>
      <circle cx="120" cy="120" r="96" fill="none" stroke={c.wood[2]} strokeWidth="1.500" /><path d="M28 146A96 96 0 0 1 178 44" fill="none" stroke="#1c0d06" strokeOpacity=".22" strokeWidth="5" />
    </>
  );
}

const TONES = [["#fffef8", "#f7ead0", "#a5854f", "#c8284a"], ["#fff2f2", "#f7ccd5", "#a84a62", "#c8284a"], ["#f7f2ff", "#d9cbf5", "#6c569c", "#7448c4"]];
/** A slip that has been read, folded and tied to the line, 26 by 54. */
export function TiedArt({ tone }) {
  const [a, b, line, ink] = TONES[tone] ?? TONES[0];
  return (
    <>
      <defs><Fall id="p" x1={0} x2={1} y2={0.3} stops={[[0, a], [0.6, mix(a, b, 0.5)], [1, b]]} /><Fall id="q" x1={0} x2={1} y2={0} stops={[[0, b], [0.5, a], [1, b]]} /></defs>
      <path d="M15 10L20.500 43L14.500 48.500L10.500 12Z" fill="url(#q)" stroke={line} strokeWidth=".9" strokeLinejoin="round" /><path d="M10 10L5.500 47L12 51.500L15 13Z" fill="url(#p)" stroke={line} strokeWidth=".9" strokeLinejoin="round" />
      <path d="M8.700 24L7.500 41M10.700 23L9.800 43" stroke={ink} strokeWidth=".9" strokeOpacity=".55" strokeDasharray="2.200 1.500" /><path d="M6 45.500L12.200 49.800" stroke={ink} strokeWidth=".8" strokeOpacity=".6" />
      <path d="M4.500 5.500C10 2 16 2 21.500 5.500C23.500 8.500 22.500 13 19.500 15C15.500 16.500 10.500 16.500 6.500 15C3.500 13 2.500 8.500 4.500 5.500Z" fill="url(#p)" stroke={line} strokeWidth="1" strokeLinejoin="round" /><path d="M5 7.500C10 11 17 10.500 21.500 7M7 14C10 12 16 12 19.500 14.500M9 4.800C10.500 8 10.500 12 9.500 15.500" stroke={line} strokeWidth=".7" strokeOpacity=".55" fill="none" strokeLinecap="round" />
    </>
  );
}
/** A rolled slip, lying, 300 by 36. */
export function RollArt() {
  return (
    <>
      <defs><Fall id="p" x1={0.5} x2={0.5} stops={[[0, "#e9d4a8"], [0.14, "#fffaf0"], [0.36, "#fffdf8"], [0.66, "#f6e6c5"], [0.9, "#dcc192"], [1, "#c9a873"]]} /><Round id="e" cx={0.5} cy={0.4} r={0.7} stops={[[0, "#fff8e6"], [1, "#e3c997"]]} /></defs>
      <rect x="5" y="2" width="290" height="32" rx="9" fill="url(#p)" stroke="#8f7040" strokeWidth="1.300" /><path d="M22 28H278" stroke="#d8607a" strokeWidth="1.200" strokeOpacity=".65" /><path d="M22 30.300H278" stroke="#d8607a" strokeWidth=".6" strokeOpacity=".5" />
      {[[34, 20], [96, 26], [188, 19], [240, 24], [140, 22]].map(([x, y]) => <path key={x} d={`M${x} ${y}q12 -2 22 1`} stroke="#c9ab74" strokeWidth=".7" strokeOpacity=".7" fill="none" />)}
      {[9, 291].map((x) => <g key={x}><ellipse cx={x} cy="18" rx="7" ry="16" fill="url(#e)" stroke="#8f7040" strokeWidth="1.300" /><path d={`M${x} 29C${x - 4.500} 29 ${x - 5} 20 ${x - 4} 14S${x + 2} 6.500 ${x + 3.500} 12S${x + 2.500} 24 ${x} 23.500S${x - 1.500} 15 ${x + 1} 15`} fill="none" stroke="#8f7040" strokeWidth=".9" strokeLinecap="round" /></g>)}
    </>
  );
}
/** The satin bow that holds it together, 120 by 84. */
export function BowArt() {
  const c = { lit: "#ffb3bd", pale: "#f97a8e", mid: "#e23c5b", low: "#a8193c", line: "#6b0f2a" };
  const Side = () => (
    <>
      <path d="M55 36C50 50 46 62 39 77L50.500 71.500L56.500 81C59 66 60.500 52 61 40Z" fill="url(#t)" stroke={c.line} strokeWidth="1.300" strokeLinejoin="round" /><path d="M56 42C53 54 49 64 46 71" stroke={c.lit} strokeWidth="1.300" strokeOpacity=".7" fill="none" strokeLinecap="round" />
      <path d="M60 34C48 14 20 7 18.500 24C17 42 44 42 60 34Z" fill="url(#l)" stroke={c.line} strokeWidth="1.300" strokeLinejoin="round" />
      <path d="M58 33.500C49 26 36 21 27.500 24.500C24 27 28 34 37 35.500C45 36.500 52 35.500 58 33.500Z" fill={c.low} opacity=".75" /><path d="M58 33C49 27 38 24 31 26.500" stroke={c.line} strokeWidth=".9" strokeOpacity=".7" fill="none" strokeLinecap="round" />
      <path d="M23 20C27 13.500 38 14 48 22" stroke="#fff" strokeWidth="2.400" strokeOpacity=".85" fill="none" strokeLinecap="round" /><path d="M21.500 31C25 37 34 39 44 38" stroke={c.lit} strokeWidth="1.500" strokeOpacity=".6" fill="none" strokeLinecap="round" />
    </>
  );
  return (
    <>
      <defs><Fall id="l" x1={0.1} x2={0.8} stops={[[0, c.lit], [0.3, c.pale], [0.62, c.mid], [1, c.low]]} /><Fall id="t" x1={0.6} x2={0.4} stops={[[0, c.low], [0.4, c.mid], [0.7, c.pale], [1, c.mid]]} /><Round id="k" stops={[[0, c.lit], [0.45, c.pale], [1, c.low]]} /></defs>
      <Side /><g transform="translate(120 0) scale(-1 1)"><Side /></g>
      <rect x="51" y="25" width="18" height="18" rx="6.500" fill="url(#k)" stroke={c.line} strokeWidth="1.300" /><path d="M56 27C54.500 32 54.500 37 56 41M64 27C65.500 32 65.500 37 64 41" stroke={c.line} strokeWidth=".9" strokeOpacity=".5" fill="none" strokeLinecap="round" /><path d="M55 30C56 28 58.500 27.500 61 27.800" stroke="#fff" strokeWidth="1.600" strokeOpacity=".9" fill="none" strokeLinecap="round" />
    </>
  );
}

// ---------- the tin, 180 by 216 ----------
export function TinBackArt() {
  return (
    <>
      <defs><Metal id="g" /><Round id="h" cx={0.5} cy={0.8} r={0.9} stops={[[0, "#2c5a47"], [1, "#07201a"]]} /><Fall id="e" x1={0.1} x2={0.9} stops={[[0, GREEN.lit], [0.4, GREEN.mid], [1, GREEN.low]]} /></defs>
      <ellipse cx="90" cy="40" rx="69" ry="20.500" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.500" /><ellipse cx="90" cy="39" rx="63" ry="17.500" fill="url(#e)" stroke={GOLD.deep} strokeWidth="1.100" /><path d="M31 34C42 25 64 22.500 88 22.500" stroke="#fff" strokeOpacity=".75" strokeWidth="2" fill="none" strokeLinecap="round" />
      {Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * 6.283; return <circle key={i} cx={n(90 + Math.cos(a) * 47)} cy={n(39 + Math.sin(a) * 13)} r="1.300" fill={GOLD.pale} stroke={GOLD.deep} strokeWidth=".4" />; })}
      <ellipse cx="90" cy="38" rx="29" ry="10" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.100" /><ellipse cx="90" cy="38" rx="25" ry="8.300" fill="url(#h)" stroke={GOLD.deep} strokeWidth="1" />
    </>
  );
}
export function TinFrontArt() {
  const body = "M22 42c0 27 136 27 136 0l9 148c1 28-155 28-154 0Z";
  const band = (y, w, k) => `M${90 - w} ${y}C${90 - w} ${y + k} ${90 + w} ${y + k} ${90 + w} ${y}`;
  // one spray of leaves beside the medallion; the other side is its mirror
  const spray = <><path d="M46 178C34 162 32 144 38 128C42 116 40 104 34 94M36 152C44 148 50 150 52 156M36 122C44 118 46 110 42 104M37 166C30 164 26 158 26 152" fill="none" strokeWidth="1.700" strokeLinecap="round" />{[[34, 94, -20], [42, 104, 40], [37, 112, -70], [38, 130, 60], [34, 140, -60], [52, 156, 80], [35, 158, 50], [26, 152, -30], [42, 173, 60], [44, 118, 70]].map(([x, y, a]) => <path key={`${x}${y}`} d="M0 1C-4 -2 -4.500 -8 0 -12C4.500 -8 4 -2 0 1Z" transform={`translate(${x} ${y}) rotate(${a}) scale(.92)`} strokeWidth=".6" />)}{[[47, 146], [47, 98], [28, 170]].map(([x, y]) => <circle key={y} cx={x} cy={y} r="2" strokeWidth=".6" />)}</>;
  return (
    <>
      <defs>
        <linearGradient id="b" x1="0" x2="1" y1="0" y2="0">{[[0, GREEN.deep], [0.06, GREEN.mid], [0.17, GREEN.pale], [0.27, GREEN.lit], [0.45, GREEN.mid], [0.74, GREEN.low], [0.92, GREEN.deep], [0.97, GREEN.low], [1, GREEN.deep]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
        <linearGradient id="gh" x1="0" x2="1" y1="0" y2="0">{[[0, GOLD.low], [0.1, GOLD.mid], [0.2, GOLD.lit], [0.32, GOLD.pale], [0.55, GOLD.mid], [0.82, GOLD.low], [0.94, GOLD.back], [1, GOLD.deep]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>
        <Metal id="g" /><Round id="ivory" cx={0.4} cy={0.3} r={0.9} stops={[[0, "#ffffff"], [0.6, "#fff6e6"], [1, "#e6cfa4"]]} /><Round id="red" stops={[[0, "#ff8ea0"], [0.4, "#ee4863"], [1, "#a5143a"]]} /><clipPath id="c"><path d={body} /></clipPath><Fall id="f" x1={0.5} x2={0.5} stops={[[0, "#062018", 0.3], [0.16, "#062018", 0], [0.8, "#062018", 0], [1, "#062018", 0.35]]} />
      </defs>
      <ellipse cx="92" cy="210" rx="82" ry="8" fill="#2a1a10" opacity=".25" />
      <path d={body} fill="url(#b)" /><g clipPath="url(#c)">
        <path d={body} fill="url(#f)" />
        {/* leaves raised from the metal: their shade first, then gold */}
        {[[1.100, 1.400, GREEN.line, 0.55], [0, 0, null, 1]].map(([dx, dy, k, o]) => <g key={o} transform={`translate(${dx} ${dy})`} opacity={o} fill={k ?? "url(#gh)"} stroke={k ?? GOLD.back}><g>{spray}</g><g transform="translate(180 0) scale(-1 1)" opacity=".85">{spray}</g></g>)}
        {[[64, 71.500, 19, 6], [186, 77, 21, 7]].map(([y, w, k, thick]) => <g key={y}><path d={band(y + 1.500, w, k)} fill="none" stroke={GREEN.line} strokeOpacity=".5" strokeWidth={thick + 1.500} /><path d={band(y, w, k)} fill="none" stroke="url(#gh)" strokeWidth={thick} /><path d={band(y - thick / 2 + 0.900, w, k)} fill="none" stroke={GOLD.lit} strokeOpacity=".8" strokeWidth=".9" />{Array.from({ length: 19 }, (_, i) => { const t = (i - 9) / 9, s = Math.sin(t * 1.500); return <circle key={i} cx={n(90 + w * s)} cy={n(y + k * 0.75 * Math.cos(t * 1.500))} r={1.300} fill={GOLD.deep} opacity=".55" />; })}</g>)}
        <path d="M33 74C30 110 28 146 27 178" stroke="#fff" strokeOpacity=".55" strokeWidth="4.500" fill="none" strokeLinecap="round" /><path d="M39.500 78C38 96 37 110 36.500 122" stroke="#fff" strokeOpacity=".35" strokeWidth="1.700" fill="none" strokeLinecap="round" />
      </g>
      <path d={body} fill="none" stroke={GREEN.line} strokeWidth="1.600" strokeLinejoin="round" />
      {/* the medallion */}
      <ellipse cx="91" cy="129" rx="39" ry="42" fill={GREEN.line} opacity=".45" /><ellipse cx="90" cy="126.500" rx="39" ry="42" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.300" />
      {Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 6.283; return <g key={i}><circle cx={n(90 + Math.cos(a) * 36)} cy={n(126.500 + Math.sin(a) * 39)} r="1.900" fill={GOLD.pale} stroke={GOLD.low} strokeWidth=".5" /></g>; })}
      <ellipse cx="90" cy="126.500" rx="32.500" ry="35.500" fill="url(#ivory)" stroke={GOLD.deep} strokeWidth="1.100" /><path d="M60 118C62 104 74 94 90 93.500C76 98 66 107 63 122Z" fill="#8a6a35" opacity=".22" />
      <g transform="translate(68 103.500) scale(.44)"><path d={HEART} fill="#a5143a" opacity=".3" transform="translate(2 5)" /><path d={HEART} fill="url(#red)" stroke="#8d1734" strokeWidth="3" strokeLinejoin="round" /><path d="M21 37C21 28 27 22.500 34 22.500C40 22.500 44 27 45.500 32C37 30.500 27.500 35 24 45C21.800 42.500 21.200 40 21 37Z" fill="#fff" opacity=".9" /></g>
      <path d="M90 151C82 156 74 154 68 148M90 151C98 156 106 154 112 148" stroke={GOLD.low} strokeWidth="1.300" fill="none" strokeLinecap="round" />{[[80, 153.500, 105], [71, 151, 125], [100, 153.500, -105], [109, 151, -125], [67, 146, 160], [113, 146, -160]].map(([x, y, a]) => <path key={`${x}`} d="M0 1C-3 -1 -3 -5 0 -8C3 -5 3 -1 0 1Z" fill="#5fae7c" stroke="#1c5540" strokeWidth=".5" transform={`translate(${x} ${y}) rotate(${a + 180}) scale(.8)`} />)}<Blossom x={90} y={153} s={0.48} />
      {/* the lip */}
      <path d="M22 41c2 14 38 21 68 21s66-7 68-21l.6 4c-2 14-38 22.500-68.600 22.500S23.400 59 21.400 45Z" fill="url(#gh)" stroke={GOLD.deep} strokeWidth="1.200" strokeLinejoin="round" /><path d="M24 45c6 11 40 17.500 66 17.500" stroke={GOLD.lit} strokeWidth="1.300" fill="none" strokeLinecap="round" />
      <Glint x={44} y={58} r={7} /><Glint x={122} y={101} r={5} />
    </>
  );
}
