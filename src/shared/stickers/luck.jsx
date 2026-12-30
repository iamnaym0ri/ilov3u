// The luck shelf's stickers: capsule, fortune slip, wish lantern, four-leaf clover, lilac card, teacup. Art for paint.jsx, 100 by 100.
import { CHARM, Fall, Round } from "../../world/play/games/_solo/charms.jsx";
import { LowHalf, TopHalf } from "../../world/play/games/luck/capsule/machine.jsx";
import { CAPSULE_COLOURS } from "../../world/play/games/luck/capsule/art.jsx";
import { LanternArt } from "../../world/play/games/luck/lanterns/evening.jsx";
import { CupArt, StarArt } from "../../world/play/games/luck/cups/porcelain.jsx";
import { At, Heart } from "./bits.jsx";
import { Own, Plain } from "./cut.jsx";

const Capsule = () => (
  <>
    <At x={58} y={39} s={0.800} turn={17}><Own id="t"><TopHalf c={CAPSULE_COLOURS.pink} /></Own></At>
    <At x={21} y={26} s={0.540} turn={-8}><Own id="s"><CHARM.star /></Own></At>
    <At x={47} y={60} s={0.800} turn={-5}><Own id="l"><LowHalf c={CAPSULE_COLOURS.pink} heart /></Own></At>
  </>
);

