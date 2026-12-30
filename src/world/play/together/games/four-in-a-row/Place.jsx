import { Painted, Still, usePicture } from "../../../games/_solo/paint.jsx";
import { night, useCounter } from "../_tables/parts.jsx";
import { ClothArt, FlagsArt, StandArt, TentsArt, WheelArt } from "./fair.jsx";
import "./four.css";

// Where they play: at a stall of the summer fair. Flags hang from the beam, a big wheel turns behind it; the board stands on the
// stall's counter, and what's said is on its front. (fair.jsx draws it all.)
const FREE = { width: null, height: null };

export default function Place({ state }) {
  const dark = night(), counter = useCounter();
  const cloth = usePicture(`four:cloth:${dark}`, <ClothArt dark={dark} />, [0, 0, 92, 130], 92, { soon: true });
  return (
    <div className="four-fair" data-open={state === "play" || state === "done" || undefined} style={{ ...counter, ...(cloth ? { "--four-cloth": `url("${cloth}")` } : null) }}>
      <span className="four-fair__wheel">
        <Still id={`four:stand:${dark}`} box={[0, 0, 200, 190]} width={200} style={FREE}><StandArt dark={dark} /></Still>
        <Painted id={`four:wheel:${dark}`} box={[-130, -130, 260, 260]} width={270} style={FREE}><WheelArt dark={dark} /></Painted>
      </span>
      <Still id={`four:tents:${dark}`} box={[0, -10, 414, 310]} width={414} className="four-fair__tents" style={FREE}><TentsArt dark={dark} /></Still>
      <i className="four-fair__lawn" />
      <Still id={`four:flags:${dark}`} box={[0, 0, 414, 70]} width={414} className="four-fair__flags" style={FREE}><FlagsArt dark={dark} /></Still>
      <i className="four-fair__counter" />
    </div>
  );
}
