import { Painted, Still, usePicture } from "../../../games/_solo/paint.jsx";
import { LeafArt, PathArt, PorchArt, StepsArt } from "./door.jsx";

const ALL = [0, 0, 390, 460], FREE = { width: null, height: null }; // (gift.css says how large)
const night = () => document.documentElement.dataset.scheme === "dark";
/** The paved way before it, as a background: `--mk-path`, 156 by 104. */
export function usePath() {
  const dark = night();
  const url = usePicture(`gift:path:${dark}`, <PathArt dark={dark} />, [0, 0, 156, 104], 156);
  return url ? { "--mk-path": `url("${url}")` } : undefined;
}

// Their front door, seen from the street (drawn in door.jsx): what you sent waits on the mat until they open it. The name plate says
// whose door it is; the lamp is lit; two pairs of boots stand by the wall. When they've opened your gift the door swings in and the
// light falls out. A rose climbs round the frame; `knock`: two knocks.
export default function Doorstep({ name, open = false, knock = false }) {
  const dark = night();
  return (
    <div className="step" data-open={open || undefined} data-knock={knock || undefined} aria-hidden="true">
      <Still id={`gift:steps:${dark}`} box={ALL} width={390} className="step__part" style={FREE}><StepsArt dark={dark} /></Still>
      <span className="step__leaf">
        <Painted now id={`gift:door:${dark}`} box={[0, 0, 164, 322]} width={164} className="step__part" style={FREE}><LeafArt dark={dark} /></Painted>
        <span className="step__name">{name}</span>
      </span>
      <Still id={`gift:porch:${dark}`} box={ALL} width={390} className="step__part" style={FREE}><PorchArt dark={dark} /></Still>
      <svg className="step__front" viewBox="0 0 390 460">
        <path className="step-lamp__flame" d="M331 213c-5.500-3-5.500-8.500 0-16 5.500 7.500 5.500 13 0 16Z" />
        <path className="step-lamp__flame step-lamp__flame--in" d="M331 212c-2.800-1.600-2.800-4.800 0-8.600 2.800 3.800 2.800 7 0 8.600Z" />
        <g className="step-knock">
          <path d="M210 168c5 4 5 12 0 16M219 162c9 8 9 20 0 28" />
        </g>
      </svg>
    </div>
  );
}
