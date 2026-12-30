// The hall and its chest: brass knobs, the wreath painted round each, the lamp, the picture on its cord, the wallpaper. Art for paint.jsx.
import { Fall, GOLD, HEART, Metal, Round, n } from "../../_solo/charms.jsx";

const Across = ({ id, stops }) => <linearGradient id={id} x1="0" x2="1" y1="0" y2="0">{stops.map(([o, c, a]) => <stop key={o} offset={o} stopColor={c} stopOpacity={a} />)}</linearGradient>;

/** A knob, 34 by 34: a rose of brass, and the ball on it. */
export function KnobArt() {
  return (
    <>
      <defs><Metal id="g" /><Round id="b" cx={0.36} cy={0.3} r={0.8} stops={[[0, "#fffbe0"], [0.25, "#ffdf86"], [0.62, "#dd9d33"], [1, "#8a5312"]]} /></defs>
      <ellipse cx="17.700" cy="19.500" rx="13" ry="12.500" fill="#1a2440" opacity=".28" />
      {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={n(17 + Math.cos(i * 0.6283) * 10.300)} cy={n(17 + Math.sin(i * 0.6283) * 10.300)} r="3.500" fill="url(#g)" stroke={GOLD.deep} strokeWidth=".9" />)}
      <circle cx="17" cy="17" r="10.800" fill={GOLD.mid} stroke={GOLD.low} strokeWidth=".7" />{Array.from({ length: 10 }, (_, i) => <path key={i} d="M0 -8.500V-11.700" stroke={GOLD.deep} strokeWidth=".8" transform={`translate(17 17) rotate(${i * 36 + 18})`} />)}
      <ellipse cx="17.700" cy="18.700" rx="8.300" ry="8" fill={GOLD.deep} opacity=".55" /><circle cx="17" cy="16.700" r="7.700" fill="url(#b)" stroke={GOLD.deep} strokeWidth="1" />
      <path d="M12 15.500C12.300 12.800 14 11 16.500 10.600" stroke="#fff" strokeWidth="1.900" fill="none" strokeLinecap="round" /><path d="M20 22.300C21.800 21.300 22.800 19.700 23 17.800" stroke="#fff0b8" strokeWidth="1" strokeOpacity=".8" fill="none" strokeLinecap="round" />
    </>
  );
}
/** The wreath a painter put round it, 100 by 100: leaves and small blossoms with a brush, thin enough to see the blue through. */
export function WreathArt({ dark }) {
  const leaf = dark ? "#a9c0ea" : "#eaf2ff", bloom = dark ? "#e3a7b4" : "#ffd9dd", edge = dark ? "#33456e" : "#5571a5";
  return (
    <>
      <circle cx="50" cy="50" r="33" fill="none" stroke={leaf} strokeWidth="1.300" strokeOpacity=".8" />
      {Array.from({ length: 28 }, (_, i) => { const a = i * (360 / 28) + (i % 3) * 2, out = i % 2; return <g key={i} transform={`translate(50 50) rotate(${n(a)}) translate(0 -33) rotate(${out ? 58 : 118}) scale(${1 + (i % 4) * 0.07})`}><path d="M0 0C-3 -3 -3 -8.500 0 -11.500C3 -8.500 3 -3 0 0Z" fill={leaf} fillOpacity={out ? 0.95 : 0.75} /><path d="M0 -1V-9" stroke={edge} strokeWidth=".6" strokeOpacity=".55" /></g>; })}
      {[0, 90, 180, 270].map((a, k) => (
        <g key={a} transform={`translate(50 50) rotate(${a + 45}) translate(0 -33) rotate(${-a - 45 + k * 23})`}>
          {[0, 72, 144, 216, 288].map((b) => <path key={b} d="M0 -1C-5 -3.500 -6 -9 -2.500 -11C-1.300 -11.600 -.5 -11 0 -10C.5 -11 1.300 -11.600 2.500 -11C6 -9 5 -3.500 0 -1Z" fill={bloom} stroke={edge} strokeWidth=".7" strokeOpacity=".6" transform={`rotate(${b})`} />)}
          {[0, 72, 144, 216, 288].map((b) => <path key={b} d="M0 -3V-6.500" stroke="#d0506f" strokeWidth=".9" strokeOpacity=".7" strokeLinecap="round" transform={`rotate(${b})`} />)}<circle r="2.700" fill={dark ? "#d9ab4d" : "#f7c654"} stroke="#8a5212" strokeWidth=".5" />
        </g>
      ))}
      {[0, 90, 180, 270].map((a) => <g key={a} transform={`translate(50 50) rotate(${a}) translate(0 -33)`}><circle r="2.300" fill={bloom} stroke={edge} strokeWidth=".5" /><circle cx="-4.500" cy="1" r="1.500" fill={bloom} /><circle cx="4.500" cy="1" r="1.500" fill={bloom} /></g>)}
    </>
  );
}
/** The lamp, 90 by 96: a pleated shade with a trimming, a porcelain foot, and its light. */
export function LampArt({ dark }) {
  const shade = "M31 8H59L75 47C61 52.500 29 52.500 15 47Z";
  return (
    <>
      <defs><radialGradient id="h" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#ffe6a0" stopOpacity={dark ? 0.6 : 0.35} /><stop offset="1" stopColor="#ffe6a0" stopOpacity="0" /></radialGradient><radialGradient id="s" gradientUnits="userSpaceOnUse" cx="45" cy="42" r="38"><stop offset="0" stopColor="#fff3c4" /><stop offset=".4" stopColor="#ffc0a0" /><stop offset="1" stopColor="#d9705f" /></radialGradient><Across id="p" stops={[[0, "#c9b7a8"], [0.25, "#ffffff"], [0.6, "#f4ebe0"], [1, "#b5a091"]]} /><Metal id="g" x1={0} x2={1} y2={0} /><clipPath id="c"><path d={shade} /></clipPath></defs>
      <circle cx="45" cy="44" r="45" fill="url(#h)" />
      <ellipse cx="45" cy="92.500" rx="21" ry="2.500" fill="#1a2440" opacity=".28" />
      <path d="M42 48H48V68H42Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth=".9" />
      <path d="M45 61C56.500 61 61 69 61 76C61 81.500 57.500 86 54.500 88H35.500C32.500 86 29 81.500 29 76C29 69 33.500 61 45 61Z" fill="url(#p)" stroke="#7d5f50" strokeWidth="1.100" /><path d="M33.500 87H56.500V91.500H33.500Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth=".9" /><path d="M39.500 60.500H50.500V63.300H39.500Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth=".8" />
      <path d="M29.800 72.500C35 74.500 55 74.500 60.200 72.500" stroke="#5476cb" strokeWidth="1.100" fill="none" /><g transform="translate(40 75.500) scale(.1)"><path d={HEART} fill="#e2465e" stroke="#97203f" strokeWidth="6" /></g><path d="M36 82C33.500 80 33.500 78 34.500 76.500M54 82C56.500 80 56.500 78 55.500 76.500" stroke="#5476cb" strokeWidth="1" fill="none" strokeLinecap="round" /><path d="M33.500 78C33.300 72 36 67 40.500 65" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d={shade} fill="url(#s)" />
      <g clipPath="url(#c)">{Array.from({ length: 15 }, (_, i) => { const t = (i + 0.5) / 15; return <g key={i}><path d={`M${n(31 + 28 * t)} 7L${n(15 + 60 * t)} 53`} stroke="#b5483f" strokeWidth=".9" strokeOpacity=".5" /><path d={`M${n(32 + 28 * t)} 7L${n(17 + 60 * t)} 53`} stroke="#fff6dc" strokeWidth=".8" strokeOpacity=".6" /></g>; })}<path d="M12 40C30 46 60 46 78 40V56H12Z" fill="#a63a3a" opacity=".12" /></g>
      <path d={shade} fill="none" stroke="#8c3530" strokeWidth="1.200" strokeLinejoin="round" /><path d="M30.500 9.500Q45 12.500 59.500 9.500" stroke="#c43d4e" strokeWidth="2.800" fill="none" strokeLinecap="round" /><path d="M15.500 46.500C30 51.800 60 51.800 74.500 46.500" stroke="#c43d4e" strokeWidth="2.800" fill="none" strokeLinecap="round" />
      {Array.from({ length: 17 }, (_, i) => { const t = i / 16, x = 16.500 + 57 * t, y = 47.800 + 4 * 4 * t * (1 - t) * 0.95; return <g key={i}><path d={`M${n(x)} ${n(y)}V${n(y + 2.500)}`} stroke="#c43d4e" strokeWidth=".7" /><circle cx={n(x)} cy={n(y + 3.700)} r="1.350" fill={GOLD.pale} stroke={GOLD.deep} strokeWidth=".4" /></g>; })}
      <path d="M43.500 4H46.500V8.500H43.500Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth=".6" /><circle cx="45" cy="3.600" r="2.300" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth=".7" />
    </>
  );
}
/** The picture on its cord, 74 by 64: a gilded frame, a mount, two birds on a branch in the evening. */
export function PictureArt() {
  const Bird = ({ x, flip, c, wing, line }) => (
    <g transform={`translate(${x} 0) scale(${flip ? -1 : 1} 1)`}><path d="M-9.500 40.500L-6.500 36C-6.500 31.500 -3.700 28.700 0 28.700C3 28.700 5.300 31 5.300 33.700C5.300 39 1.500 42.300 -3 42.300C-5.500 42.300 -7 41.700 -9.500 40.500Z" fill={c} stroke={line} strokeWidth=".8" strokeLinejoin="round" /><path d="M-6 37C-3.500 35 -.5 35.500 .5 37.500C-1.500 40.300 -4.500 40.300 -6 37Z" fill={wing} stroke={line} strokeWidth=".5" /><path d="M5 32.500L7.700 33.800L4.900 34.900Z" fill="#f5b93c" stroke="#8a5212" strokeWidth=".4" /><circle cx="2.300" cy="32.500" r=".9" fill="#2b1420" /><circle cx="2" cy="32.200" r=".3" fill="#fff" /></g>
  );
  return (
    <>
      <defs><Metal id="g" /><Fall id="s" x1={0.5} x2={0.5} stops={[[0, "#bcc9f2"], [0.55, "#ffdce0"], [1, "#ffe9c4"]]} /><Fall id="l" stops={[[0, "#ffeebc"], [0.4, "#e8b04c"], [1, "#a86d1c"]]} /></defs>
      <path d="M37 3L22 15M37 3L52 15" fill="none" stroke="#97203f" strokeWidth="1.300" /><circle cx="37" cy="3.200" r="2.200" fill={GOLD.mid} stroke={GOLD.deep} strokeWidth=".8" />
      <rect x="5" y="15" width="66" height="48" rx="3" fill="#3a1c30" opacity=".2" /><rect x="4" y="13" width="66" height="48" rx="3" fill="url(#l)" stroke={GOLD.deep} strokeWidth="1.100" />
      <path d="M4.500 13.500L13.500 22.500M69.500 13.500L60.500 22.500M4.500 60.500L13.500 51.500M69.500 60.500L60.500 51.500" stroke={GOLD.deep} strokeWidth=".7" strokeOpacity=".7" /><rect x="6.700" y="15.700" width="60.600" height="42.600" rx="1.500" fill="none" stroke="#fff3c9" strokeWidth=".9" />
      {Array.from({ length: 13 }, (_, i) => <g key={i}><circle cx={10 + i * 4.500} cy="19" r=".9" fill={GOLD.deep} opacity=".55" /><circle cx={10 + i * 4.500} cy="55" r=".9" fill={GOLD.deep} opacity=".55" /></g>)}
      <rect x="12" y="21" width="50" height="32" fill="#fffaf0" stroke={GOLD.deep} strokeWidth=".9" /><path d="M12.500 21.500H61.500V23H12.500Z" fill="#6b4a20" opacity=".22" /><rect x="15.500" y="24.500" width="43" height="25" fill="url(#s)" stroke="#d9c3a5" strokeWidth=".5" />
      <circle cx="51" cy="30" r="2.800" fill="#fff6d8" /><path d="M15.500 46C24 42.500 31 47.500 40 45S53 43 58.500 45.500V49.500H15.500Z" fill="#9fc9a0" />
      <path d="M16 44.500C28 41 46 44.800 58 41" stroke="#6d4122" strokeWidth="1.500" fill="none" strokeLinecap="round" />{[[19, 43.500, -30], [55, 41.800, 20], [24, 42.900, 160], [50.500, 42.900, 200]].map(([x, y, a]) => <path key={x} d="M0 0C-2 -1.700 -2 -4.200 0 -5.800C2 -4.200 2 -1.700 0 0Z" fill="#6cb582" stroke="#25633f" strokeWidth=".4" transform={`translate(${x} ${y}) rotate(${a})`} />)}
      <Bird x={29.500} c="#ee6f86" wing="#c93f5d" line="#7d1c3a" /><Bird x={45.500} flip c="#a593ec" wing="#7b66c9" line="#3f2f85" /><g transform="translate(34.700 25) scale(.053)"><path d={HEART} fill="#e2465e" /></g>
      <path d="M17 25.500L27 25.500L19.500 48.500L17 48.500Z" fill="#fff" opacity=".16" />
    </>
  );
}
/** One repeat of the wallpaper, 46 by 60: a sprig on the pale stripe. */
export function SprigArt({ dark }) {
  const leaf = dark ? "#5c6b5c" : "#c3cfa6", bud = dark ? "#8a5560" : "#efa9a4", line = dark ? "#46504a" : "#a9b98c";
  const One = ({ x, y, flip }) => <g transform={`translate(${x} ${y}) scale(${flip ? -1 : 1} 1)`}><path d="M0 9C-.5 4 1 0 0 -4" stroke={line} strokeWidth="1" fill="none" strokeLinecap="round" /><path d="M.2 5.500C-3.500 5 -5.200 2.500 -5 -.3C-2 .2 0 2.300 .2 5.500ZM.5 2.500C3.500 2 5 0 5 -2.700C2.200 -2.300 .5 -.4 .5 2.500Z" fill={leaf} /><path d="M0 -3C-3.200 -4 -3.500 -7.500 -1.500 -9C-1 -8.300 -.3 -8 0 -7.500C.3 -8 1 -8.300 1.500 -9C3.500 -7.500 3.200 -4 0 -3Z" fill={bud} /></g>;
  return <><One x={34.500} y={16} /><One x={34.500} y={46} flip /></>;
}
