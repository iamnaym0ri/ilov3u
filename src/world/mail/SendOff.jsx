import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { haptic } from "../../lib/native.js";
import { lookOf } from "./Envelope.jsx";
import { GO, bezier, during, mix, reducedMotion, sampled, together } from "./flight.js";
import LetterScene from "./LetterScene.jsx";
import { LetterPaper, NotePaper, noteData } from "./Papers.jsx";
import { NoteBare, NoteFlap, barePaper, foldOf } from "./papers/Fold.jsx";
import { pairOf, useMailPeople } from "./people.js";
import { noteHandOf } from "./stationery.jsx";
import "./papers/small.css";

// What was just written goes off, over the page, as its sheet sinks away: a letter slips into its envelope, is
// closed and sealed, and flies; a little note turns its foot up, held by its heart, and flies. It's only a goodbye: the
// sending itself is long under way (useMail.js), nothing waits for it and every tap goes through it.

const NOTE_MS = 1180;

/**
 * The note comes up, turns its foot up over its words, its heart holds it, and it's off: folded just as it will lie in the
 * list until it's read (papers/Fold.jsx).
 */
function NoteOff({ note, signature, onSent }) {
  const box = useRef(null);
  const sheet = useRef(null);
  const face = useRef(null);
  const back = useRef(null);
  const bare = useRef(null);
  const [at, setAt] = useState(null);
  useLayoutEffect(() => {
    if (!at) {
      setAt(foldOf(note, sheet.current.offsetWidth, sheet.current.querySelector(".page-scroll").firstElementChild.offsetHeight));
      return undefined;
    }
    const opts = { duration: NOTE_MS, fill: "both", easing: "linear" };
    const up = (t) => during(t, 0, 400, GO);
    const shut = (t) => mix(during(t, 260, 430, bezier(0.5, 0, 0.9, 0.55)) * 0.5, 1, during(t, 430, 600, bezier(0.12, 0.5, 0.3, 1)));
    const off = (t) => during(t, 760, NOTE_MS, bezier(0.55, 0, 0.75, 0.4));
    const angle = (t) => 180 * (1 - shut(t)); // 180 it lies open, 0 its foot lies on the words
    // (Folded it's only `fold` high: it comes down a little, so that it stays in the middle.)
    const down = (t) => (shut(t) * (at.tall - at.fold)) / 2;
    together([
      box.current.animate(
        sampled(NOTE_MS, (t) => {
          const p = off(t);
          const dip = Math.sin(Math.PI * during(t, 640, 880)) * 14;
          return {
            transform: `translate3d(${(innerWidth * 0.34 * p * p).toFixed(2)}px, ${((1 - up(t)) * innerHeight * 0.4 + down(t) + dip - innerHeight * 0.86 * p).toFixed(2)}px, 0) scale(${(mix(0.94, 1, up(t)) * mix(1, 0.4, during(t, 480, NOTE_MS, bezier(0.6, 0, 0.6, 1)))).toFixed(4)}) rotate(${(14 * p - 4 * Math.sin(Math.PI * during(t, 640, 940))).toFixed(2)}deg)`,
            opacity: Math.min(during(t, 0, 160), 1 - during(p, 0.86, 1)),
          };
        }),
        opts,
      ),
      back.current.animate(sampled(NOTE_MS, (t) => ({ transform: `perspective(1100px) rotateX(${(-Math.min(90, angle(t))).toFixed(2)}deg)`, opacity: angle(t) < 90 ? 1 : 0 })), opts),
      face.current.animate(sampled(NOTE_MS, (t) => ({ transform: `perspective(1100px) rotateX(${Math.max(0, 180 - Math.max(90, angle(t))).toFixed(2)}deg)`, opacity: angle(t) < 90 ? 0 : 1 })), opts),
      bare.current?.animate(sampled(NOTE_MS, (t) => ({ opacity: 1 - Math.min(1, (angle(t) / 180) * 2.4) })), opts),
    ]);
    const tap = setTimeout(() => haptic("light"), 580);
    const done = setTimeout(() => onSent?.(), NOTE_MS);
    return () => {
      clearTimeout(tap);
      clearTimeout(done);
    };
  }, [at]); // eslint-disable-line react-hooks/exhaustive-deps
  const paper = () => <NotePaper note={note} signature={signature} still />;
  return (
    <div ref={box} className="nt-small nt-off" style={{ "--nt-h": at?.tall }}>
      <div ref={sheet} className="nt-small__sheet" style={{ "--hand": noteHandOf(note.font) }}>
        <div className="nt-small__front" style={at ? { clipPath: `inset(-60px -60px calc(100% - ${at.fold - 0.5}px) -60px)` } : undefined}>
          {paper()}
        </div>
        {at && (
          <>
            {barePaper(note) && <NoteBare refer={bare} note={note} at={at} />}
            <div ref={face} className="nt-card__face" style={{ transformOrigin: `50% ${at.fold}px` }}>
              <div style={{ clipPath: `inset(${at.fold - 1.5}px -60px -60px -60px)` }}>{paper()}</div>
            </div>
            <NoteFlap refer={back} note={note} at={at} data={noteData(note)} />
          </>
        )}
      </div>
    </div>
  );
}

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
          {kind === "letter" ? <LetterScene send look={lookOf(item, signature, people)} onSent={onDone} paper={() => <LetterPaper letter={item} signature={signature} pair={pairOf(item, people)} />} /> : <NoteOff note={item} signature={signature} onSent={onDone} />}
        </div>
      </div>
    </div>,
    document.body,
  );
}
