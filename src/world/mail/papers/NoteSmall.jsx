import { memo, useLayoutEffect, useRef, useState } from "react";
import { NotePaper, noteData } from "../Papers.jsx";
import { noteHandOf } from "../stationery.jsx";
import { NoteBare, NoteFlap, barePaper, foldOf } from "./Fold.jsx";
import "./small.css";

// A little note as it lies in the list: not a picture of it but the note itself, laid out at the size it has open in the
// hands and only drawn smaller, so every line breaks where it breaks there and opening it is the same paper growing.

/** Real papers never lie quite straight: a hair to the left or to the right, always the same for the same note. */
export function leanOf(id) {
  let h = 5;
  for (const ch of String(id ?? "")) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return [-1.1, 0.7, -0.6, 1.1, -0.8, 0.9][h % 6];
}

export const NoteSmall = memo(function NoteSmall({ note, signature, folded = false }) {
  const sheet = useRef(null);
  const [at, setAt] = useState(null);
  const known = useRef(null);
  useLayoutEffect(() => {
    const node = sheet.current;
    const page = node.querySelector(".page-scroll").firstElementChild;
    const read = () => {
      const [width, full] = [node.offsetWidth, page.offsetHeight];
      if (width && full) setAt((was) => (was?.width === width && was.full === full ? was : foldOf(note, width, full)));
    };
    if (known.current !== note || typeof ResizeObserver === "undefined") read(); // (back again it's known: Page.jsx useTall)
    known.current = note;
    if (typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(read);
    watch.observe(page);
    return () => watch.disconnect();
  }, [note]);
  const shut = folded && at;
  return (
    <span className="nt-small" data-folded={folded || undefined} style={{ "--nt-h": at ? (folded ? at.fold : at.tall) : undefined, "--nt-r": `${leanOf(note.id)}deg` }}>
      <span ref={sheet} className="nt-small__sheet" style={{ "--hand": noteHandOf(note.font) }} aria-hidden="true" inert>
        <span className="nt-small__front" style={shut ? { clipPath: `inset(-40px -40px ${at.tall - at.fold - 1}px -40px)` } : undefined}>
          <NotePaper note={note} signature={signature} still />
        </span>
        {shut && barePaper(note) && <NoteBare note={note} at={at} />}
        {shut && <NoteFlap note={note} at={at} data={noteData(note)} />}
      </span>
    </span>
  );
});
