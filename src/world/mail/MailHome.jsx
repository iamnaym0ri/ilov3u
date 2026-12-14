import { useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { anniversaries, anniversaryLine, countdown, openedLine, openWhenFor, openWhenShelf, openWhenWords, ticketStub, tiltOf } from "../../../shared/letters.js";
import { EmptyArt, EmptyState, Glyph, JarDrawing, Stamp, WaxSeal, Washi } from "./art.jsx";
import { stampOf } from "../../../shared/letters.js";
import { clockText } from "../../../shared/phoneUnits.js";
import { opensIn, when } from "./format.js";
import { rectOf, reducedMotion } from "./Reveal.jsx";

// The root of notes & letters (2l), the same on both phones, as CUTE-AND-CLEAN.md draws it: the
// "write" pill on top; an open-when letter that the reader's feeling just found ("for right now");
// their jar (alive: a tap or a shake shuffles it, a pull pops a note out); the letters waiting for
// them, cream envelopes with their wax seals (a dated one wears its date); the open-when shelf; the
// little notes lately, as stickies; the tickets this person scheduled, counting down; the keepsake
// letterbox; and the letters they sent, each with its receipt ("opened sat 9:02 ♡", the seal
// broken). Everything opens in the middle of the screen (Reveals.jsx), out of where it was tapped.

export const NOTE_KIND = {
  note: { icon: "mail", label: "a little note" },
  update: { icon: "star", label: "something new" },
  surprise: { icon: "heart", label: "a little surprise" },
};
export const letterKind = (letter) =>
  letter.author === "mascot" ? "a note from your mascot" : letter.kind === "birthday" ? "a birthday letter" : letter.kind === "open_when" ? "an open-when letter" : "a letter";
export const letterDate = (letter) => letter.unlockAt ?? letter.createdAt;

const STICKIES_ON_ROOT = 6;
const SENT_ON_ROOT = 4;

const dayShort = new Intl.DateTimeFormat("en-GB", { weekday: "short" });
const monthShort = new Intl.DateTimeFormat("en-GB", { month: "short" });
/** A sealed letter's chip: "opens sat 9:00 am", "opens tomorrow 21:00", "opens 4 jan". */
export function opensChip(at, now = new Date()) {
  const date = new Date(at);
  const days = Math.round((new Date(date.toDateString()) - new Date(now.toDateString())) / 86_400_000);
  const clock = clockText(date); // the phone's clock: 12 or 24 hours (shared/phoneUnits.js)
  if (days <= 0) return `opens at ${clock}`;
  if (days === 1) return `opens tomorrow ${clock}`;
  if (days < 7) return `opens ${dayShort.format(date).toLowerCase()} ${clock}`;
  return `opens ${date.getDate()} ${monthShort.format(date).toLowerCase()}`;
}

/** The envelope flap on a card: a soft V from the corners. */
const Flap = () => (
  <svg className="letter-card__flap" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
    <path d="M1 1 L50 37 L99 1" />
  </svg>
);

/** A letter for the reader, as a cream envelope: its seal (or, dated, its date), who and what. */
export function LetterCard({ letter, from, onOpen, surfaced = false, now }) {
  const date = letter.locked && letter.unlockAt ? new Date(letter.unlockAt) : null;
  const eyebrow = letter.author === "mascot" ? "from your mascot ♡" : letter.locked ? `sealed by ${from} until then` : `${letterKind(letter)} from ${from}`;
  const title = letter.kind === "open_when" && !letter.locked ? `open when ${openWhenWords(letter)}` : letter.title;
  return (
    <button
      type="button"
      className="letter-card"
      data-surfaced={surfaced || undefined}
      data-locked={letter.locked || undefined}
      onClick={(event) => onOpen(letter, rectOf(event.currentTarget.querySelector(".letter-card__seal") ?? event.currentTarget))}
      data-testid={`letter-${letter.id}`}
    >
      <Flap />
      {surfaced && <span className="letter-card__now">for right now ♡</span>}
      <span className="letter-card__seal">
        {date ? (
          <span className="date-seal" aria-hidden="true">
            <WaxSeal seal="gold" size={46} />
            <span className="date-seal__text">
              <span>{monthShort.format(date).toLowerCase()}</span>
              <strong>{date.getDate()}</strong>
            </span>
          </span>
        ) : (
          <WaxSeal seal={letter.seal ?? "heart"} size={46} />
        )}
      </span>
      <p className="letter-card__eyebrow">{eyebrow}</p>
      <p className="letter-card__title">{title}</p>
      <span className="letter-card__chips">
        {date ? (
          <span className="letter-card__soon">
            <Glyph name="lock" size={13} /> {opensChip(date, now)}
          </span>
        ) : (
          <span className="paper-chip">open it ♡</span>
        )}
      </span>
    </button>
  );
}

/** An open-when letter on the shelf: a small envelope, its words in a script. */
export function OpenWhenEnvelope({ letter, onOpen, surfaced = false, still = false }) {
  const Tag = still ? "div" : "button";
  return (
    <Tag
      {...(still ? {} : { type: "button", onClick: (event) => onOpen(letter, rectOf(event.currentTarget.querySelector(".wax-seal") ?? event.currentTarget)) })}
      className="ow-envelope"
      data-surfaced={surfaced || undefined}
      style={{ "--tilt": `${tiltOf(letter.id)}deg` }}
      data-testid={still ? undefined : `open-when-${letter.id}`}
    >
      <Flap />
      <WaxSeal seal={letter.seal ?? "heart"} size={30} />
      <p className="ow-envelope__when">open when</p>
      <p className="ow-envelope__words">{openWhenWords(letter)}</p>
    </Tag>
  );
}

/** A little note as a sticky: washi on top, its paper colour, a small tilt. */
export function StickyNote({ note, onOpen, unread = false, wash = true, meta, className = "", ...rest }) {
  return (
    <button
      type="button"
      className={`sticky ${className}`.trim()}
      data-colour={note.colour ?? "butter"}
      style={{ "--tilt": `${tiltOf(note.id)}deg` }}
      onClick={(event) => onOpen?.(note, rectOf(event.currentTarget))}
      aria-label={`${note.title}${unread ? ", new" : ""}`}
      data-testid={`sticky-${note.id}`}
      {...rest}
    >
      {wash && <Washi tilt={tiltOf(note.id) * 2 - 4} />}
      {unread && <span className="sticky__dot" aria-hidden="true" />}
      <p className="sticky__text">
        <strong>{note.title}</strong>
        {note.body ? ` ${note.body}` : ""}
      </p>
      <p className="sticky__meta">{meta ?? when(note.at)}</p>
    </button>
  );
}

/** A scheduled note, as a kraft ticket: what, to whom, the countdown, and its stub (day, time). */
export function Ticket({ note, to, onOpen, wide = false, now = new Date() }) {
  const stub = ticketStub(note.at, { now });
  return (
    <button type="button" className={`ticket${wide ? " ticket--wide" : ""}`} onClick={() => onOpen?.(note)} data-testid={`ticket-${note.id}`}>
      <span className="ticket__main">
        <span className="ticket__title">{note.title}</span>
        <span className="ticket__to">to {to}</span>
        <span className="ticket__count">
          <Glyph name="clock" size={13} /> {countdown(note.at, now)}
        </span>
      </span>
      <span className="ticket__stub" aria-label={`${stub.day} at ${stub.time}`}>
        <span className="ticket__day">{stub.day}</span>
        <span className="ticket__time">{stub.time}</span>
      </span>
    </button>
  );
}

/** A sent letter's receipt: the broken seal and "opened sat 9:02 ♡", or the seal still whole. */
export function receiptOf(letter, now = new Date()) {
  if (letter.locked && letter.unlockAt) return { opened: false, line: `sealed · ${opensIn(letter.unlockAt, now)}` };
  const line = openedLine(letter.openedAt, { now });
  return line ? { opened: true, line } : { opened: false, line: letter.kind === "open_when" ? "waiting for its moment" : "sealed, not opened yet" };
}

/**
 * The jar, alive: a tap shuffles the notes inside (a jiggle), a shake of the phone does too, and
 * "pull one" pops a note out of the top. Its count is a small sticker of a line, never a number
 * on its own.
 */
function JarCard({ jar, fresh, from, greet, onPull, onWrite }) {
  const data = jar.data;
  const total = data?.total ?? 0;
  const empty = jar.isSuccess && !total;
  const [shaking, setShaking] = useState(false);
  const [popping, setPopping] = useState(false);
  const art = useRef(null);
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (ms, fn) => timers.current.push(setTimeout(fn, reducedMotion() ? 0 : ms));
  const shuffle = () => {
    if (shaking) return;
    haptic("light");
    setShaking(true);
    later(640, () => setShaking(false));
  };
  useEffect(() => {
    if (!greet) return;
    later(420, shuffle);
  }, [greet]); // eslint-disable-line react-hooks/exhaustive-deps

  // A shake of the phone shuffles it too (when the phone tells the page about motion).
  useEffect(() => {
    if (empty || typeof window.DeviceMotionEvent !== "function") return undefined;
    let last = 0;
    const onMotion = (event) => {
      const a = event.accelerationIncludingGravity ?? event.acceleration;
      if (!a) return;
      const force = Math.abs(a.x ?? 0) + Math.abs(a.y ?? 0) + Math.abs(a.z ?? 0);
      if (force > 34 && Date.now() - last > 1200) {
        last = Date.now();
        shuffle();
      }
    };
    window.addEventListener("devicemotion", onMotion);
    return () => window.removeEventListener("devicemotion", onMotion);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const pull = () => {
    if (empty) return shuffle();
    setPopping(true);
    later(520, () => setPopping(false));
    onPull(rectOf(art.current?.querySelector(".jar-drawing"), { x: 0.3, y: 0.05, w: 0.4, h: 0.2 }));
  };

  if (empty)
    return (
      <section className="mail-white" id="note-jar" aria-label="your note jar">
        <EmptyState kind="jar" line={`your jar fills up as ${from} writes you little notes ♡`} action={`fill ${from}’s jar`} onAction={() => onWrite({ kind: "jar" })} />
      </section>
    );
  const count = jar.isPending ? "a little jar, just for u" : `${total} little ${total === 1 ? "note" : "notes"}`;
  const sub = fresh > 0 ? `${fresh === 1 ? "a new one" : `${fresh} new ones`} from ${from} ✧` : "for the bright days, the ugh days, and everything in between";
  return (
    <section className="mail-white jar-card" id="note-jar" aria-labelledby="mail-jar-title" data-fresh={fresh > 0 || undefined}>
      <span className="jar-card__meta">your jar</span>
      <button type="button" ref={art} className="jar-card__jar" onClick={shuffle} aria-label="shuffle the jar" data-testid="jar-shuffle">
        <JarDrawing count={Math.min(total, 7)} shaking={shaking} popping={popping} />
      </button>
      <div>
        <p className="jar-card__count" id="mail-jar-title">
          {count}
        </p>
        <p className="jar-card__sub">{sub}</p>
        <div className="jar-card__actions">
          <button type="button" className="mail-pill mail-pill--primary" onClick={pull} data-testid="jar-pull">
            pull one ♡
          </button>
          <button type="button" className="mail-link" onClick={() => onWrite({ kind: "jar" })}>
            fill {from}’s jar
          </button>
        </div>
      </div>
      <p className="jar-card__hint">tap the jar to shuffle it, or give your phone a little shake</p>
    </section>
  );
}

function Group({ title, aside, onAside, children, id }) {
  return (
    <section className="mail-group" aria-labelledby={id}>
      <header className="mail-group__head">
        <h2 id={id}>{title}</h2>
        {aside &&
          (onAside ? (
            <button type="button" className="mail-link" onClick={onAside}>
              {aside} <Glyph name="chevron" size={14} />
            </button>
          ) : (
            <span>{aside}</span>
          ))}
      </header>
      {children}
    </section>
  );
}

export default function MailHome({ mail, jar, fresh, newIds, greetJar, feeling, onOpenLetter, onOpenNote, onPull, onWrite, onScreen, onTicket, now = new Date() }) {
  const { letters, written, mascot, notes, sent, upcoming, signature } = mail;
  const from = signature.toLowerCase();
  const names = { partner: from, me: "you" };

  const surfaced = openWhenFor(feeling, letters)[0] ?? null;
  const shelf = openWhenShelf(letters, feeling).filter((letter) => letter.id !== surfaced?.id);
  const waiting = letters.filter((letter) => letter.kind !== "open_when" && (letter.locked || !letter.openedAt || newIds.has(letter.id)));
  const withMascot = mascot ? [...waiting, { id: "mascot", author: "mascot", kind: "note", title: mascot.title, mascot }] : waiting;
  const kept = [...letters, ...written];
  const memory = anniversaries(kept, { now })[0] ?? null;
  const lately = notes.slice(0, STICKIES_ON_ROOT);
  const receipts = written.slice(0, SENT_ON_ROOT);

  const unread = notes.filter((note) => !note.openedAt).length + letters.filter((letter) => !letter.locked && !letter.openedAt).length + fresh;
  const subtitle = unread > 0 ? `${unread === 1 ? "something new" : `${unread} new things`} from ${from} ♡` : `everything ${from} wrote you, kept safe`;
  const openSent = (note, origin) => onOpenNote(note, origin, { sent: true });

  return (
    <>
      <header className="app-section__head mail2-head">
        <div>
          <h1 className="app-section__title">notes &amp; letters</h1>
          <p className="app-section__subtitle">{subtitle}</p>
        </div>
        <button type="button" className="mail-pill mail-pill--primary mail2-head__write" onClick={() => onWrite({ kind: "choose" })} data-testid="mail-write">
          <Glyph name="pencil" size={16} /> write
        </button>
      </header>
      <div className="app-section__body">
        {surfaced && (
          <Group title="for right now" id="mail-now-title">
            <LetterCard letter={surfaced} from={from} surfaced onOpen={onOpenLetter} now={now} />
          </Group>
        )}

        <JarCard jar={jar} fresh={fresh} from={from} greet={greetJar} onPull={onPull} onWrite={onWrite} />

        <Group title="letters for you" id="mail-letters-title" aside={withMascot.length > 1 ? `${withMascot.length} waiting` : null}>
          {withMascot.length > 0 ? (
            <div className="letter-stack">
              {withMascot.map((letter) => (
                <LetterCard key={letter.id} letter={letter} from={from} onOpen={onOpenLetter} now={now} />
              ))}
            </div>
          ) : letters.length > 0 ? (
            <p className="mail-quiet">
              every letter’s been opened. they’re kept in your letterbox ♡
            </p>
          ) : (
            <div className="mail-white">
              <EmptyState kind="letter" line={`no letters yet. the first one from ${from} waits right here, sealed ♡`} action={`write ${from} one`} onAction={() => onWrite({ kind: "letter" })} />
            </div>
          )}
        </Group>

        {shelf.length > 0 && (
          <Group title="open when…" id="mail-ow-title" aside={`${shelf.length} on the shelf`}>
            <div className="mail-row-scroll">
              {shelf.map((letter) => (
                <OpenWhenEnvelope key={letter.id} letter={letter} surfaced={letter.surfaced} onOpen={onOpenLetter} />
              ))}
            </div>
          </Group>
        )}

        <Group title="little notes lately" id="mail-notes-title" aside={notes.length ? "the board" : null} onAside={notes.length ? () => onScreen("board") : null}>
          {lately.length ? (
            <div className="mail-row-scroll mail-row-scroll--stickies">
              {lately.map((note) => (
                <StickyNote key={note.id} note={note} unread={!note.openedAt} onOpen={onOpenNote} />
              ))}
            </div>
          ) : (
            <div className="mail-white">
              <EmptyState kind="sticky" line={`no little notes yet. the ones ${from} sends stick right here ♡`} action={`stick one on ${from}’s board`} onAction={() => onWrite({ kind: "note" })} />
            </div>
          )}
        </Group>

        {upcoming.length > 0 && (
          <Group title="on their way" id="mail-tickets-title" aside="tickets" onAside={() => onScreen("tickets")}>
            <div className="mail-row-scroll">
              {upcoming.map((note) => (
                <Ticket key={note.id} note={note} to={from} onOpen={onTicket} now={now} />
              ))}
            </div>
          </Group>
        )}

        <section className="mail-white" aria-label="the letterbox">
          <button type="button" className="box-card" onClick={() => onScreen("box")} data-testid="mail-letterbox" style={{ border: 0, background: "none", padding: 0 }}>
            <EmptyArt kind="box" />
            <span>
              <span className="box-card__title">the letterbox</span>
              <span className="box-card__sub" style={{ display: "block" }}>
                {kept.length ? `${kept.length} ${kept.length === 1 ? "letter" : "letters"} kept, month by month` : "every letter you two write is kept here"}
              </span>
            </span>
            <span className="box-card__chevron">
              <Glyph name="chevron" size={18} />
            </span>
          </button>
          {memory && (
            <button type="button" className="box-card__memory" onClick={(event) => onOpenLetter(memory.letter, rectOf(event.currentTarget))} style={{ width: "100%", border: 0, textAlign: "left", cursor: "pointer" }}>
              <Stamp kind={stampOf(memory.letter.createdAt)} size={26} />
              {anniversaryLine(memory, names)} “{memory.letter.title}”
            </button>
          )}
        </section>

        {receipts.length > 0 && (
          <Group title="letters you sent" id="mail-sent-title" aside={written.length > SENT_ON_ROOT ? "all of them" : null} onAside={written.length > SENT_ON_ROOT ? () => onScreen("box") : null}>
            <div className="mail-white" style={{ paddingBlock: 6 }}>
              <ul className="sent-list">
                {receipts.map((letter) => {
                  const receipt = receiptOf(letter, now);
                  return (
                    <li key={letter.id}>
                      <button type="button" className="sent-row" onClick={(event) => onOpenLetter(letter, rectOf(event.currentTarget.querySelector(".wax-seal") ?? event.currentTarget))} data-testid={`sent-${letter.id}`}>
                        <WaxSeal seal={letter.seal ?? "heart"} size={32} broken={receipt.opened} />
                        <span>
                          <span className="sent-row__title">{letter.title}</span>
                          <span className="sent-row__line" data-opened={receipt.opened || undefined}>
                            {receipt.line}
                          </span>
                        </span>
                        <Glyph name="chevron" size={16} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Group>
        )}

        {sent.length > 0 && (
          <Group title="notes you sent" id="mail-sent-notes-title" aside="your board" onAside={() => onScreen("sent")}>
            <div className="mail-row-scroll mail-row-scroll--stickies">
              {sent.slice(0, STICKIES_ON_ROOT).map((note) => (
                <StickyNote key={note.id} note={note} onOpen={openSent} meta={note.openedAt ? "read ♡" : "not opened yet"} />
              ))}
            </div>
          </Group>
        )}
      </div>
    </>
  );
}
