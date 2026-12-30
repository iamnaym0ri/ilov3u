// Hush: a table at night by the window, a village asleep under the moon, beeswax candles, cards with gilded backs, a moon lamp. Art for
// _solo/paint.jsx: plain functions of their props. `useNight` hands all of it to hush.css as pictures.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, GOLD, HEART, Metal, Round, TAU, dice, n } from "../../../games/_solo/charms.jsx";
import { usePicture } from "../../../games/_solo/paint.jsx";
import { Grain } from "../_tables/wood.jsx";

const DARK = { top: "#7a6190", lit: "#584a74", mid: "#40365a", low: "#322a49", deep: "#241d38", line: "#171127" };
const WALNUT = { top: "#e2b489", lit: "#bd8a62", mid: "#95664a", low: "#6e4635", deep: "#472a26", line: "#2a1722" };
const OF = {
  a: { fill: "#d8405b", lit: "#ff8c9c", low: "#9c1c3b", deep: "#5e0c24", word: "#b3203f", pale: "#f6c3cb" },
  b: { fill: "#8767cf", lit: "#c3aef3", low: "#563b9b", deep: "#2f1c62", word: "#5a3fa6", pale: "#d8cbf5" },
};
const STAR = "M50 8L62 36L92 39L69.500 59L76 89L50 73L24 89L30.500 59L8 39L38 36Z";

