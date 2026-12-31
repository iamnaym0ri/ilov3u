import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { lookOf, lookOfNote } from "./Envelope.jsx";
import EnvelopeScene, { SoftFoot } from "./EnvelopeScene.jsx";
import { reducedMotion } from "./flight.js";
import LetterScene from "./LetterScene.jsx";
import { LetterPaper, NotePaper } from "./Papers.jsx";
import { pairOf, useMailPeople } from "./people.js";
import { noteHandOf } from "./stationery.jsx";
import "./papers/small.css";

// What was just written goes off, over the page, as its sheet sinks away: it slips into the envelope of its own paper, that
// closes (a letter's is sealed), and it flies (EnvelopeScene.jsx). It's only a goodbye: the sending itself is long under way
// (useMail.js), nothing waits for it and every tap goes through it.

const NoteOff = ({ note, signature, people, onSent }) => {
  const sheet = useRef(null);
  return (
    <EnvelopeScene kind="note" paper={note.paper} look={lookOfNote(note, people)} sheet={sheet} send onSent={onSent}>
      <div ref={sheet} className="reveal-card nt-card" style={{ "--hand": noteHandOf(note.font) }}>
        <NotePaper note={note} signature={signature} />
        <SoftFoot />
      </div>
    </EnvelopeScene>
  );
};

/** `sending`: { key, kind: "letter" | "note", item, signature }, or null. `onDone` once it has left the screen. */
export default function SendOff({ sending, onDone }) {
  const people = useMailPeople();
  const calm = sending && reducedMotion();
  useEffect(() => {
    if (calm) onDone?.();
  }, [calm]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!sending || calm) return null;
  const { key, kind, item, signature } = sending;
  return createPortal(
    <div key={key} className="mail-reveal mail-sendoff" data-kind={kind} aria-hidden="true" inert>
      <div className="mail-sendoff__veil" />
      <div className="mail-reveal__stage">
        <div className="mail-reveal__cards">
          {kind === "letter" ? <LetterScene send look={lookOf(item, signature, people)} onSent={onDone} paper={() => <LetterPaper letter={item} signature={signature} pair={pairOf(item, people)} />} /> : <NoteOff note={item} signature={signature} people={people} onSent={onDone} />}
        </div>
      </div>
    </div>,
    document.body,
  );
}
