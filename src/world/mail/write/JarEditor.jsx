import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { EditSheet } from "../../../shared/edit/EditPencil.jsx";
import { pointOut } from "../../../shared/missing/missing.js";
import { ReactionMark } from "../../../shared/ReactionBar.jsx";
import { useJarEdit, useJarNotes } from "../useMail.js";
import { onItsWay } from "../format.js";
import { DELETE_LINE } from "../mailItems.js";
import Jar from "../Jar.jsx";
import { NoteArt } from "../stationery.jsx";
import { SoftList } from "../soft.jsx";
import { FeelingFace, feelVars } from "../../me/us/Feeling.jsx";
import { useMailGate } from "../../plus/mailGate.jsx";
import { US_FEELINGS, olderFeeling, usFeeling } from "../../../../shared/feelings.js";

// Filling the partner's note jar: write one, see it drop in, write the next; and the ones this person put in, with how
// each went. Each is a sealed item through the core (useMail.js).

/** How much is left to write, once it matters. */
const Count = ({ value, max }) => (
  <span className="mail-count" data-near={value > max * 0.9 || undefined}>
    {value}/{max}
  </span>
);

/** A text field that is as tall as its words. */
function Growing({ value, className, ...rest }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.style.height = "auto";
    node.style.height = `${node.scrollHeight}px`;
  }, [value, className, rest["data-font"]]);
  return <textarea ref={ref} className={className} value={value} {...rest} />;
}

/** One part of a sheet's choices taking the last one's place. */
const Turn = ({ name, children }) => (
  <div key={name} className="mail-turn">
    {children}
  </div>
);

const JAR_STATUS = { waiting: "waiting for the morning", in_jar: "in your partner’s jar", read: "your partner pulled it" };

/** What skipping the wait did: it's in the jar now, and their phone hears (past their quiet hours). */
const SKIPPED = "it's in your partner's jar now ♡ their phone hears about it (after their quiet hours, if it's late for them).";

/**
 * The days a note can be for: the picker's own faces, with its own words. A note is kept with one of the older eight keys
 * (shared/moods.js; phones on an older version read them, and the jar draws by them), so only the feelings that have such a
 * key are here: `key` is what's saved, `face` what's shown.
 */
const DAYS = US_FEELINGS.flatMap(({ key, label }) => (olderFeeling(key) ? [{ key: olderFeeling(key), face: key, label }] : []));

function Moods({ value, onChange }) {
  const toggle = (key) => (value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);
  return (
    <div className="mail-choices" role="group" aria-label="Which days is this note for?">
      <button type="button" className="mail-choice" aria-pressed={!value.length} onClick={() => { haptic("selection"); onChange([]); }}>
        any day
      </button>
      {DAYS.map((f) => (
        <button key={f.key} type="button" className="mail-choice mail-choice--mood" style={feelVars(f.face)} aria-pressed={value.includes(f.key)} onClick={() => { haptic("selection"); onChange(toggle(f.key)); }}>
          <FeelingFace feeling={f.face} size={24} /> {f.label}
        </button>
      ))}
    </div>
  );
}

