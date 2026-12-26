import { FeelingFace, feelVars } from "../me/us/Feeling.jsx";
import { usFeeling } from "../../../shared/feelings.js";
import { useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { useDailyStyle } from "../../shared/DailyStyle.jsx";
import { ReactionMark } from "../../shared/ReactionBar.jsx";
import { openWhenWords } from "../../../shared/letters.js";
import EnvelopeArt, { lookOf } from "./Envelope.jsx";
import DuoEmpty from "./DuoEmpty.jsx";
import Jar, { JarMini } from "./Jar.jsx";
import { letterDate, letterKind } from "./kinds.js";
import { DELETE_LINE } from "./mailItems.js";
import { onItsWay, opensIn, when } from "./format.js";
import { rectOf } from "./Reveal.jsx";
import { Seg, SoftList, useSoft } from "./soft.jsx";
import { Bundle, NoteArt } from "./stationery.jsx";

// The root of the app's notes & letters section, the same on both phones. In this order: what's new, lying
// there to be opened; the note jar; the three things to write, one tap each; the letters and the little
// notes, theirs and yours, each under its own pile that says how many the two of you have written.
// Everything opens in the middle of the screen (Reveals.jsx), lifted from where it lay, so each opener
// passes its own drawing along.

const NOTES_ON_ROOT = 6;
const LETTERS_ON_ROOT = 6;
const SIDES = [["theirs", "theirs"], ["yours", "yours"]];

// ---------- a little note's row ----------

export function NoteRow({ note, unread, sent = false, onOpen }) {
  // A note this person sent says whether their partner has read it yet.
  const status = sent ? (note.openedAt ? "your partner read it" : "not opened yet") : null;
  return (
    <li className="app-row mail-row" data-soft={note.id} data-unread={unread || undefined}>
      <button type="button" className="mail-row__button" onClick={(event) => onOpen(note, rectOf(event.currentTarget.querySelector(".mail-row__art")))}>
        <span className="mail-row__art" aria-hidden="true">
          <NoteArt colour={note.colour} kind={note.kind} folded={unread} />
        </span>
        <span className="mail-row__text">
          <span className="mail-row__top">
            <strong>{note.title}</strong>
            <time dateTime={note.at}>{when(note.at)}</time>
          </span>
          <span className="mail-row__preview">{note.body}</span>
          {status && <span className="mail-row__status" data-read={Boolean(note.openedAt) || undefined}>{status}</span>}
        </span>
        {unread && <span className="sr-only">, new</span>}
        <ReactionMark reaction={note.reaction} className="mail-row__reaction" />
      </button>
    </li>
  );
}

// ---------- a letter, lying in the grid ----------

const envelopeOf = (letter, signature, props) => <EnvelopeArt {...lookOf(letter, signature)} open={Boolean(letter.openedAt || letter.author === "mascot") && !letter.locked} reaction={letter.reaction} {...props} />;

function LetterTile({ letter, signature, onOpen }) {
  const meta = letter.locked
    ? opensIn(letter.unlockAt)
    : letter.author === "mascot"
      ? "from your mascot ♡"
      : letter.kind === "open_when" && openWhenWords(letter) && !letter.title.toLowerCase().includes(openWhenWords(letter).toLowerCase())
        ? `open when ${openWhenWords(letter)}`
        : when(letterDate(letter));
  // On a letter this person wrote: whether their partner has opened it yet.
  const mark = letter.from === "me" && !letter.locked ? (letter.openedAt ? "your partner opened it" : "not opened yet") : null;
  const unread = !letter.locked && !letter.openedAt && letter.from === "partner";
  return (
    <li data-soft={letter.id}>
      <button type="button" className="mail-letter" data-locked={letter.locked || undefined} data-unread={unread || undefined} onClick={(event) => onOpen(letter, rectOf(event.currentTarget.querySelector(".envelope-art")))}>
        {envelopeOf(letter, signature, { idle: !letter.openedAt })}
        <span className="mail-letter__title">{letter.title}</span>
        <span className="mail-letter__meta">
          {unread && <b className="mail-letter__new">new</b>}
          {meta}
        </span>
        {mark && <span className="mail-letter__mark" data-read={Boolean(letter.openedAt) || undefined}>{mark}</span>}
      </button>
    </li>
  );
}

// ---------- what's new ----------

/** Envelopes and folded notes, lying side by side as they came. Opened ones stay (open) until they leave the page. */
function NewTray({ letters, notes, signature, onOpenLetter, onOpenNote }) {
  const things = [...letters.map((item) => ({ item, letter: true, at: item.createdAt })), ...notes.map((item) => ({ item, letter: false, at: item.at }))].sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return (
    <section className="mail-new" aria-labelledby="mail-new-title">
      <h2 className="mail-title" id="mail-new-title">
        new for you
      </h2>
      <SoftList scale className="mail-tray" data-count={Math.min(3, things.length)}>
        {things.map(({ item, letter }, i) => (
          <li key={item.id} data-soft={item.id} style={{ "--i": i }}>
            <button
              type="button"
              className="mail-tray__one"
              data-kind={letter ? "letter" : "note"}
              onClick={(event) => (letter ? onOpenLetter : onOpenNote)(item, rectOf(event.currentTarget.querySelector(letter ? ".envelope-art" : ".note-art")))}
            >
              <span className="mail-tray__art" aria-hidden="true">
                {letter ? envelopeOf(item, signature, { idle: !item.openedAt }) : <NoteArt colour={item.colour} kind={item.kind} folded={!item.openedAt} size={104} line={0.72} />}
              </span>
              <span className="mail-tray__words">
                <span className="mail-tray__title">{item.title}</span>
                <span className="mail-tray__meta">{item.openedAt ? "opened just now" : letter ? letterKind(item) : when(item.at)}</span>
              </span>
            </button>
          </li>
        ))}
      </SoftList>
    </section>
  );
}

// ---------- the jar ----------

const ACT_MS = { pull: 920, back: 680, arrive: 1560, no: 640 };

/**
 * The note jar: a tap on it (or its button) pulls a note out, straight into the middle of the screen. Each
 * thing that happens to it is one `act` (jar.css); `act` from above is what the open note asks for.
 */
function JarIsland({ jar, fresh, from, act, onPull }) {
  const { current: feeling, open: openFeeling } = useDailyStyle();
  const art = useRef(null);
  const [playing, setPlaying] = useState(null);
  const timer = useRef(0);
  const data = jar.data;
  const total = data?.total ?? 0;
  const empty = jar.isSuccess && !total;
  const play = (name) => {
    clearTimeout(timer.current);
    setPlaying(null);
    requestAnimationFrame(() => setPlaying(name));
    timer.current = setTimeout(() => setPlaying(null), ACT_MS[name] + 30);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!act) return undefined;
    const wait = setTimeout(() => play(act.name), act.name === "no" ? 420 : 0);
    return () => clearTimeout(wait);
  }, [act]);
  // A note joined while they were looking: it drops in through the lid.
  const had = useRef(null);
  useEffect(() => {
    if (!jar.isSuccess) return;
    if (had.current != null && total > had.current) {
      play("arrive");
      setTimeout(() => haptic("light"), 610);
    }
    had.current = total;
  }, [jar.isSuccess, total]);

  const pull = () => {
    if (empty) {
      haptic("light");
      play("no");
      return;
    }
    play("pull");
    onPull(rectOf(art.current?.querySelector(".jar"), { x: 0.32, y: 0.14, w: 0.36, h: 0.12 }));
  };

  const line = jar.isPending ? "a little love is waiting…" : empty ? "new little notes are on their way" : fresh > 0 ? `${fresh === 1 ? "a new one" : `${fresh} new ones`} from ${from}` : "for the bright days, the “ugh” days, & everything in between.";
  const label = empty ? "the jar is filling up…" : fresh > 0 ? (fresh === 1 ? "pull your new note" : "pull a new note") : "pull a note";
  return (
    <section className="app-card mail-jar" id="note-jar" aria-labelledby="mail-jar-title" data-soft="jar" data-motion-region="" data-fresh={fresh > 0 || undefined} data-empty={empty || undefined}>
      <button type="button" ref={art} className="mail-jar__jar" onClick={pull} aria-label={empty ? "the note jar, filling up" : `the note jar: ${label}`}>
        <Jar total={total} fresh={fresh} act={playing} />
      </button>
      <div className="mail-jar__words">
        <h2 id="mail-jar-title" className="mail-jar__title">
          a little jar, just for u
        </h2>
        <p className="mail-jar__line" data-fresh={fresh > 0 || undefined}>
          {line}
        </p>
        <button type="button" className="mail-jar__pull" onClick={pull} data-empty={empty || undefined}>
          {label}
        </button>
        {!empty && <p className="mail-jar__facts">{jar.isPending ? " " : `${total} little ${total === 1 ? "note" : "notes"} inside`}</p>}
      </div>
      <button type="button" className="mail-jar__mood" style={feelVars(usFeeling(feeling?.feeling?.key)?.key)} onClick={openFeeling}>
        {usFeeling(feeling?.feeling?.key) ? <FeelingFace feeling={usFeeling(feeling.feeling.key).key} size={20} /> : <MoodFace />}
        {feeling?.feeling ? "picked for your mood" : "a note for your mood"}
        <Chevron />
      </button>
    </section>
  );
}
const MoodFace = () => (
  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
    <circle cx="8" cy="8" r="6" />
    <path d="M6 6.6v.5M10 6.6v.5M5.6 9.6q2.4 2 4.8 0" />
  </svg>
);
const Chevron = () => (
  <svg className="mail-chevron" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4.5 2.5 8 6 4.5 9.5" />
  </svg>
);

