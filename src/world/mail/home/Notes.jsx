import { memo, useMemo, useRef, useState } from "react";
import { HEART } from "../../../../shared/reactions.js";
import { byDay, clock, onItsWay } from "../format.js";
import { useMailPeople } from "../people.js";
import { rectOf } from "../Reveal.jsx";
import { SoftList } from "../soft.jsx";
import { noteHandOf, useArtId } from "../stationery.jsx";
import { NoteGround, slipLay } from "../papers/notePapers.jsx";
import { useTall } from "../papers/Page.jsx";
import { Sticker, knownSticker } from "../stickers/Sticker.jsx";
import { DELETE_LINE } from "../mailItems.js";
import { NoNotes } from "./Empty.jsx";
import { Earlier, SectionHead } from "./Letters.jsx";
import Face from "./Face.jsx";

// Your notes: a list, each note a slip of the paper it was written on, in its own hand. Theirs lie to the left by their
// face, yours to the right by yours, by the day they arrived. One that hasn't been read is still folded over its words
// and held by a heart.

const FIRST = 8;
const NEXT = 12;
const SLIP = 336;

/** A note as a low, wide slip of its own paper (papers.css has its unit: a 336th of its width). */
export const NoteSlip = memo(function NoteSlip({ note, folded = false, flip = false }) {
  const id = useArtId();
  const box = useRef(null);
  const tall = useTall(box, SLIP, 96);
  const { pad, flip: turned, fold } = slipLay(note.paper, flip);
  const stuck = folded ? [] : (note.stickers ?? []).filter((s) => knownSticker(s.key)).slice(0, 2);
  const units = [...pad];
  if (stuck.length) units[1] = Math.max(units[1], 58);
  return (
    <span ref={box} className="slip__paper note-cut" data-note={note.paper} data-font={note.font} data-folded={folded || undefined} style={{ "--hand": noteHandOf(note.font) }}>
      <span className="slip__inside" style={{ padding: units.map((n) => `calc(${n} * var(--u))`).join(" "), minHeight: folded ? `calc(${fold + 46} * var(--u))` : undefined }}>
        <svg className="page__ground" viewBox={`0 0 ${SLIP} ${tall}`} preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <NoteGround paper={note.paper} w={SLIP} h={tall} id={id} slip flip={turned} folded={folded} fold={fold} />
        </svg>
        {(note.title || folded) && <span className="slip__title">{note.title || "for you"}</span>}
        {!folded && note.body && <span className="slip__body">{note.body}</span>}
      </span>
      {stuck.length > 0 && (
        <span className="slip__stuck" data-n={stuck.length} aria-hidden="true">
          {stuck.map((s, i) => (
            <Sticker key={i} name={s.key} style={{ rotate: `${Math.max(-16, Math.min(16, s.turn))}deg` }} />
          ))}
        </span>
      )}
      {folded && (
        <svg className="slip__clasp" style={{ top: `calc(${fold} * 100cqw / 336)` }} viewBox="-12 -12 24 24" aria-hidden="true" focusable="false">
          <path d="M0 8.4C-7.6 3.4-9.6-1.4-7.7-4.6-5.7-7.7-1.6-6.9 0-3.7 1.6-6.9 5.7-7.7 7.7-4.6 9.6-1.4 7.6 3.4 0 8.4Z" fill="var(--mat-ruby)" stroke="var(--n2)" strokeWidth="1.6" />
        </svg>
      )}
    </span>
  );
});

const Mark = ({ reaction }) => (
  <span className="slip__mark">
    <span aria-hidden="true">
      {reaction === HEART ? (
        <svg viewBox="-10 -9.5 20 19" width="17" height="16">
          <path d="M0 8.5c-8-5.2-10.3-10.3-7.8-13.4 2-2.6 5.8-2.1 7.8 1 2-3.1 5.8-3.6 7.8-1 2.5 3.1.2 8.2-7.8 13.4Z" fill="var(--mat-ruby)" />
        </svg>
      ) : (
        reaction
      )}
    </span>
    <span className="sr-only">{reaction === HEART ? ", with a heart" : `, with ${reaction}`}</span>
  </span>
);