export default function JarEditor({ open, onClose }) {
  const jar = useJarNotes(open);
  const { add, change, remove } = useJarEdit();
  const gate = useMailGate();
  const [text, setText] = useState("");
  const paper = useRef(null);
  const [feelings, setFeelings] = useState([]);
  const [editing, setEditing] = useState(null);
  const [added, setAdded] = useState(null);
  const [skipped, setSkipped] = useState(null);
  // Their jar at the top of the sheet: a note that's added drops into it.
  const [act, setAct] = useState(null);
  useEffect(() => {
    if (!open) return;
    setText("");
    setFeelings([]);
    setEditing(null);
    setAdded(null);
    setSkipped(null);
    setAct(null);
  }, [open]);
  useEffect(() => {
    if (!act) return undefined;
    const timer = setTimeout(() => setAct(null), 1600);
    return () => clearTimeout(timer);
  }, [act]);
  const data = jar.data;
  const inside = data ? data.counts.waiting + data.counts.inJar : 0;
  return (
    <EditSheet
      open={open}
      onClose={onClose}
      title="the note jar"
      saveLabel="Add ♡"
      needs={[!text.trim() && { at: () => paper.current?.querySelector("textarea"), say: "a few words for the jar" }]}
      so="it drops in"
      dirty={Boolean(text.trim())}
      onSave={async () => {
        if (!(await gate.room("jar", text))) return false;
        const saved = await add.mutateAsync({ text: text.trim(), feelings });
        setText("");
        setFeelings([]);
        setAdded(saved);
        setSkipped(null);
        setAct("arrive");
        setTimeout(() => haptic("light"), 610);
        return false; // stay open for the next one
      }}
    >
      <div className="mail-fill">
        <Jar total={inside} act={act} className="mail-fill__jar" />
        <div className="mail-fill__words">
          <p className="mail-fill__line" role={added || skipped ? "status" : undefined}>
            {skipped ? SKIPPED : added ? `in the jar ♡ it joins their jar ${onItsWay(added.releaseAt)}.` : jar.isPending && open ? "opening the jar…" : data?.notes.length === 0 ? "the jar is empty. your first note starts it." : "new notes join your partner’s jar at 8:00 am"}
          </p>
          {data && data.notes.length > 0 && (
            <p className="mail-fill__counts">
              <span><b>{data.counts.waiting}</b> waiting</span>
              <span><b>{data.counts.inJar}</b> new in their jar</span>
              <span><b>{data.counts.read}</b> pulled</span>
            </p>
          )}
        </div>
      </div>
      <div ref={paper} className="mail-onpaper note-art" data-note="cream">
        <Growing className="mail-onpaper__body" value={text} maxLength={800} rows={3} onChange={(e) => setText(e.target.value)} placeholder="drink some water, cutie ♡" aria-label="a little note for their jar" />
        {text.length > 560 && <Count value={text.length} max={800} />}
      </div>
      <Moods value={feelings} onChange={setFeelings} />
      {(data?.notes.length ?? 0) > 0 && (
        <SoftList className="mail-jar-list">
          {data.notes.map((note) => (
            <li key={note.id} className="mail-jar-note" data-soft={note.id} data-status={note.status}>
              {editing?.id === note.id ? (
                <Turn name="edit">
                  <div className="mail-onpaper note-art" data-note="cream">
                    <Growing className="mail-onpaper__body" value={editing.text} maxLength={800} rows={2} onChange={(e) => setEditing({ ...editing, text: e.target.value })} aria-label="Change this note" />
                  </div>
                  <Moods value={editing.feelings} onChange={(value) => setEditing({ ...editing, feelings: value })} />
                  <div className="mail-jar-note__actions">
                    <button type="button" className="mail-quiet" onClick={() => setEditing(null)}>cancel</button>
                    <button
                      type="button"
                      className="mail-quiet mail-quiet--strong"
                      disabled={change.isPending}
                      onClick={(event) => !pointOut([!editing.text.trim() && { at: event.currentTarget.closest(".mail-jar-note")?.querySelector("textarea"), say: "a few words" }], { so: "it’s saved" }) && change.mutate({ id: note.id, text: editing.text.trim(), feelings: editing.feelings }, { onSuccess: () => setEditing(null) })}
                    >
                      save
                    </button>
                  </div>
                </Turn>
              ) : (
                <>
                  <NoteArt colour="cream" folded={note.status === "in_jar"} waiting={note.status === "waiting"} size={36} />
                  <div className="mail-jar-note__words">
                    <p>{note.text}</p>
                    <p className="mail-jar-note__meta">
                      <span className="mail-jar-note__status">{note.status === "read" && note.reader?.pulls > 1 ? `your partner pulled it ${note.reader.pulls} times` : JAR_STATUS[note.status]}</span>
                      {note.status === "waiting" ? ` · joins ${onItsWay(note.releaseAt)}` : ""}
                      {note.feelings.length > 0 && (
                        <span className="mail-jar-note__days">
                          {" · "}
                          {note.feelings.map((key) => (
                            <span key={key} style={feelVars(usFeeling(key)?.key)} title={usFeeling(key)?.label}>
                              <FeelingFace feeling={usFeeling(key)?.key} size={16} life="still" />
                            </span>
                          ))}{" "}
                          {note.feelings.length > 1 ? "for those days" : note.label}
                        </span>
                      )}
                      {note.reader?.reaction && (
                        <span className="mail-jar-note__reader">
                          {" · their reaction "}
                          <ReactionMark reaction={note.reader.reaction} className="mail-jar-note__mark" />
                        </span>
                      )}
                    </p>
                    <div className="mail-jar-note__actions">
                      {note.status === "waiting" && (
                        <button type="button" className="mail-quiet" disabled={change.isPending} onClick={() => change.mutate({ id: note.id, releaseNow: true }, { onSuccess: (result) => { setAdded(null); setSkipped(result?.told ?? {}); } })}>
                          skip the wait
                        </button>
                      )}
                      <button type="button" className="mail-quiet" onClick={() => setEditing({ id: note.id, text: note.text, feelings: note.feelings })}>
                        edit
                      </button>
                      <button
                        type="button"
                        className="mail-quiet mail-quiet--danger"
                        disabled={remove.isPending}
                        onClick={() => window.confirm(`Take this note out of the jar, for both of you? ${DELETE_LINE}`) && remove.mutate(note.id)}
                      >
                        remove
                      </button>
                    </div>
                  </div>
                </>
              )}
            </li>
          ))}
        </SoftList>
      )}
      {(change.error || remove.error) && <p className="mail-hint" role="alert">{(change.error ?? remove.error).message}</p>}
    </EditSheet>
  );
}
