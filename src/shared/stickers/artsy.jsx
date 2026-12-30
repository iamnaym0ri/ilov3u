// The making games' stickers: bouquet, vase, prism, wardrobe. Art for paint.jsx, 100 by 100.
import { Fall, GOLD, Metal, Round } from "../../world/play/games/_solo/charms.jsx";
import { BowArt } from "../../world/play/games/luck/fortune/stall.jsx";
import { At, Daisy, Heart, Lavender, Leaf, Rose } from "./bits.jsx";
import { In, Own } from "./cut.jsx";

function Bouquet() {
  const line = "#94536a";
  return (
    <>
      <defs><Fall id="in" x1={0.5} x2={0.5} stops={[[0, "#fff1f0"], [1, "#e9a9b8"]]} /><Fall id="l" x1={0} x2={1} y2={0.3} stops={[[0, "#fffaf6"], [0.6, "#ffdfe2"], [1, "#f3b6c2"]]} /><Fall id="r" x1={0} x2={1} y2={0.3} stops={[[0, "#ffd3d9"], [0.5, "#fff0ef"], [1, "#eaa2b3"]]} /></defs>
      <path d="M12 30L26 14L42 22L58 12L74 20L90 30L56 80H44Z" fill="url(#in)" stroke={line} strokeWidth="1.400" strokeLinejoin="round" />
      <Lavender x={34} y={50} turn={-24} s={0.850} /><Lavender x={68} y={50} turn={26} s={0.850} /><Lavender x={52} y={46} turn={4} s={0.900} />
      <Leaf x={26} y={44} turn={-58} s={0.800} id="f1" /><Leaf x={76} y={44} turn={58} s={0.800} id="f2" /><Leaf x={42} y={28} turn={-16} s={0.760} id="f3" /><Leaf x={62} y={28} turn={24} s={0.760} id="f4" />
      <Daisy x={29} y={32} s={0.900} id="d1" /><Rose x={71} y={32} s={0.900} id="r2" c="#b79cf2" /><Rose x={50} y={27} s={1} id="r1" /><Daisy x={61} y={45} s={0.880} id="d2" turn={12} c="#ffdce4" /><Rose x={40} y={45} s={0.920} id="r3" c="#ffb07a" turn={30} />
      <path d="M12 30C22 38 30 46 39 50C48 54 54 60 58 66L55 94H43C34 74 22 52 12 30Z" fill="url(#l)" stroke={line} strokeWidth="1.500" strokeLinejoin="round" /><path d="M90 30C80 40 70 46 62 51C52 56 46 62 42 70L45 94H57C66 74 80 52 90 30Z" fill="url(#r)" stroke={line} strokeWidth="1.500" strokeLinejoin="round" />
      <In>{[[72, 50], [64, 60], [55, 71], [60, 74], [70, 60], [77, 45]].map(([x, y], i) => <Heart key={i} x={x} y={y} s={4} id={`h${i}`} c="#ee6f8c" />)}</In><path d="M18 36C27 48 37 68 43 85M83 38C73 50 62 68 55 87" stroke="#fff" strokeWidth="1.500" strokeOpacity=".85" fill="none" strokeLinecap="round" />
      <At x={26.500} y={60.500} s={0.400}><Own id="b"><BowArt /></Own></At>
    </>
  );
}

