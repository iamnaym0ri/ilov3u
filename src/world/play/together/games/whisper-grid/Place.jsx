import { PaintedIn, Still } from "../../../games/_solo/paint.jsx";
import { FieldArt, LavenderArt, night } from "./field-art.jsx";
import "./whisper.css";

// Where one whispers: a lavender field early in the morning, the sun just up behind the hills, dew everywhere.
const STEMS = [[16, 0, 0.92], [40, -5, 1], [66, 5, 0.8]];
const FREE = { width: null, height: null }; // (whisper.css says how large)

/** Three stems of lavender for a corner; they nod a little. */
function Lavender({ side, dark }) {
  return (
    <svg className="wg-dawn__stems" data-side={side} viewBox="0 0 84 190">
      {STEMS.map(([x, lean, tall], i) => (
        <g key={x} className="wg-dawn__stem" style={{ "--late": `${-i * 1.3}s` }}>
          <g transform={`translate(${x} 192) rotate(${lean}) scale(${tall})`}>
            <PaintedIn id={`whisper:stem:${i}:${dark}`} box={[0, 0, 48, 200]} x={-24} y={-192} scale={0.9}><LavenderArt dark={dark} seed={i + 1} /></PaintedIn>
          </g>
        </g>
      ))}
    </svg>
  );
}

/** (The stems bend aside when it's the other one's turn: the row at the foot needs the room.) */
export default function Place({ duo, state }) {
  const dark = night();
  return (
    <div className="wg-dawn" data-mine={(state === "play" && duo?.myTurn) || undefined}>
      <Still id={`whisper:field:${dark}`} box={[0, 0, 414, 896]} width={414} className="wg-dawn__land" style={FREE}><FieldArt dark={dark} /></Still>
      <Lavender side="left" dark={dark} />
      <Lavender side="right" dark={dark} />
    </div>
  );
}