/** A slip of paper that wants to roll up again. */
function Fortune() {
  const line = "#8a6231";
  return (
    <g transform="rotate(6 50 50)">
      <defs>
        <linearGradient id="p" x1="0" x2="1" y1="0" y2="0">{[[0, "#f3deb4"], [0.18, "#fffdf4"], [0.7, "#fff7e3"], [1, "#ecd3a2"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><linearGradient id="r" x1="0" x2="0" y1="0" y2="1">{[[0, "#e6c78f"], [0.3, "#fffdf2"], [0.65, "#f6e3bb"], [1, "#c79c5c"]].map(([o, c]) => <stop key={o} offset={o} stopColor={c} />)}</linearGradient><Fall id="d" x1={0.5} x2={0.5} stops={[[0, "#8a5a24", 0.5], [1, "#8a5a24", 0]]} />
      </defs>
      <path d="M24 12H76V86H24Z" fill="url(#p)" stroke={line} strokeWidth="1.500" />
      <path d="M28.500 20H71.500V80H28.500Z" fill="none" stroke="#e0637d" strokeWidth="1.200" /><path d="M31 22.500H69V77.500H31Z" fill="none" stroke="#f3a9b7" strokeWidth=".9" />
      {[[31, 22.500], [69, 22.500], [31, 77.500], [69, 77.500]].map(([x, y]) => <g key={`${x}${y}`} transform={`translate(${x} ${y})`}>{[0, 72, 144, 216, 288].map((a) => <circle key={a} cy="-2.300" r="1.900" fill="#f58fa6" stroke="#b03a58" strokeWidth=".5" transform={`rotate(${a})`} />)}<circle r="1.300" fill="#ffd45c" /></g>)}
      <Heart x={50} y={42} s={24} id="h" /><path d="M39 62H61M42.500 68.500H57.500" stroke="#b98a4c" strokeWidth="2.600" strokeLinecap="round" />
      <path d="M24.500 15H75.500V24H24.500Z" fill="url(#d)" />
      <rect x="19" y="5" width="62" height="11" rx="5.500" fill="url(#r)" stroke={line} strokeWidth="1.500" /><path d="M75 6.500C79.500 7 79.500 14 75.500 14.300C73 14 73.500 9.500 76 10.200" stroke={line} strokeWidth="1.100" fill="none" strokeLinecap="round" />
      <rect x="19" y="83" width="62" height="11" rx="5.500" fill="url(#r)" stroke={line} strokeWidth="1.500" /><path d="M75 84.500C79.500 85 79.500 92 75.500 92.300C73 92 73.500 87.500 76 88.200" stroke={line} strokeWidth="1.100" fill="none" strokeLinecap="round" /><path d="M25 7.800H60M25 85.800H60" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" />
    </g>
  );
}
const Lantern = () => <At x={16.500} y={2} s={1.150}><LanternArt tint="peach" /></At>;

function Clover() {
  const leaf = "M0 -2C-5 -7 -19 -12 -21 -23C-22.500 -33 -11 -39 0 -28.500C11 -39 22.500 -33 21 -23C19 -12 5 -7 0 -2Z", line = "#1d5a37";
  return (
    <>
      <defs><Round id="a" cx={0.35} cy={0.15} r={1} stops={[[0, "#c9f0a8"], [0.45, "#6fc079"], [1, "#2f8450"]]} /><Round id="b" cx={0.35} cy={0.15} r={1} stops={[[0, "#b4e59a"], [0.45, "#58ad6c"], [1, "#24723f"]]} /></defs>
      <path d="M50 42C54 58 53 75 41 92" stroke={line} strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M50 42C54 58 53 75 41 92" stroke="#6fc079" strokeWidth="3.300" fill="none" strokeLinecap="round" /><path d="M51 52C53 66 50 79 42 90" stroke="#c9f0a8" strokeWidth="1" fill="none" strokeLinecap="round" />
      {[[135, 1, "b"], [225, 0.970, "b"], [45, 1.030, "a"], [-45, 1.060, "a"]].map(([a, s, k]) => (
        <g key={a} transform={`translate(50 41) rotate(${a}) scale(${s})`}>
          <path d={leaf} fill={`url(#${k})`} stroke={line} strokeWidth="1.600" strokeLinejoin="round" /><path d="M0 -4V-26M0 -10L-9 -17M0 -10L9 -17M0 -16L-9 -25.500M0 -16L9 -25.500" stroke="#1d5a37" strokeOpacity=".4" strokeWidth="1" fill="none" strokeLinecap="round" />
          <path d="M-16.500 -21C-12.500 -17.500 -6 -15.500 0 -20C6 -15.500 12.500 -17.500 16.500 -21C13 -26 6 -27 0 -23.500C-6 -27 -13 -26 -16.500 -21Z" fill="#e9fbd0" opacity=".55" /><path d="M-18 -24C-18 -29.500 -13 -32 -8 -31" stroke="#fff" strokeWidth="2.200" strokeOpacity=".85" fill="none" strokeLinecap="round" />
        </g>
      ))}
      <circle cx="50" cy="41" r="2.600" fill="#c9f0a8" stroke={line} strokeWidth="1" /><path d="M66 60C69 63.500 69.500 66 67.500 67.500C65 69 62.500 66.500 63.500 63.500C64 62 65 61 66 60Z" fill="#dff3ff" stroke="#4a8fc4" strokeWidth=".9" /><circle cx="65.500" cy="64.500" r=".9" fill="#fff" />
    </>
  );
}

function Card() {
  const Seven = ({ x, y, turn = 0 }) => <path d="M-3.200 -5H3.400L-.8 5.500" transform={`translate(${x} ${y}) rotate(${turn})`} stroke="#c22348" strokeWidth="2.200" fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  const pips = [[40, 27], [60, 27], [50, 38.500], [40, 50], [60, 50], [40, 73], [60, 73]];
  return (
    <>
      <defs><Fall id="back" stops={[[0, "#cdb6ff"], [0.5, "#a688ea"], [1, "#7a59c4"]]} /><Fall id="face" stops={[[0, "#ffffff"], [0.6, "#fff9f0"], [1, "#f1dfd2"]]} /><clipPath id="c"><rect x="26" y="10" width="48" height="76" rx="4" /></clipPath></defs>
      <g transform="translate(13 1) rotate(15 50 50)">
        <rect x="22" y="6" width="56" height="84" rx="7" fill="#fffaf5" stroke="#4e3591" strokeWidth="1.500" /><rect x="26" y="10" width="48" height="76" rx="4" fill="url(#back)" stroke="#4e3591" strokeWidth="1" />
        <g clipPath="url(#c)">{Array.from({ length: 9 }, (_, i) => <path key={i} d={`M${-40 + i * 16} 6L${50 + i * 16} 96M${150 - i * 16} 6L${60 - i * 16} 96`} stroke="#e4d8ff" strokeWidth="1" strokeOpacity=".7" />)}</g><rect x="28.500" y="12.500" width="43" height="71" rx="2.500" fill="none" stroke="#f0e8ff" strokeWidth="1" />
      </g>
      <path d="M22 8H72C76 8 78 10 78 14V84" stroke="#4e3591" strokeOpacity=".25" strokeWidth="5" fill="none" transform="translate(-6 3) rotate(-9 50 50)" />
      <g transform="translate(-6 1) rotate(-9 50 50)">
        <rect x="22" y="6" width="56" height="86" rx="7" fill="url(#face)" stroke="#8d6a80" strokeWidth="1.500" /><rect x="25.500" y="9.500" width="49" height="79" rx="4.500" fill="none" stroke="#e8b9c8" strokeWidth=".9" />
        <Seven x={31} y={18.500} /><Seven x={69} y={79.500} turn={180} />{pips.map(([x, y], i) => <Heart key={i} x={x} y={y} s={11.500} id={`h${i}`} turn={y > 55 ? 180 : 0} />)}
      </g>
    </>
  );
}
const Teacup = () => (
  <>
    <At x={18} y={3} s={0.800} turn={9}><Own id="c"><CupArt /></Own></At>
    <Plain><At x={1} y={44} s={0.900} turn={-6}><Own id="s"><StarArt /></Own></At></Plain>
  </>
);
export default { capsule: Capsule, fortune: Fortune, lantern: Lantern, clover: Clover, card: Card, teacup: Teacup };