function Vase() {
  const body = "M40 44C40 50 27 56 25 70C23 84 32 94 50 94S77 84 75 70C73 56 60 50 60 44Z", ink = "#33467f";
  return (
    <>
      <defs><Round id="w" cx={0.34} cy={0.3} r={0.85} stops={[[0, "#ffffff"], [0.5, "#f3f6ff"], [0.82, "#c9d5f3"], [1, "#93a7dc"]]} /><clipPath id="b"><path d={body} /></clipPath><Metal id="g" /></defs>
      <path d="M46 46C42 34 34 28 26 25M48 46C46 32 42 20 39 14M50 46V12M53 46C55 32 60 22 64 15M55 46C60 34 68 30 76 27" stroke="#3f7a4d" strokeWidth="1.800" fill="none" strokeLinecap="round" />
      <Leaf x={43} y={40} turn={-52} s={0.700} id="f1" /><Leaf x={58} y={40} turn={50} s={0.700} id="f2" /><Leaf x={47} y={34} turn={-14} s={0.560} id="f3" /><Leaf x={55} y={32} turn={18} s={0.560} id="f4" />
      <Rose x={24} y={25} s={0.820} id="r1" c="#b79cf2" /><Daisy x={38} y={14} s={0.840} id="d1" /><Daisy x={76} y={27} s={0.860} id="d2" c="#ffdce4" /><Rose x={63} y={14} s={0.840} id="r2" c="#ffb07a" /><Rose x={51} y={26} s={0.920} id="r3" />
      <path d={body} fill="url(#w)" />
      <g clipPath="url(#b)">
        <path d="M20 84C36 92 64 92 80 84V98H20Z" fill="#4e6fcb" /><path d="M20 83.500C36 91.500 64 91.500 80 83.500" stroke="url(#g)" strokeWidth="1.700" fill="none" /><path d="M22 88C38 95 62 95 78 88" stroke="#fff" strokeWidth="1.100" strokeDasharray="2.600 2.600" fill="none" /><path d="M66 50C76 62 76 82 64 96H82V50Z" fill="#5c77bd" opacity=".22" />
        <g transform="translate(50 70)">{[0, 72, 144, 216, 288].map((a) => <path key={a} d="M0 -1.500C-5 -4 -6 -10 -2.500 -12C-1.300 -12.600 -.5 -12 0 -11C.5 -12 1.300 -12.600 2.500 -12C6 -10 5 -4 0 -1.500Z" fill="#7f9ff0" stroke="#2b4da8" strokeWidth=".8" transform={`rotate(${a})`} />)}<circle r="2.700" fill="#f5b93c" stroke="#8a5212" strokeWidth=".7" /></g>
        {[-1, 1].map((k) => <g key={k} transform={`translate(50 70) scale(${k} 1)`}><path d="M13 -2C17 -5 20 -4 24 -8M16 -3.500C16 .5 18.500 3 21 3C21 0 19 -3 16 -3.500ZM19 -5C18 -9 19.500 -12 22 -13C23.500 -10 22.500 -6.500 19 -5Z" stroke="#2b4da8" strokeWidth=".9" fill="#7f9ff0" strokeLinejoin="round" /></g>)}
        <path d="M31 71C31 64 34 59 38 56" stroke="#fff" strokeWidth="3.600" strokeLinecap="round" fill="none" />
      </g>
      <path d={body} fill="none" stroke={ink} strokeWidth="1.600" strokeLinejoin="round" /><ellipse cx="50" cy="44" rx="12" ry="3.200" fill="#dfe7fb" stroke={ink} strokeWidth="1.500" /><path d="M39.500 44.500C42 47.800 58 47.800 60.500 44.500" stroke="url(#g)" strokeWidth="1.700" fill="none" strokeLinecap="round" />
    </>
  );
}

/** White light in, a fan of colours out, and at their ends they're flowers. */
function Prism() {
  const fan = [["#ff7f9d", 40], ["#ffb35c", 47], ["#ffe07a", 54], ["#8fdc9a", 61], ["#7fbcf5", 68], ["#b08ff0", 75]];
  return (
    <>
      <defs><Fall id="a" x1={0} x2={0.6} stops={[[0, "#ffffff"], [0.5, "#e9e2ff"], [1, "#b9a5f0"]]} /><Fall id="b" x1={0} x2={1} stops={[[0, "#d9cdfb"], [0.5, "#a58ae6"], [1, "#7657c4"]]} /><Fall id="c" x1={0.5} x2={0.5} stops={[[0, "#c3b0f6"], [1, "#6a4bb8"]]} /></defs>
      <path d="M3 57L40 47" stroke="#d9a53a" strokeWidth="7.400" strokeLinecap="round" /><path d="M3 57L40 47" stroke="#fffbe0" strokeWidth="5" strokeLinecap="round" />
      {fan.map(([c, y], i) => <path key={c} d={`M52 ${44 + i * 2.400}L91 ${y - 3.500}L91 ${y + 3.500}L52 ${46.400 + i * 2.400}Z`} fill={c} stroke={c} strokeWidth=".5" />)}<path d="M52 44L91 36.500M52 58.400L91 78.500" stroke="#8a5ab0" strokeWidth="1" strokeOpacity=".7" />
      {/* the glass: a front, a side, a little floor */}
      <path d="M43 9L74 74L62 88L43 9Z" fill="url(#b)" stroke="#4e3591" strokeWidth="1.400" strokeLinejoin="round" /><path d="M43 9L62 88L13 82Z" fill="url(#a)" fillOpacity=".93" stroke="#4e3591" strokeWidth="1.600" strokeLinejoin="round" />
      <path d="M42.500 22L20 77L55 81.500Z" fill="#fff" opacity=".28" /><path d="M39.500 23L19 74.500" stroke="#fff" strokeWidth="2.800" strokeLinecap="round" /><path d="M36 46L52 50" stroke="#fff" strokeWidth="4" strokeOpacity=".6" strokeLinecap="round" /><path d="M22 79.500L54 83.500" stroke="#fff" strokeWidth="1.500" strokeOpacity=".9" strokeLinecap="round" /><path d="M47 18L66 73" stroke="#e9e2ff" strokeWidth="1.300" strokeOpacity=".7" strokeLinecap="round" />
      <Daisy x={91} y={39} s={0.560} id="d1" c="#ff9db4" petals={8} /><Daisy x={93} y={58} s={0.620} id="d2" c="#ffe89a" heart="#e8863c" petals={8} turn={20} /><Daisy x={90} y={77} s={0.560} id="d3" c="#c3abf7" petals={8} turn={9} />
    </>
  );
}

