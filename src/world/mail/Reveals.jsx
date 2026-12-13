import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useOpenNote, useReactToNote } from "../../lib/notes.js";
import { haptic } from "../../lib/native.js";
import { EditPencil } from "../../shared/edit/EditPencil.jsx";
import ReactionBar from "../../shared/ReactionBar.jsx";
import { Icon } from "../../shared/WorldPrimitives.jsx";
import { EnvelopeOpening, toneFor } from "./Envelope.jsx";
import JarMini from "./JarMini.jsx";
import { JarPaper, LetterPaper, MessagePaper, NotePaper, SealedPaper } from "./Papers.jsx";
import { RevealCard, SweptPaper, rectOf, reducedMotion } from "./Reveal.jsx";
import { useDeleteNote, useOpenLetter, useReactToLetter } from "./useMail.js";
import { DELETE_LINE } from "./mailItems.js";
import { WaxSeal } from "./art.jsx";
import { receiptOf } from "./MailHome.jsx";

// What opens in the middle of the screen in notes & letters (inside RevealLayer): a note from the
// jar, a little note, a letter. Each is its paper (Papers.jsx) and, once it has unfolded, what goes
// under it: the reader's reaction, and for the jar "another one". On a note or letter this person
// sent, the partner's reaction shows (only the partner changes it); their own letters carry the
// pencil and their own notes a delete. ("Save to our memories" comes back when memories are items,
// phase 5.)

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

export function JarReveal({ entry, onAnother, onReact }) {
  const cards = useRef(null);
  const [shownKey, setShownKey] = useState(null);
  const [ghost, setGhost] = useState(null);
  const shown = shownKey === entry.key && Boolean(entry.note);

  const another = (event) => {
    const card = cards.current?.querySelector(".reveal-card");
    const box = cards.current?.getBoundingClientRect();
    const rect = rectOf(card);
    if (rect && box && entry.note) setGhost({ key: entry.key, entry, rect: { ...rect, left: rect.left - box.left, top: rect.top - box.top } });
    onAnother(rectOf(event.currentTarget.querySelector(".jar-mini"), { x: 0.3, y: 0.15, w: 0.4, h: 0.2 }));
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
          <RevealCard key={entry.key} mode="rise" origin={entry.origin} onShown={() => setShownKey(entry.key)} paper={() => (
            <MessagePaper title="the jar is filling up…">
              <p>new little notes are on their way. one small note at a time, written just for u ♡</p>
            </MessagePaper>
          )} />
        ) : entry.note ? (
          <RevealCard key={entry.key} origin={entry.origin} onShown={() => { setShownKey(entry.key); haptic("light"); }} paper={() => <JarPaper entry={entry} />} />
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
          {entry.status !== "empty" && (
            <button type="button" className="mail-reveal__pill mail-reveal__pill--jar" onClick={another}>
              <JarMini />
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
  // A note to this person counts as read; one they sent stays as their partner left it.
  useEffect(() => {
    if (marked.current || sent || note.openedAt) return;
    marked.current = true;
    open.mutate(note.id);
  }, [note.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="mail-reveal__cards">
        <RevealCard origin={origin} onShown={() => setShown(true)} paper={() => <NotePaper note={note} signature={signature} />} />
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

export function LetterReveal({ letter, signature, origin, onEdit }) {
  const open = useOpenLetter();
  const react = useReactToLetter();
  const mascot = letter.author === "mascot";
  const mine = letter.from === "me";
  // A sealed letter opens with its envelope the first time (for its writer, once per visit).
  const [stage, setStage] = useState(() =>
    letter.locked
      ? { phase: "sealed", origin }
      : !letter.openedAt && !mascot && !reducedMotion() && !(mine && openedHere.has(letter.id))
        ? { phase: "envelope", origin: null, envelope: true }
        : { phase: "paper", origin },
  );
  const [shown, setShown] = useState(false);
  // The words come line by line the first time it's opened (2l), in its writer's hand.
  const [firstTime] = useState(() => !letter.locked && !mascot && !reducedMotion() && (mine ? !openedHere.has(letter.id) : !letter.openedAt));
  const receipt = mine && !mascot ? receiptOf(letter) : null;
  // Its time came while it was open, sealed (the phone caught up after the link opened it): the
  // envelope opens now, as it would have.
  useEffect(() => {
    if (letter.locked || stage.phase !== "sealed") return;
    setShown(false);
    setStage(!letter.openedAt && !mascot && !reducedMotion() ? { phase: "envelope", origin: null, envelope: true } : { phase: "paper", origin: null });
  }, [letter.locked]); // eslint-disable-line react-hooks/exhaustive-deps
  const marked = useRef(false);
  useEffect(() => {
    if (letter.locked || mascot || marked.current) return;
    marked.current = true;
    if (mine) openedHere.add(letter.id);
    else if (!letter.openedAt) open.mutate(letter.id);
  }, [letter.id, letter.locked]); // eslint-disable-line react-hooks/exhaustive-deps

  const edit = mine && <EditPencil label="edit this letter" onClick={() => onEdit(letter)} />;
  const reactable = !mascot && !letter.locked;
  return (
    <>
      <div className="mail-reveal__cards">
        {stage.phase === "sealed" ? (
          <RevealCard mode="rise" origin={stage.origin} onShown={() => setShown(true)} paper={() => <SealedPaper letter={letter} mine={mine} signature={signature} />} />
        ) : (
          <RevealCard
            origin={stage.origin}
            hold={stage.phase === "envelope"}
            sticker={mascot ? "✦" : "heart"}
            onShown={() => setShown(true)}
            paper={() => <LetterPaper letter={letter} signature={signature} reveal={firstTime && stage.phase === "paper"} />}
          />
        )}
        {stage.envelope && (
          <EnvelopeOpening
            tone={toneFor(letter)}
            seal={letter.seal ?? "heart"}
            origin={origin}
            leaving={stage.phase !== "envelope"}
            onDone={(paper) => {
              setStage({ phase: "paper", origin: paper, envelope: true });
              setTimeout(() => setStage((current) => ({ ...current, envelope: false })), 520);
            }}
          />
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
            note={mine ? (letter.reaction ? "their reaction ♡ only they can change it." : letter.openedAt ? "they opened it, and haven’t reacted yet." : "they haven’t opened it yet.") : null}
            error={react.isError ? "that reaction didn’t save. try again?" : null}
          />
        )}
        {receipt && (
          <p className="receipt" data-opened={receipt.opened || undefined} data-testid="letter-receipt">
            <WaxSeal seal={letter.seal ?? "heart"} size={22} broken={receipt.opened} />
            {receipt.line}
          </p>
        )}
        {edit && <div className="mail-reveal__row">{edit}</div>}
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
        <RevealCard mode="rise" origin={origin} onShown={() => setShown(true)} paper={() => (
          <MessagePaper title={title}>
            <p>{text}</p>
          </MessagePaper>
        )} />
      </div>
      <After shown={shown} />
    </>
  );
}
