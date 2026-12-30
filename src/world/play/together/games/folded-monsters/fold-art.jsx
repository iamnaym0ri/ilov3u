// Folded monsters: the table's paper with what the two of them scribbled on it in wax, the seal that keeps the folded paper shut, the
// cord of a name tag, the die. Art for _solo/paint.jsx: plain functions of their props.
import { mix } from "../../../games/artsy/bouquet/colour.js";
import { Fall, HEART, Round, dice, n } from "../../../games/_solo/charms.jsx";

/** A line of wax: it skips where the paper has a hollow, and one goes over it twice. */
function Wax({ d, c, w = 4.5, paper, dark, seed = 1 }) {
  const r = dice(seed * 37), gaps = Array.from({ length: 8 }, () => `${n(0.4 + r() * 1.500)} ${n(1.800 + r() * 5)}`).join(" "), more = Array.from({ length: 6 }, () => `${n(5 + r() * 16)} ${n(0.5 + r() * 3)}`).join(" ");
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={c} strokeWidth={w} opacity={dark ? 0.62 : 0.7} /><path d={d} transform="translate(.7 -.6)" stroke={mix(c, dark ? "#ffffff" : "#6b2a30", 0.16)} strokeWidth={w * 0.62} strokeDasharray={more} opacity={dark ? 0.5 : 0.55} />
      <path d={d} transform="translate(-.9 .5)" stroke={paper} strokeWidth={w * 0.4} strokeDasharray={gaps} strokeLinecap="butt" opacity=".85" /><path d={d} transform="translate(1.200 .9)" stroke={paper} strokeWidth={w * 0.3} strokeDasharray={gaps.split(" ").reverse().join(" ")} strokeLinecap="butt" opacity=".7" />
    </g>
  );
}
const SUN = "M20 196a24 24 0 1 0 48 0 24 24 0 1 0-49 3M44 160v-14M76 176l12-9M84 202l15 2M72 226l10 11M44 236v15";
const DRAWN = [
  ["yellow", SUN], ["yellow", "M340 836l8 17 19 2-14 13 4 19-17-10-17 10 4-19-14-13 19-2 8-18"],
  ["blue", "M352 486c4-13 20-14 26-4 13-5 23 8 18 18 7 11-6 22-17 16-9 9-25 5-27-7-13 0-14-18 0-23Z"], ["blue", "M6 738c10-12 20 12 30 0s20 12 30 0"],
  ["green", "M392 812c-6-26-6-50 2-78M392 782c-16-2-24-12-24-26 16 0 24 12 24 26ZM396 760c12-4 18-14 16-26"], ["green", "M12 868c10-22 24-22 26 0M38 868c4-26 22-26 24 0M2 870h74"],
  ["red", "M36 330c-16-10-26-22-20-34 5-9 16-8 20 2 4-10 16-11 20-2 6 12-4 24-20 34Z"],
  ["brown", "M12 530c-4-22 10-36 28-36s32 14 28 36c-2 18-14 24-28 24s-26-6-28-24ZM18 504 10 484l18 10M62 504l8-20-18 10M30 522v5M50 522v5M34 538c4 5 8 5 12 0"],
  ["brown", "M348 408h48M348 426h48M364 392v50M380 392v50M351 412l9 10M360 412l-9 10M384 430l9 10M393 430l-9 10"],
];
/** Colouring in, to and fro over a round of paper. */
const filled = (x, y, rx, ry, step, seed) => { const r = dice(seed); let d = ""; for (let at = -ry, i = 0; at <= ry; at += step, i++) { const half = rx * Math.sqrt(Math.max(0, 1 - (at / ry) ** 2)) * (0.9 + r() * 0.16), s = i % 2 ? 1 : -1; d += `${i ? "L" : "M"}${n(x + s * half)} ${n(y + at + 2)}L${n(x - s * half)} ${n(y + at - 1.500)}`; } return d; };
/** The table from above, 414 by 896, under its sheet of paper. */
export function SheetArt({ dark }) {
  const c = dark
    ? { top: "#46332f", base: "#3b2a2a", low: "#2e2022", fibre: "#c79c82", light: "#ffcf9a", crease: ["#1c1114", "#6a4d45"], wax: { yellow: "#b98a35", blue: "#5480a8", green: "#5b8a69", red: "#ab5b63", brown: "#946a4e" } }
    : { top: "#ffe3cb", base: "#fbd6b8", low: "#f3c3a0", fibre: "#b87a50", light: "#ffffff", crease: ["#d99f78", "#fff1e2"], wax: { yellow: "#f0b02c", blue: "#6aa8df", green: "#74b985", red: "#e8747d", brown: "#c08659" } };
  const r = dice(1201), Crayon = ({ x, y, t, of }) => { const [a, b, d] = of; return <g transform={`translate(${x} ${y}) rotate(${t})`}><path d="M-6-22 -5 28H7L6-22Z" transform="translate(5 5)" fill={dark ? "#0c0506" : "#8a4a28"} opacity=".28" /><path d="M-6-20 -2.500-34Q0-37 2.500-34L6-20Z" fill={b} stroke={d} strokeWidth="1.100" strokeLinejoin="round" /><path d="M-6.500-20H6.500V30Q0 32 -6.500 30Z" fill={a} stroke={d} strokeWidth="1.100" strokeLinejoin="round" /><path d="M-6.500-14H6.500M-6.500-3Q-3.500-6 0-3T6.500-3M-6.500 0Q-3.500-3 0 0T6.500 0" fill="none" stroke={d} strokeWidth="1.100" /><path d="M2-20H6V30.500Q4 31 2 31Z" fill={d} opacity=".24" /><path d="M-4.500-18V29M-2-21L-.8-32" stroke="#fff" strokeOpacity=".7" strokeWidth="1.300" strokeLinecap="round" /></g>; };
  return (
    <>
      <defs><Fall id="s" x1={0.1} x2={0.9} stops={[[0, c.top], [0.5, c.base], [1, c.low]]} /><Fall id="l" x1={0.2} x2={0.7} stops={[[0, c.light, dark ? 0.1 : 0.5], [1, c.light, dark ? 0.02 : 0.12]]} /><Fall id="v" x1={0} x2={1} y2={0} stops={[[0, c.crease[0], 0], [0.48, c.crease[0], 0.3], [0.5, c.crease[1], 0.75], [0.56, c.crease[1], 0.18], [1, c.crease[1], 0]]} /><Fall id="h" x1={0.5} x2={0.5} stops={[[0, c.crease[0], 0], [0.48, c.crease[0], 0.3], [0.5, c.crease[1], 0.75], [0.56, c.crease[1], 0.18], [1, c.crease[1], 0]]} /></defs>
      <rect width="414" height="896" fill="url(#s)" />
      <path d="M-20 160 150 55V205L-20 312ZM162 47 318-50H414V-14L162 196ZM-20 330 150 222V372L-20 482ZM162 213 434 38V190L162 364Z" fill="url(#l)" /><path d="M-20 590 210 440V560L-20 712ZM224 431 434 296V414L224 551Z" fill="url(#l)" opacity=".7" />
      {Array.from({ length: 230 }, (_, i) => { const x = r() * 414, y = r() * 896; return <path key={i} d={`M${n(x)} ${n(y)}q${n((r() - 0.5) * 8)} ${n((r() - 0.5) * 6)} ${n((r() - 0.5) * 13)} ${n((r() - 0.5) * 9)}`} fill="none" stroke={i % 2 ? c.fibre : c.light} strokeOpacity={i % 2 ? 0.24 : dark ? 0.1 : 0.6} strokeWidth={n(0.6 + r() * 0.5)} strokeLinecap="round" />; })}
      <rect x="186" y="0" width="42" height="575" fill="url(#v)" opacity=".6" /><rect x="0" y="554" width="414" height="42" fill="url(#h)" opacity=".7" />
      <Wax d={filled(44, 198, 19, 18, 6, 3)} c={c.wax.yellow} w={4} paper={c.base} dark={dark} seed={21} /><Wax d={filled(36, 306, 13, 13, 5.500, 4)} c={c.wax.red} w={3.400} paper={c.base} dark={dark} seed={22} /><Wax d={filled(373, 497, 18, 13, 6, 5)} c={c.wax.blue} w={3.600} paper={c.base} dark={dark} seed={23} />
      {DRAWN.map(([of, d], i) => <Wax key={i} d={d} c={c.wax[of]} paper={c.base} dark={dark} seed={i + 1} />)}
      <Crayon x={96} y={836} t={62} of={dark ? ["#8f5662", "#7c2f42", "#2a0f18"] : ["#ffb3bb", "#e0566c", "#8a2a40"]} />
      {[[62, 846], [66, 852], [58, 851]].map(([x, y]) => <path key={x} d={`M${x} ${y}q2-1.500 3.500 0`} stroke={c.wax.red} strokeWidth="1.500" fill="none" strokeLinecap="round" />)}
    </>
  );
}
/** The seal on the folded paper, 48 by 46: a heart of wax with a smaller one pressed into it. */
export function SealArt() {
  return (
    <>
      <defs><Round id="w" cx={0.32} cy={0.22} r={0.95} stops={[[0, "#ff9ba7"], [0.4, "#e5485f"], [1, "#ad1f3b"]]} /></defs>
      <path d="M24 43C6 31 2 21 5 13.500 8.500 4 20 4 24 12 28 4 39.500 4 43 13.500 46 21 42 31 24 43Z" transform="translate(1.200 2)" fill="#5a2a10" opacity=".34" /><path d="M24 43C15 38 13 34 8 30 1 24 2 18 4.500 13.500 8 4.500 19 3 24 11.500 29 3 40 4.500 43.500 13.500 46 19 46 25 39.500 31 34 35 33 38 24 43Z" fill="url(#w)" stroke="#8d1f38" strokeWidth="1.700" strokeLinejoin="round" />
      <path d="M24 35.500C13 28 10.500 21.500 12 16.500 14 11 21 11 24 17 27 11 34 11 36 16.500 37.500 21.500 35 28 24 35.500Z" fill="#c52f4a" stroke="#96213c" strokeWidth="1.300" /><path d="M24 34C14.500 27.500 12.500 22 13.500 17.500" fill="none" stroke="#7d1730" strokeOpacity=".5" strokeWidth="1.500" /><path d="M35 17C36.200 21.500 34 27 25 33.500" fill="none" stroke="#ff9fab" strokeOpacity=".9" strokeWidth="1.300" strokeLinecap="round" />
      <path d="M8 17C8.500 11.500 12 8.500 16.500 8.700M29 9.500C32 7 36 7.500 38 10" fill="none" stroke="#fff" strokeOpacity=".85" strokeWidth="2" strokeLinecap="round" />
    </>
  );
}
/** The cord of a tag, 20 by 24: two strands of red thread through its hole. */
export const CordArt = () => <g fill="none" strokeLinecap="round">{["M10 24C4 16 4 8 9 0", "M10 24C16 16 16 8 12 0"].map((d) => <g key={d}><path d={d} stroke="#7d1730" strokeWidth="3.200" /><path d={d} stroke="#d93a56" strokeWidth="2.100" /><path d={d} stroke="#ffa0ad" strokeWidth="1" strokeDasharray="1.600 2" /></g>)}</g>;
/** The die, 24 by 24, a number up. */
const PIPS = { 1: [[12, 12]], 2: [[8, 8], [16, 16]], 3: [[7.500, 7.500], [12, 12], [16.500, 16.500]], 4: [[8, 8], [16, 8], [8, 16], [16, 16]], 5: [[7.500, 7.500], [16.500, 7.500], [12, 12], [7.500, 16.500], [16.500, 16.500]], 6: [[8, 7], [16, 7], [8, 12], [16, 12], [8, 17], [16, 17]] };
export function DieArt({ of = 5 }) {
  return (
    <>
      <defs><Fall id="d" x1={0.1} x2={0.9} stops={[[0, "#ffffff"], [0.55, "#fff6ea"], [1, "#efcfb9"]]} /></defs>
      <rect x="1.800" y="1.800" width="20.400" height="20.400" rx="4.800" fill="url(#d)" stroke="#8d1f38" strokeWidth="1.300" /><path d="M4 9V6.500Q4 4 6.500 4H13" fill="none" stroke="#fff" strokeWidth="1.500" strokeLinecap="round" /><path d="M20.500 10V17Q20.500 20.500 17 20.500H9" fill="none" stroke="#d9a28e" strokeWidth="1.200" strokeLinecap="round" />
      {PIPS[of].map(([x, y]) => <g key={`${x}-${y}`}><circle cx={x} cy={y} r="1.950" fill="#a3203d" /><path d={`M${x - 1.300} ${y + 0.900}A1.600 1.600 0 0 0 ${x + 1.500} ${y + 0.500}`} fill="none" stroke="#ff9fab" strokeWidth=".7" /></g>)}
    </>
  );
}
/** The monster book's cover plate, 120 by 120 at the corners only (cut in nine by the CSS): gilt round red cloth. */
export function CoverArt({ dark }) {
  const c = dark ? ["#a8354c", "#8a2539", "#5d1324"] : ["#d64a61", "#bd3049", "#86192f"], corner = <g><path d="M3 3H33Q31 13 22 14.500Q14.500 16 14 22.500Q13 31 3 33Z" fill="url(#g)" stroke="#7d4a10" strokeWidth="1.100" strokeLinejoin="round" /><path d="M6 6H26M6 6V26" stroke="#fffbe2" strokeWidth="1.100" strokeLinecap="round" /><path d={HEART} transform="translate(4.500 4.500) scale(.13)" fill="#b4223f" stroke="#7d4a10" strokeWidth="4" /></g>;
  return (
    <>
      <defs><Fall id="g" x1={0} x2={1} stops={[[0, "#fff0b4"], [0.5, "#edb445"], [1, "#b87a1c"]]} /><Fall id="c" x1={0.1} x2={0.9} stops={[[0, c[0]], [1, c[1]]]} /></defs>
      <rect x="1" y="1" width="118" height="118" rx="9" fill="url(#c)" stroke={c[2]} strokeWidth="1.600" />{Array.from({ length: 39 }, (_, i) => <path key={i} d={`M2 ${n(3 + i * 3)}H118`} stroke={i % 2 ? "#fff" : c[2]} strokeOpacity={i % 2 ? 0.07 : 0.16} strokeWidth=".8" />)}{Array.from({ length: 39 }, (_, i) => <path key={i} d={`M${n(3 + i * 3)} 2V118`} stroke={c[2]} strokeOpacity=".12" strokeWidth=".8" />)}
      <rect x="4.500" y="4.500" width="111" height="111" rx="6" fill="none" stroke="#f0bd52" strokeOpacity=".65" strokeWidth="1" />{corner}<g transform="translate(120 0) scale(-1 1)">{corner}</g><g transform="translate(0 120) scale(1 -1)">{corner}</g><g transform="translate(120 120) scale(-1 -1)">{corner}</g>
    </>
  );
}
export const night = () => document.documentElement.dataset.scheme === "dark";
