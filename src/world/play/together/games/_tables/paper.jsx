// Paper for labels, slips and tiles in the games for two: only its fibres and flecks, see-through, so it lies on any colour of paper.
import { usePicture } from "../../../games/_solo/paint.jsx";
import { dice, n } from "../../../games/_solo/charms.jsx";

/** A piece of it, 140 by 140; laid beside itself it has no seam. */
export function FibreArt() {
  const r = dice(311), out = [];
  for (let i = 0; i < 74; i++) {
    const x = r() * 140, y = r() * 140, a = (r() - 0.5) * 9, b = (r() - 0.5) * 6, light = r() < 0.45, long = 0.6 + r();
    const d = `q${n(a * 0.4)} ${n(b * 1.4)} ${n(a * long)} ${n(b * long)}`;
    out.push(<path key={i} d={[[0, 0], [140, 0], [-140, 0], [0, 140], [0, -140]].filter(([p, q]) => x + p > -12 && x + p < 152 && y + q > -12 && y + q < 152).map(([p, q]) => `M${n(x + p)} ${n(y + q)}${d}`).join("")} stroke={light ? "#ffffff" : "#8a6236"} strokeOpacity={light ? 0.75 : 0.2} strokeWidth={light ? 1.1 : 0.7} strokeLinecap="round" />);
  }
  return <g fill="none">{out}{Array.from({ length: 26 }, (_, i) => <circle key={`c${i}`} cx={n(3 + r() * 134)} cy={n(3 + r() * 134)} r={n(0.3 + r() * 0.6)} fill="#7b5228" fillOpacity={n(0.12 + r() * 0.2)} />)}</g>;
}
/** `--bo-fibre`, 140 px square. */
export function useFibre() {
  const url = usePicture("duo:fibre", <FibreArt />, [0, 0, 140, 140], 140, { soon: true });
  return url ? { "--bo-fibre": `url("${url}")` } : null;
}
