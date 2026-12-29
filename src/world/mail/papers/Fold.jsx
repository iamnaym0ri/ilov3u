import { useArtId } from "../stationery.jsx";
import { StuckMarks } from "../stickers/Sticker.jsx";
import { NOTE, NoteGround, noteCut, noteLay } from "./notePapers.jsx";

// A little note, folded: its foot is turned up over the words and a heart holds it there, so whoever lives on the paper
// (the cat, the frog) looks out over the edge. The list draws it so while it hasn't been read, and NoteFlight.jsx opens
// the very same drawing.

/** How tall a note may lie in the list, in its own widths: a longer one fades out at its foot. */
const MOST = 1.1;
/** How far each paper's own outline stands off its foot in the middle, where the heart goes. */
const LIP = { bubble: 29, ghost: 16, cloud: 14, scallop: 5, heart: 8 };

/**
 * The measures of a note `width` wide whose whole page is `full` high, in points: `tall` what of it lies in the list,
 * `top` where the turned-up foot ends, `fold` the crease (and how tall it is, folded). `unit`: one of the paper's own.
 */
export function foldOf(note, width, full) {
  const unit = note.look === 2 ? width / NOTE : 1;
  const tall = Math.min(full, Math.round(width * MOST));
  // (A speech bubble's foot is mostly its tail: it goes up that much further, or its first words would show.)
  const top = (note.look === 2 ? noteLay(note.paper).pad[0] - (note.paper === "bubble" ? 30 : 6) : 14) * unit;
  return { width, full, unit, tall, top, fold: (tall + top) / 2 };
}

/** The outline of a note from before round 3 (Reveal.css draws it open). */
const oldCut = (w, h) => `M10.75.75H${w - 10.75}a10 10 0 0 1 10 10V${h - 38}L${w - 38} ${h - 0.75}H10.75a10 10 0 0 1-10-10V10.75a10 10 0 0 1 10-10Z`;
const HEART = "M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z";

/** The foot turned up: the paper's other side, its outline upside down, and the heart over its edge. */
export function NoteFlap({ note, at, data, refer }) {
  const id = useArtId();
  const { unit, width, tall, fold } = at;
  const [w, h, f] = [width / unit, tall / unit, fold / unit];
  const up = 2 * f - h;
  const d = note.look === 2 ? noteCut(note.paper, w, h) : oldCut(w, h);
  const lip = up + (note.look === 2 ? (LIP[note.paper] ?? 5) : 1);
  const over = `matrix(1 0 0 -1 0 ${2 * f})`;
  return (
    <svg ref={refer} className={`nt-flap ${note.look === 2 ? "note-cut" : "note-art"}`} data-note={data} viewBox={`0 ${up} ${w} ${f - up}`} style={{ top: up * unit, height: (f - up) * unit }} aria-hidden="true" focusable="false">
      <clipPath id={`${id}-up`}>
        <path d={`M-30 ${up - 30}H${w + 30}V${f}H-30Z`} />
      </clipPath>
      <clipPath id={`${id}-cut`}>
        <path d={d} />
      </clipPath>
      <g clipPath={`url(#${id}-up)`}>
        <path d={d} transform={`${over} translate(0 3)`} fill="var(--nl)" opacity=".4" />
        <path d={d} transform={over} fill="var(--n2)" stroke="var(--nl)" strokeWidth="1.8" strokeLinejoin="round" />
      </g>
      <g clipPath={`url(#${id}-cut)`}>
        <path d={`M0 ${f}H${w}`} stroke="var(--nl)" strokeWidth="2.4" />
      </g>
      <text className="mail-hand nt-flap__words" data-font={note.font} x={w / 2} y={(lip + 26 + f) / 2 + 9} textAnchor="middle">
        for you
      </text>
      <path d={HEART} transform={`translate(${w / 2} ${lip + 7}) scale(2.1)`} fill="var(--mat-ruby)" stroke="var(--n2)" strokeWidth="1.5" />
    </svg>
  );
}

/** A heart's foot is only a tip, too narrow to hide the words beside it: until it opens, its top lies blank. */
export const barePaper = (note) => note.look === 2 && note.paper === "heart";
export function NoteBare({ note, at, refer }) {
  const id = useArtId();
  const { unit, width, full, fold } = at;
  const w = width / unit;
  return (
    <svg ref={refer} className="nt-bare note-cut" data-note={note.paper} viewBox={`0 0 ${w} ${fold / unit}`} style={{ height: fold }} aria-hidden="true" focusable="false">
      <clipPath id={`${id}-top`}>
        <path d={`M-30-30H${w + 30}V${fold / unit}H-30Z`} />
      </clipPath>
      <g clipPath={`url(#${id}-top)`}>
        <NoteGround paper={note.paper} h={Math.round((full / unit) * 2) / 2} id={id} />
        <StuckMarks stickers={note.stickers} width={w} id={id} />
      </g>
    </svg>
  );
}