// ---------- writing ----------

/** The three things to write, and one pencil that wanders between them. */
function WriteRow({ onWrite }) {
  const choices = [
    { kind: "note", words: "a note", says: "send a note", art: <NoteArt colour="butter" /> },
    { kind: "letter", words: "a letter", says: "write a letter", art: <EnvelopeArt stock="airmail" seal="heart" className="mail-write-row__envelope" /> },
    { kind: "jar", words: "their jar", says: "fill your partner’s jar", art: <JarMini size={44} /> },
  ];
  return (
    <section className="mail-write-row" aria-label="write to your partner" data-soft="write" data-motion-region="">
      {choices.map(({ kind, words, says, art }) => (
        <button key={kind} type="button" className="mail-write-row__one" aria-label={says} onClick={() => onWrite({ kind })}>
          <span className="mail-write-row__art" aria-hidden="true">
            {art}
          </span>
          <span className="mail-write-row__words">{words}</span>
        </button>
      ))}
      <span className="mail-pencil" aria-hidden="true">
        <svg viewBox="0 0 32 32" width="28" height="28">
          <path d="M7.5 24.5 5.5 27l3-1Z" fill="var(--mat-ruby)" />
          <path d="M6 26.5 8 18.5 21 5.5a3 3 0 0 1 4.2 0l1.3 1.3a3 3 0 0 1 0 4.2L13.5 24Z" fill="var(--mat-gold)" />
          <path d="M6 26.5 8 18.5 13.5 24Z" fill="var(--mat-cream)" />
          <path d="M19 7.5 24.5 13l2-2a3 3 0 0 0 0-4.2l-1.3-1.3a3 3 0 0 0-4.2 0Z" fill="var(--mat-ruby)" />
          <path d="M6 26.5 8 18.5 21 5.5a3 3 0 0 1 4.2 0l1.3 1.3a3 3 0 0 1 0 4.2L13.5 24ZM8 18.5 13.5 24M18.5 8 24 13.5" fill="none" stroke="var(--mail-pencil-line)" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </span>
    </section>
  );
}