function Wardrobe() {
  const line = "#6b3d1e";
  const Dress = ({ x, c, d, low, id, dots }) => (
    <g transform={`translate(${x} 0)`}>
      <defs><Fall id={id} x1={0} x2={1} y2={0.2} stops={[[0, c], [0.4, "#ffffff"], [0.55, c], [1, d]]} /></defs>
      <path d="M0 28V25.500C0 23 3 23.500 2.300 21.500" stroke="#8a6a30" strokeWidth="1" fill="none" strokeLinecap="round" /><path d="M-5 31L-2.500 29C-1.500 31.500 1.500 31.500 2.500 29L5 31L3.600 42C6.500 50 8 58 8.500 68C4 71 -4 71 -8.500 68C-8 58 -6.500 50 -3.600 42Z" fill={`url(#${id})`} stroke={low} strokeWidth="1.100" strokeLinejoin="round" /><path d="M-3.700 42H3.700" stroke={low} strokeWidth="1.600" /><path d="M-3 46C-4 53 -4.500 60 -4.700 67M1 46C1.500 53 1.700 60 1.600 69" stroke={low} strokeWidth=".7" strokeOpacity=".6" fill="none" />
      {dots && [[-4, 56], [3, 53], [0, 62], [5.500, 62]].map(([a, b]) => <circle key={a} cx={a} cy={b} r="1.100" fill="#fff" />)}
    </g>
  );
  return (
    <>
      <defs><Fall id="w" x1={0} x2={1} y2={0.4} stops={[[0, "#f8dcb2"], [0.4, "#e6b681"], [1, "#bd844f"]]} /><Fall id="t" x1={0.5} x2={0.5} stops={[[0, "#fdeccd"], [1, "#d29c64"]]} /><Fall id="in" x1={0.5} x2={0.5} stops={[[0, "#7e4a50"], [0.4, "#b57a7c"], [1, "#cf9a96"]]} /><Round id="k" stops={[[0, GOLD.lit], [0.5, GOLD.mid], [1, GOLD.low]]} /></defs>
      <path d="M24 90V96M76 90V96" stroke={line} strokeWidth="7" strokeLinecap="round" /><path d="M24 90V95.500M76 90V95.500" stroke="#c98f5a" strokeWidth="4" strokeLinecap="round" />
      <rect x="20" y="15" width="60" height="77" rx="3" fill="url(#w)" stroke={line} strokeWidth="1.500" /><rect x="25" y="20" width="50" height="54" rx="1.500" fill="url(#in)" stroke={line} strokeWidth="1.100" /><path d="M25 23.500H75" stroke="#e9c06a" strokeWidth="1.900" /><path d="M25.500 20.500H74.500V26H25.500Z" fill="#4a1f2a" opacity=".3" />
      <Dress x={36} c="#ff9db4" d="#d9557c" low="#93264c" id="d1" /><Dress x={50} c="#c9b1fa" d="#8a68cf" low="#4e3591" id="d2" dots /><Dress x={64} c="#ffe08a" d="#e8a63c" low="#94601a" id="d3" />
      <rect x="25" y="77" width="50" height="11.500" rx="2" fill="url(#t)" stroke={line} strokeWidth="1.100" /><circle cx="50" cy="82.700" r="2.300" fill="url(#k)" stroke={GOLD.deep} strokeWidth=".8" />
      <path d="M16 15C28 14 34 5 50 5S72 14 84 15V19H16Z" fill="url(#t)" stroke={line} strokeWidth="1.500" strokeLinejoin="round" /><Heart x={50} y={12} s={7.500} id="h" />
      {/* its doors, open towards us */}
      {[1, -1].map((k) => <g key={k} transform={k < 0 ? "translate(100 0) scale(-1 1)" : undefined}><path d="M25 20L6 15V81L25 74.500Z" fill="url(#w)" stroke={line} strokeWidth="1.500" strokeLinejoin="round" /><path d="M21.500 25L10 22V46L21.500 45ZM21.500 50L10 51V74L21.500 70.500Z" fill={k > 0 ? "#fff3dc" : "#d9a468"} fillOpacity=".7" stroke={line} strokeWidth=".9" strokeOpacity=".7" strokeLinejoin="round" /><circle cx="8.800" cy="48.500" r="1.700" fill="url(#k)" stroke={GOLD.deep} strokeWidth=".6" /></g>)}
    </>
  );
}
export default { bouquet: Bouquet, vase: Vase, prism: Prism, wardrobe: Wardrobe };
