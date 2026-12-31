import { memo, useMemo, useState } from "react";
import { openWhenWords } from "../../../../shared/letters.js";
import EnvelopeArt, { lookOf } from "../Envelope.jsx";
import { EnvelopeShut } from "../envelopes/Parts.jsx";
import { byDay, clock, opensIn } from "../format.js";
import { LetterSmall } from "../papers/LetterSmall.jsx";
import { pairOf, useMailPeople } from "../people.js";
import { rectOf } from "../Reveal.jsx";
import { SoftList } from "../soft.jsx";
import { Bundle } from "../stationery.jsx";
import { Chevron } from "./JarCard.jsx";
import { NoLetters } from "./Empty.jsx";

// Your letters: a grid of envelopes, each as its writer dressed it, by the day it was sent. Both people's lie together;
// the face on the stamp says whose it is. Closed ones haven't been read; in an open one stands the letter itself, on its
// own paper and in its own hand (papers/LetterSmall.jsx).

const FIRST = 8;
const NEXT = 12;

/** Days side by side: two that hold one letter each share a row, one left alone lies down across it. */
export function rowsOf(groups) {
  const out = [];
  for (let i = 0; i < groups.length; i += 1) {
    const [one, two] = [groups[i], groups[i + 1]];
    if (one.things.length === 1 && two?.things.length === 1) {
      const row = roomOf([...one.things, ...two.things]);
      out.push({ ...one, half: true, ...row }, { ...two, half: true, ...row });
      i += 1;
    } else out.push({ ...one, half: false, ...roomOf(one.things) });
  }
  return out;
}

/** What a row leaves above its envelopes: nothing where all are closed (`shut`), or room for the letters that stand in them. */
const roomOf = (things) => ({ shut: things.length < 3 && !things.some(isOpen), tall: things.some(isOpen) });
const isOpen = (letter) => !letter.locked && Boolean(letter.openedAt);

/** The same letter, drawn the same: nothing to do over (the mailbox hands out new objects on every sync). */
const same = (a, b) =>
  a.people === b.people && a.onOpen === b.onOpen && a.alive === b.alive && ["id", "version", "createdAt", "openedAt", "reaction", "locked", "unlockAt", "title", "body"].every((key) => a.letter[key] === b.letter[key]);

const LetterTile = memo(function LetterTile({ letter, people, alive, onOpen }) {
  const mine = letter.from === "me";
  const unread = !letter.locked && !letter.openedAt && !mine;
  const signature = mine ? people.me.name : people.partner.name;
  const words = letter.kind === "open_when" ? openWhenWords(letter) : "";
  const who = mine ? "you" : signature.toLowerCase();
  const look = lookOf(letter, signature, people);
  const when = letter.locked ? opensIn(letter.unlockAt) : mine ? (letter.openedAt ? "opened" : "not opened yet") : clock(letter.createdAt);
  return (
    <li data-soft={letter.id}>
      <button type="button" className="mail-letter" data-locked={letter.locked || undefined} data-unread={unread || undefined} data-alive={alive || undefined} onClick={(event) => onOpen(letter, rectOf(event.currentTarget.firstElementChild.firstElementChild))}>
        <span className="mail-letter__art">
          {/* (Its place: the same one, whichever way the envelope lies in it, so what sets out from here comes back here.) */}
          <span className="nt-letter-place">
            {isOpen(letter) ? <LetterSmall letter={letter} look={look} signature={signature} pair={pairOf(letter, people)} /> : letter.locked ? <EnvelopeArt {...look} /> : <EnvelopeShut kind="letter" paper={look.stock} look={look} />}
          </span>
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
}, same);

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
      {letters.length === 0 && <NoLetters name={people.partner.name} onWrite={() => onWrite({ kind: "letter" })} />}
      {letters.length > 0 && (
        <div className="mail-letters__days">
          {days.map(({ key, title, things, half, shut, tall }) => (
            <div key={key} className="mail-day" data-half={half || undefined} data-shut={shut || undefined} data-tall={tall || undefined}>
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
      {count !== 0 && <Bundle kind={kind} count={count} />}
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
