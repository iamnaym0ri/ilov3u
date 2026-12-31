import InkCanvas from "./InkCanvas.jsx";
import Phone, { phoneTall } from "./Phone.jsx";
import ArtThumb from "../play/gallery/ArtThumb.jsx";
import { holdOf } from "./rows.js";
import "./piece.css";
import "./holds.css";

/** How wide a piece is for one point of height, as it lies in the book. */
export const sheetRatio = (piece) => (piece.kind === "phone" ? 1 / phoneTall(piece.drawing.h) : piece.ratio);

/**
 * One piece as it lies in the book, as wide as its box: a page torn out and taped in, a square love note, or the
 * phone it was drawn on. `play`: see InkCanvas (only for what has its strokes). `eager`: draw it straight away.
 */
export default function Sheet({ piece, play = 0, onPlayed, eager = false, tape = true, screen = null, tz, refTo, children }) {
  const by = piece.mine ? "me" : "them";
  if (piece.kind === "phone")
    return (
      <span ref={refTo} className="piece piece--phone" data-by={by}>
        <Phone which={piece.drawing.on} screen={screen} tz={tz} tall={piece.drawing.h}>
          <InkCanvas strokes={piece.drawing.strokes} under={piece.drawing.under} h={piece.drawing.h} play={play} onPlayed={onPlayed} edge />
        </Phone>
        {children}
      </span>
    );
  return (
    <span ref={refTo} className="piece" data-by={by} data-kind={piece.kind} style={{ aspectRatio: piece.ratio }}>
      {piece.drawing ? <InkCanvas strokes={piece.drawing.strokes} under={piece.drawing.under} paper={piece.drawing.paper} play={play} onPlayed={onPlayed} /> : <ArtThumb art={piece.art} eager={eager} />}
      {children}
      {tape && <i className="piece__tape" data-hold={holdOf(piece.id)} aria-hidden="true" />}
    </span>
  );
}
