// The lantern corridor's things: round paper lanterns, dark ones and burning ones, the tiles along the eaves, the posts.
// Art for paint.jsx.
import { mix } from "../../artsy/bouquet/colour.js";
import { Fall, GOLD, Metal, Round, n } from "../../_solo/charms.jsx";

const BODY = "M22 14C5 20 5 50 22 56H42C59 50 59 20 42 14Z";
// Where the bamboo rings run, and how wide the paper is there.
const RINGS = [[19, 14.500], [24.500, 18.700], [30, 21.300], [35.500, 22.200], [41, 21.200], [46.500, 18.400], [51.500, 14.300]];
const Flower = ({ x, y, s, c, turn = 0 }) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${s})`}>{[0, 72, 144, 216, 288].map((a) => <path key={a} d="M0 -.6C-3.400 -2.400 -3.800 -6.200 -1.500 -7.600L0 -6.400L1.500 -7.600C3.800 -6.200 3.400 -2.400 0 -.6Z" fill={c} transform={`rotate(${a})`} />)}<circle r="1.400" fill="#fff0c0" /></g>;
/** One, 64 by 78; `lit`: a flame behind the paper. */
export function PaperLantern({ lit }) {
  const c = lit ? { core: "#fffdf0", a: "#ffeeb0", b: "#ffc862", d: "#ec9330", line: "#8a4212", print: "#e0572f", rib: "#a9561a", shine: "#fffbe6" } : { core: "#8f7fc0", a: "#8474b6", b: "#6b5b9c", d: "#4b3e78", line: "#241a42", print: "#54467f", rib: "#2f2452", shine: "#c9bdf0" };
  return (
    <>
      <defs>
        <Round id="p" cx={lit ? 0.5 : 0.34} cy={lit ? 0.56 : 0.24} r={lit ? 0.62 : 0.9} stops={[[0, c.core], [lit ? 0.24 : 0.2, c.a], [lit ? 0.62 : 0.6, c.b], [0.92, c.d], [1, mix(c.d, c.line, 0.4)]]} />
        <linearGradient id="w" x1="0" x2="1" y1="0" y2="0">{(lit ? [[0, "#6b0f2a"], [0.25, "#f0627c"], [0.45, "#d62c4e"], [0.8, "#96183a"], [1, "#6b0f2a"]] : [[0, "#4b0d26"], [0.25, "#b8506c"], [0.45, "#94294a"], [0.8, "#651635"], [1, "#4b0d26"]]).map(([o, k]) => <stop key={o} offset={o} stopColor={k} />)}</linearGradient>
        <Round id="h" cx={0.5} cy={0.55} r={0.5} stops={[[0, "#ffffff"], [0.35, "#fff7cf", 0.85], [1, "#ffefad", 0]]} /><Metal id="g" /><clipPath id="b"><path d={BODY} /></clipPath><Fall id="fl" x1={0.5} x2={0.5} stops={[[0, "#ffd45c"], [0.5, "#fffbe6"], [1, "#ffffff"]]} />
      </defs>
      <path d="M32 0V8" stroke="#1c1335" strokeWidth="1.700" /><path d="M26.500 9C27 5 29.500 3.500 32 3.500S37 5 37.500 9" stroke={lit ? GOLD.deep : "#3a2a18"} strokeWidth="1.500" fill="none" />
      <path d={BODY} fill="url(#p)" />
      <g clipPath="url(#b)">
        <g opacity={lit ? 0.75 : 0.85}><path d="M8 47C18 45 24 42 28 34M44 22C40 23 38 25 36.500 28" stroke={mix(c.print, c.line, 0.3)} strokeWidth="1" fill="none" strokeLinecap="round" /><Flower x={22} y={31} s={0.95} c={c.print} /><Flower x={14.500} y={42} s={0.7} c={mix(c.print, c.b, 0.3)} turn={30} /><Flower x={43} y={24} s={0.78} c={c.print} turn={14} /><Flower x={49} y={45} s={0.6} c={mix(c.print, c.b, 0.3)} turn={50} /></g>
        {lit && <><ellipse cx="32" cy="38" rx="17" ry="19" fill="url(#h)" /><path d="M32 26C36.500 32 38 35.500 38 39.500A6 6 0 0 1 26 39.500C26 35.500 28.500 32 32 26Z" fill="url(#fl)" /></>}
        {RINGS.map(([y, w]) => <g key={y}><path d={`M${n(32 - w)} ${y}Q32 ${y + 5} ${n(32 + w)} ${y}`} stroke={c.rib} strokeOpacity={lit ? 0.5 : 0.75} strokeWidth=".9" fill="none" /><path d={`M${n(32 - w)} ${y + 1.200}Q32 ${y + 6.200} ${n(32 + w)} ${y + 1.200}`} stroke={c.shine} strokeOpacity={lit ? 0.55 : 0.26} strokeWidth=".9" fill="none" /></g>)}
        <path d="M14 29C15.500 22 19 18 24 16C20 21 17.500 27 17 36C15 37 13.200 35 14 29Z" fill="#fff" opacity={lit ? 0.6 : 0.24} />
      </g>
      <path d={BODY} fill="none" stroke={c.line} strokeWidth="1.500" strokeLinejoin="round" />
      {[["M22.500 8H41.500L43.500 14.500H20.500Z", 12.800, 21.500], ["M20.500 55.500H43.500L41.500 62H22.500Z", 57.300, 21.500]].map(([d, y, x]) => <g key={y}><path d={d} fill="url(#w)" stroke={lit ? "#560a20" : "#2a0616"} strokeWidth="1.200" strokeLinejoin="round" /><path d={`M${x} ${y}H${64 - x}`} stroke={lit ? GOLD.pale : "#a5803e"} strokeWidth="1.100" /></g>)}
      <path d="M32 62V65.500" stroke={lit ? "#d62c4e" : "#94294a"} strokeWidth="1.500" /><circle cx="32" cy="66" r="2.100" fill={lit ? GOLD.mid : "#8a6a35"} stroke={lit ? GOLD.deep : "#3a2a18"} strokeWidth=".8" /><path d="M29.500 68.300H34.500L36 77.500C34.500 76.800 33.500 78 32 77C30.500 78 29.500 76.800 28 77.500Z" fill={lit ? "#e23c5b" : "#8a2644"} stroke={lit ? "#6b0f2a" : "#2a0616"} strokeWidth=".9" strokeLinejoin="round" /><path d="M30.600 70L30 76M32 70V76M33.400 70L34 76" stroke={lit ? "#6b0f2a" : "#2a0616"} strokeWidth=".5" strokeOpacity=".7" />
    </>
  );
}
/** Two roof tiles with their round ends, 46 by 48: they stand side by side along the eaves. */
export function EavesArt({ dark }) {
  const c = dark ? ["#8a7cc0", "#5a4d8c", "#352a5e", "#1a1230", "#7a4f82", "#54345c"] : ["#b9aae6", "#7f6fbb", "#4b3e80", "#241a42", "#b07ab6", "#74487c"];
  return (
    <>
      <defs><linearGradient id="t" x1="0" x2="1" y1="0" y2="0">{[[0, c[2]], [0.22, c[1]], [0.42, c[0]], [0.7, c[1]], [1, c[2]]].map(([o, k]) => <stop key={o} offset={o} stopColor={k} />)}</linearGradient><Fall id="r" x1={0.5} x2={0.5} stops={[[0, c[4]], [0.5, c[5]], [1, mix(c[5], c[3], 0.5)]]} /><Round id="e" stops={[[0, c[0]], [0.5, c[1]], [1, c[2]]]} /></defs>
      {[0, 23].map((x) => <g key={x}><rect x={x} y="6" width="23" height="25" fill="url(#t)" /><path d={`M${x} 12V31`} stroke={c[3]} strokeWidth="1.300" /><path d={`M${x} 18H${x + 23}`} stroke={c[3]} strokeOpacity=".35" strokeWidth="1" /></g>)}<path d="M46 12V31" stroke={c[3]} strokeWidth="1.300" />
      <path d="M0 10H46V15H0Z" fill={c[3]} opacity=".35" />
      {[11.500, 34.500].map((x) => <g key={x}><circle cx={x} cy="31.500" r="11" fill={c[3]} opacity=".4" transform="translate(0 2)" /><circle cx={x} cy="31.500" r="10.800" fill="url(#e)" stroke={c[3]} strokeWidth="1.300" /><circle cx={x} cy="31.500" r="7.700" fill="none" stroke={c[3]} strokeOpacity=".55" strokeWidth="1" /><Flower x={x} y={31.800} s={0.75} c={mix(c[0], "#ffffff", 0.25)} /><path d={`M${x - 8} 27.500A9 9 0 0 1 ${x - 1} 22.700`} stroke="#fff" strokeOpacity={dark ? 0.35 : 0.7} strokeWidth="1.300" fill="none" strokeLinecap="round" /></g>)}
      <rect y="0" width="46" height="10.500" fill="url(#r)" /><path d="M0 1.600H46" stroke="#fff" strokeOpacity={dark ? 0.2 : 0.45} strokeWidth="1.300" /><path d="M0 10.500H46" stroke={c[3]} strokeWidth="1.500" /><path d="M0 6.500H46" stroke={c[3]} strokeOpacity=".3" strokeWidth=".9" />
    </>
  );
}
/** A piece of a post, 22 by 160. */
export function PostArt({ dark }) {
  const c = dark ? ["#a87b6c", "#7c564f", "#4c2f35", "#1f1430"] : ["#d6a894", "#a5766b", "#69434a", "#2b2147"];
  return (
    <>
      <defs><linearGradient id="w" x1="0" x2="1" y1="0" y2="0">{[[0, c[1]], [0.22, c[0]], [0.5, c[1]], [1, c[2]]].map(([o, k]) => <stop key={o} offset={o} stopColor={k} />)}</linearGradient></defs>
      <rect width="22" height="160" fill="url(#w)" />{[["M6 0C7.500 40 4.500 70 6 110S7 140 6 160", 0.9], ["M13 0C12 30 15 60 13 90S12 140 13 160", 0.8], ["M10 40C9 60 11 80 10 100", 0.7]].map(([d, w]) => <path key={d} d={d} stroke={c[2]} strokeOpacity=".5" strokeWidth={w} fill="none" />)}<ellipse cx="11" cy="66" rx="2.600" ry="5" fill="none" stroke={c[2]} strokeOpacity=".6" strokeWidth="1" />
      <path d="M.8 0V160M21.200 0V160" stroke={c[3]} strokeWidth="1.700" />
    </>
  );
}
