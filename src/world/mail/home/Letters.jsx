import { useMemo, useState } from "react";
import { openWhenWords } from "../../../../shared/letters.js";
import EnvelopeArt, { lookOf } from "../Envelope.jsx";
import { byDay, clock, opensIn } from "../format.js";
import { useMailPeople } from "../people.js";
import { rectOf } from "../Reveal.jsx";
import { SoftList } from "../soft.jsx";
import { Bundle } from "../stationery.jsx";
import { Chevron } from "./JarCard.jsx";
import { NoLetters } from "./Empty.jsx";

// Your letters: a grid of envelopes, each as its writer dressed it, by the day it was sent. Both people's lie together;
// the face on the stamp says whose it is. Closed ones haven't been read, open ones have.

const FIRST = 8;
const NEXT = 12;

/** Days side by side: two that hold one letter each share a row, one left alone lies down across it. */
export function rowsOf(groups) {
  const out = [];
  for (let i = 0; i < groups.length; i += 1) {
    const [one, two] = [groups[i], groups[i + 1]];
    if (one.things.length === 1 && two?.things.length === 1) {
      const shut = none([...one.things, ...two.things]);
      out.push({ ...one, half: true, shut }, { ...two, half: true, shut });
      i += 1;
    } else out.push({ ...one, half: false, shut: none(one.things) });
  }
  return out;
}

const none = (things) => things.length < 3 && !things.some(isOpen);
const isOpen = (letter) => !letter.locked && Boolean(letter.openedAt || letter.author === "mascot");

function LetterTile({ letter, people, alive, onOpen }) {
  const mine = letter.from === "me";
  const mascot = letter.author === "mascot";
  const unread = !letter.locked && !letter.openedAt && !mine && !mascot;
  const signature = mine ? people.me.name : people.partner.name;
  const words = letter.kind === "open_when" ? openWhenWords(letter) : "";
  const who = mascot ? "your mascot" : mine ? "you" : signature.toLowerCase();
  const when = letter.locked ? opensIn(letter.unlockAt) : mascot ? null : mine ? (letter.openedAt ? "opened" : "not opened yet") : clock(letter.createdAt);
  return (
    <li data-soft={letter.id}>
      <button type="button" className="mail-letter" data-locked={letter.locked || undefined} data-unread={unread || undefined} data-alive={alive || undefined} onClick={(event) => onOpen(letter, rectOf(event.currentTarget.querySelector(".envelope-art")))}>
        <span className="mail-letter__art">
          <EnvelopeArt {...lookOf(letter, signature, people)} open={isOpen(letter)} reaction={letter.reaction} idle={!letter.openedAt} />
        </span>
        <span className="mail-letter__words">
          <span className="mail-letter__title">{letter.title}</span>
          {words && !letter.title.toLowerCase().includes(words.toLowerCase()) && <span className="mail-letter__when">open when {words}</span>}
          <span className="mail-letter__meta">
            {unread && <b className="mail-letter__new">new</b>}
            <span className="mail-letter__who">{who}</span>
            {when && <span className="mail-letter__at">{when}</span>}
          </span>
        </span>
      </button>
    </li>
  );
}

export default function Letters({ letters, count, onOpen, onWrite }) {
  const people = useMailPeople();
  const [shown, setShown] = useState(FIRST);
  const days = useMemo(() => rowsOf(byDay(letters.slice(0, shown), (letter) => letter.createdAt)), [letters, shown]);
  // One at a time: the newest that waits to be read stirs now and then.
  const alive = letters.find((letter) => !letter.locked && !letter.openedAt && letter.from === "partner")?.id;
  const left = letters.length - shown;
  return (
    <section className="mail-letters" aria-labelledby="mail-letters-title" data-soft="letters" data-motion-region="">
      <SectionHead id="mail-letters-title" kind="letters" title="your letters" count={count} />
      {/* (The mascot's own letter is there from the first day: it never counts as one of theirs.) */}
      {!letters.some((letter) => letter.author !== "mascot") && <NoLetters name={people.partner.name} onWrite={() => onWrite({ kind: "letter" })} />}
      {letters.length > 0 && (
        <div className="mail-letters__days">
          {days.map(({ key, title, things, half, shut }) => (
            <div key={key} className="mail-day" data-half={half || undefined} data-shut={shut || undefined}>
              <h3 className="mail-day__name">{title}</h3>
              <SoftList scale className="mail-letters__grid" data-alone={(!half && things.length === 1) || undefined}>
                {things.map((letter) => (
                  <LetterTile key={letter.id} letter={letter} people={people} alive={letter.id === alive} onOpen={onOpen} />
                ))}
              </SoftList>
            </div>
          ))}
        </div>
      )}
      {left > 0 && <Earlier left={left} what="letters" onClick={() => setShown((n) => n + NEXT)} />}
    </section>
  );
}

/** A section's name. How thick its pile is says how many the two of them have written, and the number says it exactly. */
export function SectionHead({ id, kind, title, count }) {
  return (
    <header className="mail-pile">
      <Bundle kind={kind} count={count} />
      <h2 className="mail-title" id={id}>
        {title}
      </h2>
      {count > 0 && (
        <p className="mail-pile__count">
          <b>{count.toLocaleString("en-GB")}</b> between you
        </p>
      )}
    </header>
  );
}
export const Earlier = ({ left, what, onClick }) => (
  <button type="button" className="mail-more" onClick={onClick} aria-label={`earlier ${what}, ${left} more`}>
    earlier
    <span>{left}</span>
    <Chevron />
  </button>
);
