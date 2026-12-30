import { Painted } from "../../../games/_solo/paint.jsx";
import { CanArt, PotsArt, night, useTerrace } from "./garden-art.jsx";
import "./garden.css";

const FREE = { width: null, height: null }; // (garden.css says how large)

// Where the garden is: a box of earth on a small terrace, seen from above. A path of wide slabs runs down the middle
// (nothing crosses the words that stand on it); at the sides smaller stones, moss and grass between them, a can and a pair of pots.
/** The can and the pots stand there while it's your round; otherwise the row at the foot needs the room, and they're moved aside. */
export default function Place({ duo, state }) {
  const dark = night();
  return (
    <div className="garden-yard" style={useTerrace()} data-tools={(state === "play" && duo?.myTurn) || undefined}>
      <span className="garden-yard__can"><Painted id={`garden:can:${dark}`} box={[0, 0, 96, 132]} width={80} style={FREE}><CanArt dark={dark} /></Painted></span>
      <span className="garden-yard__pots"><Painted id={`garden:pots:${dark}`} box={[0, 0, 120, 80]} width={104} style={FREE}><PotsArt dark={dark} /></Painted></span>
    </div>
  );
}
