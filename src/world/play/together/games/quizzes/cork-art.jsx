// Quizzes: a wall of cork, a photo and a note on it, pins of glass, a pencil. Art for _solo/paint.jsx: plain functions of their props.
import { Fall, GOLD, Metal, Round, dice, n } from "../../../games/_solo/charms.jsx";

/** Cork, 180 by 180; laid beside itself it has no seam: pressed grains, large and small, dark pores between them. */
export function CorkArt({ dark }) {
  const c = dark ? ["#5a4131", "#6a4e3b", "#7a5b45", "#4a3326", "#3a261b", "#8d6c53"] : ["#e2b681", "#ecc593", "#f5d7ad", "#d5a26a", "#b67f4a", "#fbe6c6"], r = dice(811), out = [];
  const round = (x, y) => [[0, 0], [180, 0], [-180, 0], [0, 180], [0, -180], [180, 180], [-180, -180], [180, -180], [-180, 180]].filter(([p, q]) => x + p > -12 && x + p < 192 && y + q > -12 && y + q < 192);
  for (let i = 0; i < 330; i++) {
    const x = r() * 180, y = r() * 180, k = 2.200 + r() ** 2 * 6, sides = 5 + Math.floor(r() * 3), turn = r() * 6, tone = [c[1], c[2], c[3], c[1], c[0]][i % 5], at = Array.from({ length: sides }, (_, j) => { const a = turn + (j / sides) * 6.283, q = k * (0.7 + r() * 0.45); return [Math.cos(a) * q, Math.sin(a) * q * 0.86]; });
    for (const [p, q] of round(x, y)) out.push(<path key={`${i}${p}${q}`} d={`M${at.map(([u, v]) => `${n(x + p + u)} ${n(y + q + v)}`).join("L")}Z`} fill={tone} stroke={tone} strokeWidth="1.400" strokeLinejoin="round" opacity={n(0.35 + (i % 4) * 0.13)} />);
  }
  const pores = Array.from({ length: 78 }, (_, i) => { const x = r() * 180, y = r() * 180, a = r() * 3.140, l = 0.8 + r() ** 2 * 3.600, lit = i % 3 === 0; return round(x, y).map(([p, q]) => <path key={`${i}${p}${q}`} d={`M${n(x + p)} ${n(y + q)}l${n(Math.cos(a) * l)} ${n(Math.sin(a) * l)}`} stroke={lit ? c[5] : c[4]} strokeOpacity={lit ? 0.6 : 0.62} strokeWidth={n(0.8 + r() * 1.100)} strokeLinecap="round" />); });
  return <><rect width="180" height="180" fill={c[0]} />{out}{pores}</>;
}
const PIN = { red: ["#ffc0c6", "#ee5b70", "#c22f4b", "#7d1730"], gold: ["#fff3c4", "#f7c75c", "#d1922c", "#7d520e"], lav: ["#ece4ff", "#b7a3ec", "#8069cb", "#45337d"] };
/** A glass-headed pin from the front, 26 by 28: its needle goes in below, a light runs through the head. */
export function PinArt({ tone = "red" }) {
  const c = PIN[tone];
  return (
    <>
      <defs><Round id="p" cx={0.35} cy={0.28} r={0.82} stops={[[0, c[0]], [0.4, c[1]], [1, c[2]]]} /><Round id="s" cx={0.5} cy={0.5} r={0.5} stops={[[0, "#3c1c08", 0.5], [0.5, "#3c1c08", 0.3], [1, "#3c1c08", 0]]} /></defs>
      <ellipse cx="16.500" cy="19.500" rx="10.500" ry="7.500" fill="url(#s)" /><circle cx="13" cy="13" r="10.400" fill="url(#p)" stroke={c[3]} strokeWidth="1.200" /><circle cx="12.300" cy="12" r="6.200" fill={c[1]} /><circle cx="12.300" cy="12" r="6.200" fill="none" stroke={c[3]} strokeOpacity=".32" strokeWidth=".9" /><path d="M7 14.500A6.200 6.200 0 0 0 17.600 15.200" fill="none" stroke={c[0]} strokeWidth="1.100" strokeLinecap="round" opacity=".9" />
      <ellipse cx="9.200" cy="7.800" rx="3" ry="1.700" transform="rotate(-38 9.200 7.800)" fill="#fff" /><path d="M20.800 16.500Q19 20.500 15 21.600" fill="none" stroke={c[0]} strokeOpacity=".85" strokeWidth="1.300" strokeLinecap="round" />
    </>
  );
}
/** A photo of a day out, 92 by 84. */
export function PhotoArt() {
  const cloud = "M-9 3C-13 3-13-2-9.500-2.500-9-7-3-7.500-1.500-4 1-6.500 6-5 6-1.500 10-2 11 3 7 3Z";
  return (
    <>
      <defs><Fall id="s" x1={0.5} x2={0.5} stops={[[0, "#9fd0f5"], [0.7, "#dff0fb"], [1, "#fff1dc"]]} /><Fall id="w" x1={0.5} x2={0.5} stops={[[0, "#7fc3dc"], [1, "#4d9cc4"]]} /><clipPath id="c"><rect x="8" y="8" width="76" height="55" /></clipPath></defs>
      <path d="M2 2H90V82H2Z" transform="translate(1.500 3)" fill="#4a240c" opacity=".3" /><path d="M2 2H90V82H2Z" fill="#fffdf6" stroke="#b99468" strokeWidth=".9" /><path d="M3 3H89" stroke="#fff" strokeWidth="1.200" />
      <g clipPath="url(#c)"><rect x="8" y="8" width="76" height="55" fill="url(#s)" /><circle cx="64" cy="22" r="10" fill="#fff3c0" opacity=".6" /><circle cx="64" cy="22" r="6" fill="#ffe07f" /><path d={cloud} transform="translate(28 20)" fill="#fff" /><path d={cloud} transform="translate(48 29) scale(.6)" fill="#fff" opacity=".85" />
        <path d="M8 44L24 30 34 39 46 27 62 43 72 35 84 44V63H8Z" fill="#a4b6dc" /><path d="M24 30 34 39 29 38 25 41 20 37ZM46 27 56 37 49 35 44 39 40 34Z" fill="#f4f7ff" /><path d="M8 45H84V54H8Z" fill="url(#w)" /><path d="M14 48h9M31 50h13M56 47.500h11M70 51h8" stroke="#dff4fb" strokeWidth="1" strokeLinecap="round" /><path d="M8 53C24 48 40 56 56 53S76 50 84 53V63H8Z" fill="#9bcf8f" /><path d="M8 58C28 54 52 61 84 57V63H8Z" fill="#6fae74" />
        {[14, 19, 74, 79].map((x, i) => <path key={x} d={`M${x} ${55 + (i % 2)}L${x - 4} 55H${x + 4}L${x} ${39 + (i % 2) * 4}Z`} fill={i % 2 ? "#4d8d62" : "#3f7a57"} stroke="#2c5b42" strokeWidth=".7" />)}
        <path d="M42 58Q40 52 42.500 49.500Q45.500 52 45 58ZM47.500 58Q46.500 53 49.500 51Q52 53.500 51 58Z" fill="#7d4a63" /><circle cx="43.200" cy="48" r="2.200" fill="#5a2f2c" /><circle cx="49.300" cy="49.600" r="2" fill="#e8a65a" /><path d="M8 8H50L20 63H8Z" fill="#fff" opacity=".14" /></g>
      <rect x="8" y="8" width="76" height="55" fill="none" stroke="#7d6a58" strokeOpacity=".5" strokeWidth=".8" /><path d="M46 77C41 73.500 38.500 71.300 39.500 69 40.500 66.800 44 67 46 69.500 48 67 51.500 66.800 52.500 69 53.500 71.300 51 73.500 46 77Z" fill="none" stroke="#c8284a" strokeWidth="1.300" strokeLinejoin="round" />
    </>
  );
}
/** A yellow note, 78 by 78: its lower corner comes away from the wall. Two hearts and a line somebody wrote. */
export function MemoArt() {
  return (
    <>
      <defs><Fall id="m" x1={0.2} x2={0.8} stops={[[0, "#fff5c8"], [0.6, "#ffe695"], [1, "#f6cc62"]]} /><Fall id="f" x1={0} x2={1} stops={[[0, "#fff9dc"], [0.5, "#f6d57d"], [1, "#d9a53d"]]} /></defs>
      <path d="M4 4H76V56Q74 72 58 77H4Z" transform="translate(1.500 3)" fill="#4a240c" opacity=".3" /><path d="M3 3H75V56Q66 61 58 75H3Z" fill="url(#m)" stroke="#b98a2c" strokeWidth=".9" strokeLinejoin="round" /><path d="M3 3H75V13H3Z" fill="#e8b94a" opacity=".22" /><path d="M58 75Q57 64 62 60 67 58 75 56Q72 69 58 75Z" fill="url(#f)" stroke="#b98a2c" strokeWidth=".9" strokeLinejoin="round" />
      <path d="M13 24q3-3 5 0t5 0 5 0 5 0 5-1 6 1 5 0 5 0M13 36q3-3 5 0t5 0 6-1 5 1 5 0 5 0M13 48q3-3 5 0t5 0 5 0" fill="none" stroke="#6f7fc4" strokeWidth="1.700" strokeLinecap="round" /><path d="M42 55C37 51.500 35 49.500 36 47.300 37 45.300 40.200 45.500 42 48 43.800 45.500 47 45.300 48 47.300 49 49.500 47 51.500 42 55Z" fill="#ea6a80" stroke="#b4324d" strokeWidth=".9" />
    </>
  );
}
/** The pencil on the ledge, 120 by 18. */
export function PencilArt() {
  return (
    <>
      <defs><Metal id="g" m={GOLD} x1={0} x2={0} /><Fall id="b" x1={0.5} x2={0.5} stops={[[0, "#ffe49a"], [0.3, "#f9c550"], [0.62, "#eba932"], [1, "#b9741a"]]} /><Fall id="r" x1={0.5} x2={0.5} stops={[[0, "#ffc4cc"], [1, "#d96c80"]]} /></defs>
      <ellipse cx="62" cy="16" rx="56" ry="1.700" fill="#3c1c08" opacity=".32" /><path d="M16 2.500 2 9 16 15.500Z" fill="#f6dcb2" stroke="#6b4a20" strokeWidth="1.100" strokeLinejoin="round" /><path d="M14 5 7 8M15 11 8 10.200" stroke="#c99a62" strokeWidth=".8" /><path d="M7 6.700 2 9 7 11.300Q7.800 9 7 6.700Z" fill="#4a3a46" />
      <path d="M16 2.500Q13.500 4.700 16 6.900 13.500 9 16 11.200 13.500 13.300 16 15.500H98V2.500Z" fill="url(#b)" stroke="#7d520e" strokeWidth="1.100" strokeLinejoin="round" /><path d="M16.500 6.900H98M16.500 11.200H98" stroke="#7d520e" strokeOpacity=".4" strokeWidth=".8" /><path d="M17 4.500H96" stroke="#fff6d2" strokeWidth="1.100" /><path d="M62 9h3m1.500 0h9m1.500 0h3" stroke="#7d520e" strokeWidth="1.500" opacity=".7" />
      <path d="M96 2.200H106V15.800H96Z" fill="url(#g)" stroke="#7d520e" strokeWidth="1" /><path d="M98.500 2.500V15.500M101 2.500V15.500M103.500 2.500V15.500" stroke="#8d5310" strokeOpacity=".6" strokeWidth=".8" /><path d="M106 2.800H113Q117.500 3.500 117.500 9T113 15.200H106Z" fill="url(#r)" stroke="#9c4459" strokeWidth="1.100" strokeLinejoin="round" /><path d="M108 5H113" stroke="#fff" strokeOpacity=".8" strokeWidth="1.300" strokeLinecap="round" />
    </>
  );
}
/** The number on the thread, 40 by 40 behind it: a paper disc with a stitched edge, or one of brass once its question is done. */
export function DiscArt({ done }) {
  const c = done ? ["#fffbe0", "#ffe08a", "#eab03e", "#8a5a10"] : ["#ffffff", "#fffaf0", "#ecd9b8", "#97774a"];
  return <><defs><Round id="d" cx={0.34} cy={0.26} r={0.86} stops={[[0, c[0]], [0.5, c[1]], [1, c[2]]]} /></defs><circle cx="21.200" cy="23" r="15.500" fill="#3c1c08" opacity=".3" /><circle cx="20" cy="20" r="15" fill="url(#d)" stroke={c[3]} strokeWidth="1.300" /><circle cx="20" cy="20" r="12.200" fill="none" stroke={done ? c[3] : "#c8284a"} strokeOpacity={done ? 0.5 : 0.55} strokeWidth=".9" strokeDasharray={done ? undefined : "2.200 1.900"} /><path d="M8.800 16A12.500 12.500 0 0 1 17 7.600" fill="none" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" /></>;
}
export const night = () => document.documentElement.dataset.scheme === "dark";