/** The table, 480 by 152: two boards of dark oak; laid beside itself it goes on. */
export function BoardsArt() {
  return (
    <>
      <defs><Fall id="b" x1={0.5} x2={0.5} stops={[[0, DARK.mid], [0.5, mix(DARK.mid, DARK.low, 0.4)], [1, DARK.low]]} /></defs>
      {[0, 76].map((y, i) => (
        <g key={y}>
          <path d={`M0 ${y}H480V${y + 76}H0Z`} fill="url(#b)" />
          <Grain x={0} y={y + 3} w={480} h={70} seed={i ? 23 : 61} gap={6.4} c={DARK} knots={i ? [[352, y + 34, 5]] : [[118, y + 44, 6]]} loop strong={0.62} />
          <path d={`M0 ${y + 1.5}H480`} stroke={DARK.top} strokeOpacity=".5" strokeWidth="1.300" /><path d={`M0 ${y + 75}H480`} stroke={DARK.line} strokeWidth="2.200" /><path d={`M0 ${y + 72.500}H480`} stroke={DARK.line} strokeOpacity=".3" strokeWidth="3" />
        </g>
      ))}
    </>
  );
}
/** What one sees through the window, 480 by 112: hills, a village with a few lights on, a wisp of smoke. */
export function VillageArt() {
  const r = dice(77);
  const House = ({ x, w, h, roof, lit = [], chimney }) => (
    <g>
      {chimney && <><path d={`M${x + w * 0.7} ${112 - h - roof * 0.75}h6v${n(roof * 0.6)}h-6Z`} fill="#20204a" stroke="#14132f" strokeWidth="1" /><path d={`M${x + w * 0.7 + 3} ${108 - h - roof * 0.8}c-4 -5 4 -8 0 -14s5 -8 2 -14`} stroke="#aeb2dd" strokeOpacity=".4" strokeWidth="2.600" fill="none" strokeLinecap="round" /></>}
      <path d={`M${x} ${112 - h}H${x + w}V112H${x}Z`} fill="url(#hw)" stroke="#14132f" strokeWidth="1" /><path d={`M${x - 5} ${113 - h}L${x + w / 2} ${113 - h - roof}L${x + w + 5} ${113 - h}Z`} fill="url(#hr)" stroke="#14132f" strokeWidth="1.100" strokeLinejoin="round" /><path d={`M${x - 3} ${112 - h}L${x + w / 2} ${114 - h - roof}`} stroke="#8f95d8" strokeOpacity=".7" strokeWidth="1.300" strokeLinecap="round" />
      {[0.35, 0.65].map((k) => <path key={k} d={`M${n(x - 5 + (w / 2 + 5) * k)} ${n(113 - h - roof * k)}H${n(x + w + 5 - (w / 2 + 5) * k)}`} stroke="#14132f" strokeOpacity=".5" strokeWidth=".8" />)}
      {lit.map(([a, b, on]) => <g key={a}>{on && <circle cx={x + a + 3.500} cy={112 - h + b + 4} r="10" fill="url(#gl)" />}<path d={`M${x + a} ${112 - h + b}h7v8.500h-7Z`} fill={on ? "url(#wi)" : "#2b2d61"} stroke="#14132f" strokeWidth="1" /><path d={`M${x + a + 3.500} ${112 - h + b}v8.500M${x + a} ${112 - h + b + 4}h7`} stroke="#14132f" strokeOpacity=".8" strokeWidth=".8" /></g>)}
    </g>
  );
  const Fir = ({ x, h }) => <g>{[0, 1, 2].map((i) => <path key={i} d={`M${x} ${n(112 - h + i * h * 0.24)}L${n(x + h * (0.17 + i * 0.055))} ${n(112 - h + h * (0.36 + i * 0.27))}Q${x} ${n(112 - h + h * (0.43 + i * 0.27))} ${n(x - h * (0.17 + i * 0.055))} ${n(112 - h + h * (0.36 + i * 0.27))}Z`} fill={i === 1 ? "#262a58" : "#20234c"} stroke="#13122d" strokeWidth=".8" strokeLinejoin="round" />)}<path d={`M${x - 0.500} ${112 - h + 2}L${n(x - h * 0.13)} ${n(112 - h * 0.66)}`} stroke="#7c83c6" strokeOpacity=".6" strokeWidth="1" strokeLinecap="round" /></g>;
  return (
    <>
      <defs>
        <Fall id="s" x1={0.5} x2={0.5} stops={[[0, "#1c1d48"], [0.45, "#30326c"], [0.8, "#56508f"], [1, "#77649f"]]} /><Fall id="h1" x1={0.5} x2={0.5} stops={[[0, "#454786"], [1, "#363770"]]} /><Fall id="h2" x1={0.5} x2={0.5} stops={[[0, "#343768"], [1, "#262852"]]} />
        <Fall id="hw" x1={0} x2={1} y2={0.3} stops={[[0, "#3d3d78"], [1, "#26264f"]]} /><Fall id="hr" stops={[[0, "#3f3a72"], [1, "#1f1e45"]]} /><Fall id="wi" x1={0.5} x2={0.5} stops={[[0, "#ffe9a8"], [1, "#f5ad4c"]]} /><Round id="gl" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#ffc767", 0.5], [1, "#ffc767", 0]]} />
        <Round id="mg" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#ffedc0", 0.42], [0.4, "#d6c6ef", 0.2], [1, "#b7b0ee", 0]]} />
      </defs>
      <path d="M0 0H480V112H0Z" fill="url(#s)" /><circle cx="66" cy="46" r="78" fill="url(#mg)" />
      {Array.from({ length: 54 }, (_, i) => <circle key={i} cx={n(r() * 480)} cy={n(r() * 66)} r={n(0.4 + r() * 0.8)} fill="#fff" fillOpacity={n(0.35 + r() * 0.5)} />)}
      {[[250, 24, 1], [388, 40, 0.8]].map(([x, y, k]) => <path key={x} transform={`translate(${x} ${y}) scale(${k})`} d="M-44 4C-34 -3 -18 1 -10 -4C0 -10 18 -8 22 -2C32 -5 44 0 46 5C20 9 -20 9 -44 4Z" fill="#8f8ac6" fillOpacity=".3" />)}
      <path d="M0 78C50 58 92 62 140 74S236 60 288 68S400 56 480 74V112H0Z" fill="url(#h1)" /><path d="M0 78C50 58 92 62 140 74S236 60 288 68S400 56 480 74" stroke="#8d8ace" strokeOpacity=".6" strokeWidth="1.200" fill="none" /><path d="M0 92C60 78 120 90 180 84S320 80 380 88S450 84 480 88V112H0Z" fill="url(#h2)" />
      {[[14, 34], [30, 26], [204, 30], [218, 38], [238, 26], [330, 32], [344, 24], [446, 38], [462, 28]].map(([x, h]) => <Fir key={x} x={x} h={h} />)}
      <House x={44} w={30} h={24} roof={17} lit={[[5, 7, 1], [18, 7, 0]]} chimney /><House x={90} w={38} h={19} roof={14} lit={[[6, 5, 0], [24, 5, 1]]} />
      {/* the chapel */}
      <g transform="translate(-42 0)"><path d="M186 112V62h16V112Z" fill="url(#hw)" stroke="#14132f" strokeWidth="1" /><path d="M183 63L194 38L205 63Z" fill="url(#hr)" stroke="#14132f" strokeWidth="1.100" strokeLinejoin="round" /><path d="M194 38V31" stroke="#c9b06a" strokeWidth="1.300" strokeLinecap="round" /><path d={HEART} transform="translate(190 23.500) scale(.08)" fill="#e6c878" stroke="#5a4520" strokeWidth="6" /><circle cx="194" cy="73" r="4.200" fill="url(#wi)" stroke="#14132f" strokeWidth="1" /><path d="M194 73V70.500M194 73H196" stroke="#3b2a1c" strokeWidth=".9" /><path d="M202 112V84H232V112Z" fill="url(#hw)" stroke="#14132f" strokeWidth="1" /><path d="M199 85L205 72H229L236 85Z" fill="url(#hr)" stroke="#14132f" strokeWidth="1.100" strokeLinejoin="round" /></g>
      <House x={256} w={34} h={26} roof={17} lit={[[6, 8, 1], [21, 8, 1]]} chimney /><House x={300} w={26} h={18} roof={13} lit={[[9, 5, 0]]} /><House x={356} w={36} h={23} roof={17} lit={[[6, 7, 0], [22, 7, 1]]} chimney /><House x={404} w={30} h={18} roof={13} lit={[[11, 5, 1]]} />
      <path d="M0 0H480V20C340 12 140 12 0 20Z" fill="#0c0b26" opacity=".4" />
    </>
  );
}
/** A window post, 12 by 112. */
export function PostArt() {
  return <><defs><Fall id="w" x1={0} x2={1} y2={0} stops={[[0, WALNUT.lit], [0.3, WALNUT.mid], [1, WALNUT.deep]]} /></defs><path d="M0 0H12V112H0Z" fill={WALNUT.line} /><path d="M1.300 0H10.700V112H1.300Z" fill="url(#w)" /><path d="M2.600 0V112" stroke={WALNUT.top} strokeOpacity=".8" strokeWidth="1" /><path d="M6 4V40M7.500 30V84M5 70V108" stroke={WALNUT.deep} strokeOpacity=".5" strokeWidth=".8" /></>;
}
/** The sill, 480 by 34: its top lit by the candles, its nose, its shade on the table. */
export function SillArt() {
  return (
    <>
      <defs><Fall id="t" x1={0.5} x2={0.5} stops={[[0, WALNUT.low], [1, WALNUT.lit]]} /><Fall id="f" x1={0.5} x2={0.5} stops={[[0, WALNUT.lit], [0.25, WALNUT.mid], [1, WALNUT.low]]} /><Fall id="s" x1={0.5} x2={0.5} stops={[[0, "#0f0a20", 0.6], [1, "#0f0a20", 0]]} /><clipPath id="c"><path d="M0 1H480V25H0Z" /></clipPath></defs>
      <path d="M0 24H480V34H0Z" fill="url(#s)" /><path d="M0 0H480V25H0Z" fill={WALNUT.line} /><path d="M0 1.300H480V8H0Z" fill="url(#t)" /><path d="M0 8H480V23.500H0Z" fill="url(#f)" />
      <g clipPath="url(#c)"><Grain x={0} y={9} w={480} h={14} seed={19} gap={3.600} c={WALNUT} knots={[[310, 16, 3]]} loop strong={0.8} /><Grain x={0} y={2} w={480} h={6} seed={5} gap={2.600} c={WALNUT} loop strong={0.6} /></g>
      <path d="M0 8.300H480" stroke={WALNUT.top} strokeWidth="1.600" /><path d="M0 22.300H480" stroke={WALNUT.deep} strokeOpacity=".6" strokeWidth="2" />
    </>
  );
}
/** A rack for cards, 120 by 26 (its shade from 22 on), cut in three by the CSS: 14 at each end. */
export function RackArt() {
  const d = "M6 1H114Q119 1 119 6V16Q119 21.500 113 21.500H7Q1 21.500 1 16V6Q1 1 6 1Z";
  return (
    <>
      <defs><Fall id="f" x1={0.5} x2={0.5} stops={[[0, WALNUT.lit], [0.35, WALNUT.mid], [1, WALNUT.low]]} /><clipPath id="c"><path d={d} /></clipPath></defs>
      <path d={d} transform="translate(0 4)" fill="#0f0a20" opacity=".34" /><path d={d} fill="url(#f)" stroke={WALNUT.line} strokeWidth="1.400" />
      <g clipPath="url(#c)"><Grain x={0} y={6} w={120} h={15} seed={33} gap={3} c={WALNUT} strong={0.85} /><path d="M0 1H120V5H0Z" fill={WALNUT.top} opacity=".85" /><path d="M0 5.300H120" stroke={WALNUT.deep} strokeOpacity=".55" strokeWidth="1.100" /><path d="M0 20H120" stroke={WALNUT.line} strokeOpacity=".45" strokeWidth="2" /></g>
      {[7.500, 112.500].map((x) => <g key={x}><circle cx={x} cy="13" r="2.500" fill={GOLD.low} stroke={WALNUT.line} strokeWidth=".8" /><circle cx={x - 0.700} cy="12.200" r=".9" fill={GOLD.lit} /></g>)}
    </>
  );
}
const CARD = "M9 1.200H95Q102.800 1.200 102.800 9V135Q102.800 142.800 95 142.800H9Q1.200 142.800 1.200 135V9Q1.200 1.200 9 1.200Z";
/** A card's face, 104 by 144: laid paper, a thin double line in its owner's colour, a sprig in two corners. The number is the page's own.
 * `plain`: one that stands behind others in the rack, where only its left edge with the number is seen. */
