// The tea table's things: painted porcelain with a gold rim, a tray of oiled wood, a little golden star. Art for paint.jsx.
import { mix } from "../../artsy/bouquet/colour.js";
import { Fall, GOLD, Glint, Metal, Round, dice, n } from "../../_solo/charms.jsx";

const INK = "#33467f", BLUE = "#5476cb", DEEP = "#2f4c9c", PALE = "#a9bdee";
const White = ({ id }) => <linearGradient id={id} x1="0" x2="1" y1="0" y2=".12">{[[0, "#cfd9f2"], [0.1, "#f3f6ff"], [0.3, "#ffffff"], [0.55, "#fbfaff"], [0.8, "#dbe2f6"], [0.94, "#bccaec"], [1, "#d6dff6"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>;
const Rim = ({ id }) => <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">{[[0, GOLD.low], [0.18, GOLD.pale], [0.32, GOLD.lit], [0.55, GOLD.mid], [0.8, GOLD.low], [0.92, GOLD.back], [1, GOLD.deep]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient>;
/** A brush-painted flower in cobalt, as on old cups: each petal darker at its heart, its edge thin. */
function Brushed({ x, y, s = 1, turn = 0, petals = 6 }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>
      {Array.from({ length: petals }, (_, i) => (
        <g key={i} transform={`rotate(${(i * 360) / petals})`}>
          <path d="M0 -1.500C-4.500 -4 -5.500 -9.500 -2.400 -12.200C-1.400 -13 -.6 -12.200 0 -11.200C.6 -12.200 1.400 -13 2.400 -12.200C5.500 -9.500 4.500 -4 0 -1.500Z" fill={PALE} stroke={BLUE} strokeWidth=".6" />
          <path d="M0 -1.500C-2.200 -4 -2.800 -7 -1.500 -9.400C-.8 -7.500 -.3 -7 0 -6C.3 -7 .8 -7.500 1.500 -9.400C2.800 -7 2.200 -4 0 -1.500Z" fill={BLUE} /><path d="M0 -2V-6.500" stroke={DEEP} strokeWidth=".7" strokeLinecap="round" />
        </g>
      ))}
      <circle r="2.500" fill="#f6c84e" stroke={GOLD.low} strokeWidth=".7" />{[0, 60, 120, 180, 240, 300].map((a) => <circle key={a} cx={n(Math.cos(a / 57.3) * 1.300)} cy={n(Math.sin(a / 57.3) * 1.300)} r=".42" fill="#9a5c10" />)}
    </g>
  );
}
const Leaf = ({ x, y, turn, s = 1 }) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}><path d="M0 0C3 -4.500 8.500 -5 12.500 -1C8.500 2.500 3 3 0 0Z" fill="#7fae8f" stroke="#35664c" strokeWidth=".6" /><path d="M0 0C4 -1.500 8 -1.700 12 -1M4 -1.200L6.500 -3.200M6.500 -1.500L8.800 -3" stroke="#35664c" strokeWidth=".5" fill="none" /></g>;

const BODY = "M10 84C10 52 20 30 35 25H65C80 30 90 52 90 84C90 92 10 92 10 84Z";
/** The cup upside down, 108 by 94. All of them alike: only the eye can follow the one with the star. */
export function CupArt() {
  const grip = "M82 50C99 41 109 58 99 70C95 75 89 76 85 73";
  return (
    <>
      <defs><White id="w" /><Rim id="g" /><clipPath id="b"><path d={BODY} /></clipPath><Round id="s" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#ffffff", 0.95], [1, "#ffffff", 0]]} /></defs>
      <path d={grip} fill="none" stroke={INK} strokeWidth="8.600" strokeLinecap="round" /><path d={grip} fill="none" stroke="#eef2fd" strokeWidth="6" strokeLinecap="round" /><path d={grip} fill="none" stroke="#b9c7ea" strokeWidth="2" strokeLinecap="round" transform="translate(1.600 1.600)" /><path d="M84 47.800C97 42 104.500 53 99.500 64" fill="none" stroke="url(#g)" strokeWidth="1.500" strokeLinecap="round" />
      <path d={BODY} fill="url(#w)" />
      <g clipPath="url(#b)">
        <path d="M35 25C44 30 56 30 65 25L72 31C60 37 40 37 28 31Z" fill="#b3c2e8" opacity=".6" />
        {/* a wreath round it: one large flower, two buds, leaves on thin stems */}
        <path d="M19 67C27 62 32 60 38 56M72 65C67 62 63 60 58 56M33 60C31 63 28 65 27 68M64 60C67 63 69 65 73 66" stroke="#35664c" strokeWidth="1" fill="none" strokeLinecap="round" />
        <Leaf x={36} y={57} turn={196} s={0.9} /><Leaf x={31} y={60} turn={140} s={0.62} /><Leaf x={60} y={57} turn={-14} s={0.9} /><Leaf x={65} y={60} turn={42} s={0.62} /><Leaf x={41} y={43} turn={238} s={0.72} /><Leaf x={56} y={43} turn={-58} s={0.72} />
        <Brushed x={48.500} y={51} s={0.98} /><Brushed x={21} y={63.500} s={0.44} turn={20} petals={5} /><Brushed x={77} y={62.500} s={0.44} turn={-14} petals={5} />
        {[[31, 47], [28, 53], [68, 47], [71, 53], [37, 38.500], [60, 38.500]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1" fill={BLUE} />)}
        {/* the band at its lip, under gold */}
        <path d="M9 73.500C32 82 68 82 91 73.500V84C68 92.500 32 92.500 9 84Z" fill={BLUE} /><path d="M9 73.500C32 82 68 82 91 73.500V76C68 84.500 32 84.500 9 76Z" fill={DEEP} opacity=".4" />
        {Array.from({ length: 17 }, (_, i) => { const t = (i - 8) / 8, x = 50 + 39 * Math.sin(t * 1.450), y = 85.300 - 6.400 * (1 - Math.cos(t * 1.250)); return <path key={i} d={`M${n(x - 1.700)} ${n(y)}Q${n(x)} ${n(y - 5)} ${n(x + 1.700)} ${n(y)}`} stroke="#fff" strokeWidth=".9" fill="none" strokeLinecap="round" />; })}
        <path d="M8 72.500C32 81 68 81 92 72.500" fill="none" stroke="url(#g)" strokeWidth="1.900" /><path d="M8.500 84.500C28 92.500 72 92.500 91.500 84.500" fill="none" stroke="url(#g)" strokeWidth="3" />
        <path d="M70 27C82 40 90 60 91 90H66C76 72 78 46 70 27Z" fill="#5c77bd" opacity=".2" />
        <path d="M21.500 54C23 45 26.500 38 32 33.500C36 31 38 33 35.500 36C30.500 41 28 47 26.500 54C25.500 57 21 57 21.500 54Z" fill="#fff" opacity=".95" /><circle cx="17.500" cy="69.500" r="1.200" fill="#fff" />
        <path d="M80 52C83 60 84.500 66 85 72" stroke="#fff" strokeWidth="1.500" strokeOpacity=".7" fill="none" strokeLinecap="round" />
      </g>
      <path d={BODY} fill="none" stroke={INK} strokeWidth="1.500" strokeLinejoin="round" />
      <path d="M34 25C34 18 37 15 41 15H59C63 15 66 18 66 25C59 29 41 29 34 25Z" fill="url(#w)" stroke={INK} strokeWidth="1.500" strokeLinejoin="round" /><path d="M37.500 17.800C42 20 58 20 62.500 17.800" stroke="url(#g)" strokeWidth="1.700" fill="none" /><ellipse cx="50" cy="16" rx="10.500" ry="1.700" fill="#c9d5f3" />
      <path d="M36.500 23.500C36.800 21 38 19.500 39.500 19" stroke="#fff" strokeWidth="1.600" fill="none" strokeLinecap="round" />
    </>
  );
}
export function StarArt() {
  const star = "M30 5.500c1.800 0 5.600 12.500 7.900 14.200s15.300 1.500 15.900 3.200-10 9.600-10.900 12.300 3.500 14.900 2 16S33 44.500 30 44.500 16.500 52.300 15 51.200s2.900-13.200 2-16S5.600 24.700 6.200 22.900s13.700-1.500 15.900-3.200S28.200 5.500 30 5.500Z";
  return (
    <>
      <defs><Metal id="g" x1={0.15} y1={0} x2={0.75} y2={1} /><Round id="r" cx={0.4} cy={0.35} r={0.7} stops={[[0, "#fff6c4"], [0.5, "#ffd960"], [1, "#eda72c"]]} /></defs>
      <path d={star} transform="translate(.6 1.800)" fill={GOLD.deep} opacity=".55" /><path d={star} fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.300" strokeLinejoin="round" />
      <path d={star} transform="translate(30 30.500) scale(.8) translate(-30 -30)" fill="url(#r)" stroke={GOLD.low} strokeWidth=".9" />
      <path d="M30 9.500V24M10 24L23 28M50 24L37 28M18 48L26 36M42 48L34 36" stroke="#fff3b8" strokeWidth="1" strokeOpacity=".75" strokeLinecap="round" />
      <circle cx="25" cy="29" r="2.100" fill="#4a2606" /><circle cx="35" cy="29" r="2.100" fill="#4a2606" /><circle cx="24.300" cy="28.300" r=".7" fill="#fff" /><circle cx="34.300" cy="28.300" r=".7" fill="#fff" />
      <path d="M27.300 32.800q2.700 2.700 5.400 0" stroke="#4a2606" strokeWidth="1.500" strokeLinecap="round" fill="none" /><ellipse cx="21.200" cy="33" rx="2.200" ry="1.300" fill="#f5825f" opacity=".75" /><ellipse cx="38.800" cy="33" rx="2.200" ry="1.300" fill="#f5825f" opacity=".75" />
      <path d="M24.500 21.500C26.500 18 28 13.500 29.500 9.500" stroke="#fff" strokeWidth="1.900" strokeLinecap="round" fill="none" /><Glint x={47} y={15} r={5} />
    </>
  );
}
/** The tray, 440 by 130: from -20 so its grips are in it. */
export function TrayArt({ dark }) {
  const r = dice(23), w = dark ? ["#a9754c", "#8a5a37", "#5c371d", "#33190a", "#c79468"] : ["#e2b483", "#c98f5a", "#955d31", "#5d3216", "#f3d3a8"];
  const grain = Array.from({ length: 26 }, (_, i) => { const y = 17 + i * 3, k = Math.sqrt(Math.max(0, 1 - ((y - 55) / 40) ** 2)) * 168, a = 200 - k * (0.5 + r() * 0.45), b = 200 + k * (0.5 + r() * 0.45), d = 2 + r() * 3; return <path key={i} d={`M${n(a)} ${y}C${n(a + (b - a) * 0.3)} ${n(y - d)} ${n(a + (b - a) * 0.6)} ${n(y + d)} ${n(b)} ${n(y - 1)}`} stroke={r() > 0.4 ? w[2] : w[4]} strokeOpacity={n(0.16 + r() * 0.25)} strokeWidth={n(0.7 + r() * 0.8)} fill="none" strokeLinecap="round" />; });
  return (
    <>
      <defs><Fall id="t" x1={0.2} x2={0.8} stops={[[0, w[4]], [0.35, w[0]], [1, w[1]]]} /><Fall id="e" x1={0} x2={1} y2={0} stops={[[0, w[2]], [0.2, w[0]], [0.4, w[4]], [0.7, w[1]], [1, w[3]]]} /><Metal id="g" /><clipPath id="in"><ellipse cx="200" cy="56" rx="178" ry="41" /></clipPath></defs>
      <ellipse cx="203" cy="72" rx="202" ry="51" fill={dark ? "#050713" : "#23366f"} opacity={dark ? 0.4 : 0.2} />
      {[1, -1].map((k) => <g key={k} transform={k < 0 ? "matrix(-1 0 0 1 400 0)" : undefined}><path d="M16 38C-14 38 -14 84 16 84" fill="none" stroke={w[3]} strokeWidth="12" strokeLinecap="round" /><path d="M16 38C-14 38 -14 84 16 84" fill="none" stroke={w[1]} strokeWidth="9" strokeLinecap="round" /><path d="M14 35.500C-11 36.500 -14 72 6 81" fill="none" stroke={w[4]} strokeWidth="2.200" strokeLinecap="round" opacity=".9" />{[[15, 38], [15, 84]].map(([x, y]) => <circle key={y} cx={x} cy={y} r="4.400" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1" />)}</g>)}
      <ellipse cx="200" cy="64" rx="194" ry="50" fill="url(#e)" stroke={w[3]} strokeWidth="1.600" />
      <ellipse cx="200" cy="54" rx="194" ry="50" fill="url(#t)" stroke={w[3]} strokeWidth="1.400" /><path d="M14 46C40 18 110 6 200 6C260 6 318 12 354 26" stroke="#fff" strokeOpacity={dark ? 0.35 : 0.75} strokeWidth="2.400" fill="none" strokeLinecap="round" />
      <ellipse cx="200" cy="55" rx="180" ry="42.500" fill={w[3]} opacity=".65" /><ellipse cx="200" cy="56.500" rx="178" ry="41" fill="url(#t)" /><g clipPath="url(#in)"><ellipse cx="200" cy="56.500" rx="178" ry="41" fill={w[1]} opacity=".45" />{grain}<path d="M130 50C140 42 164 42 170 50C164 57 140 58 130 50ZM138 50C146 46 158 46 163 50" stroke={w[2]} strokeOpacity=".45" strokeWidth="1.100" fill="none" />
        <path d="M22 56.500C22 34 102 15.500 200 15.500S378 34 378 56.500C378 40 298 24 200 24S22 40 22 56.500Z" fill={w[3]} opacity=".4" /><ellipse cx="150" cy="78" rx="110" ry="12" fill="#fff" opacity={dark ? 0.08 : 0.24} /></g>
      <ellipse cx="200" cy="56.500" rx="170" ry="37.500" fill="none" stroke={GOLD.mid} strokeWidth="1.200" strokeOpacity={dark ? 0.5 : 0.8} strokeDasharray="7 4 1.500 4" />
    </>
  );
}
export function JugArt() {
  const body = "M14 14c12 5 24 5 34-2 1 8 0 14 4 22 6 14 2 34-20 34S4 50 10 36c4-8 5-14 4-22Z", grip = "M50 26c18-4 18 26 0 26";
  return (
    <>
      <defs><White id="w" /><Rim id="g" /><clipPath id="b"><path d={body} /></clipPath></defs>
      <ellipse cx="34" cy="68" rx="24" ry="4" fill="#23366f" opacity=".2" />
      <path d={grip} fill="none" stroke={INK} strokeWidth="7.500" strokeLinecap="round" /><path d={grip} fill="none" stroke="#eef2fd" strokeWidth="5" strokeLinecap="round" /><path d="M51 24.500C62 22.500 65 32 63 41" fill="none" stroke="url(#g)" strokeWidth="1.200" strokeLinecap="round" />
      <path d={body} fill="url(#w)" />
      <g clipPath="url(#b)"><path d="M7 52c14 7 34 7 47 0v14H7Z" fill={BLUE} /><path d="M7 51.500c14 7 34 7 47 0" fill="none" stroke="url(#g)" strokeWidth="1.600" /><path d="M7 57.500c14 7 34 7 47 0" fill="none" stroke="#fff" strokeWidth=".9" strokeDasharray="2.400 2.400" /><Leaf x={28} y={41} turn={200} s={0.65} /><Leaf x={34} y={41} turn={-20} s={0.65} /><Brushed x={31} y={38} s={0.62} /><path d="M45 14c0 16 8 24 7 40H42c6-14 4-26 3-40Z" fill="#5c77bd" opacity=".2" /><path d="M14 34C11.500 39 11 44 12 49" stroke="#fff" strokeWidth="3" strokeLinecap="round" fill="none" /></g>
      <path d={body} fill="none" stroke={INK} strokeWidth="1.500" strokeLinejoin="round" /><path d="M14 14c12 5 24 5 34-2C38 8 22 8 14 14Z" fill="#fff9ec" stroke={INK} strokeWidth="1.200" strokeLinejoin="round" /><path d="M14 14.500c12 5 24 5 34-2" stroke="url(#g)" strokeWidth="1.700" fill="none" strokeLinecap="round" />
    </>
  );
}
export function PlateArt() {
  const r = dice(9), chips = (k) => Array.from({ length: 6 }, (_, i) => { const a = i * 1.050 + r() * 0.5, d = i ? 6.200 : 0; return <g key={i} transform={`translate(${n(Math.cos(a) * d * 1.150)} ${n(Math.sin(a) * d * 0.750 + k)}) rotate(${n(r() * 90)})`}><path d="M-1.900 -1.100L.3 -1.700L2 -.2L.8 1.500L-1.500 1.200Z" fill="#54290f" /><path d="M-1.300 -.7L.2 -1.100" stroke="#a5673c" strokeWidth=".6" strokeLinecap="round" /></g>; });
  const Bite = ({ x, y, turn }) => <g transform={`translate(${x} ${y}) rotate(${turn})`}><path d="M-13 1C-13 -8 -6 -11 1 -10.500S13.500 -5 13 1.500S6 10 -1 9.500S-13 7 -13 1Z" fill="#8a4f20" transform="translate(.4 2.200)" /><path d="M-13 1C-13 -8 -6 -11 1 -10.500S13.500 -5 13 1.500S6 10 -1 9.500S-13 7 -13 1Z" fill="url(#c)" stroke="#7a431a" strokeWidth="1" />{chips(-0.500)}<path d="M-10 -2.500C-8 -7 -4 -8.500 0 -8.500" stroke="#ffe5b5" strokeWidth="1.500" strokeLinecap="round" fill="none" opacity=".9" /></g>;
  return (
    <>
      <defs><White id="w" /><Rim id="g" /><Round id="c" stops={[[0, "#ffd99c"], [0.6, "#e8a75c"], [1, "#bf7431"]]} /></defs>
      <ellipse cx="49" cy="37" rx="44" ry="13" fill="#23366f" opacity=".2" /><ellipse cx="48" cy="31.500" rx="45" ry="15" fill="#a9bbe6" stroke={INK} strokeWidth="1.300" /><ellipse cx="48" cy="28" rx="45" ry="15" fill="url(#w)" stroke={INK} strokeWidth="1.300" />
      <ellipse cx="48" cy="28" rx="43.300" ry="14" fill="none" stroke="url(#g)" strokeWidth="1.500" /><ellipse cx="48" cy="28" rx="37" ry="11.600" fill="none" stroke={BLUE} strokeWidth="2.200" strokeDasharray="3 2.600" /><ellipse cx="48" cy="28" rx="31" ry="9.200" fill="#e9eefb" stroke={PALE} strokeWidth=".9" />
      <Bite x={59} y={22} turn={8} /><Bite x={37} y={23} turn={-12} />
    </>
  );
}
/** The window with the garden behind it, 300 by 214. */
export function WindowArt({ dark }) {
  const c = dark ? { sky: [[0, "#171c46"], [0.7, "#443f78"], [1, "#6d5486"]], hill: ["#2d4a50", "#22383f"], tree: ["#2e5147", "#203b36"], bloom: "#a86a86", cloth: ["#9c6a3a", "#7c4e27", "#5a3417", "#c08a50"], wood: ["#8a5a37", "#5c371d", "#2f170a", "#b98357"], sun: "#ffedb8", cloud: "#5d5891", tie: "#a5304c" }
    : { sky: [[0, "#8fc6f5"], [0.7, "#d3ecfd"], [1, "#fff3dd"]], hill: ["#b8dea0", "#8fc486"], tree: ["#8cc587", "#5a9a67"], bloom: "#f490ad", cloth: ["#ffe2a0", "#f7c670", "#d9963c", "#fff4d0"], wood: ["#dcac79", "#b57f4e", "#6a3d1c", "#f4d6ad"], sun: "#ffdf70", cloud: "#ffffff", tie: "#e04868" };
  const r = dice(31), cloth = "M30 10h72c2 44-10 84-44 100 8 24 6 58 2 92H30Z";
  const Curtain = () => (
    <>
      <path d={cloth} fill="url(#cl)" stroke={c.cloth[2]} strokeWidth="1.300" strokeLinejoin="round" />
      <g clipPath="url(#cut)">
        {[[40, 0], [52, 1], [64, 0], [76, 1], [88, 0]].map(([x, k]) => <path key={x} d={`M${x} 10C${x + 1} 50 ${x - 8} 84 ${30 + (x - 30) * 0.42} 106C${32 + (x - 30) * 0.4} 140 ${32 + (x - 30) * 0.42} 170 ${31 + (x - 30) * 0.42} 204`} stroke={k ? c.cloth[2] : c.cloth[3]} strokeOpacity={k ? 0.6 : 0.8} strokeWidth={k ? 3.600 : 3} fill="none" strokeLinecap="round" />)}
        {Array.from({ length: 30 }, (_, i) => { const y = 18 + r() * 180, w = y < 106 ? 66 - (y / 106) ** 2 * 42 : 26, x = 34 + r() * w; return <g key={i} transform={`translate(${n(x)} ${n(y)})`} opacity=".8">{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-1.500" r="1" fill="#fff" transform={`rotate(${a})`} />)}<circle r=".8" fill="#e08a3c" /></g>; })}
      </g>
      <path d="M29 100c12 7 24 8 33 5l1 8c-10 4-23 2-34-4Z" fill={c.tie} stroke={dark ? "#3d0c1a" : "#8d1734"} strokeWidth="1" /><path d="M31 103.500c10 5 21 6 30 4" stroke="#fff" strokeOpacity=".5" strokeWidth="1" strokeDasharray="2 2" fill="none" /><path d="M58 108C68 100 72 108 62 110C74 114 66 122 59 111Z" fill={c.tie} stroke={dark ? "#3d0c1a" : "#8d1734"} strokeWidth="1" />
    </>
  );
  return (
    <>
      <defs><Fall id="s" x1={0.5} x2={0.5} stops={c.sky} /><Fall id="h1" x1={0.5} x2={0.5} stops={[[0, c.hill[0]], [1, c.hill[1]]]} /><Round id="tr" stops={[[0, mix(c.tree[0], "#ffffff", 0.3)], [0.5, c.tree[0]], [1, c.tree[1]]]} /><Fall id="cl" x1={0} x2={1} y2={0.2} stops={[[0, c.cloth[1]], [0.4, c.cloth[0]], [1, c.cloth[1]]]} /><Fall id="wd" x1={0.5} x2={0.5} stops={[[0, c.wood[3]], [0.4, c.wood[0]], [1, c.wood[1]]]} /><clipPath id="cut"><path d={cloth} /></clipPath><clipPath id="pane"><rect x="50" y="20" width="200" height="178" /></clipPath><Metal id="g" /></defs>
      <rect x="38" y="8" width="224" height="194" rx="8" fill="url(#wd)" stroke={c.wood[2]} strokeWidth="1.400" />
      <g clipPath="url(#pane)">
        <rect x="50" y="20" width="200" height="178" fill="url(#s)" /><circle cx="206" cy="56" r="34" fill={c.sun} opacity=".25" /><circle cx="206" cy="56" r="17" fill={c.sun} />
        {[[78, 60, 1], [170, 82, 0.7]].map(([x, y, s]) => <path key={x} transform={`translate(${x} ${y}) scale(${s})`} d="M0 6c0-9 12-12 17-5 5-9 21-6 21 4 9 0 9 12 0 12H2c-10 0-10-11-2-11Z" fill={c.cloud} opacity=".9" />)}
        <path d="M50 142c40-26 78-24 108-8 30-16 62-14 92 0v70H50Z" fill="url(#h1)" /><path d="M50 170c50-16 140-16 200-2v36H50Z" fill={c.hill[1]} />
        <path d="M178 200C176 184 190 178 182 166S196 146 190 134" stroke={c.wood[3]} strokeOpacity=".7" strokeWidth="6" fill="none" strokeLinecap="round" />
        <path d="M97 164V138M97 150l8-9M97 146l-7-7" stroke={c.wood[2]} strokeWidth="4" strokeLinecap="round" /><path d="M96 146c-15 0-23-9-21-20 2-8 8-9 9-15 3-9 21-9 24 0 1 6 8 7 9 15 2 11-6 20-21 20Z" fill="url(#tr)" stroke={c.tree[1]} strokeWidth="1" />
        {Array.from({ length: 16 }, (_, i) => { const a = i * 2.400, d = 4 + i * 0.950; return <g key={i} transform={`translate(${n(96 + Math.cos(a) * d)} ${n(127 + Math.sin(a) * d * 0.850)})`}>{[0, 120, 240].map((t) => <circle key={t} cy="-1.200" r="1.400" fill={c.bloom} transform={`rotate(${t})`} />)}<circle r=".7" fill="#fff3c0" /></g>; })}
        {Array.from({ length: 26 }, (_, i) => { const x = 54 + r() * 192, y = 176 + r() * 20; return <g key={`f${i}`}><path d={`M${n(x)} ${n(y)}v4`} stroke={c.tree[1]} strokeWidth=".9" /><circle cx={n(x)} cy={n(y)} r="1.600" fill={[c.bloom, "#fff", "#ffd45c"][i % 3]} /></g>; })}
        <path d="M58 20h28L62 100V20ZM160 20h16l-30 176h-14Z" fill="#fff" opacity={dark ? 0.05 : 0.22} />
      </g>
      <path d="M50 20H250V198H50Z" fill="none" stroke={c.wood[2]} strokeWidth="1.600" /><path d="M53 23H247V196" fill="none" stroke={c.wood[2]} strokeOpacity=".25" strokeWidth="3" />
      {["M150 20v178", "M50 104h200"].map((d) => <g key={d}><path d={d} stroke={c.wood[2]} strokeWidth="9" /><path d={d} stroke={c.wood[0]} strokeWidth="6.400" /><path d={d} stroke={c.wood[3]} strokeWidth="1.700" transform="translate(-1.500 -1.500)" /></g>)}
      <Curtain /><g transform="translate(300 0) scale(-1 1)"><Curtain /></g>
      <path d="M16 10h268" stroke={c.wood[2]} strokeWidth="9" strokeLinecap="round" /><path d="M16 10h268" stroke={c.wood[0]} strokeWidth="6.500" strokeLinecap="round" /><path d="M18 8.500h264" stroke={c.wood[3]} strokeWidth="1.600" strokeLinecap="round" />
      {[34, 47, 60, 73, 86, 98, 202, 214, 227, 240, 253, 266].map((x) => <ellipse key={x} cx={x} cy="10.500" rx="2.200" ry="6.500" fill="none" stroke={GOLD.low} strokeWidth="1.600" />)}
      {[14, 286].map((x) => <g key={x}><circle cx={x} cy="10" r="7.500" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.100" /><circle cx={x - 2.300} cy="7.500" r="1.900" fill="#fff" opacity=".9" /></g>)}
      <rect x="6" y="198" width="288" height="15" rx="5" fill="url(#wd)" stroke={c.wood[2]} strokeWidth="1.400" /><path d="M10 201H290" stroke="#fff" strokeOpacity={dark ? 0.25 : 0.7} strokeWidth="1.500" strokeLinecap="round" />
    </>
  );
}
