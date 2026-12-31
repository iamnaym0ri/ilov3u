import { WaxSeal, handOf, noteHandOf, useArtId } from "../stationery.jsx";
import { LetterGround, SHEET } from "../papers/letterPapers.jsx";
import { NOTE, NoteGround, noteLay } from "../papers/notePapers.jsx";
import { drawnOnce } from "../papers/drawn.js";

// What the tools and the trays of the writing desk show: always the real thing, small.

/** A whole sheet of a letter's paper. */
export const SheetThumb = drawnOnce(function SheetThumb({ paper, pair, tall = 470 }) {
  const id = useArtId();
  return (
    <svg className="stationery mail-thumb" data-paper={paper} viewBox={`-2 -2 ${SHEET + 4} ${tall + 4}`} aria-hidden="true" focusable="false">
      <LetterGround paper={paper} h={tall} id={id} pair={pair} />
    </svg>
  );
});
/** A little note's paper, whole. */
export const CutThumb = drawnOnce(function CutThumb({ paper }) {
  const id = useArtId();
  const tall = Math.max(270, noteLay(paper).tall);
  return (
    <svg className="note-cut mail-thumb" data-note={paper} viewBox={`-6 -14 ${NOTE + 12} ${tall + 22}`} aria-hidden="true" focusable="false">
      <NoteGround paper={paper} h={tall} id={id} />
    </svg>
  );
});
export const Hand = ({ font, note = false, children }) => (
  <span className="mail-hand mail-hand--sample" data-font={font} style={{ "--hand": (note ? noteHandOf : handOf)(font) }}>
    {children}
  </span>
);

// ---------- the tools' own small pictures ----------
const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" };
export const PaperIcon = ({ paper, note = false }) => (
  <span className="mail-tool-paper">{note ? <CutThumb paper={paper} /> : <SheetThumb paper={paper} tall={440} />}</span>
);
export const SealIcon = ({ seal, initial, pair }) => <WaxSeal seal={seal} initial={initial} pair={pair} size={27} />;
export const HandIcon = ({ font, note = false }) => (
  <span className="mail-hand mail-tool-hand" data-font={font} style={{ "--hand": (note ? noteHandOf : handOf)(font) }}>
    Aa
  </span>
);
/** A sticker with one corner coming off its paper; how many are on. */
export const StickersIcon = ({ count = 0 }) => (
  <span className="mail-tool-stickers">
    <svg viewBox="0 0 28 28" width="27" height="27">
      <path d="M8 3.5H20A4.5 4.5 0 0 1 24.5 8V16L16 24.5H8A4.5 4.5 0 0 1 3.5 20V8A4.5 4.5 0 0 1 8 3.5Z" fill="var(--rose-soft)" />
      <path d="M24.5 16H19a3 3 0 0 0-3 3V24.5Z" fill="var(--surface)" />
      <path d="M8 3.5H20A4.5 4.5 0 0 1 24.5 8V16L16 24.5H8A4.5 4.5 0 0 1 3.5 20V8A4.5 4.5 0 0 1 8 3.5ZM24.5 16H19a3 3 0 0 0-3 3V24.5" {...line} />
      <path d="M10 10v.6M16.5 10v.6M9.5 14q3.2 3.2 6.5 0" {...line} strokeWidth="1.9" />
    </svg>
    {count > 0 && <b>{count}</b>}
  </span>
);
/** The day it opens, or a small clock. */
export const WhenIcon = ({ day = null, on = false }) =>
  day ? (
    <svg viewBox="0 0 28 28" width="27" height="27">
      <path d="M6 5.5H22a3 3 0 0 1 3 3V21a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8.5a3 3 0 0 1 3-3Z" fill="var(--surface)" />
      <path d="M3 11V8.5a3 3 0 0 1 3-3H22a3 3 0 0 1 3 3V11Z" fill="var(--mat-ruby)" />
      <path d="M6 5.5H22a3 3 0 0 1 3 3V21a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V8.5a3 3 0 0 1 3-3ZM9 3v4.5M19 3v4.5" {...line} />
      <text x="14" y="21" textAnchor="middle" fontSize="10" fontWeight="800" fill="currentColor" fontFamily="var(--font-ui)">
        {day}
      </text>
    </svg>
  ) : (
    <svg viewBox="0 0 28 28" width="27" height="27">
      <circle cx="14" cy="14" r="10.5" fill={on ? "var(--mat-gold)" : "var(--rose-soft)"} />
      <circle cx="14" cy="14" r="10.5" {...line} />
      <path d="M14 8v6.2l4 2.3" {...line} strokeWidth="1.9" />
    </svg>
  );
