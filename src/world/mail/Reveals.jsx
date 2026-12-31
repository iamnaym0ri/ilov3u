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
import { JarPaper, LetterPaper, MessagePaper, SealedWords, jarPaperOf } from "./Papers.jsx";
import NoteFlight from "./NoteFlight.jsx";
import { pairOf, useMailPeople } from "./people.js";
import { FoldCard, SweptPaper, rectOf, reducedMotion, useLeaving, wayHere } from "./Reveal.jsx";
import { ajar, atRest, course, gateway, homeOf, lift, putBack, resting, sampled, together } from "./flight.js";
import { useDeleteLetter, useDeleteNote, useOpenLetter, useReactToLetter } from "./useMail.js";
import { DELETE_LINE } from "./mailItems.js";
import SaveMemory from "../chat/SaveMemory.jsx";

// What opens in the middle of the screen in notes & letters (inside RevealLayer): a note from the
// jar, a little note, a letter. Each is its paper (Papers.jsx) and, once it has opened, what goes
// under it: the reader's reaction, and for the jar "another one". On a note or letter this person
// sent, the partner's reaction shows (only the partner changes it); their own letters carry the
// pencil and their own notes a delete. All three can be kept in our memories (chat/SaveMemory.jsx).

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
  // Still in its envelope where it lay when it was tapped: it opens on the way.
  const [shut] = useState(() => !note.openedAt);
  const [there, setThere] = useState(false);
  // A note to this person counts as read once it lies open (closed before that, it goes back into its envelope and still waits); one
  // they sent stays as their partner left it.
  useEffect(() => {
    if (!there || marked.current || sent || note.openedAt) return;
    marked.current = true;
    open.mutate(note.id);
  }, [there, note.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="mail-reveal__cards">
        <NoteFlight note={note} signature={signature} origin={origin} shut={shut} waits={sent && !note.openedAt} onShown={() => setShown(true)} onOpen={() => setThere(true)} />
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
  const leaving = useRef(false);
  const rest = useRef(null); // where it lies here
  /** Off to `to` from where it is, with the speed it has (flight.js course): its middle, its size, and how far the window is. */
  const fly = (to, ms, from = null, pull = null) => {
    const before = moving.current;
    const now = from ? resting(from) : before.now();
    if (pull) now.y.v += pull.v;
    const { is, state } = course(now, to, ms);
    const run = together([
      env.current.animate(sampled(ms, (t) => ({ transform: `translate3d(${is("x", t).toFixed(2)}px, ${is("y", t).toFixed(2)}px, 0) scale(${is("k", t).toFixed(5)})`, opacity: Math.min(1, Math.max(0, is("o", t))) }), 14), { duration: ms, fill: "both", easing: "linear" }),
      ...gateway(env.current, ms, (t) => is("s", t), 14),
    ]);
    before?.run.drop();
    if (before) run.goOn();
    moving.current = { run, now: () => state(Number(run.all[0].currentTime) || 0) };
    return run.finished;
  };
  const REST = { x: 0, y: 0, k: 1, o: 1, s: 0 };
  /** Where it lies in the list, seen from where it lies here. */
  const placeOf = (way, el) => ({ x: way.dx, y: way.dy, k: way.k, o: way.far ? 0 : 1, s: el ? ajar(el) : 0 });
  useLayoutEffect(() => {
    if (reducedMotion()) {
      onShown?.();
      return undefined;
    }
    lift(origin);
    rest.current = atRest(env.current);
    fly(REST, 560, placeOf(wayHere(rest.current, origin), origin?.el));
    [...words.current.children].forEach((node, i) => node.animate([{ opacity: 0, transform: "translate3d(0, 10px, 0)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: 200 + i * 48, fill: "both", easing: "cubic-bezier(0.22, 1, 0.36, 1)" }));
    const timer = setTimeout(() => onShown?.(), 380);
    return () => {
      clearTimeout(timer);
      putBack(origin);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useLeaving((pull) => {
    if (leaving.current) return 0;
    leaving.current = true;
    const to = homeOf(origin, env.current);
    const way = wayHere({ ...rest.current, top: rest.current.top + (pull?.y ?? 0) }, to);
    if (way.far) way.dy = 60;
    fly(placeOf(way, to?.el), 520, null, pull)
      .then(() => {
        // There, the one in the list takes over, in the same frame.
        if (env.current) env.current.style.visibility = "hidden";
        putBack(origin);
      })
      .catch(() => {});
    const seen = getComputedStyle(words.current).opacity;
    words.current.animate([{ opacity: seen }, { opacity: 0 }], { duration: 160, fill: "both", easing: "ease-in" });
    return { ms: 570, clear: [0, 300], held: true };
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
  // It opens the way it lies in the list: closed as long as its reader hasn't opened it (for its writer too), or open.
  const first = () => !letter.openedAt;
  const [stage, setStage] = useState(() => (letter.locked ? { phase: "sealed", origin } : { phase: "letter", sealed: first(), origin }));
  const [shown, setShown] = useState(false);
  // Its time came while it was open, sealed (the phone caught up after the link opened it): the
  // envelope opens now, as it would have.
  useEffect(() => {
    if (letter.locked || stage.phase !== "sealed") return;
    setShown(false);
    setStage({ phase: "letter", sealed: first(), origin: null });
  }, [letter.locked]); // eslint-disable-line react-hooks/exhaustive-deps
  // It counts as opened once the letter lies open: closed before that, the wax is whole again and it still waits.
  const [there, setThere] = useState(false);
  const marked = useRef(false);
  useEffect(() => {
    if (!there || letter.locked || mine || marked.current || letter.openedAt) return;
    marked.current = true;
    open.mutate(letter.id);
  }, [there, letter.id, letter.locked]); // eslint-disable-line react-hooks/exhaustive-deps

  const edit = mine;
  const reactable = !letter.locked;
  return (
    <>
      <div className="mail-reveal__cards">
        {stage.phase === "sealed" ? (
          <SealedLetter letter={letter} mine={mine} signature={signature} origin={stage.origin} onShown={() => setShown(true)} />
        ) : (
          <LetterScene look={lookOf(letter, signature, people)} sealed={stage.sealed} origin={stage.origin} reaction={letter.reaction ?? null} onShown={() => setShown(true)} onOpen={() => setThere(true)} paper={() => <LetterPaper letter={letter} signature={signature} pair={pairOf(letter, people)} />} />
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
