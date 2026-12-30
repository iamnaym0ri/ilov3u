// Checked linen for the tables two people play on, woven thread by thread, and its hem. Art for _solo/paint.jsx: plain functions of props.
import { usePicture } from "../../../games/_solo/paint.jsx";
import { dice, n } from "../../../games/_solo/charms.jsx";

const OF = {
  blue: { day: ["#dbe6fa", "#a9c1ee", "#ffffff", "#7d9bd6", "#55689c"], night: ["#2d3a5a", "#445684", "#6c7fb2", "#1c2740", "#141b2e"] },
  straw: { day: ["#fdf4e1", "#f3d79c", "#ffffff", "#d9b06a", "#a07a3c"], night: ["#372b25", "#58442f", "#7a6146", "#241a15", "#1a110d"] },
};
/** A piece of it, 88 by 88 (two checks each way): laid beside itself it has no seam. `quiet`: under much writing. */
export function ClothArt({ kind = "blue", dark, quiet = 1 }) {
  const [ground, check, lit, deep] = OF[kind][dark ? "night" : "day"], r = dice(kind === "blue" ? 41 : 67), k = quiet;
  const bands = [0, 44], threads = [];
  for (let i = 0; i < 44; i++) {
    const at = i * 2 + 1, on = Math.floor(at / 22) % 2 === 0, o = 0.1 + r() * 0.16, w = 0.5 + r() * 0.4, up = r() < 0.5;
    threads.push(<path key={`v${i}`} d={`M${at} 0V88`} stroke={up ? lit : deep} strokeOpacity={n((on ? o : o * 0.6) * k)} strokeWidth={n(w)} />, <path key={`h${i}`} d={`M0 ${at}H88`} stroke={up ? deep : lit} strokeOpacity={n((on ? o : o * 0.6) * k)} strokeWidth={n(w)} strokeDasharray="1 1" strokeDashoffset={i % 2} />);
  }
  return (
    <>
      <path d="M0 0H88V88H0Z" fill={ground} />
      {bands.map((x) => <path key={`v${x}`} d={`M${x} 0H${x + 22}V88H${x}Z`} fill={check} opacity={0.5 * k} />)}
      {bands.map((y) => <path key={`h${y}`} d={`M0 ${y}H88V${y + 22}H0Z`} fill={check} opacity={0.5 * k} />)}
      {threads}
      {/* where both cross it's twill: short slanting threads */}
      {bands.flatMap((x) => bands.map((y) => <path key={`${x}${y}`} d={Array.from({ length: 10 }, (_, i) => `M${x + 1 + i * 2.1} ${y + 1.5}v19`).join("")} stroke={deep} strokeOpacity={0.22 * k} strokeWidth=".8" strokeDasharray="1.6 1.6" />))}
      {bands.flatMap((a) => [a, a + 22].map((x) => <g key={x} stroke={lit} strokeOpacity={0.4 * k} strokeWidth=".6"><path d={`M${x + 0.4} 0V88`} /><path d={`M0 ${x + 0.4}H88`} /></g>))}
    </>
  );
}
/** Its hem along the far side of the table, 44 by 14: turned over, stitched, with small loops of lace that stand up. */
export function HemArt({ kind = "blue", dark }) {
  const [ground, check, , deep, line] = OF[kind][dark ? "night" : "day"], white = dark ? "#8f9dc6" : "#ffffff";
  return (
    <>
      {[0, 11, 22, 33].map((x) => <g key={x}><path d={`M${x + 0.5} 7C${x - 0.5} -1 ${x + 11.5} -1 ${x + 10.5} 7Z`} fill={white} stroke={line} strokeOpacity=".7" strokeWidth=".9" /><circle cx={x + 5.5} cy="4.300" r="1.100" fill={deep} opacity=".55" /></g>)}
      <path d="M0 6.500H44V14H0Z" fill={ground} /><path d="M0 6.500H44" stroke={line} strokeWidth="1.400" /><path d="M0 8.300H44" stroke={white} strokeWidth="1.600" opacity={dark ? 0.4 : 0.95} />
      <path d="M0 11H44" stroke={deep} strokeWidth="1" strokeDasharray="2.400 1.600" strokeDashoffset="1" /><path d="M0 13.400H44" stroke={check} strokeWidth="1.200" />
    </>
  );
}
const night = () => document.documentElement.dataset.scheme === "dark";
/** Both as backgrounds: `--bo-cloth` (88 px) and `--bo-hem` (44 by 14 px). */
export function useCloth(kind, quiet = 1) {
  const dark = night();
  const cloth = usePicture(`duo:cloth:${kind}:${quiet}:${dark}`, <ClothArt kind={kind} dark={dark} quiet={quiet} />, [0, 0, 88, 88], 88, { soon: true });
  const hem = usePicture(`duo:hem:${kind}:${dark}`, <HemArt kind={kind} dark={dark} />, [0, 0, 44, 14], 44, { soon: true });
  return { ...(cloth && { "--bo-cloth": `url("${cloth}")` }), ...(hem && { "--bo-hem": `url("${hem}")` }) };
}
