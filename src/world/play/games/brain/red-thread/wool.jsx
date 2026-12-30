// A ball of wool as it's wound: bundles of strands over each other, each strand with its twist. It turns as the thread runs off, so
// its light and shade lie over it and stay where they are (see Ball in Game.jsx). Art for paint.jsx.
import { n } from "../../_solo/charms.jsx";

/** 40 by 40, the ball itself is 17.5 round the middle. */
export function WoolArt({ colour, ink, ply }) {
  // One bundle: strands side by side round the ball, as far from its middle as `off` says, bent by `bend`.
  const Bundle = ({ turn, from, to, bend }) => {
    const strands = [];
    for (let off = from; off <= to; off += 2.3) {
      const half = Math.sqrt(Math.max(0, 17.5 * 17.5 - off * off)) + 1;
      strands.push(`M${n(-half)} ${n(off - bend * 0.25)}Q0 ${n(off + bend)} ${n(half)} ${n(off - bend * 0.25)}`);
    }
    const d = strands.join("");
    return (
      <g transform={`rotate(${turn})`}>
        <path d={d} stroke={ink} strokeWidth="3.1" /><path d={d} stroke={colour} strokeWidth="2" /><path d={d} stroke={ply} strokeWidth=".75" strokeDasharray="1.5 1.4" transform="translate(0 -.45)" /><path d={d} stroke={ink} strokeWidth=".6" strokeOpacity=".5" strokeDasharray="1 1.9" transform="translate(0 .5)" />
      </g>
    );
  };
  return (
    <>
      <defs><clipPath id="b"><circle cx="20" cy="20" r="17.5" /></clipPath></defs>
      <circle cx="20" cy="20" r="17.5" fill={ink} />
      <g clipPath="url(#b)"><g transform="translate(20 20)" fill="none" strokeLinecap="round"><Bundle turn={64} from={-17} to={17} bend={3} /><Bundle turn={-38} from={-15} to={1} bend={-6} /><Bundle turn={14} from={-1} to={12} bend={6} /><Bundle turn={-74} from={5} to={15} bend={5} /></g></g>
      <circle cx="20" cy="20" r="17.5" fill="none" stroke={ink} strokeWidth="1.5" />
    </>
  );
}
