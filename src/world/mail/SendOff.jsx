import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { haptic } from "../../lib/native.js";
import { lookOf } from "./Envelope.jsx";
import { GO, bezier, during, mix, reducedMotion, sampled, together } from "./flight.js";
import LetterScene from "./LetterScene.jsx";
import { LetterPaper, NoteBack, NotePaper } from "./Papers.jsx";
import { pairOf, useMailPeople } from "./people.js";

// What was just written goes off, over the page, as its sheet sinks away: a letter slips into its envelope, is
// closed and sealed, and flies; a little note folds in half on its heart and flies. It's only a goodbye: the
// sending itself is long under way (useMail.js), nothing waits for it and every tap goes through it.

const NOTE_MS = 1180;

/** The note comes up, folds its top half down over the words, and is off. */
function NoteOff({ note, signature, onSent }) {
  const box = useRef(null);
  const face = useRef(null);
  const back = useRef(null);
  useLayoutEffect(() => {
    const opts = { duration: NOTE_MS, fill: "both", easing: "linear" };
    const h = box.current.offsetHeight;
    const up = (t) => during(t, 0, 400, GO);
    const shut = (t) => mix(during(t, 260, 430, bezier(0.5, 0, 0.9, 0.55)) * 0.5, 1, during(t, 430, 600, bezier(0.12, 0.5, 0.3, 1)));
    const off = (t) => during(t, 760, NOTE_MS, bezier(0.55, 0, 0.75, 0.4));
    const angle = (t) => 180 * (1 - shut(t));
    together([
      box.current.animate(
        sampled(NOTE_MS, (t) => {
          const p = off(t);
          const dip = Math.sin(Math.PI * during(t, 640, 880)) * 14;
          return {
            transform: `translate3d(${(innerWidth * 0.34 * p * p).toFixed(2)}px, ${((1 - up(t)) * innerHeight * 0.4 - shut(t) * h * 0.25 + dip - innerHeight * 0.86 * p).toFixed(2)}px, 0) scale(${(mix(0.94, 1, up(t)) * mix(1, 0.4, during(t, 480, NOTE_MS, bezier(0.6, 0, 0.6, 1)))).toFixed(4)}) rotate(${(14 * p - 4 * Math.sin(Math.PI * during(t, 640, 940))).toFixed(2)}deg)`,
            opacity: Math.min(during(t, 0, 160), 1 - during(p, 0.86, 1)),
          };
        }),
        opts,
      ),
      back.current.animate(sampled(NOTE_MS, (t) => ({ transform: `perspective(1100px) rotateX(${Math.min(90, angle(t)).toFixed(2)}deg)`, opacity: angle(t) < 90 ? 1 : 0 })), opts),
      face.current.animate(sampled(NOTE_MS, (t) => ({ transform: `perspective(1100px) rotateX(${Math.min(0, angle(t) - 180).toFixed(2)}deg)`, opacity: angle(t) < 90 ? 0 : 1 })), opts),
    ]);
    const tap = setTimeout(() => haptic("light"), 580);
    const done = setTimeout(() => onSent?.(), NOTE_MS);
    return () => {
      clearTimeout(tap);
      clearTimeout(done);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const paper = () => <NotePaper note={note} signature={signature} />;
  return (
    <div ref={box} className="reveal-card reveal-card--cut" data-hinged="">
      <div className="reveal-card__base">{paper()}</div>
      <div className="reveal-fold">
        <div ref={face} className="reveal-fold__face">
          {paper()}
        </div>
        <div ref={back} className="reveal-fold__back">
          <NoteBack note={note} />
          <svg className="reveal-fold__heart" viewBox="-12 -12 24 24" width="46" height="46">
            <path d="M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z" fill="var(--mat-ruby)" />
          </svg>
        </div>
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
