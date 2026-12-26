import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { EditField, EditSheet } from "../../shared/edit/EditPencil.jsx";
import { ReactionMark } from "../../shared/ReactionBar.jsx";
import { useDeleteLetter, useJarEdit, useJarNotes, useMyLetters, useSaveLetter, useSendNote } from "./useMail.js";
import { onItsWay } from "./format.js";
import { DELETE_LINE } from "./mailItems.js";
import Jar from "./Jar.jsx";
import { NOTE_DATA, SheetGround } from "./Papers.jsx";
import { NoteArt, PaperPrint, TopicIcon, WaxSeal, handOf, useArtId } from "./stationery.jsx";
import { Picks, Seg, SoftList } from "./soft.jsx";
import { FeelingFace, feelVars } from "../me/us/Feeling.jsx";
import { usFeeling } from "../../../shared/feelings.js";
import { phoneZone } from "../../../shared/timeZone.js";
import { LETTER_FONTS, NOTE_COLOURS, OPEN_WHEN, OPEN_WHEN_MAX, PAPERS, SEALS, fontOf, paperOf, sealOf, topicOf } from "../../../shared/letters.js";
import { localDay } from "../../../shared/time.js";
import { dayItOpens, opensAtMidnight } from "../../../shared/surprise.js";
import { usePartnerClock } from "../../lib/session.js";
import { readCard, signOf } from "../../lib/account.js";

// The writing sheets in the notes & letters section, the same on both phones: send a little note,
// write or change one of your letters, and fill your partner's note jar. They write on the real thing: the
// sticky note in its colour, the letter on its paper under its seal, so what they see is what their
// partner opens. Each is a sealed item through the core (useMail.js); the partner's phone gets a content
// push and words it itself.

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

/** How much is left to write, once it matters. */
function Count({ value, max }) {
  return (
    <span className="mail-count" data-near={value > max * 0.9 || undefined}>
      {value}/{max}
    </span>
  );
}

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

// ---------- a little note ----------

const NOTE_KINDS = [
  ["note", "little note"],
  ["surprise", "surprise"],
  ["update", "update"],
];
const COLOUR_NAME = { butter: "butter", cream: "cream", paper: "white", kraft: "brown paper" };
const NOTE_WAYS = [
  ["now", "now"],
  ["at", "at a time"],
  ["surprise", "surprise me"],
];

