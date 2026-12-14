import { useEffect, useMemo, useState } from "react";
import { EditField, EditSheet } from "../../shared/edit/EditPencil.jsx";
import { ReactionMark } from "../../shared/ReactionBar.jsx";
import { useDeleteLetter, useJarEdit, useJarNotes, useMyLetters, useSaveLetter, useSendNote } from "./useMail.js";
import { onItsWay } from "./format.js";
import { DELETE_LINE } from "./mailItems.js";
import { phoneZone } from "../../../shared/timeZone.js";
import { LETTER_FONTS, fontOf } from "../../../shared/letters.js";
import { localDay } from "../../../shared/time.js";
import { dayItOpens, opensAtMidnight } from "../../../shared/surprise.js";
import { usePartnerClock } from "../../lib/session.js";

// The writing sheets in the notes & letters section, the same on both phones: send a little note,
// write or change one of your letters, and fill your partner's note jar. Each is a sealed item
// through the core (useMail.js); the partner's phone gets a content push and words it itself.

const TZ = phoneZone();
/** "2026-11-27T20:00" in local time, for a datetime-local field. */
function localInput(date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
const fromLocalInput = (value) => new Date(`${value}:00Z`);

function Segmented({ label, value, options, onChange }) {
  return (
    <div className="mail-seg" role="radiogroup" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" role="radio" aria-checked={value === key} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}

function Count({ value, max }) {
  return <span className="mail-count" data-near={value > max * 0.9 || undefined}>{value}/{max}</span>;
}

// ---------- a little note ----------

const NOTE_KINDS = [
  ["note", "💌 little note"],
  ["surprise", "🎁 surprise"],
  ["update", "✦ update"],
];

export function NoteComposer({ open, onClose, onSent }) {
  const send = useSendNote();
  const [kind, setKind] = useState("note");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [mode, setMode] = useState("now");
  const [at, setAt] = useState("");
  useEffect(() => {
    if (!open) return;
    setKind("note");
    setTitle("");
    setBody("");
    setMode("now");
    setAt(localInput(new Date(Math.ceil((Date.now() + 60 * 60_000) / 900_000) * 900_000)));
  }, [open]);
  const hour = mode === "at" && at ? Number(at.slice(11, 13)) : null;
  const late = hour !== null && (hour < 8 || hour >= 22);
  return (
    <EditSheet
      open={open}
      onClose={onClose}
      title="a little note"
      subtitle="to your partner’s phone, and kept in their notes"
      saveLabel={mode === "now" ? "Send ♡" : "Schedule"}
      saveDisabled={!title.trim() || !body.trim() || (mode === "at" && !at)}
      dirty={Boolean(title.trim() || body.trim())}
      onSave={async () => {
        const result = await send.mutateAsync({
          kind,
          title: title.trim(),
          body: body.trim(),
          when: mode === "at" ? { mode: "at", at: fromLocalInput(at).toISOString() } : { mode },
        });
        onSent?.(result, { to: "partner", mode });
      }}
    >
      <div className="mail-chips" role="radiogroup" aria-label="Kind of note">
        {NOTE_KINDS.map(([key, text]) => (
          <button key={key} type="button" className="mail-chip" role="radio" aria-checked={kind === key} onClick={() => setKind(key)}>
            {text}
          </button>
        ))}
      </div>
      <EditField label="title" hint="shows on their lock screen">
        <input value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="thinking of u" enterKeyHint="next" />
      </EditField>
      <EditField label={<>the note <Count value={body.length} max={1000} /></>} hint="the first line or two shows in the notification. all of it waits here.">
        <textarea value={body} maxLength={1000} rows={5} onChange={(e) => setBody(e.target.value)} placeholder="hope your day is soft ♡" />
      </EditField>
      <Segmented
        label="When"
        value={mode}
        onChange={setMode}
        options={[
          ["now", "now"],
          ["at", "at a time"],
          ["surprise", "surprise me"],
        ]}
      />
      {mode === "at" && (
        <EditField label="send at (local time)" hint={late ? "that’s outside your partner’s notification hours. it still arrives then, quietly." : null}>
          <input type="datetime-local" value={at} min={localInput(new Date())} onChange={(e) => setAt(e.target.value)} />
        </EditField>
      )}
      {mode === "surprise" && <p className="mail-sheet-note">a random moment inside your partner’s notification hours, later today or tomorrow ✨</p>}
    </EditSheet>
  );
}

// ---------- a letter ----------

const LETTER_KINDS = [
  ["birthday", "birthday"],
  ["open_when", "open when…"],
  ["note", "a letter"],
];
const EMPTY_LETTER = { kind: "note", title: "", body: "", openWhen: "", font: "hand", unlockAt: "" };
/** The handwriting a letter is read in, from our own list (lists/71; shared/letters.js). */
const FONT_CHOICES = LETTER_FONTS.map((font) => [font.key, font.label]);

export function LetterEditor({ open, letterId = null, onClose, onSaved, onDeleted }) {
  const letters = useMyLetters(open && Boolean(letterId));
  const save = useSaveLetter();
  const remove = useDeleteLetter();
  // A dated letter opens at 00:00 on its day where the partner is (phase 4c, the QC's F5).
  const clock = usePartnerClock();
  const existing = letterId ? letters.data?.find((letter) => letter.id === letterId) : null;
  const initial = useMemo(
    () =>
      existing
        ? {
            kind: existing.kind,
            title: existing.title,
            body: existing.body,
            openWhen: existing.openWhen ?? "",
            font: fontOf(existing.font),
            unlockAt: existing.unlockAt && Date.parse(existing.unlockAt) > Date.now() ? dayItOpens(existing.unlockAt, clock.tz) : "",
          }
        : EMPTY_LETTER,
    [existing, clock.tz],
  );
  const [draft, setDraft] = useState(initial);
  useEffect(() => {
    if (open) setDraft(initial);
  }, [open, initial]);
  const set = (key) => (event) => setDraft((current) => ({ ...current, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value }));
  const loading = Boolean(letterId) && !existing;
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const today = localDay(new Date(), clock.tz);
  return (
    <EditSheet
      open={open}
      onClose={onClose}
      title={letterId ? "change this letter" : "a new letter"}
      subtitle={letterId ? "your partner sees the change the next time they open it" : "sealed in ruby wax, kept with their letters"}
      saveLabel={letterId ? "Save" : "seal it ♡"}
      saveDisabled={loading || !draft.title.trim() || !draft.body.trim()}
      dirty={dirty}
      onSave={async () => {
        const saved = await save.mutateAsync({
          id: letterId ?? undefined,
          kind: draft.kind,
          title: draft.title.trim(),
          body: draft.body.trim(),
          openWhen: draft.kind === "open_when" ? draft.openWhen.trim() || null : null,
          font: draft.font,
          unlockAt: draft.unlockAt ? opensAtMidnight(draft.unlockAt, clock.tz).toISOString() : null,
        });
        onSaved?.(saved, { created: !letterId, unlockAt: draft.unlockAt });
      }}
      onDelete={letterId ? async () => {
        await remove.mutateAsync(letterId);
        onDeleted?.();
      } : undefined}
      deleteLabel="Delete this letter"
      deleteWarning={`delete it for both of you? ${DELETE_LINE}`}
    >
      {loading ? (
        <p className="mail-sheet-note">{letters.isError ? "that letter couldn’t load. try again?" : "opening it…"}</p>
      ) : (
        <>
          <Segmented label="Kind of letter" value={draft.kind} onChange={(kind) => setDraft((current) => ({ ...current, kind }))} options={LETTER_KINDS} />
          {draft.kind === "open_when" && (
            <EditField label="open when…" hint="it shows on the envelope">
              <input value={draft.openWhen} maxLength={120} onChange={set("openWhen")} placeholder="you can’t sleep" />
            </EditField>
          )}
          <EditField label="title">
            <input value={draft.title} maxLength={120} onChange={set("title")} placeholder="for you, on a quiet day" />
          </EditField>
          <EditField label={<>the letter <Count value={draft.body.length} max={20000} /></>} hint="leave a blank line between paragraphs. your partner reads it in the handwriting you pick below.">
            <textarea className="mail-letter-field" data-font={draft.font} style={{ "--letter-font": `"${LETTER_FONTS.find((font) => font.key === draft.font)?.family ?? "Gaegu"}", var(--font-hand)` }} value={draft.body} maxLength={20000} rows={12} onChange={set("body")} placeholder="dear you," />
          </EditField>
          <div className="mail-write__font">
            <span className="mail-write__font-label">in your handwriting</span>
            <Segmented label="Handwriting" value={draft.font} onChange={(font) => setDraft((current) => ({ ...current, font }))} options={FONT_CHOICES} />
          </div>
          <EditField label="keep it sealed until (optional)" hint={draft.unlockAt ? "your partner sees a sealed envelope and its date now; it opens that day at midnight where they are (or when their quiet hours end)" : "leave empty and your partner can open it right away"}>
            <input type="date" value={draft.unlockAt} min={letterId ? undefined : today} onChange={set("unlockAt")} />
          </EditField>
          {draft.unlockAt && (
            <button type="button" className="mail-link-button" onClick={() => setDraft((current) => ({ ...current, unlockAt: "" }))}>
              no date, your partner can open it now
            </button>
          )}
        </>
      )}
    </EditSheet>
  );
}

// ---------- the note jar ----------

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
