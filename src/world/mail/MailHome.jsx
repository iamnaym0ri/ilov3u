import { useEffect, useMemo, useRef, useState } from "react";
import JarCard from "./home/JarCard.jsx";
import Letters from "./home/Letters.jsx";
import Notes from "./home/Notes.jsx";
import WriteScenes from "./home/WriteScenes.jsx";
import { useMailPeople } from "./people.js";
import { useSoft } from "./soft.jsx";
import "./home/home.css";

// The root of the app's notes & letters section, the same on both phones: four things, one under the other, with air
// between them. The jar; "write something for {name} <3" and the three ways to; your letters, a grid; your notes, a list.
// Both people's lie together, by the day they were sent. Everything opens in the middle of the screen (Reveals.jsx),
// lifted from where it lay, so each opener passes its own drawing along.

/** How many of a kind the two of them have written each other: the phone's own count, never less than what's here. */
export function exchanged(stats, kind, here) {
  const all = stats?.allTime;
  const both = all?.mine && all?.theirs ? Number(all.mine[kind] ?? 0) + Number(all.theirs[kind] ?? 0) : Number(stats?.[kind] ?? 0);
  return Math.max(here, Number.isFinite(both) ? both : 0);
}

/** What waits to be opened, in one calm line. (The jar never counts: it's just there.) */
function waiting(letters, notes) {
  const parts = [letters && (letters === 1 ? "a letter" : `${letters} letters`), notes && (notes === 1 ? "a little note" : `${notes} little notes`)].filter(Boolean);
  return parts.length ? `${parts.join(" and ")} to open ♡` : null;
}
const newest = (key) => (a, b) => String(b[key] ?? "").localeCompare(String(a[key] ?? ""));

let arrived = false; // the page's own coming in, once each time the app opens

export default function MailHome({ mail, stats, jar, jarAct, onOpenLetter, onOpenNote, onPull, onWrite, onCancelNote, cancelling }) {
  const people = useMailPeople();
  const { mascot, upcoming } = mail;
  const letters = useMemo(() => {
    const all = [...mail.letters, ...mail.written].sort(newest("createdAt"));
    // The mascot's own letter was there before any of theirs: it lies at the very end.
    return mascot ? [...all, { id: "mascot", author: "mascot", kind: "note", title: mascot.title, mascot }] : all;
  }, [mail.letters, mail.written, mascot]);
  const notes = useMemo(() => [...mail.notes, ...mail.sent].sort(newest("at")), [mail.notes, mail.sent]);
  const unreadLetters = mail.letters.filter((letter) => !letter.locked && !letter.openedAt).length;
  const unreadNotes = mail.notes.filter((note) => !note.openedAt).length;

  const body = useRef(null);
  useSoft(body);
  // The first time in: the page comes up once, a piece at a time.
  const [coming, setComing] = useState(() => !arrived);
  useEffect(() => {
    arrived = true;
    const timer = setTimeout(() => setComing(false), 900);
    return () => clearTimeout(timer);
  }, []);

  const from = people.partner.name.toLowerCase();
  const theirs = mail.letters.length + mail.written.length;
  const subtitle = waiting(unreadLetters, unreadNotes) ?? (theirs + notes.length ? "everything you two have written, kept right here" : "your little mailbox for two");
  return (
    <>
      <header className="app-section__head mail-head">
        <h1 className="app-section__title">notes &amp; letters</h1>
        <p className="app-section__subtitle">{subtitle}</p>
      </header>
      <div ref={body} className="app-section__body mail-body" data-coming={coming || undefined}>
        <JarCard key="jar" jar={jar} since={mail.jarSince} act={jarAct} onPull={onPull} />
        <WriteScenes key="write" name={from} onWrite={onWrite} />
        <Letters key="letters" letters={letters} count={theirs ? exchanged(stats, "letters", theirs) : 0} onOpen={onOpenLetter} onWrite={onWrite} />
        <Notes key="notes" notes={notes} upcoming={upcoming} count={notes.length ? exchanged(stats, "notes", notes.length) : 0} onOpen={onOpenNote} onWrite={onWrite} onCancel={onCancelNote} cancelling={cancelling} />
      </div>
    </>
  );
}
