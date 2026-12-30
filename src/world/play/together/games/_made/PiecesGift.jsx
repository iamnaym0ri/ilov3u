import { Painted } from "../../../games/_solo/paint.jsx";
import { Pieces } from "../../../games/pastime/slide-us/Pieces.jsx";
import { BowArt, BoxLidArt, RibbonsArt, TrayBoxArt } from "./wraps.jsx";

const ALL = [0, 0, 340, 400], FREE = { width: null, height: null }; // (gift.css says how large)

// A flat puzzle box seen from above, tied with satin (wraps.jsx). Opening: the ribbon slips off, the lid lifts away and the pieces
// lie in the tray. (`pcb-tray`, `pcb-lid--side`: where the two lie; us-in-pieces takes its board and its lid from there.)
export default function PiecesGift({ src, n = 4, tiles, whole, open }) {
  const dark = document.documentElement.dataset.scheme === "dark";
  return (
    <span className="pcb" data-open={open || undefined}>
      <Painted now id={`gift:box:${dark}`} box={ALL} width={340} className="pcb__layer" style={FREE}><TrayBoxArt dark={dark} /></Painted>
      <span className="pcb-tray" />
      <span className="pcb__in">{src && tiles && <Pieces src={src} n={n} tiles={tiles} whole={whole} />}</span>
      <span className="pcb__lid">
        <span className="pcb-lid--side" />
        <Painted now id={`gift:lid:${dark}`} box={ALL} width={340} className="pcb__layer" style={FREE}><BoxLidArt dark={dark} /></Painted>
        <span className="pcb__thread">
          <Painted now id="gift:ribbons" box={ALL} width={340} className="pcb__layer" style={FREE}><RibbonsArt /></Painted>
          <Painted now id="gift:bow" box={[0, 0, 130, 112]} width={110} className="pcb__bow" style={FREE}><BowArt /></Painted>
        </span>
      </span>
    </span>
  );
}
