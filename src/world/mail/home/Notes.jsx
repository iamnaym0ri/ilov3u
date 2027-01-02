import { memo, useMemo, useState } from "react";
import { HEART } from "../../../../shared/reactions.js";
import { byDay, clock, onItsWay } from "../format.js";
import { useMailPeople } from "../people.js";
import { rectOf } from "../Reveal.jsx";
import { SoftList } from "../soft.jsx";
import { NoteInEnvelope, NoteSmall } from "../papers/NoteSmall.jsx";
import { DELETE_LINE } from "../mailItems.js";
import { NoNotes } from "./Empty.jsx";
import { Earlier, SectionHead } from "./Letters.jsx";
import Face from "./Face.jsx";

// Your notes: every one as it was made, on its own paper, in its own hand, with its stickers where they were put, only
// smaller (papers/NoteSmall.jsx). Theirs lie to the left and yours to the right, by the day they arrived, each with its
// writer's face and a word or two beside it. One that hasn't been read lies in its envelope, whoever wrote it.

const FIRST = 8;
const NEXT = 12;

const Mark = ({ reaction }) => (
  <span className="nt-row__mark">
    <span aria-hidden="true">
      {reaction === HEART ? (
        <svg viewBox="-10 -9.5 20 19" width="17" height="16">
          <path d="M0 8.5c-8-5.2-10.3-10.3-7.8-13.4 2-2.6 5.8-2.1 7.8 1 2-3.1 5.8-3.6 7.8-1 2.5 3.1.2 8.2-7.8 13.4Z" fill="var(--mat-ruby)" />
        </svg>
      ) : (
        reaction
      )}
    </span>
    <span className="sr-only">{reaction === HEART ? "with a heart" : `with ${reaction}`}</span>
  </span>
);

/** What VoiceOver says for the paper itself: its words, or only that it waits. */
const said = (note, unread) => {
  if (unread) return "a little note, still in its envelope";
  const words = [note.title, note.body].filter(Boolean).join(". ");
  return words.length > 160 ? `${words.slice(0, 157)}…` : words || "a little note";
};

/** The same note, drawn the same: nothing to do over (the mailbox hands out new objects on every sync). */
const same = (a, b) =>
  a.people === b.people && a.onOpen === b.onOpen && ["id", "version", "at", "openedAt", "reaction", "title", "body"].every((key) => a.note[key] === b.note[key]);

const NoteRow = memo(function NoteRow({ note, people, onOpen }) {
  const mine = note.from === "me";
  const who = mine ? people.me : people.partner;
  const unread = !mine && !note.openedAt;
  return (
    <li className="nt-row" data-soft={note.id} data-from={note.from}>
      <button type="button" className="nt-row__button" data-unread={unread || undefined} aria-label={said(note, unread)} onClick={(event) => onOpen(note, rectOf(event.currentTarget.firstElementChild), { sent: mine })}>
        {/* (Its place: the same one, in its envelope or out of it, so what sets out from here comes back here.) */}
        <span className="nt-place">{note.openedAt ? <NoteSmall note={note} signature={who.name} /> : <NoteInEnvelope note={note} people={people} />}</span>
      </button>
      <div className="nt-row__side">
        {note.reaction && <Mark reaction={note.reaction} />}
        <Face who={who} mine={mine} />
        <p className="nt-row__words">
          {unread && <b>new</b>}
          <span className="nt-row__who">{mine ? "you" : who.name.toLowerCase()}</span>
          <span>{clock(note.at)}</span>
          {mine && <span data-read={Boolean(note.openedAt) || undefined}>{note.openedAt ? "read" : "not read yet"}</span>}
        </p>
      </div>
    </li>
  );
}, same);

/** One still on its way: it lies here until it goes, and can be called back. */
function UpcomingRow({ note, people, cancelling, onCancel }) {
  return (
    <li className="nt-row nt-row--upcoming" data-soft={note.id} data-from="me">
      <div className="nt-row__button" role="img" aria-label={said(note)}>
        <NoteSmall note={note} signature={people.me.name} />
      </div>
      <div className="nt-row__side">
        <Face who={people.me} mine />
        <p className="nt-row__words">
          {onItsWay(note.at).split(", ").map((part) => (
            <span key={part}>{part}</span>
          ))}
          <button type="button" disabled={cancelling} onClick={() => window.confirm(`Cancel “${note.title}”? It won’t reach your partner. ${DELETE_LINE}`) && onCancel(note.id)}>
            cancel
          </button>
        </p>
      </div>
    </li>
  );
}

/** Notes by the day they arrived, newest first. */
export function NoteDays({ notes, onOpen }) {
  const people = useMailPeople();
  const days = useMemo(() => byDay(notes, (note) => note.at), [notes]);
  return days.map(({ key, title, things }) => (
    <div key={key} className="mail-day">
      <h3 className="mail-day__name">{title}</h3>
      <SoftList className="nt-rows">
        {things.map((note) => (
          <NoteRow key={note.id} note={note} people={people} onOpen={onOpen} />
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
          <SoftList className="nt-rows">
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
