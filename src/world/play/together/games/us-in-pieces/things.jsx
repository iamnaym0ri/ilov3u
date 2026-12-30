// What lies on the kitchen table, all of it seen from above (drawn in table-art.jsx and _made/wraps.jsx).
import { Painted, PaintedIn, Still } from "../../../games/_solo/paint.jsx";
import { useCloth } from "../_tables/cloth.jsx";
import { BoxLidArt, TrayBoxArt } from "../_made/wraps.jsx";
import { CupTopArt, PhotoArt, ScissorsArt, ScrewArt } from "./table-art.jsx";

const FREE = { width: null, height: null }; // (pieces.css says how large)
const night = () => document.documentElement.dataset.scheme === "dark";

/** The cloth, through the whole screen: checked linen. */
export function Cloth() {
  return <span className="uip-cloth" style={useCloth("straw", 0.8)} aria-hidden="true" />;
}

const Half = ({ half }) => <PaintedIn id={`uip:scissors:${half}`} box={[0, 0, 132, 80]} scale={1.2}><ScissorsArt half={half} /></PaintedIn>;
/** The scissors, half under the print. `snip` counts: each time it grows they close twice. */
export const Scissors = ({ snip }) => (
  <svg className="uip-scissors" key={snip} data-snip={snip || undefined} viewBox="0 0 132 80" aria-hidden="true">
    <path className="uip-shade" d="M64 47 120 38 122 47 66 54ZM8 24c10-12 30-12 34 2l22 18-4 8-24-12c-14 8-34 2-28-16Zm0 40c10 12 30 12 34-2l22-14-4-6-24 8c-14-8-34-4-28 14Z" transform="translate(-4 -6)" />
    <g className="uip-scissors__two"><Half half="two" /></g>
    <g className="uip-scissors__one"><Half half="one" /></g>
    <PaintedIn id="uip:screw" box={[0, 0, 16, 16]} scale={1.2} x={55} y={32}><ScrewArt /></PaintedIn>
  </svg>
);

/** The box's own tray: the board (its inside is as wide as the pieces). */
export const Tray = ({ at, gone }) => {
  const dark = night();
  return <span className="uip-tray" ref={at} data-gone={gone || undefined}><Painted now id={`uip:tray:${dark}`} box={[35, 111, 270, 286]} width={400} style={FREE}><TrayBoxArt dark={dark} /></Painted></span>;
};
/** The box's lid, put down in the corner; the little print lies on it. */
export const Lid = ({ at }) => {
  const dark = night();
  return <span ref={at} className="uip-lid" aria-hidden="true"><Painted now id={`uip:lid:${dark}`} box={[27, 101, 286, 299]} width={144} style={FREE}><BoxLidArt dark={dark} /></Painted></span>;
};

/** Somebody's tea, at the table's edge. */
export const Cup = () => {
  const dark = night();
  return <Still id={`uip:cup:${dark}`} box={[0, 0, 124, 124]} width={132} className="uip-cup" style={FREE}><CupTopArt dark={dark} /></Still>;
};

/** What's asked for: a photo of the two of them. */
export const PhotoDrawing = () => <span className="uip-ask"><Painted now id="uip:photo" box={[0, 0, 120, 102]} width={132} style={FREE}><PhotoArt /></Painted></span>;