export function FaceArt({ owner, plain }) {
  const c = OF[owner], r = dice(owner === "a" ? 7 : 8);
  const Sprig = () => <g fill="none" strokeLinecap="round"><path d="M11 33C11 20 20 11 33 11" stroke={c.fill} strokeOpacity=".75" strokeWidth="1.300" /><path d="M11.500 25C16 25 18.500 22 18 18C14 18 11.500 21 11.500 25ZM25 11.500C25 16 22 18.500 18 18C18 14 21 11.500 25 11.500Z" fill={c.pale} stroke={c.fill} strokeWidth=".9" /><circle cx="33.500" cy="11" r="1.600" fill={c.fill} /><circle cx="11" cy="33.500" r="1.600" fill={c.fill} /></g>;
  return (
    <>
      <defs><Fall id="p" stops={[[0, "#fffefa"], [0.55, "#fdf5e6"], [1, "#f3e3ca"]]} /><clipPath id="c"><path d={CARD} /></clipPath></defs>
      <path d={CARD} fill="url(#p)" />
      <g clipPath="url(#c)">{Array.from({ length: 24 }, (_, i) => <path key={i} d={`M0 ${i * 6 + 2}H104`} stroke="#d8c4a2" strokeOpacity=".2" strokeWidth=".7" />)}{Array.from({ length: 26 }, (_, i) => { const x = r() * 104, y = r() * 144; return <path key={`f${i}`} d={`M${n(x)} ${n(y)}l${n(r() * 5 - 2)} ${n(r() * 4 - 2)}`} stroke="#c2a67c" strokeOpacity=".4" strokeWidth=".7" />; })}<path d="M0 0H104V5H5V144H0Z" fill="#fff" opacity=".9" /></g>
      {!plain && <><rect x="6.500" y="6.500" width="91" height="131" rx="4.500" fill="none" stroke={c.fill} strokeWidth="1.500" /><rect x="9.200" y="9.200" width="85.600" height="125.600" rx="2.500" fill="none" stroke={c.fill} strokeOpacity=".45" strokeWidth=".7" /><Sprig /></>}
      <path d={CARD} fill="none" stroke={c.low} strokeWidth="2" />
    </>
  );
}
/** A card's back, 104 by 144: its owner's colour, gilded: a lattice, a frame, a ring in the middle where the page puts the mark. */
export function BackArt({ owner }) {
  const c = OF[owner], lattice = [];
  for (let i = -10; i < 20; i++) lattice.push(<path key={i} d={`M${i * 12} 12L${i * 12 + 120} 132M${i * 12 + 120} 12L${i * 12} 132`} />);
  return (
    <>
      <defs><Fall id="g" stops={[[0, c.lit], [0.3, c.fill], [1, c.low]]} /><Metal id="m" /><clipPath id="c"><path d={CARD} /></clipPath><clipPath id="i"><rect x="13" y="13" width="78" height="118" rx="4" /></clipPath><Round id="r" stops={[[0, c.fill], [1, c.low]]} /></defs>
      <path d={CARD} fill="#fffaf0" /><rect x="5" y="5" width="94" height="134" rx="6" fill="url(#g)" />
      <g clipPath="url(#i)"><rect x="13" y="13" width="78" height="118" fill={c.low} opacity=".45" /><g stroke={GOLD.mid} strokeOpacity=".62" strokeWidth=".9" fill="none">{lattice}</g>{Array.from({ length: 77 }, (_, i) => { const x = 10 + (i % 7) * 14, y = 18 + Math.floor(i / 7) * 12; return <circle key={i} cx={n(((i % 7) - 3) * 12 + 52 + (Math.floor(i / 7) % 2) * 6)} cy={y} r="1.300" fill={GOLD.pale} fillOpacity={x ? 0.8 : 0} />; })}</g>
      <rect x="9" y="9" width="86" height="126" rx="5" fill="none" stroke={GOLD.deep} strokeOpacity=".5" strokeWidth="1.700" transform="translate(.6 .8)" /><rect x="9" y="9" width="86" height="126" rx="5" fill="none" stroke="url(#m)" strokeWidth="1.600" /><rect x="13" y="13" width="78" height="118" rx="4" fill="none" stroke="url(#m)" strokeWidth=".9" />
      {[[13, 13, 0], [91, 13, 90], [91, 131, 180], [13, 131, 270]].map(([x, y, a]) => <g key={a} transform={`translate(${x} ${y}) rotate(${a})`}><path d="M0 0H20C20 8 16 9 11 11C9 16 8 20 0 20Z" fill={c.fill} stroke="url(#m)" strokeWidth="1.100" /><circle cx="6" cy="6" r="2.200" fill={GOLD.pale} /></g>)}
      <circle cx="52" cy="72" r="25" fill={c.deep} opacity=".35" /><circle cx="52" cy="72" r="23" fill="url(#r)" stroke="url(#m)" strokeWidth="2" />{Array.from({ length: 20 }, (_, i) => <circle key={i} cx={n(52 + Math.cos((i * TAU) / 20) * 19)} cy={n(72 + Math.sin((i * TAU) / 20) * 19)} r=".9" fill={GOLD.pale} />)}
      <path d="M8 20V9Q8 7 10 7H50" stroke="#fff" strokeOpacity=".5" strokeWidth="1.500" fill="none" strokeLinecap="round" /><path d={CARD} fill="none" stroke={c.deep} strokeWidth="1.700" />
    </>
  );
}
/** The mat the cards go on, 134 by 168: wine-red velvet, a cord round it, a small moon and stars sewn into its corners. */
export function MatArt() {
  const r = dice(44), d = "M16 3H118Q131 3 131 16V152Q131 165 118 165H16Q3 165 3 152V16Q3 3 16 3Z";
  return (
    <>
      <defs><Round id="v" cx={0.42} cy={0.34} r={0.8} stops={[[0, "#c25660"], [0.55, "#93384a"], [1, "#692439"]]} /><Metal id="g" /><clipPath id="c"><path d={d} /></clipPath></defs>
      <path d={d} transform="translate(2 5)" fill="#0f0a20" opacity=".3" /><path d={d} fill="url(#v)" stroke="#3b1122" strokeWidth="1.500" />
      <g clipPath="url(#c)">{Array.from({ length: 150 }, (_, i) => { const x = r() * 134, y = r() * 168; return <path key={i} d={`M${n(x)} ${n(y)}l${n(1 + r() * 1.500)} ${n(1.500 + r() * 2)}`} stroke={r() > 0.5 ? "#e58a90" : "#4c1429"} strokeOpacity=".32" strokeWidth=".8" />; })}</g>
      <rect x="9.500" y="9.500" width="115" height="149" rx="9" fill="none" stroke="#4c1429" strokeOpacity=".6" strokeWidth="3" transform="translate(.5 1)" /><rect x="9.500" y="9.500" width="115" height="149" rx="9" fill="none" stroke="url(#g)" strokeWidth="2.200" /><rect x="9.500" y="9.500" width="115" height="149" rx="9" fill="none" stroke={GOLD.deep} strokeOpacity=".8" strokeWidth="2" strokeDasharray="1.200 3" />
      {[[21, 21], [113, 21], [113, 147], [21, 147]].map(([x, y], i) => <g key={i} transform={`translate(${x} ${y})`} stroke={GOLD.pale} strokeWidth="1.100" fill={GOLD.mid} fillOpacity=".8" strokeLinejoin="round">{i % 2 ? <path d="M0 -5.500L1.500 -1.500L5.500 0L1.500 1.500L0 5.500L-1.500 1.500L-5.500 0L-1.500 -1.500Z" /> : <path d="M2 -5.500A5.500 5.500 0 1 0 5 3.500A5 5 0 0 1 2 -5.500Z" />}</g>)}
    </>
  );
}
/** The moon, 92 by 92. `asleep`: with a finger on its lips. */
export function MoonArt({ asleep }) {
  return (
    <>
      <defs><Round id="m" cx={0.36} cy={0.3} r={0.8} stops={[[0, "#fffdf0"], [0.45, "#ffedc2"], [0.85, "#efc884"], [1, "#cf9c55"]]} /><Round id="k" cx={0.62} cy={0.66} r={0.7} stops={[[0, "#fbe2ae"], [1, "#dcb06a"]]} /><clipPath id="c"><circle cx="46" cy="46" r="40" /></clipPath></defs>
      <circle cx="46" cy="46" r="40" fill="url(#m)" stroke={asleep ? "#a8702f" : "none"} strokeWidth="1.700" />
      <g clipPath="url(#c)">
        {(asleep ? [[28, 25, 6.500], [68, 68, 5], [70, 26, 3.500], [20, 60, 3.500], [48, 16, 2.500]] : [[31, 30, 8.500], [58, 62, 10], [62, 27, 5], [24, 58, 5], [44, 46, 3], [72, 46, 3.500], [40, 74, 4]]).map(([x, y, k]) => <g key={`${x}${y}`}><ellipse cx={x} cy={y} rx={k} ry={k * 0.92} fill="url(#k)" /><path d={`M${n(x - k * 0.9)} ${n(y + k * 0.25)}A${k} ${n(k * 0.92)} 0 0 0 ${n(x + k * 0.9)} ${n(y + k * 0.25)}`} stroke="#fffbe6" strokeWidth="1.300" fill="none" strokeLinecap="round" /><path d={`M${n(x - k * 0.9)} ${n(y - k * 0.3)}A${k} ${n(k * 0.92)} 0 0 1 ${n(x + k * 0.9)} ${n(y - k * 0.3)}`} stroke="#b98543" strokeOpacity=".6" strokeWidth="1.200" fill="none" strokeLinecap="round" /></g>)}
        <path d="M46 6A40 40 0 0 1 60 83.500A46 46 0 0 0 46 6Z" fill="#a8702f" opacity=".2" /><path d="M12 38C15 24 25 13 38 10" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".9" />
      </g>
      {asleep && (
        <>
          <path d="M24 42q6 6 12 0M56 42q6 6 12 0" fill="none" stroke="#5a2c3e" strokeWidth="3" strokeLinecap="round" /><path d="M26 46.500l-2 2.500M30 47.500v3M62 47.500v3M66 46.500l2 2.500" stroke="#5a2c3e" strokeWidth="1.500" strokeLinecap="round" />
          <ellipse cx="25" cy="55" rx="6" ry="4" fill="#f58f86" opacity=".75" /><ellipse cx="67" cy="55" rx="6" ry="4" fill="#f58f86" opacity=".75" /><circle cx="46" cy="58" r="4.600" fill="#8d3146" stroke="#5a1c2e" strokeWidth="1" />
          <path d="M41 54Q41 48.500 46 48.500T51 54V90H41Z" fill="#fff4dd" stroke="#8a5a3c" strokeWidth="1.500" strokeLinejoin="round" /><path d="M43.500 53Q43.800 50.500 46 50.500" stroke="#fff" strokeWidth="1.500" fill="none" strokeLinecap="round" /><path d="M43.500 65H48.500M43.500 68H48.500M44 78H48.500" stroke="#c99b74" strokeWidth="1" strokeLinecap="round" /><path d="M49.300 55V88" stroke="#d9ad84" strokeWidth="1.800" strokeOpacity=".7" />
        </>
      )}
    </>
  );
}
/** A candle in its brass dish, without its flame: 30 by 58, the wick at 15, 27. */
export function CandleArt() {
  return (
    <>
      <defs><Fall id="w" x1={0} x2={1} y2={0.1} stops={[[0, "#fffdf3"], [0.35, "#ffefcf"], [1, "#d3a071"]]} /><Round id="p" cx={0.5} cy={0.4} r={0.6} stops={[[0, "#fff6c8"], [1, "#f6c98c"]]} /><Metal id="g" /></defs>
      <ellipse cx="15" cy="54.500" rx="14.500" ry="3" fill="#0f0a20" opacity=".35" /><path d="M1.500 51C4 55 26 55 28.500 51L27 49.500H3Z" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1" strokeLinejoin="round" /><ellipse cx="15" cy="49.800" rx="13.500" ry="3.200" fill="url(#g)" stroke={GOLD.deep} strokeWidth=".9" /><ellipse cx="15" cy="49.600" rx="10" ry="2" fill={GOLD.deep} opacity=".4" />
      <path d="M7.500 32C7.500 29.500 22.500 29.500 22.500 32V49C22.500 51.500 7.500 51.500 7.500 49Z" fill="url(#w)" stroke="#8a5434" strokeWidth="1.200" /><path d="M10 35V46" stroke="#fff" strokeWidth="1.800" strokeLinecap="round" />
      <path d="M7.500 32C7.500 37 9 38 10 37.500C11.500 37 11.500 41 13 43.500C14.500 44.500 15.500 42 15.500 39C15.500 36.500 17 36 18 37.500C19 39.500 20.500 39 21 37C21.500 35 22.500 35 22.500 32C22.500 29 7.500 29 7.500 32Z" fill="#fff8e6" stroke="#b98257" strokeWidth=".8" /><ellipse cx="15" cy="31.500" rx="6" ry="1.500" fill="url(#p)" stroke="#d9a873" strokeWidth=".6" /><path d="M15 31.500C15 29.500 14.600 28.500 15.300 26.800" stroke="#4a2a1c" strokeWidth="1.500" fill="none" strokeLinecap="round" />
    </>
  );
}
/** Its flame, a heart, in the same frame. */
export function FlameArt() {
  const d = "M15 26C7.500 20.800 4 16.800 4 12C4 8.200 6.800 5.500 10.200 5.500C12.300 5.500 14 6.500 15 8.300C16 6.500 17.700 5.500 19.800 5.500C23.200 5.500 26 8.200 26 12C26 16.800 22.500 20.800 15 26Z";
  return (
    <>
      <defs><Round id="g" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#ffd890", 0.65], [0.5, "#ff9f6c", 0.22], [1, "#ff9f6c", 0]]} /><Round id="f" cx={0.5} cy={0.72} r={0.72} stops={[[0, "#ffd36a"], [0.4, "#ff9a58"], [0.8, "#f3605f"], [1, "#d63d55"]]} /><Round id="c" cx={0.5} cy={0.6} r={0.6} stops={[[0, "#fffef0"], [0.6, "#fff0a8"], [1, "#ffd060"]]} /></defs>
      <circle cx="15" cy="15" r="22" fill="url(#g)" /><path d={d} fill="url(#f)" stroke="#a62a3c" strokeWidth="1" strokeLinejoin="round" /><path d="M7 12.500C7 10 8.500 8.500 10.500 8.500" stroke="#ffe0c8" strokeWidth="1.500" fill="none" strokeLinecap="round" />
      <path d="M15 24.500C11.300 21.800 9.300 19.500 9.300 16.900C9.300 15 10.600 13.800 12.200 13.800C13.500 13.800 14.500 14.500 15 15.600C15.500 14.500 16.500 13.800 17.800 13.800C19.400 13.800 20.700 15 20.700 16.900C20.700 19.500 18.700 21.800 15 24.500Z" fill="url(#c)" />
    </>
  );
}
/** The lamp both hold, 120 by 120: a glass moon in a ring of brass. */
export function LampArt() {
  return (
    <>
      <defs><Metal id="g" /><Round id="b" cx={0.4} cy={0.34} r={0.75} stops={[[0, "#fffef6"], [0.4, "#fff0cb"], [0.8, "#fbd190"], [1, "#e5a658"]]} /><Round id="h" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#ffffff", 0.95], [1, "#ffffff", 0]]} /></defs>
      <ellipse cx="62" cy="67" rx="54" ry="52" fill="#0f0a20" opacity=".3" /><circle cx="60" cy="60" r="55" fill="url(#g)" stroke={GOLD.deep} strokeWidth="1.500" /><circle cx="60" cy="60" r="51.500" fill="none" stroke={GOLD.deep} strokeOpacity=".6" strokeWidth="1.100" strokeDasharray="1.500 5" strokeLinecap="round" /><circle cx="60" cy="60" r="48.500" fill="url(#b)" stroke={GOLD.deep} strokeWidth="1.400" />
      {[[84, 40, 5], [36, 84, 6.500], [82, 84, 4], [30, 48, 3]].map(([x, y, k]) => <g key={x}><circle cx={x} cy={y} r={k} fill="#eebd74" fillOpacity=".4" /><path d={`M${x - k} ${y + 1}A${k} ${k} 0 0 0 ${x + k} ${y + 1}`} stroke="#fffaf0" strokeWidth="1.200" fill="none" strokeLinecap="round" /></g>)}
      <ellipse cx="44" cy="34" rx="19" ry="12" fill="url(#h)" transform="rotate(-30 44 34)" /><path d="M21 74C27 92 44 103 62 102" stroke="#fff6dc" strokeWidth="2.600" fill="none" strokeLinecap="round" opacity=".85" />
    </>
  );
}
/** The paper on the wall in the evening, 92 by 84: small moons and stars, pressed into it. */
export function MoonPaperArt({ dark }) {
  const [ground, thing, lit, low] = dark ? ["#2f3354", "#535a8a", "#7f88bf", "#1e2140"] : ["#cbd6f1", "#a3b5e2", "#f7faff", "#8296cd"];
  const moon = "M24 14a9 9 0 1 0 9 12 7.5 7.5 0 0 1-9-12Z", star = "M70 52l1.800 4.600 4.600 1.800-4.600 1.800L70 64.800l-1.800-4.600-4.600-1.800 4.600-1.800Z";
  return (
    <>
      <path d="M0 0H92V84H0Z" fill={ground} />{Array.from({ length: 46 }, (_, i) => <path key={i} d={`M${i * 2 + 1} 0V84`} stroke={i % 2 ? lit : low} strokeOpacity={dark ? 0.05 : 0.1} strokeWidth=".9" />)}
      {[moon, star].map((d) => <g key={d}><path d={d} fill={lit} opacity={dark ? 0.35 : 0.95} transform="translate(-.8 -.9)" /><path d={d} fill={low} opacity=".5" transform="translate(.9 1)" /><path d={d} fill={thing} /></g>)}
      <path d="M19 20C16.500 23 17 28 20.500 30.500" stroke={lit} strokeOpacity=".7" strokeWidth="1" fill="none" strokeLinecap="round" />
      {[[66, 16], [22, 64], [48, 40], [84, 80]].map(([x, y], i) => <g key={x}><circle cx={x} cy={y} r={i > 1 ? 1.2 : 2} fill={thing} /><circle cx={x - 0.500} cy={y - 0.500} r=".6" fill={lit} fillOpacity=".8" /></g>)}
      <path d={HEART} transform="translate(44 72) scale(.06)" fill={thing} /><path d={STAR} transform="translate(4 40) scale(.05)" fill={thing} />
    </>
  );
}

const SOON = { soon: true };
const use = (name, art, box, wide, how) => { const url = usePicture(`hush:${name}`, art, box, wide, how); return url ? { [`--hu-${name}`]: `url("${url}")` } : null; };
/** The cards: `--hu-face-a`, `--hu-back-b` and so on. */
export const useCards = () => ({ ...use("face-a", <FaceArt owner="a" />, [0, 0, 104, 144], 104, SOON), ...use("face-b", <FaceArt owner="b" />, [0, 0, 104, 144], 104, SOON), ...use("back-a", <BackArt owner="a" />, [0, 0, 104, 144], 104, SOON), ...use("back-b", <BackArt owner="b" />, [0, 0, 104, 144], 104, SOON) });
export const useBoards = () => use("boards", <BoardsArt />, [0, 0, 480, 152], 480, SOON);
/** All else on the table and at the window. (`rest`: the plain faces.) */
export const useNight = () => ({
  ...useCards(), ...use("rest-a", <FaceArt owner="a" plain />, [0, 0, 104, 144], 64, SOON), ...use("rest-b", <FaceArt owner="b" plain />, [0, 0, 104, 144], 64, SOON),
  ...use("village", <VillageArt />, [0, 0, 480, 112], 480, SOON), ...use("post", <PostArt />, [0, 0, 12, 112], 12, SOON), ...use("sill", <SillArt />, [0, 0, 480, 34], 480, SOON),
  ...use("rack", <RackArt />, [0, 0, 120, 26], 120, SOON), ...use("mat", <MatArt />, [0, 0, 134, 172], 134, SOON), ...use("lamp", <LampArt />, [0, 0, 120, 120], 120, SOON),
});
export const useMoonPaper = () => { const dark = document.documentElement.dataset.scheme === "dark"; const url = usePicture(`hush:paper:${dark}`, <MoonPaperArt dark={dark} />, [0, 0, 92, 84], 92, SOON); return url ? { "--hu-paper-wall": `url("${url}")` } : null; };
