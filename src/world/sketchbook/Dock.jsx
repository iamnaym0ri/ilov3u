// Our pencil case, open at the foot of the canvas: on its lining undo and redo and the small things (stencil, paint pot,
// stamp, papers), in its pocket what one draws with, in front of it the paints in their tin. Everything is one tap
// away; a tap on the tool that's in the hand opens its little sheet right above it (ArtBox.jsx). What's here is what this
// page can have: the card for their lock screen knows the love pen, two nibs, and seven inks.
import { memo, useEffect, useRef } from "react";
import { INKS, INK_NAMES } from "../draw/ink.js";
import { UndoMark } from "./Colours.jsx";
import { PENS } from "./strokes.js";
import ToolArt, { PaintboxArt, PapersArt, PotArt, StampArt, StencilArt } from "./tools.jsx";
import "./dock.css";

const RICH = [["ink", "love pen"], ["pen", "brush"], ["pencil", "pencil"], ["marker", "marker"], ["crayon", "crayon"], ["eraser", "eraser"]];
const PLAIN = [["ink", "fine love pen", 0], ["ink", "soft love pen", 1], ["eraser", "eraser"]];

/** The small things, by their names. Each has its name under it until it has been used once. */
export const THINGS = ["shapes", "fill", "stamps", "papers"];
const Thing = ({ name, label, on, open, named, onTap, children }) => (
  <button type="button" className="ez-thing" data-thing={name} data-named={named ? "" : undefined} aria-label={label} aria-pressed={on} aria-expanded={open} onClick={() => onTap(name)}>
    {children}
    {named && <b aria-hidden="true">{name}</b>}
  </button>
);

/**
 * `rich`: a page of our book, with everything; else the love pen's nibs and the rubber. `held`: which kind of thing is in the hand
 * ("ink" … "eraser", "shape", "stamp", "fill"). `sheet`: which little sheet is open. `known`: the things that need no name any more. `onTool(id, nib)`, `onThing(name)`, `onColour(colour)`.
 */
export default memo(function Dock({ rich, held, soft, colour, custom, canUndo, canRedo, sheet, known, onUndo, onRedo, onTool, onThing, onColour }) {
  const tools = rich ? RICH : PLAIN;
  const paints = rich ? [...INKS, ...custom.filter((paint) => !INKS.includes(paint))] : INKS;
  const rubbing = held === "eraser";
  const named = (name) => !known.includes(name);
  const tin = useRef(null);
  // The colour in the hand is always one that's seen.
  useEffect(() => {
    const row = tin.current;
    const pan = row?.querySelector('[aria-checked="true"]');
    if (!pan || row.scrollWidth <= row.clientWidth + 2) return;
    const [left, right] = [pan.offsetLeft - 10, pan.offsetLeft + pan.offsetWidth + 10];
    if (left < row.scrollLeft) row.scrollLeft = left;
    else if (right > row.scrollLeft + row.clientWidth) row.scrollLeft = right - row.clientWidth;
  }, [colour, paints.length]);
  return (
    <div className="ez-dock" data-rich={rich ? "" : undefined} style={{ "--ink": colour }}>
      <div className="ez-row">
        <button type="button" className="ez-thing ez-thing--back" aria-label="Undo" disabled={!canUndo} onClick={onUndo}>
          <UndoMark />
        </button>
        <button type="button" className="ez-thing ez-thing--back" aria-label="Redo" disabled={!canRedo} onClick={onRedo}>
          <UndoMark flip />
        </button>
        <i className="ez-row__air" />
        <Thing name="shapes" label="shapes" on={held === "shape"} open={sheet === "shapes"} named={named("shapes")} onTap={onThing}><StencilArt /></Thing>
        <Thing name="fill" label="colour something in" on={held === "fill"} named={named("fill")} onTap={onThing}><PotArt /></Thing>
        <Thing name="stamps" label="stamps" on={held === "stamp"} open={sheet === "stamps"} named={named("stamps")} onTap={onThing}><StampArt /></Thing>
        <Thing name="papers" label={rich ? "papers, a mirror, an idea, a fresh page" : "a fresh page"} open={sheet === "papers"} named={named("papers")} onTap={onThing}><PapersArt /></Thing>
      </div>
      <div className="ez-tools" role="radiogroup" aria-label="what to draw with">
        {tools.map(([id, label, nib]) => {
          const on = held === id && (nib === undefined || soft === Boolean(nib));
          return (
            <button key={label} type="button" role="radio" className="ez-tool" data-tool={id} data-nib={nib} aria-checked={on} aria-label={label} aria-expanded={on ? sheet === "tool" : undefined} onClick={() => onTool(id, nib === undefined ? null : PENS[nib])}>
              <span><ToolArt tool={id} soft={nib === undefined ? soft : Boolean(nib)} /></span>
            </button>
          );
        })}
      </div>
      <div className="ez-pocket" aria-hidden="true" />
      <div className="ez-tin">
        <div ref={tin} className="ez-tin__row" role="radiogroup" aria-label="colours">
          {paints.map((paint, i) => (
            <button key={paint} type="button" role="radio" className="ez-pan" aria-checked={!rubbing && colour === paint} aria-label={INK_NAMES[i] ?? "a paint of yours"} style={{ "--paint": paint }} onClick={() => onColour(paint)}>
              <i />
            </button>
          ))}
        </div>
        {rich && (
          <button type="button" className="ez-pan ez-pan--box" data-thing="paints" aria-label="every paint, and mixing" aria-expanded={sheet === "paints"} data-on={!rubbing && !paints.includes(colour) ? "" : undefined} onClick={() => onThing("paints")}>
            <PaintboxArt />
          </button>
        )}
      </div>
    </div>
  );
});
