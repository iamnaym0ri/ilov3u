import { Teacup } from "../../../games/luck/cups/Cups.jsx";
import { TrayArt } from "../../../games/luck/cups/porcelain.jsx";
import { Painted } from "../../../games/_solo/paint.jsx";
import { BowArt, DomeArt } from "./wraps.jsx";

const FREE = { width: null, height: null }; // (gift.css says how large)

// Three teacups on a tray under a silver dome (wraps.jsx). Opening lifts the dome off and away; the cups give a little clink.
export default function TeaGift({ open }) {
  const dark = document.documentElement.dataset.scheme === "dark";
  return (
    <span className="tea" data-open={open || undefined}>
      <Painted now id={`gift:tray:${dark}`} box={[-20, 0, 440, 130]} width={340} className="tea__tray" style={FREE}><TrayArt dark={dark} /></Painted>
      {[0, 1, 2].map((i) => (
        <span key={i} className="tea__cup" style={{ "--i": i }}><span><Teacup /></span></span>
      ))}
      <span className="tea__dome">
        <Painted now id="gift:dome" box={[10, 60, 320, 304]} width={320} className="tea__silver" style={FREE}><DomeArt /></Painted>
        <Painted now id="gift:bow" box={[0, 0, 130, 112]} width={110} className="tea__bow" style={FREE}><BowArt /></Painted>
      </span>
    </span>
  );
}
