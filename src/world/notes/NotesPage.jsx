import { useEffect, useState } from "react";
import { Link, Navigate, useSearchParams } from "react-router";
import { useNotes, useOpenNote, useReactToNote } from "../../lib/notes.js";
import { useNames } from "../../lib/account.js";
import { Icon, Modal } from "../../shared/WorldPrimitives.jsx";
import PageLoader from "../../shared/PageLoader.jsx";
import MascotMascot from "../mascot/MascotMascot.jsx";
import ReactionBar, { ReactionMark } from "../../shared/ReactionBar.jsx";
import { isAppShell } from "../../lib/native.js";
import "./NotesPage.css";
import { phoneZone } from "../../../shared/timeZone.js";
import { clockFormat } from "../../../shared/phoneUnits.js";

const KIND = {
  note: { icon: "mail", label: "A LITTLE NOTE" },
  update: { icon: "star", label: "SOMETHING NEW" },
  surprise: { icon: "heart", label: "A LITTLE SURPRISE" },
};
// The clock as the phone has it (12 or 24 hours; shared/phoneUnits.js).
const when = { format: (date) => clockFormat({ day: "numeric", month: "long", timeZone: phoneZone() }).format(date) };

function NotesPageWeb() {
  const notes = useNotes();
  const open = useOpenNote();
  const react = useReactToNote();
  const names = useNames();
  const [params, setParams] = useSearchParams();
  const [reading, setReading] = useState(null);
  const list = notes.data?.notes ?? [];
  const note = list.find((item) => item.id === reading);

  useEffect(() => {
    document.title = "little notes for you ♡";
  }, []);
  // A tapped notification lands here with ?open=<id>.
  useEffect(() => {
    const id = params.get("open");
    if (!id || !notes.data) return;
    if (list.some((item) => item.id === id)) read(id);
    setParams({}, { replace: true });
  }, [params, notes.data]);

  function read(id) {
    react.reset();
    setReading(id);
    if (!list.find((item) => item.id === id)?.openedAt) open.mutate(id);
  }

  // Little notes are sealed items since phase 4a: without the core (this website, for now) they open in the app.
  if (notes.available && notes.isPending) return <PageLoader />;
  return (
    <div className="notes-page">
      <header className="section-heading notes-page__head">
        <div>
          <p className="micro-label">SENT STRAIGHT TO YOUR PHONE</p>
          <h1>
            Little notes <em>for you.</em>
          </h1>
          <p>Every note that finds your phone also waits here, so none of them get lost in notifications.</p>
        </div>
        <MascotMascot expression={notes.data?.unread ? "sparkle" : "happy"} size={84} />
      </header>
      {notes.isError ? (
        <div className="note-slip" role="alert">
          <p>Your notes couldn’t load.</p>
          <button className="text-link" onClick={() => notes.refetch()}>Try again</button>
        </div>
      ) : list.length === 0 ? (
        <div className="note-slip notes-page__empty">
          <p>
            {notes.available
              ? "Nothing here yet. When a little note is sent your way, it’ll be tucked right here ♡"
              : "Your little notes open in the ilov3u app: they’re end-to-end encrypted, so only your two phones can read them ♡"}
          </p>
        </div>
      ) : (
        <ul className="notes-page__list">
          {list.map((item, index) => (
            <li key={item.id} style={{ "--tilt": `${[-1, 0.8, -0.4, 1.2][index % 4]}deg` }}>
              <button className="notes-card" data-unread={!item.openedAt} onClick={() => read(item.id)}>
                <span className="notes-card__mark" aria-hidden="true"><Icon name={KIND[item.kind]?.icon ?? "mail"} size={19} /></span>
                <span className="notes-card__text">
                  <span className="micro-label">
                    {KIND[item.kind]?.label ?? "A LITTLE NOTE"} · {when.format(new Date(item.at))}
                  </span>
                  <strong>{item.title}</strong>
                  <span className="notes-card__preview">{item.body}</span>
                </span>
                {!item.openedAt && <span className="notes-card__new">new</span>}
                <ReactionMark reaction={item.reaction} className="notes-card__reaction" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {note && (
        <Modal title={note.title} onClose={() => setReading(null)} className="letter-modal notes-dialog">
          <article className="notes-dialog__paper">
            <p className="micro-label">{KIND[note.kind]?.label ?? "A LITTLE NOTE"} · {when.format(new Date(note.at))}</p>
            {note.body.split(/\n{2,}/).map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
            <p className="notes-dialog__signoff">— {names.signature}</p>
            <ReactionBar
              what="this note"
              reaction={note.reaction}
              onReact={(reaction) => react.mutate({ id: note.id, reaction })}
              error={react.isError && react.variables?.id === note.id ? "That reaction didn’t save. Try again?" : null}
            />
            <div className="notes-dialog__actions">
              {note.link && (
                <Link className="button-plum" to={note.link} onClick={() => setReading(null)}>
                  Go see it <Icon name="arrow" size={16} />
                </Link>
              )}
              <button className="button-paper" onClick={() => setReading(null)}>
                Fold it back up
              </button>
            </div>
          </article>
        </Modal>
      )}
    </div>
  );
}

/**
 * Inside the app, little notes live in the notes & letters tab (MailSection); the website keeps this page.
 * Old links and notifications (?open=<id>) land there with that one open.
 */
export default function NotesPage() {
  const [params] = useSearchParams();
  if (!isAppShell()) return <NotesPageWeb />;
  const id = params.get("open");
  return <Navigate replace to={id ? `/world/mail?note=${encodeURIComponent(id)}` : "/world/mail"} />;
}
