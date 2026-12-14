import { useEffect, useState } from "react";
import { Navigate, useSearchParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { useMail, useOpenLetter, useReactToLetter } from "../mail/useMail.js";
import PageLoader from "../../shared/PageLoader.jsx";
import MascotMascot from "../mascot/MascotMascot.jsx";
import { Modal } from "../../shared/WorldPrimitives.jsx";
import { HEART } from "../../../shared/reactions.js";
import ReactionBar from "../../shared/ReactionBar.jsx";
import { isAppShell } from "../../lib/native.js";
import "./LettersPage.css";
import { phoneZone } from "../../../shared/timeZone.js";

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: phoneZone(),
});

function Envelope({ title, from, onOpen, unread, locked, unlockAt, tone, reaction }) {
  return (
    <button
      type="button"
      className="envelope"
      data-tone={tone}
      onClick={onOpen}
      disabled={locked}
    >
      <span className="envelope__flap" aria-hidden="true" />
      {/* The reader's reaction becomes the wax seal. */}
      <span className="envelope__seal" data-reaction={reaction ? (reaction === HEART ? "heart" : "emoji") : undefined} aria-hidden="true">
        {reaction === HEART ? "♥" : reaction ?? "♡"}
      </span>
      <span className="envelope__title">{title}</span>
      <span className="envelope__from">
        {locked ? `Opens ${dateFormat.format(new Date(unlockAt))}` : from}
      </span>
      {unread && !locked && <span className="envelope__new">new</span>}
      {reaction && <span className="sr-only">{reaction === HEART ? ", you hearted this" : `, you reacted ${reaction}`}</span>}
    </button>
  );
}

function LetterSheet({ letter, onClose, reactions }) {
  return (
    <Modal title={letter.title} onClose={onClose} className="letter-modal">
      <article className="letter-paper">
        {letter.author === "mascot" && (
          <p className="letter-mascot-label">
            A NOTE FROM YOUR MASCOT
          </p>
        )}
        <div className="letter__body">
          {letter.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
        {letter.signoff && <p className="letter__signoff">{letter.signoff}</p>}
        {reactions}
        <button className="button-paper" onClick={onClose}>
          Fold it back up
        </button>
      </article>
    </Modal>
  );
}

function LettersPageWeb() {
  // Letters are sealed items since phase 4a: read through the core (the app's), never the server.
  const mail = useMail();
  const markOpen = useOpenLetter();
  const react = useReactToLetter();
  const [reading, setReading] = useState(null);
  const [params, setParams] = useSearchParams();

  // A letter's notification lands here with ?open=<id> and opens that letter (once it's ready).
  useEffect(() => {
    const id = params.get("open");
    if (!id || mail.pending) return;
    const letter = mail.letters.find((item) => item.id === id && !item.locked);
    if (letter) {
      if (!letter.openedAt) markOpen.mutate(letter.id);
      setReading(letter);
    }
    setParams({}, { replace: true });
  }, [params, mail.pending, mail.letters]); // eslint-disable-line react-hooks/exhaustive-deps

  if (mail.pending) return <PageLoader />;
  if (mail.error)
    return <p>Letters didn't load. Try again in a moment.</p>;

  const { signature, mascot, letters: toMe } = mail;
  const list = toMe;

  function open(letter) {
    react.reset();
    if (letter.id && !letter.openedAt) markOpen.mutate(letter.id);
    setReading(letter);
  }

  return (
    <div className="letters">
      <h1 className="letters__title">Letters</h1>
      <p className="letters__intro">
        Things people wanted you to read, folded and sealed.
      </p>

      <div className="letters__grid">
        {toMe.map((letter) => (
          <Envelope
            key={letter.id}
            tone="pink"
            title={letter.title}
            from={`from ${signature}`}
            unread={!letter.openedAt}
            locked={letter.locked}
            unlockAt={letter.unlockAt}
            reaction={letter.reaction}
            onOpen={() =>
              open({
                id: letter.id,
                openedAt: letter.openedAt,
                from: letter.from,
                author: "giver",
                title: letter.title,
                paragraphs: (letter.body ?? "").split(/\n{2,}/),
              })
            }
          />
        ))}
        {mascot && <Envelope
          tone="night"
          title={mascot.title}
          from="from your mascot"
          onOpen={() =>
            open({
              author: "mascot",
              title: mascot.title,
              paragraphs: mascot.body,
              signoff: mascot.signoff,
            })
          }
        />}
      </div>

      {toMe.length === 0 && (
        <p className="letters__empty">
          {mail.available
            ? `${signature}'s letter is still being written. It'll appear here the moment it's sealed.`
            : `${signature}'s letters open in the ilov3u app: they're end-to-end encrypted, so only your two phones can read them.`}
        </p>
      )}

      <AnimatePresence>
        {reading && (
          <LetterSheet
            letter={reading}
            onClose={() => setReading(null)}
            reactions={
              reading.id && (
                <ReactionBar
                  what="this letter"
                  reaction={list.find((l) => l.id === reading.id)?.reaction ?? null}
                  onReact={(reaction) => react.mutate({ id: reading.id, reaction })}
                  readOnly={reading.from === "me"}
                  note={reading.from === "me" ? "Your partner’s reaction to your letter: only they change it." : null}
                  error={react.isError ? "That reaction didn’t save. Try again?" : null}
                />
              )
            }
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * Inside the app, letters live in the notes & letters tab (MailSection); the website keeps this page.
 * Old links and notifications (?open=<id>) land there with that one open.
 */
export default function LettersPage() {
  const [params] = useSearchParams();
  if (!isAppShell()) return <LettersPageWeb />;
  const id = params.get("open");
  return <Navigate replace to={id ? `/world/mail?letter=${encodeURIComponent(id)}` : "/world/mail"} />;
}