// ---------- the letters, the little notes ----------

/** A pile's name: how thick it is says how many you two have written, and the number says it exactly. */
function PileHead({ id, kind, title, count, side, onSide }) {
  return (
    <header className="mail-pile">
      <Bundle kind={kind} count={count} />
      <div className="mail-pile__words">
        <h2 className="mail-title" id={id}>
          {title}
        </h2>
        <p className="mail-pile__count">{count > 0 ? <><b>{count.toLocaleString("en-GB")}</b> between you<span className="sr-only">, {kind === "letters" ? "letters" : "little notes"}</span></> : "none yet"}</p>
      </div>
      {onSide && <Seg className="mail-pile__side" label={`whose ${kind}`} value={side} options={SIDES} onChange={onSide} />}
    </header>
  );
}

/** How many of a kind the two of them have written each other: the phone's own count, never less than what's here. */
export function exchanged(stats, kind, here) {
  const all = stats?.allTime;
  const both = all?.mine && all?.theirs ? Number(all.mine[kind] ?? 0) + Number(all.theirs[kind] ?? 0) : Number(stats?.[kind] ?? 0);
  return Math.max(here, Number.isFinite(both) ? both : 0);
}

const More = ({ words, onClick, open = false }) => (
  <button type="button" className="mail-more" data-open={open || undefined} onClick={onClick}>
    {words}
    <Chevron />
  </button>
);

