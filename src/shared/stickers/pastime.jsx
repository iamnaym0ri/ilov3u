// The cosy games' stickers: string of beads, crown, herb basket, little photo, magnifying glass. Art for paint.jsx, 100 by 100.
import { mix } from "../../world/play/games/artsy/bouquet/colour.js";
import { CHARM, Fall, GOLD, Metal, Round, dice, n } from "../../world/play/games/_solo/charms.jsx";
import { CHARM_LOOKS } from "../../world/play/games/pastime/charm-drop/art.jsx";
import { BeadArt } from "../../world/play/games/pastime/charm-drop/jar.jsx";
import { Daisy, Heart, Lavender, Leaf } from "./bits.jsx";
import { Own } from "./cut.jsx";

/** One of each, on a string. */
function Beads() {
  const kinds = Object.keys(CHARM_LOOKS).slice(0, 7), tie = "M50 22C40 8 26 8 28 16S42 24 50 22C60 8 74 8 72 16S58 24 50 22";
  const spots = kinds.map((k, i) => { const a = (-0.5 + (i - 3) * 0.128) * -6.283 + 0; return [k, 50 + Math.sin(a) * -34 * -1, 54 - Math.cos(a) * 34 * 1, (a * 57.3 + 180) % 360]; });
  return (
    <>
      <ellipse cx="50" cy="54" rx="35" ry="33" fill="none" stroke="#7d0f2e" strokeWidth="3.600" /><ellipse cx="50" cy="54" rx="35" ry="33" fill="none" stroke="#e6395a" strokeWidth="2.200" /><ellipse cx="50" cy="54" rx="35" ry="33" fill="none" stroke="#ff9dac" strokeWidth=".9" strokeDasharray="2 2" />
      {spots.map(([k, x, y, a]) => <g key={k} transform={`translate(${n(x)} ${n(y)}) rotate(${n(a)}) scale(1.120) translate(-10 -10)`}><Own id={k}><BeadArt look={CHARM_LOOKS[k]} /></Own></g>)}
      <path d="M49 22C46 30 40 34 36 35M51 22C54 30 60 34 64 35" stroke="#7d0f2e" strokeWidth="3.600" fill="none" strokeLinecap="round" /><path d="M49 22C46 30 40 34 36 35M51 22C54 30 60 34 64 35" stroke="#e6395a" strokeWidth="2.200" fill="none" strokeLinecap="round" />
      <path d={tie} fill="none" stroke="#7d0f2e" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /><path d={tie} fill="none" stroke="#e6395a" strokeWidth="2.500" strokeLinecap="round" strokeLinejoin="round" /><path d={tie} fill="none" stroke="#ff9dac" strokeWidth=".9" strokeDasharray="2 2" /><circle cx="50" cy="21.500" r="3.500" fill="#e6395a" stroke="#7d0f2e" strokeWidth="1" /><circle cx="49" cy="20.500" r="1" fill="#ffd3da" />
    </>
  );
}
const Crown = () => <Own id="c"><CHARM.crown /></Own>;

function Basket() {
  const line = "#6b3d1e", body = "M14 50H86L79 89C78.500 92 76.500 93.500 74 93.500H26C23.500 93.500 21.500 92 21 89Z", straw = ["#f3cf95", "#dba864", "#b97f41"], r = dice(5);
  return (
    <>
      <defs><Fall id="s" x1={0} x2={1} y2={0.2} stops={[[0, straw[1]], [0.25, straw[0]], [1, straw[2]]]} /><clipPath id="b"><path d={body} /></clipPath></defs>
      <path d="M20 50C20 -6 80 -6 80 50" stroke={line} strokeWidth="7.400" fill="none" /><path d="M20 50C20 -6 80 -6 80 50" stroke="url(#s)" strokeWidth="5" fill="none" /><path d="M20 50C20 -6 80 -6 80 50" stroke={line} strokeWidth="5" strokeDasharray="1.100 4.400" strokeOpacity=".6" fill="none" />
      <Lavender x={30} y={58} turn={-22} s={0.900} /><Lavender x={40} y={56} turn={-6} s={1} /><Lavender x={72} y={57} turn={22} s={0.860} />
      {[[24, 55, -44, 0.860], [34, 54, -24, 1], [47, 56, -8, 1.120], [58, 55, 12, 1.180], [68, 55, 30, 0.980], [77, 55, 48, 0.840], [52, 56, 2, 0.900]].map(([x, y, turn, s], i) => <Leaf key={i} x={x} y={y} turn={turn} s={s} id={`l${i}`} c={["#6cb67a", "#8ccf7c", "#58a878", "#7cc48a"][i % 4]} />)}
      <Daisy x={44} y={40} s={0.720} id="d1" /><Daisy x={64} y={42} s={0.640} id="d2" turn={20} />
      <path d={body} fill={straw[2]} />
      <g clipPath="url(#b)">
        {[0, 1, 2, 3, 4].map((y) => Array.from({ length: 11 }, (_, x) => { const a = 8 + x * 8 + (y % 2) * 4, b = 53 + y * 8.200; return <g key={`${x}${y}`}><rect x={a} y={b} width="7.200" height="6.600" rx="2.600" fill={mix(straw[0], straw[1], n(0.1 + x / 14 + r() * 0.25))} stroke={line} strokeWidth=".7" strokeOpacity=".75" /><path d={`M${a + 1.500} ${b + 1.900}H${a + 5}`} stroke="#fff3d6" strokeWidth=".9" strokeOpacity=".8" strokeLinecap="round" /></g>; }))}
        <path d="M70 50C74 66 70 82 62 95H90V50Z" fill="#7a3a10" opacity=".22" />
      </g>
      <path d={body} fill="none" stroke={line} strokeWidth="1.500" strokeLinejoin="round" />
      <rect x="10" y="46" width="80" height="9" rx="4.500" fill="url(#s)" stroke={line} strokeWidth="1.400" /><path d={Array.from({ length: 13 }, (_, i) => `M${14 + i * 6} 54L${18 + i * 6} 47`).join("")} stroke={line} strokeWidth=".9" strokeOpacity=".7" /><path d="M15 48.300H62" stroke="#fff3d6" strokeWidth="1.200" strokeLinecap="round" strokeOpacity=".9" />
      <Heart x={50} y={74} s={15} id="h" />
    </>
  );
}