export function NoteComposer({ open, onClose, onSent }) {
  const send = useSendNote();
  const [kind, setKind] = useState("note");
  const [colour, setColour] = useState(NOTE_COLOURS[0]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [mode, setMode] = useState("now");
  const [at, setAt] = useState("");
  useEffect(() => {
    if (!open) return;
    setKind("note");
    setColour(NOTE_COLOURS[0]);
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
      saveLabel={mode === "now" ? "Send ♡" : "Schedule"}
      saveDisabled={!title.trim() || !body.trim() || (mode === "at" && !at)}
      dirty={Boolean(title.trim() || body.trim())}
      onSave={async () => {
        const draft = { kind, title: title.trim(), body: body.trim(), colour };
        const result = await send.mutateAsync({ ...draft, when: mode === "at" ? { mode: "at", at: fromLocalInput(at).toISOString() } : { mode } });
        onSent?.(result, { to: "partner", mode, draft });
      }}
    >
      <div className="mail-desk">
        <div className="mail-onpaper note-art" data-note={NOTE_DATA[colour] ?? "butter"}>
          <input className="mail-onpaper__title" value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="thinking of u" aria-label="title" aria-describedby="mail-note-hint" enterKeyHint="next" />
          <Growing className="mail-onpaper__body" value={body} maxLength={1000} rows={4} onChange={(e) => setBody(e.target.value)} placeholder="hope your day is soft ♡" aria-label="the note" />
          {body.length > 700 && <Count value={body.length} max={1000} />}
        </div>
        <p className="mail-hint" id="mail-note-hint">
          the title and the first line or two show on their lock screen. all of it waits in their notes.
        </p>
      </div>
      <div className="mail-two">
        <Picks label="Kind of note" value={kind} onChange={setKind} options={NOTE_KINDS.map(([key, name]) => [key, name, <NoteArt key={key} kind={key} colour={colour} folded={key === "surprise"} size={40} />])} />
        <div className="mail-dots" role="radiogroup" aria-label="paper" style={{ "--at": NOTE_COLOURS.indexOf(colour) }}>
          <span className="mail-dots__ring" aria-hidden="true" />
          {NOTE_COLOURS.map((key) => (
            <button key={key} type="button" role="radio" aria-checked={colour === key} aria-label={COLOUR_NAME[key] ?? key} className="note-art" data-note={NOTE_DATA[key]} onClick={() => { haptic("selection"); setColour(key); }}>
              <i />
            </button>
          ))}
        </div>
      </div>
      <Seg className="mail-tabs--tall" label="When" value={mode} onChange={setMode} options={NOTE_WAYS} />
      {mode === "at" && (
        <Turn name="at">
          <EditField label="send at (local time)" hint={late ? "that’s outside your partner’s notification hours. it still arrives then, quietly." : null}>
            <input type="datetime-local" value={at} min={localInput(new Date())} onChange={(e) => setAt(e.target.value)} />
          </EditField>
        </Turn>
      )}
      {mode === "surprise" && (
        <Turn name="surprise">
          <p className="mail-hint">a random moment inside your partner’s notification hours, later today or tomorrow ✨</p>
        </Turn>
      )}
    </EditSheet>
  );
}

// ---------- a letter ----------

const LETTER_KINDS = [
  ["note", "a letter"],
  ["open_when", "open when…"],
  ["birthday", "birthday"],
];
// What a letter keeps (shared/letters.js letterBody cuts anything longer).
const TITLE_MAX = 80;
const LETTER_MAX = 8000;
const EMPTY_LETTER = { kind: "note", title: "", body: "", whenKey: "", openWhen: "", paper: "cream", seal: "heart", font: "hand", unlockAt: "" };
const TOPICS = [...OPEN_WHEN.map((topic) => [topic.key, topic.words, <TopicIcon key={topic.key} topic={topic.key} size={32} />]), ["own", "your own words", <TopicIcon key="own" topic="any" size={32} />]];
const DRESS = [
  ["paper", "paper"],
  ["seal", "seal"],
  ["font", "handwriting"],
];

/** A sheet of each paper, small. */
function PaperChip({ paper }) {
  const id = useArtId();
  return (
    <svg className="stationery" data-paper={paper} viewBox="0 0 44 54" width="44" height="54">
      <clipPath id={id}>
        <rect x="1" y="1" width="42" height="52" rx="4" />
      </clipPath>
      <rect x="1" y="1" width="42" height="52" rx="4" fill={paper === "dotted" || paper === "grid" ? "var(--p)" : "var(--p2)"} />
      <g clipPath={`url(#${id})`}>
        <g transform={paper === "gingham" || paper === "airmail" ? "translate(1 1) scale(.5)" : paper === "petals" ? "translate(-20 -3) scale(.42)" : "translate(1 1) scale(.62)"}>
          <PaperPrint paper={paper} w={paper === "petals" ? 200 : paper === "gingham" || paper === "airmail" ? 84 : 70} h={paper === "petals" ? 150 : paper === "gingham" || paper === "airmail" ? 104 : 86} id={`${id}p`} />
        </g>
      </g>
      <rect x="1" y="1" width="42" height="52" rx="4" fill="none" stroke="var(--pl)" strokeWidth="1.5" />
    </svg>
  );
}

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
            whenKey: topicOf(existing.whenKey) ? existing.whenKey : existing.openWhen ? "own" : "",
            openWhen: topicOf(existing.whenKey) ? "" : (existing.openWhen ?? ""),
            paper: paperOf(existing.paper),
            seal: sealOf(existing.seal),
            font: fontOf(existing.font),
            unlockAt: existing.unlockAt && Date.parse(existing.unlockAt) > Date.now() ? dayItOpens(existing.unlockAt, clock.tz) : "",
          }
        : EMPTY_LETTER,
    [existing, clock.tz],
  );
  const [draft, setDraft] = useState(initial);
  const [dress, setDress] = useState("paper");
  useEffect(() => {
    if (open) {
      setDraft(initial);
      setDress("paper");
    }
  }, [open, initial]);
  const put = (patch) => setDraft((current) => ({ ...current, ...patch }));
  const loading = Boolean(letterId) && !existing;
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const today = localDay(new Date(), clock.tz);
  const initialOf = String(signOf(readCard()) ?? "").trim().slice(0, 1).toLowerCase();
  const own = draft.whenKey === "own";
  return (
    <EditSheet
      open={open}
      onClose={onClose}
      title={letterId ? "change this letter" : "a new letter"}
      subtitle={letterId ? "your partner sees the change the next time they open it" : undefined}
      saveLabel={letterId ? "Save" : "seal it ♡"}
      saveDisabled={loading || !draft.title.trim() || !draft.body.trim()}
      dirty={dirty}
      onSave={async () => {
        const saved = await save.mutateAsync({
          id: letterId ?? undefined,
          kind: draft.kind,
          title: draft.title.trim(),
          body: draft.body.trim(),
          whenKey: draft.kind === "open_when" && !own ? draft.whenKey : null,
          openWhen: draft.kind === "open_when" && own ? draft.openWhen.trim() || null : null,
          paper: draft.paper,
          seal: draft.seal,
          font: draft.font,
          // What an earlier letter carried besides its words stays with it.
          addins: existing?.addins,
          unlockAt: draft.unlockAt ? opensAtMidnight(draft.unlockAt, clock.tz).toISOString() : null,
        });
        onSaved?.(saved, { created: !letterId, unlockAt: draft.unlockAt, draft });
      }}
      onDelete={letterId ? async () => {
        await remove.mutateAsync(letterId);
        onDeleted?.();
      } : undefined}
      deleteLabel="Delete this letter"
      deleteWarning={`delete it for both of you? ${DELETE_LINE}`}
    >
      {loading ? (
        <p className="mail-hint">{letters.isError ? "that letter couldn’t load. try again?" : "opening it…"}</p>
      ) : (
        <>
          <Seg className="mail-tabs--tall" label="Kind of letter" value={draft.kind} onChange={(kind) => put({ kind })} options={LETTER_KINDS} />
          {draft.kind === "open_when" && (
            <Turn name="topics">
              <Picks wide label="open when" value={draft.whenKey} onChange={(whenKey) => put({ whenKey })} options={TOPICS} />
              {own && (
                <Turn name="own">
                  <input className="mail-line" value={draft.openWhen} maxLength={OPEN_WHEN_MAX} onChange={(event) => put({ openWhen: event.target.value })} placeholder="the bus is late again" aria-label="open when… (it shows on the envelope)" />
                </Turn>
              )}
            </Turn>
          )}
          <div className="mail-onletter letter-sheet stationery" data-paper={draft.paper} data-font={draft.font} style={{ "--letter-font": handOf(draft.font) }}>
            <SheetGround stock={draft.paper} />
            <div className="mail-onletter__inside">
              <input className="mail-onletter__title" value={draft.title} maxLength={TITLE_MAX} onChange={(event) => put({ title: event.target.value })} placeholder="for you, on a quiet day" aria-label="title" enterKeyHint="next" />
              <Growing className="mail-onletter__body" data-font={draft.font} value={draft.body} maxLength={LETTER_MAX} rows={7} onChange={(event) => put({ body: event.target.value })} placeholder="dear you," aria-label="the letter" />
              <div className="mail-onletter__foot">
                <WaxSeal key={draft.seal} seal={draft.seal} initial={initialOf} size={46} className="mail-onletter__seal" />
                {draft.body.length > LETTER_MAX * 0.8 && <Count value={draft.body.length} max={LETTER_MAX} />}
              </div>
            </div>
          </div>
          <div className="mail-dress">
            <Seg label="how it looks" value={dress} onChange={setDress} options={DRESS} />
            {dress === "paper" && (
              <Turn name="paper">
                <Picks label="Paper" value={draft.paper} onChange={(paper) => put({ paper })} options={PAPERS.map((paper) => [paper.key, paper.label, <PaperChip key={paper.key} paper={paper.key} />])} />
              </Turn>
            )}
            {dress === "seal" && (
              <Turn name="seal">
                <Picks label="Wax seal" value={draft.seal} onChange={(seal) => put({ seal })} options={SEALS.map((seal) => [seal.key, seal.label, <WaxSeal key={seal.key} seal={seal.key} initial={initialOf} size={50} />])} />
              </Turn>
            )}
            {dress === "font" && (
              <Turn name="font">
                <Picks label="Handwriting" value={draft.font} onChange={(font) => put({ font })} options={LETTER_FONTS.map((font) => [font.key, font.label, <span key={font.key} className="mail-hand" data-font={font.key} style={{ fontFamily: handOf(font.key) }}>dear you</span>])} />
              </Turn>
            )}
          </div>
          <EditField label="keep it sealed until (optional)" hint={draft.unlockAt ? "your partner sees a sealed envelope and its date now; it opens that day at midnight where they are (or when their quiet hours end)" : "leave empty and your partner can open it right away"}>
            <input type="date" value={draft.unlockAt} min={letterId ? undefined : today} onChange={(event) => put({ unlockAt: event.target.value })} />
          </EditField>
          {draft.unlockAt && (
            <button type="button" className="mail-link-button" onClick={() => put({ unlockAt: "" })}>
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

function Moods({ feelings, value, onChange }) {
  const toggle = (key) => (value.includes(key) ? value.filter((k) => k !== key) : [...value, key]);
  return (
    <div className="mail-choices" role="group" aria-label="Which days is this note for?">
      <button type="button" className="mail-choice" aria-pressed={!value.length} onClick={() => { haptic("selection"); onChange([]); }}>
        any day
      </button>
      {(feelings ?? []).map((f) => (
        <button key={f.key} type="button" className="mail-choice" style={feelVars(usFeeling(f.key)?.key)} aria-pressed={value.includes(f.key)} onClick={() => { haptic("selection"); onChange(toggle(f.key)); }}>
          <FeelingFace feeling={usFeeling(f.key)?.key} size={20} /> {f.label.toLowerCase()}
        </button>
      ))}
    </div>
  );
}

export function JarEditor({ open, onClose }) {
  const jar = useJarNotes(open);
  const { add, change, remove } = useJarEdit();
  const [text, setText] = useState("");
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
      saveDisabled={!text.trim()}
      dirty={Boolean(text.trim())}
      onSave={async () => {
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
      <div className="mail-onpaper note-art" data-note="cream">
        <Growing className="mail-onpaper__body" value={text} maxLength={800} rows={3} onChange={(e) => setText(e.target.value)} placeholder="drink some water, cutie ♡" aria-label="a little note for their jar" />
        {text.length > 560 && <Count value={text.length} max={800} />}
      </div>
      <Moods feelings={data?.feelings} value={feelings} onChange={setFeelings} />
      {(data?.notes.length ?? 0) > 0 && (
        <SoftList className="mail-jar-list">
          {data.notes.map((note) => (
            <li key={note.id} className="mail-jar-note" data-soft={note.id} data-status={note.status}>
              {editing?.id === note.id ? (
                <Turn name="edit">
                  <div className="mail-onpaper note-art" data-note="cream">
                    <Growing className="mail-onpaper__body" value={editing.text} maxLength={800} rows={2} onChange={(e) => setEditing({ ...editing, text: e.target.value })} aria-label="Change this note" />
                  </div>
                  <Moods feelings={data.feelings} value={editing.feelings} onChange={(value) => setEditing({ ...editing, feelings: value })} />
                  <div className="mail-jar-note__actions">
                    <button type="button" className="mail-quiet" onClick={() => setEditing(null)}>cancel</button>
                    <button
                      type="button"
                      className="mail-quiet mail-quiet--strong"
                      disabled={!editing.text.trim() || change.isPending}
                      onClick={() => change.mutate({ id: note.id, text: editing.text.trim(), feelings: editing.feelings }, { onSuccess: () => setEditing(null) })}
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
