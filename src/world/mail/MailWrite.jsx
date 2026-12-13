import { useEffect, useState } from "react";
import { EditField, EditSheet } from "../../shared/edit/EditPencil.jsx";
import { ReactionMark } from "../../shared/ReactionBar.jsx";
import { useJarEdit, useJarNotes } from "./useMail.js";
import { onItsWay } from "./format.js";
import { DELETE_LINE } from "./mailItems.js";

// Filling the partner's note jar (the same on both phones). Letters and little notes are written
// in Ritual.jsx since 2l (the letter's ritual, the sticky note and the ticket); the jar keeps its
// sheet. Each is a sealed item through the core (useMail.js); the partner's phone gets a content
// push and words it itself.

function Count({ value, max }) {
  return <span className="mail-count" data-near={value > max * 0.9 || undefined}>{value}/{max}</span>;
}

// ---------- the partner's jar ----------

const JAR_STATUS = { waiting: "waiting for the morning", in_jar: "in your partner’s jar", read: "your partner pulled it" };

/** What skipping the wait did: it's in the jar now, and their phone hears (past their quiet hours). */
const SKIPPED = "it's in your partner's jar now ♡ their phone hears about it (after their quiet hours, if it's late for them).";

export function JarEditor({ open, onClose }) {
  const jar = useJarNotes(open);
  const { add, change, remove } = useJarEdit();
  const [text, setText] = useState("");
  const [feelings, setFeelings] = useState([]);
  const [editing, setEditing] = useState(null);
  const [added, setAdded] = useState(null);
  const [skipped, setSkipped] = useState(null);
  useEffect(() => {
    if (!open) return;
    setText("");
    setFeelings([]);
    setEditing(null);
    setAdded(null);
    setSkipped(null);
  }, [open]);
  const data = jar.data;
  const toggle = (list, key) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
  const Chips = ({ value, onChange }) => (
    <div className="mail-chips" role="group" aria-label="Which days is this note for?">
      <button type="button" className="mail-chip" aria-pressed={!value.length} onClick={() => onChange([])}>
        ✿ any day
      </button>
      {(data?.feelings ?? []).map((f) => (
        <button key={f.key} type="button" className="mail-chip" aria-pressed={value.includes(f.key)} onClick={() => onChange(toggle(value, f.key))}>
          {f.emoji} {f.label.toLowerCase()}
        </button>
      ))}
    </div>
  );
  return (
    <EditSheet
      open={open}
      onClose={onClose}
      title="the note jar"
      subtitle="new notes join your partner’s jar at 8:00 am"
      saveLabel="Add ♡"
      saveDisabled={!text.trim()}
      dirty={Boolean(text.trim())}
      onSave={async () => {
        const saved = await add.mutateAsync({ text: text.trim(), feelings });
        setText("");
        setFeelings([]);
        setAdded(saved);
        return false; // stay open for the next one
      }}
    >
      <EditField label={<>a little note for their jar <Count value={text.length} max={800} /></>}>
        <textarea value={text} maxLength={800} rows={4} onChange={(e) => setText(e.target.value)} placeholder="drink some water, cutie ♡" />
      </EditField>
      <Chips value={feelings} onChange={setFeelings} />
      {added && (
        <p className="mail-sheet-note" role="status">
          in the jar ♡ it joins their jar {onItsWay(added.releaseAt)}.
        </p>
      )}
      {skipped && (
        <p className="mail-sheet-note" role="status">
          {SKIPPED}
        </p>
      )}
      {data && (
        <p className="mail-jar-counts">
          <span><strong>{data.counts.waiting}</strong> waiting</span>
          <span><strong>{data.counts.inJar}</strong> new in their jar</span>
          <span><strong>{data.counts.read}</strong> pulled</span>
        </p>
      )}
      {jar.isPending && open && <p className="mail-sheet-note">opening the jar…</p>}
      {data?.notes.length === 0 && <p className="mail-sheet-note">the jar is empty. your first note starts it.</p>}
      <ul className="mail-jar-list">
        {(data?.notes ?? []).map((note) =>
          editing?.id === note.id ? (
            <li key={note.id} className="mail-jar-note" data-editing>
              <textarea className="mail-jar-note__edit" value={editing.text} maxLength={800} rows={3} onChange={(e) => setEditing({ ...editing, text: e.target.value })} aria-label="Change this note" />
              <Chips value={editing.feelings} onChange={(value) => setEditing({ ...editing, feelings: value })} />
              <div className="mail-jar-note__actions">
                <button type="button" className="mail-soft-button" onClick={() => setEditing(null)}>cancel</button>
                <button
                  type="button"
                  className="mail-soft-button mail-soft-button--strong"
                  disabled={!editing.text.trim() || change.isPending}
                  onClick={() => change.mutate({ id: note.id, text: editing.text.trim(), feelings: editing.feelings }, { onSuccess: () => setEditing(null) })}
                >
                  save
                </button>
              </div>
            </li>
          ) : (
            <li key={note.id} className="mail-jar-note" data-status={note.status}>
              <p>{note.text}</p>
              <p className="mail-jar-note__meta">
                <span className="mail-jar-note__status">{note.status === "read" && note.reader?.pulls > 1 ? `your partner pulled it ${note.reader.pulls} times` : JAR_STATUS[note.status]}</span>
                {note.status === "waiting" ? ` · joins ${onItsWay(note.releaseAt)}` : ""}
                {note.feelings.length ? ` · ${note.label}` : ""}
                {note.reader?.reaction && (
                  <span className="mail-jar-note__reader">
                    {" · their reaction "}
                    <ReactionMark reaction={note.reader.reaction} className="mail-jar-note__mark" />
                  </span>
                )}
              </p>
              <div className="mail-jar-note__actions">
                {note.status === "waiting" && (
                  <button type="button" className="mail-soft-button" disabled={change.isPending} onClick={() => change.mutate({ id: note.id, releaseNow: true }, { onSuccess: (result) => setSkipped(result?.told ?? {}) })}>
                    skip the wait
                  </button>
                )}
                <button type="button" className="mail-soft-button" onClick={() => setEditing({ id: note.id, text: note.text, feelings: note.feelings })}>
                  edit
                </button>
                <button
                  type="button"
                  className="mail-soft-button mail-soft-button--danger"
                  disabled={remove.isPending}
                  onClick={() => window.confirm(`Take this note out of the jar, for both of you? ${DELETE_LINE}`) && remove.mutate(note.id)}
                >
                  remove
                </button>
              </div>
            </li>
          ),
        )}
      </ul>
      {(change.error || remove.error) && <p className="mail-sheet-note" role="alert">{(change.error ?? remove.error).message}</p>}
    </EditSheet>
  );
}
