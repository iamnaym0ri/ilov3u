// A little greenhouse under the shelf the two of them sit on: panes with a garden outside, jasmine up both sides, and a hanging basket
// in the middle for as long as there's room for it (the words of the game come to hang there). Drawn in glass-art.jsx.
import { Painted, Still } from "../../../games/_solo/paint.jsx";
import { BasketArt, GlassArt, JasmineArt, night } from "./glass-art.jsx";
import "./place.css";

const FREE = { width: null, height: null }; // (place.css says how large)
const Climber = ({ side, dark }) => (
  <Still id={`middle:jasmine:${dark}`} box={[0, 0, 84, 440]} width={98} className={`bo-glass__climber bo-glass__climber--${side}`} style={FREE}><JasmineArt dark={dark} /></Still>
);

export default function Greenhouse({ duo, state }) {
  const full = state !== "play" || (duo.view?.chain?.length ?? 0) > 2, dark = night();
  return (
    <div className="bo-glass">
      <Still id={`middle:glass:${dark}`} box={[0, -64, 414, 960]} width={414} className="bo-glass__house" style={FREE}><GlassArt dark={dark} /></Still>
      <Climber side="left" dark={dark} />
      <Climber side="right" dark={dark} />
      <span className="bo-glass__basket" data-gone={full || undefined}>
        <Painted now id={`middle:basket:${dark}`} box={[-6, 0, 142, 160]} width={124} style={FREE}><BasketArt dark={dark} /></Painted>
      </span>
    </div>
  );
}
