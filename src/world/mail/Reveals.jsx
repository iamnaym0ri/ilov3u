import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useOpenNote, useReactToNote } from "../../lib/notes.js";
import { haptic } from "../../lib/native.js";
import { PencilIcon } from "../../shared/edit/EditPencil.jsx";
import ReactionBar from "../../shared/ReactionBar.jsx";
import { Icon } from "../../shared/WorldPrimitives.jsx";
import EnvelopeArt, { lookOf } from "./Envelope.jsx";
import { JarMini } from "./Jar.jsx";
import LetterScene from "./LetterScene.jsx";
import { JarPaper, LetterPaper, MessagePaper, NOTE_DATA, NoteBack, NotePaper, SealedWords, jarPaperOf } from "./Papers.jsx";
import { NoteSlip } from "./home/Notes.jsx";
import { pairOf, useMailPeople } from "./people.js";
import { FoldCard, SweptPaper, rectOf, reducedMotion, useLeaving, wayHere } from "./Reveal.jsx";
import { CARRY, LEAVE, MOVE, again, during, lift, mix, putBack, sampled, together } from "./flight.js";
import { useDeleteLetter, useDeleteNote, useOpenLetter, useReactToLetter } from "./useMail.js";
import { DELETE_LINE } from "./mailItems.js";
import SaveMemory from "../chat/SaveMemory.jsx";

// What opens in the middle of the screen in notes & letters (inside RevealLayer): a note from the
// jar, a little note, a letter. Each is its paper (Papers.jsx) and, once it has opened, what goes
// under it: the reader's reaction, and for the jar "another one". On a note or letter this person
// sent, the partner's reaction shows (only the partner changes it); their own letters carry the
// pencil and their own notes a delete. All three can be kept in our memories (chat/SaveMemory.jsx).

// The writer sees their own sealed letter open the way their partner will, once per visit.
const openedHere = new Set();

/** What goes under a paper: hidden (but holding its space) until the paper has opened. */
function After({ shown, children }) {
  return (
    <div className="mail-reveal__after" data-shown={shown || undefined} aria-hidden={!shown || undefined} inert={!shown}>
      {children}
    </div>
  );
}

// ---------- the jar ----------

export function JarReveal({ entry, home, onHome, onAnother, onReact }) {
  const cards = useRef(null);
  const [shownKey, setShownKey] = useState(null);
  const [ghost, setGhost] = useState(null);
  const shown = shownKey === entry.key && Boolean(entry.note);

  const another = (event) => {
    const card = cards.current?.querySelector(".reveal-card");
    const box = cards.current?.getBoundingClientRect();
    const rect = rectOf(card);
    if (rect && box && entry.note) setGhost({ key: entry.key, entry, rect: { ...rect, left: rect.left - box.left, top: rect.top - box.top } });
    onAnother(rectOf(event.currentTarget.querySelector(".jar-mini"), { x: 0.1, y: 0, w: 0.8, h: 0.5 }));
  };

  const after =
    entry.status === "empty" ? null : (
      <ReactionBar
        what="this note"
        reaction={entry.reaction ?? null}
        onReact={onReact}
        error={entry.reactionError ?? (entry.status === "failed" ? entry.error : null)}
      />
    );

  return (
    <>
      <div ref={cards} className="mail-reveal__cards" data-status={entry.status}>
        {ghost && <SweptPaper key={ghost.key} rect={ghost.rect} paper={() => <JarPaper entry={ghost.entry} />} onGone={() => setGhost(null)} />}
        {entry.status === "empty" ? (
          <FoldCard key={entry.key} folded={false} origin={entry.origin} home={home} onHome={onHome} onShown={() => setShownKey(entry.key)} paper={() => (
            <MessagePaper title="the jar is filling up…">
              <p>new little notes are on their way. one small note at a time, written just for you ♡</p>
            </MessagePaper>
          )} />
        ) : entry.note ? (
          <FoldCard key={entry.key} foldBack origin={entry.origin} home={home} onHome={onHome} stock={{ "data-jar": jarPaperOf(entry.note.id) }} onShown={() => { setShownKey(entry.key); haptic("light"); }} paper={() => <JarPaper entry={entry} />} />
        ) : (
          <div key={`${entry.key}-finding`} className="jar-finding" role="status">
            <span className="jar-finding__note" aria-hidden="true" />
            <span>finding a little note for u…</span>
          </div>
        )}
      </div>
      <After shown={shown || entry.status === "empty"}>
        {after}
        <div className="mail-reveal__row">
          {entry.note && <SaveMemory key={entry.note.id} sourceId={entry.note.id} what="note" />}
          {entry.status !== "empty" && (
            <button type="button" className="mail-reveal__pill mail-reveal__pill--jar" onClick={another}>
              <JarMini size={24} />
              another one <span aria-hidden="true">♡</span>
            </button>
          )}
        </div>
      </After>
    </>
  );
}