function NoteRow({ note, people, alive, onOpen }) {
  const mine = note.from === "me";
  const who = mine ? people.me : people.partner;
  const unread = !mine && !note.openedAt;
  return (
    <li className="slip" data-soft={note.id} data-from={note.from} data-unread={unread || undefined} data-alive={alive || undefined}>
      <Face who={who} mine={mine} />
      <button type="button" className="slip__button" onClick={(event) => onOpen(note, rectOf(event.currentTarget.querySelector(".slip__paper")), { sent: mine })}>
        <NoteSlip note={note} folded={unread} flip={mine} />
        {note.reaction && <Mark reaction={note.reaction} />}
      </button>
      <p className="slip__foot">
        {unread && <b>new</b>}
        <span className="slip__who">{mine ? "you" : who.name.toLowerCase()}</span>
        <span>{clock(note.at)}</span>
        {mine && <span data-read={Boolean(note.openedAt) || undefined}>{note.openedAt ? "read" : "not read yet"}</span>}
      </p>
    </li>
  );
}

/** One still on its way: it lies here until it goes, and can be called back. */
function UpcomingRow({ note, people, cancelling, onCancel }) {
  return (
    <li className="slip slip--upcoming" data-soft={note.id} data-from="me">
      <Face who={people.me} mine />
      <div className="slip__button">
        <NoteSlip note={note} flip />
      </div>
      <p className="slip__foot">
        <span>{onItsWay(note.at)}</span>
        <button type="button" disabled={cancelling} onClick={() => window.confirm(`Cancel “${note.title}”? It won’t reach your partner. ${DELETE_LINE}`) && onCancel(note.id)}>
          cancel
        </button>
      </p>
    </li>
  );
}

/** Notes by the day they arrived, newest first. */
export function NoteDays({ notes, onOpen }) {
  const people = useMailPeople();
  const days = useMemo(() => byDay(notes, (note) => note.at), [notes]);
  const alive = notes.find((note) => note.from === "partner" && !note.openedAt)?.id;
  return days.map(({ key, title, things }) => (
    <div key={key} className="mail-day">
      <h3 className="mail-day__name">{title}</h3>
      <SoftList className="slips">
        {things.map((note) => (
          <NoteRow key={note.id} note={note} people={people} alive={note.id === alive} onOpen={onOpen} />
        ))}
      </SoftList>
    </div>
  ));
}

export default function Notes({ notes, upcoming, count, onOpen, onWrite, onCancel, cancelling }) {
  const people = useMailPeople();
  const [shown, setShown] = useState(FIRST);
  const some = useMemo(() => notes.slice(0, shown), [notes, shown]);
  const left = notes.length - shown;
  return (
    <section className="mail-notes" aria-labelledby="mail-notes-title" data-soft="notes" data-motion-region="">
      <SectionHead id="mail-notes-title" kind="notes" title="your notes" count={count} />
      {upcoming.length > 0 && (
        <div className="mail-day">
          <h3 className="mail-day__name">on its way to {people.partner.name.toLowerCase()}</h3>
          <SoftList className="slips">
            {upcoming.map((note) => (
              <UpcomingRow key={note.id} note={note} people={people} cancelling={cancelling} onCancel={onCancel} />
            ))}
          </SoftList>
        </div>
      )}
      {notes.length === 0 && upcoming.length === 0 ? <NoNotes name={people.partner.name} onWrite={() => onWrite({ kind: "note" })} /> : <NoteDays notes={some} onOpen={onOpen} />}
      {left > 0 && <Earlier left={left} what="notes" onClick={() => setShown((n) => n + NEXT)} />}
    </section>
  );
}