let arrived = false; // the page's own coming in, once each time the app opens

export default function MailHome({ mail, stats, jar, jarAct, fresh, newIds, onOpenLetter, onOpenNote, onPull, onAllNotes, onWrite, onCancelNote, cancelling }) {
  const { letters, written, mascot, notes, sent, upcoming, signature, mySignature } = mail;
  const from = signature.toLowerCase();
  const unreadNotes = notes.filter((note) => !note.openedAt).length;
  const unreadLetters = letters.filter((letter) => !letter.locked && !letter.openedAt).length;
  const newLetters = letters.filter((letter) => newIds.has(letter.id));
  const newNotes = notes.filter((note) => newIds.has(note.id));
  // The jar's new notes count too, as on the tab's badge.
  const newCount = unreadNotes + unreadLetters + fresh;
  const showNew = newLetters.length + newNotes.length > 0;
  const allLetters = mascot ? [...letters, { id: "mascot", author: "mascot", kind: "note", title: mascot.title, mascot }] : letters;
  const openSent = (note, origin) => onOpenNote(note, origin, { sent: true });
  const [letterSide, setLetterSide] = useState("theirs");
  const [noteSide, setNoteSide] = useState("theirs");
  const [whole, setWhole] = useState(false);
  const [turned, setTurned] = useState(false); // a side was changed: from here on, sides slide
  const mineL = letterSide === "yours" && written.length > 0;
  const mineN = noteSide === "yours" && sent.length > 0;
  const shelf = mineL ? written : allLetters;
  const pad = mineN ? sent : notes;
  const nothing = !allLetters.length && !written.length && !notes.length && !sent.length && !upcoming.length;

  const body = useRef(null);
  useSoft(body);
  // The first time in: the page comes up once, a piece at a time.
  const [coming, setComing] = useState(() => !arrived);
  useEffect(() => {
    arrived = true;
    const timer = setTimeout(() => setComing(false), 900);
    return () => clearTimeout(timer);
  }, []);

  const subtitle = newCount > 0 ? `${newCount === 1 ? "something new" : `${newCount} new things`} from ${from} ♡` : nothing && !jar.data?.total ? "your little mailbox for two" : "all caught up. everything’s right here whenever you want it ♡";
  return (
    <>
      <header className="app-section__head mail-head">
        <h1 className="app-section__title">notes &amp; letters</h1>
        <p className="app-section__subtitle">{subtitle}</p>
      </header>
      <div ref={body} className={`app-section__body mail-body${turned ? " mail-turned" : ""}`} data-coming={coming || undefined}>
        {showNew && (
          <div key="new" data-soft="new" data-motion-region="">
            <NewTray letters={newLetters} notes={newNotes} signature={signature} onOpenLetter={onOpenLetter} onOpenNote={onOpenNote} />
          </div>
        )}
        <JarIsland key="jar" jar={jar} fresh={fresh} from={from} act={jarAct} onPull={onPull} />
        <WriteRow key="write" onWrite={onWrite} />

        {nothing ? (
          <section key="nothing" className="mail-nothing" data-soft="nothing">
            <DuoEmpty>{`nothing from ${from} yet, and nothing from you. the first letter lands here the moment it’s sealed`}</DuoEmpty>
          </section>
        ) : (
          <>
            <section key="letters" className="mail-letters" aria-labelledby="mail-letters-title" data-soft="letters" data-motion-region="">
              <PileHead id="mail-letters-title" kind="letters" title="letters" count={exchanged(stats, "letters", letters.length + written.length)} side={mineL ? "yours" : "theirs"} onSide={written.length > 0 ? (side) => { haptic("selection"); setTurned(true); setWhole(false); setLetterSide(side); } : null} />
              {shelf.length === 0 ? (
                <DuoEmpty className="mail-empty">{`no letters from ${from} yet. the first one lands here the moment it’s sealed`}</DuoEmpty>
              ) : (
                <SoftList key={mineL ? "yours" : "theirs"} scale className="mail-letters__grid" data-side={mineL ? "yours" : "theirs"}>
                  {(whole ? shelf : shelf.slice(0, LETTERS_ON_ROOT)).map((letter) => (
                    <LetterTile key={letter.id} letter={letter} signature={mineL ? mySignature : signature} onOpen={onOpenLetter} />
                  ))}
                </SoftList>
              )}
              {shelf.length > LETTERS_ON_ROOT && <More words={whole ? "fewer letters" : `all ${shelf.length} letters`} open={whole} onClick={() => setWhole(!whole)} />}
            </section>

            {upcoming.length > 0 && (
              <section key="upcoming" className="mail-upcoming" aria-labelledby="mail-upcoming-title" data-soft="upcoming">
                <h2 className="mail-title" id="mail-upcoming-title">
                  on its way to your partner
                </h2>
                <SoftList className="app-list mail-list">
                  {upcoming.map((note) => (
                    <li key={note.id} className="app-row mail-row mail-row--upcoming" data-soft={note.id}>
                      <div className="mail-row__button" role="group" aria-label={note.title}>
                        <span className="mail-row__art" aria-hidden="true">
                          <NoteArt colour={note.colour} kind={note.kind} waiting />
                        </span>
                        <span className="mail-row__text">
                          <strong>{note.title}</strong>
                          <span className="mail-row__preview">{note.body}</span>
                          <span className="mail-row__status">{onItsWay(note.at)}</span>
                        </span>
                        <button
                          type="button"
                          className="mail-row__cancel"
                          disabled={cancelling}
                          onClick={() => window.confirm(`Cancel “${note.title}”? It won’t reach your partner. ${DELETE_LINE}`) && onCancelNote(note.id)}
                        >
                          cancel
                        </button>
                      </div>
                    </li>
                  ))}
                </SoftList>
              </section>
            )}

            <section key="notes" className="mail-notes" aria-labelledby="mail-notes-title" data-soft="notes">
              <PileHead id="mail-notes-title" kind="notes" title="little notes" count={exchanged(stats, "notes", notes.length + sent.length)} side={mineN ? "yours" : "theirs"} onSide={sent.length > 0 ? (side) => { haptic("selection"); setTurned(true); setNoteSide(side); } : null} />
              {pad.length === 0 ? (
                <DuoEmpty className="mail-empty">nothing here yet. when a little note finds your phone, it’s kept right here too</DuoEmpty>
              ) : (
                <SoftList key={mineN ? "yours" : "theirs"} className="app-list mail-list" data-side={mineN ? "yours" : "theirs"}>
                  {pad.slice(0, NOTES_ON_ROOT).map((note) => (
                    <NoteRow key={note.id} note={note} unread={!mineN && !note.openedAt} sent={mineN} onOpen={mineN ? openSent : onOpenNote} />
                  ))}
                </SoftList>
              )}
              {!mineN && notes.length > NOTES_ON_ROOT && <More words={`all ${notes.length} little notes`} onClick={onAllNotes} />}
            </section>
          </>
        )}
      </div>
    </>
  );
}