// ---------- a little note ----------

export function NoteReveal({ note, sent = false, signature, origin, onClose, onDeleted }) {
  const open = useOpenNote();
  const react = useReactToNote();
  const remove = useDeleteNote();
  const marked = useRef(false);
  const [shown, setShown] = useState(false);
  // Still folded in its row when it was tapped: it opens; read before, the open sheet just comes up.
  const [folded] = useState(() => !sent && !note.openedAt);
  // A note to this person counts as read; one they sent stays as their partner left it.
  useEffect(() => {
    if (marked.current || sent || note.openedAt) return;
    marked.current = true;
    open.mutate(note.id);
  }, [note.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="mail-reveal__cards">
        <FoldCard
          folded={folded}
          origin={origin}
          {...(note.look === 2 ? { className: "reveal-card--cut", back: <NoteBack note={note} /> } : { className: "note-art", stock: { "data-note": NOTE_DATA[note.colour] ?? "butter" } })}
          lying={origin && <NoteSlip note={note} folded={folded} flip={sent} />}
          onShown={() => setShown(true)} paper={() => <NotePaper note={note} signature={signature} />} />
      </div>
      <After shown={shown}>
        <ReactionBar
          what="this note"
          reaction={note.reaction ?? null}
          onReact={(reaction) => {
            haptic("light");
            react.mutate({ id: note.id, reaction });
          }}
          readOnly={sent}
          note={
            sent
              ? note.reaction
                ? "their reaction ♡ only they can change it."
                : note.openedAt
                  ? "your partner read it, and hasn’t reacted yet."
                  : "your partner hasn’t opened it yet."
              : null
          }
          error={react.isError && react.variables?.id === note.id ? "that reaction didn’t save. try again?" : null}
        />
        <div className="mail-reveal__row">
          <SaveMemory sourceId={note.id} what="note" />
          {sent && (
            <button
              type="button"
              className="mail-reveal__pill"
              disabled={remove.isPending}
              onClick={() =>
                window.confirm(`Delete “${note.title}” for both of you? ${DELETE_LINE}`) &&
                remove.mutate(note.id, {
                  onSuccess: () => {
                    onDeleted?.();
                    onClose?.();
                  },
                })
              }
            >
              delete for both
            </button>
          )}
          {note.link && (
            <Link className="mail-reveal__pill mail-reveal__pill--go" to={note.link} onClick={() => onClose?.()}>
              go see it <Icon name="arrow" size={16} />
            </Link>
          )}
        </div>
      </After>
    </>
  );
}

// ---------- a letter ----------

/**
 * A dated letter that isn't ready yet: its envelope comes up as it is, wrapped and under its gold seal, and
 * the day it opens stands beneath. A tap on it and it shakes its head.
 */
function SealedLetter({ letter, mine, signature, origin, onShown }) {
  const people = useMailPeople();
  const env = useRef(null);
  const words = useRef(null);
  const moving = useRef(null);
  const [no, setNo] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const travel = (ms, way, here) => {
    const node = env.current;
    return together([
      node.animate(
        sampled(ms, (t) => {
          const p = here(t);
          const up = way.far ? 0 : Math.sin(Math.PI * p) * Math.min(46, Math.abs(way.dy) * 0.12 + 12);
          return { transform: `translate3d(${(way.dx * (1 - p)).toFixed(2)}px, ${(way.dy * (1 - p) - up).toFixed(2)}px, 0) scale(${mix(way.k, 1, p).toFixed(4)})`, opacity: way.far ? during(p, 0, 0.5) : 1 };
        }),
        { duration: ms, fill: "both", easing: "linear" },
      ),
    ]);
  };
  useLayoutEffect(() => {
    if (reducedMotion()) {
      onShown?.();
      return undefined;
    }
    lift(origin);
    const run = travel(480, wayHere(env.current.getBoundingClientRect(), origin), (t) => during(t, 0, 480, CARRY));
    [...words.current.children].forEach((node, i) => run.all.push(node.animate([{ opacity: 0, transform: "translate3d(0, 10px, 0)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 260 + i * 48, fill: "both", easing: "cubic-bezier(0.22, 1, 0.36, 1)" })));
    moving.current = run;
    const timer = setTimeout(() => onShown?.(), 520);
    return () => {
      clearTimeout(timer);
      putBack(origin);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLeaving(() => {
    if (leaving) return 0;
    setLeaving(true);
    moving.current?.drop();
    const to = again(origin);
    const way = wayHere(env.current.getBoundingClientRect(), to);
    if (way.far) way.dy = 50;
    travel(380, way, (t) => 1 - during(t, 40, 380, way.far ? LEAVE : MOVE));
    words.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: "both", easing: "ease-in" });
    setTimeout(() => putBack(origin), 350);
    return 390;
  });
  return (
    <div className="sealed">
      <button
        ref={env}
        type="button"
        className="sealed__envelope reveal-card"
        aria-label="still sealed"
        onClick={() => {
          haptic("light");
          setNo((n) => n + 1);
        }}
      >
        <span key={no} className="sealed__shake" data-no={no > 0 || undefined}>
          <EnvelopeArt {...lookOf(letter, signature, people)} idle />
        </span>
      </button>
      <div ref={words} className="sealed__words">
        <SealedWords letter={letter} mine={mine} signature={signature} />
      </div>
    </div>
  );
}

export function LetterReveal({ letter, signature, origin, onEdit, onDeleted }) {
  const people = useMailPeople();
  const remove = useDeleteLetter();
  const open = useOpenLetter();
  const react = useReactToLetter();
  const mine = letter.from === "me";
  // A sealed letter breaks its wax the first time (for its writer, once per visit).
  const first = () => !letter.openedAt && !(mine && openedHere.has(letter.id));
  const [stage, setStage] = useState(() => (letter.locked ? { phase: "sealed", origin } : { phase: "letter", sealed: first(), origin }));
  const [shown, setShown] = useState(false);
  // Its time came while it was open, sealed (the phone caught up after the link opened it): the
  // envelope opens now, as it would have.
  useEffect(() => {
    if (letter.locked || stage.phase !== "sealed") return;
    setShown(false);
    setStage({ phase: "letter", sealed: first(), origin: null });
  }, [letter.locked]); // eslint-disable-line react-hooks/exhaustive-deps
  const marked = useRef(false);
  useEffect(() => {
    if (letter.locked || marked.current) return;
    marked.current = true;
    if (mine) openedHere.add(letter.id);
    else if (!letter.openedAt) open.mutate(letter.id);
  }, [letter.id, letter.locked]); // eslint-disable-line react-hooks/exhaustive-deps

  const edit = mine;
  const reactable = !letter.locked;
  return (
    <>
      <div className="mail-reveal__cards">
        {stage.phase === "sealed" ? (
          <SealedLetter letter={letter} mine={mine} signature={signature} origin={stage.origin} onShown={() => setShown(true)} />
        ) : (
          <LetterScene look={lookOf(letter, signature, people)} sealed={stage.sealed} origin={stage.origin} reaction={letter.reaction ?? null} onShown={() => setShown(true)} paper={() => <LetterPaper letter={letter} signature={signature} pair={pairOf(letter, people)} />} />
        )}
      </div>
      <After shown={shown}>
        {reactable && (
          <ReactionBar
            what="this letter"
            reaction={letter.reaction ?? null}
            onReact={(reaction) => {
              haptic("light");
              react.mutate({ id: letter.id, reaction });
            }}
            readOnly={mine}
            note={mine ? (letter.reaction ? "their reaction ♡ only they can change it." : letter.openedAt ? "your partner opened it, and hasn’t reacted yet." : "your partner hasn’t opened it yet.") : null}
            error={react.isError ? "that reaction didn’t save. try again?" : null}
          />
        )}
        <div className="mail-reveal__row">
          {!letter.locked && <SaveMemory sourceId={letter.id} />}
          {edit && (
            <>
            <button type="button" className="mail-reveal__pill" onClick={() => onEdit(letter)}>
              <PencilIcon size={15} /> edit
            </button>
            <button type="button" className="mail-reveal__pill" disabled={remove.isPending} onClick={() => window.confirm(`Delete “${letter.title}” for both of you? ${DELETE_LINE}`) && remove.mutate(letter.id, { onSuccess: () => onDeleted?.() })}>
              delete for both
            </button>
            </>
          )}
        </div>
      </After>
    </>
  );
}

// ---------- a quiet message (something that isn't there any more) ----------

export function MessageReveal({ title, text, origin }) {
  const [shown, setShown] = useState(false);
  return (
    <>
      <div className="mail-reveal__cards">
        <FoldCard folded={false} origin={origin} onShown={() => setShown(true)} paper={() => (
          <MessagePaper title={title}>
            <p>{text}</p>
          </MessagePaper>
        )} />
      </div>
      <After shown={shown} />
    </>
  );
}