/** A photograph of a hill in the evening, with two of them on it. */
function Photo() {
  return (
    <g transform="rotate(-6 50 50)">
      <defs><Fall id="p" stops={[[0, "#ffffff"], [0.7, "#fffaf3"], [1, "#eeddd2"]]} /><Fall id="s" x1={0.5} x2={0.5} stops={[[0, "#a9b4f2"], [0.5, "#ffc9d2"], [1, "#ffe6b0"]]} /><Fall id="h" x1={0.5} x2={0.5} stops={[[0, "#9fd49a"], [1, "#4d9a68"]]} /><Round id="o" cx={0.35} cy={0.25} r={0.9} stops={[[0, "#ffd49a"], [0.6, "#f4a957"], [1, "#d27a2e"]]} /><Round id="w" cx={0.35} cy={0.25} r={0.9} stops={[[0, "#fff"], [0.6, "#fff6f2"], [1, "#e6c8cc"]]} /><clipPath id="c"><rect x="23" y="14" width="54" height="52" rx="1.500" /></clipPath></defs>
      <rect x="16" y="7" width="68" height="84" rx="3" fill="url(#p)" stroke="#8d6a70" strokeWidth="1.400" />
      <g clipPath="url(#c)">
        <rect x="23" y="14" width="54" height="52" fill="url(#s)" /><circle cx="64" cy="33" r="9" fill="#fff3c4" opacity=".5" /><circle cx="64" cy="33" r="6" fill="#fffbe6" /><path d="M27 27c0-4 5-5 7-2 3-3 8-1 8 3 3 0 3 4 0 4H29c-4 0-4-5-2-5Z" fill="#fff" opacity=".85" />
        <path d="M18 56C30 46 44 46 56 52S76 52 84 48V70H18Z" fill="url(#h)" stroke="#2f6446" strokeWidth=".9" />
        {/* from behind, side by side */}
        <path d="M34 60C32 50 35 44 39.500 44S47 50 45 60Z" fill="url(#o)" stroke="#9a4d1c" strokeWidth="1" /><path d="M33.500 40L33.200 33.500L37.300 36C38.700 35.500 40.500 35.500 41.900 36L46 33.500L45.700 40C46.500 44 43.500 47 39.600 47S32.700 44 33.500 40Z" fill="url(#o)" stroke="#9a4d1c" strokeWidth="1" strokeLinejoin="round" /><path d="M37.500 36.500V39.500M39.600 36.200V40M41.700 36.500V39.500M36 52H43M36 55.500H43.500" stroke="#b9581d" strokeWidth="1" strokeLinecap="round" />
        <path d="M48.500 60C46.500 51 49.500 46 53.500 46S60.500 51 58.500 60Z" fill="url(#w)" stroke="#9c7078" strokeWidth="1" /><path d="M50.500 39C47.500 33 48 26 50 26S53 32 53 37.500M56.500 39C59.500 33 59 26 57 26S54 32 54 37.500" fill="url(#w)" stroke="#9c7078" strokeWidth="1" strokeLinejoin="round" /><circle cx="53.500" cy="42.500" r="6.300" fill="url(#w)" stroke="#9c7078" strokeWidth="1" /><path d="M50 37.700C51 37 52 36.700 53.500 36.700S56 37 57 37.700" stroke="#fffaf8" strokeWidth="1.600" /><circle cx="53.500" cy="57" r="2.500" fill="#fff" stroke="#9c7078" strokeWidth=".8" />
        <path d="M34 58C30 60 27 57 28.500 53" stroke="#9a4d1c" strokeWidth="4" fill="none" strokeLinecap="round" /><path d="M34 58C30 60 27 57 28.500 53" stroke="#f4a957" strokeWidth="2.300" fill="none" strokeLinecap="round" />
        {[[28, 63], [62, 60], [70, 62], [48, 64]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.200" fill="#fff6c9" />)}<path d="M23 14H44L30 66H23Z" fill="#fff" opacity=".2" />
      </g>
      <rect x="23" y="14" width="54" height="52" rx="1.500" fill="none" stroke="#7a5a68" strokeWidth="1.100" /><Heart x={48} y={27} s={7} id="h1" />
      <Heart x={50} y={78.500} s={11} id="h2" /><path d="M26 78C30 75 34 81 39 77M61 77.500C66 81 70 75 74 78" stroke="#c9788a" strokeWidth="1.500" fill="none" strokeLinecap="round" />
      <g transform="translate(50 7) rotate(4)"><path d="M-14 -5L14 -5L12.500 -1.700L14 1.500L12.500 5H-14L-12.500 1.500L-14 -1.700Z" fill="#cdb6ff" fillOpacity=".92" stroke="#7657c4" strokeWidth=".9" strokeLinejoin="round" /><path d="M-9 -4.500V4.500M-3 -4.500V4.500M3 -4.500V4.500M9 -4.500V4.500" stroke="#fff" strokeWidth="1.500" strokeOpacity=".6" /></g>
    </g>
  );
}

/** A glass with a gold rim, and a daisy that's much larger in it. */
function Glass() {
  return (
    <>
      <defs><Metal id="g" /><Fall id="w" x1={0} x2={1} y1={0} y2={0} stops={[[0, "#7a4322"], [0.3, "#e0a873"], [0.6, "#b4713f"], [1, "#6a3517"]]} /><Round id="l" cx={0.36} cy={0.3} r={0.8} stops={[[0, "#ffffff"], [0.5, "#e2f1ff"], [1, "#a9cdf2"]]} /><clipPath id="c"><circle cx="42" cy="41" r="28.500" /></clipPath></defs>
      <g transform="translate(64 63) rotate(-45)"><path d="M-3.600 -2H3.600V7H-3.600Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.200" /><path d="M-5 6H5C6.500 18 7.500 28 6 36C5 41 -5 41 -6 36C-7.500 28 -6.500 18 -5 6Z" fill="url(#w)" stroke="#4a220d" strokeWidth="1.500" strokeLinejoin="round" /><path d="M-5.400 9.500H5.400" stroke={GOLD.mid} strokeWidth="2.600" /><path d="M-5.400 8H5.400M-5.400 11H5.400" stroke={GOLD.deep} strokeWidth=".7" /><path d="M-3 15C-3.600 22 -3.800 29 -3 34.500" stroke="#ffe3bd" strokeWidth="1.700" strokeOpacity=".9" fill="none" strokeLinecap="round" /></g>
      <circle cx="42" cy="41" r="32.500" fill="none" stroke={GOLD.deep} strokeWidth="9.400" /><circle cx="42" cy="41" r="32.500" fill="none" stroke="url(#g)" strokeWidth="6.800" /><circle cx="42" cy="41" r="28.700" fill="url(#l)" stroke={GOLD.deep} strokeWidth="1.300" />
      <g clipPath="url(#c)"><path d="M43 46C46 56 45 66 40 76" stroke="#3f7a4d" strokeWidth="4.600" fill="none" /><Leaf x={45} y={66} turn={58} s={1.050} id="f" /><Daisy x={42} y={40} s={1.750} id="d" c="#ffdce6" petals={12} /><path d="M12 60A31 31 0 0 0 70 54" stroke="#4a7fc4" strokeWidth="6" strokeOpacity=".28" fill="none" /></g>
      <path d="M19 38C20 28 27 20.500 36.500 18.500" stroke="#fff" strokeWidth="4.400" strokeOpacity=".95" fill="none" strokeLinecap="round" /><path d="M43.500 17.800C45 17.800 46 18 47.300 18.300" stroke="#fff" strokeWidth="4" strokeOpacity=".95" fill="none" strokeLinecap="round" /><path d="M62 54C59.500 58.500 56 61.800 52 63.800" stroke="#fff" strokeWidth="2.200" strokeOpacity=".7" fill="none" strokeLinecap="round" />
      <path d="M13 28C17 18 25 11.500 34 9.500" stroke="#fffbe2" strokeWidth="1.700" fill="none" strokeLinecap="round" />
    </>
  );
}
export default { "charm-bracelet": Beads, crown: Crown, "herb-basket": Basket, polaroid: Photo, magnifier: Glass };
