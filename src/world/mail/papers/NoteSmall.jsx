import { memo, useLayoutEffect, useRef, useState } from "react";
import { lookOfNote } from "../Envelope.jsx";
import { EnvelopeShut } from "../envelopes/Parts.jsx";
import { NotePaper } from "../Papers.jsx";
import { noteHandOf } from "../stationery.jsx";
import { measured } from "./Fold.jsx";
import { askTogether, firstLook } from "../../../shared/askTogether.js";
import "./small.css";

// A little note as it lies in the list: not a picture of it but the note itself, laid out at the size it has open in the
// hands and only drawn smaller, so every line breaks where it breaks there and opening it is the same paper growing.
// As long as it hasn't been read it lies in its envelope instead, the one of its own paper (envelopes/notes.jsx).

/** Real papers never lie quite straight: a hair to the left or to the right, always the same for the same note. */
export function leanOf(id) {
  let h = 5;
  for (const ch of String(id ?? "")) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return [-1.1, 0.7, -0.6, 1.1, -0.8, 0.9][h % 6];
}

/** How much of the envelope's box is empty over a closed one (of its 150): ears and suns reach into the room an open flap needs. */
const OVER = { heart: 0, cat: 1, ghost: 2, cloud: 7, frog: 7, butter: 19 };
export const NoteInEnvelope = ({ note, people }) => (
  <span className="nt-shut" style={{ "--nt-r": `${leanOf(note.id)}deg`, "--nt-over": OVER[note.paper] ?? 27 }}>
    <EnvelopeShut kind="note" paper={note.paper} look={lookOfNote(note, people)} />
  </span>
);

export const NoteSmall = memo(function NoteSmall({ note, signature }) {
  const sheet = useRef(null);
  const [at, setAt] = useState(null);
  const known = useRef(null);
  useLayoutEffect(() => {
    const node = sheet.current;
    const page = node.querySelector(".page-scroll").firstElementChild;
    const ask = () => {
      const [width, full] = [node.offsetWidth, page.offsetHeight];
      return width && full ? () => setAt((was) => (was?.width === width && was.full === full ? was : measured(note, width, full))) : null;
    };
    const read = firstLook(ask);
    const off = known.current !== note || typeof ResizeObserver === "undefined" ? askTogether(node, ask) : null; // (back again it's known: Page.jsx useTall)
    known.current = note;
    if (typeof ResizeObserver === "undefined") return off ?? undefined;
    const watch = new ResizeObserver(read);
    watch.observe(page);
    return () => (off?.(), watch.disconnect());
  }, [note]);
  return (
    <span className="nt-small" style={{ "--nt-h": at?.tall, "--nt-r": `${leanOf(note.id)}deg` }}>
      <span ref={sheet} className="nt-small__sheet" style={{ "--hand": noteHandOf(note.font) }} aria-hidden="true" inert>
        <NotePaper note={note} signature={signature} still />
      </span>
    </span>
  );
});
