import { useEffect, useReducer, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { songFromCatalog, songFromLink, searchCatalog } from "../../lib/music.js";
import { coreAvailable } from "../../lib/core.js";
import { shrinkImage } from "../../lib/uploads.js";
import { mediaUrl } from "../../lib/media.js";
import { FLOWERS, LETTER_FONTS, NOTE_COLOURS, OPEN_WHEN, PAPERS, SEALS, VOICE_MAX_SECONDS, editable, fontFamily, ritual, ritualStart, sealable, topicOf } from "../../../shared/letters.js";
import { PLUS_ON, gateLetter } from "../../../shared/limits.js";
import { dayItOpens, opensAtMidnight } from "../../../shared/surprise.js";
import { longDate } from "./format.js";
import { localDay } from "../../../shared/time.js";
import { usePartnerClock } from "../../lib/session.js";
import { EnvelopeDrawing, Glyph, JarDrawing, PressedFlower, WaxSeal } from "./art.jsx";
import { MailSheet } from "./MailSheet.jsx";

export { MailSheet };
import { reducedMotion } from "./Reveal.jsx";
import { sealAddin, useDeleteLetter, useEditNote, useSaveLetter, useSendNote } from "./useMail.js";
import { DELETE_LINE } from "./mailItems.js";

// The writing side of notes & letters (2l). A sheet of its own (MailSheet), the chooser that opens
// from "write", the letter's ritual (choose the paper and the seal, write in a handwriting, add
// something small, then the fold, the seal pressing down with a haptic, and the envelope flying
// off), and the sticky note / ticket sheet. Plus papers, seals and handwritings are offered to
// everyone with a small "plus" mark and counted (shared/limits.js); nothing stops a letter while
// the limits are off.

const PlusMark = () => (PLUS_ON ? <span className="mail-plus">plus</span> : null);

// ---------- the chooser ----------

/** "what would you like to write?": a letter, a sticky note, a ticket for later, a note in their jar. */
export function WriteChooser({ open, onClose, onPick, name }) {
  const choices = [
    { key: "letter", label: "a letter", hint: "sealed with wax", art: <EnvelopeDrawing seal="heart" /> },
    {
      key: "note",
      label: "a little note",
      hint: "on their board now",
      art: (
        <span className="sticky" data-colour="butter" aria-hidden="true">
          <span />
        </span>
      ),
    },
    { key: "ticket", label: "a ticket for later", hint: "it waits for its time", art: <span className="empty-art empty-art--ticket" aria-hidden="true"><span className="empty-art__stub" /></span> },
    { key: "jar", label: `a note for ${name}’s jar`, hint: "for whenever they need one", art: <JarDrawing count={3} /> },
  ];
  return (
    <MailSheet open={open} onClose={onClose} title="write something">
      <div className="write-grid">
        {choices.map((choice) => (
          <button key={choice.key} type="button" className="write-choice" onClick={() => onPick(choice.key)}>
            <span className="write-choice__art" aria-hidden="true">
              {choice.art}
            </span>
            {choice.label}
            <small>{choice.hint}</small>
          </button>
        ))}
      </div>
    </MailSheet>
  );
}

// ---------- the letter's ritual ----------

const KINDS = [
  ["note", "a letter"],
  ["open_when", "open when…"],
  ["birthday", "birthday"],
];
const STEP_TITLES = { paper: "choose the paper", seal: "choose the seal", write: "write it", addins: "add something small" };
const STEP_LINES = {
  paper: PLUS_ON ? "something to write on. plus has every paper ♡" : "something to write on ♡",
  seal: "the wax that closes it. it presses down when you seal it",
  write: null,
  addins: "tuck something in with it, or seal it as it is",
};

function SongAddin({ value, onChange }) {
  const [term, setTerm] = useState("");
  const [found, setFound] = useState([]);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  async function look() {
    const words = term.trim();
    if (!words) return;
    setBusy(true);
    setHint("");
    try {
      if (/^https?:\/\//i.test(words)) {
        const song = await songFromLink(words);
        if (song.error) setHint(song.error.toLowerCase());
        else onChange({ url: song.url, title: song.title, artist: song.artist, cover: song.cover });
      } else {
        const songs = await searchCatalog(words, { limit: 5 });
        setFound(songs);
        if (!songs.length) setHint("paste a song’s link instead ♡");
      }
    } catch {
      setHint("that didn’t find anything. a link works too ♡");
    } finally {
      setBusy(false);
    }
  }
  if (value) {
    return (
      <div className="letter-song">
        <span className="vinyl" aria-hidden="true">{value.cover && <img src={value.cover} alt="" />}</span>
        <span>
          {value.title ?? "a song"}
          {value.artist && <small>{value.artist}</small>}
        </span>
        <button type="button" className="mail-link" onClick={() => onChange(null)}>
          remove
        </button>
      </div>
    );
  }
  return (
    <div className="addin-song">
      <div className="mail-search">
        <Glyph name="song" size={18} />
        <input value={term} onChange={(e) => setTerm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && look()} placeholder="search, or paste a song link" aria-label="a song" enterKeyHint="search" />
        <button type="button" className="mail-link" onClick={look} disabled={busy}>
          {busy ? "…" : "find"}
        </button>
      </div>
      {hint && <p className="ritual-error">{hint}</p>}
      {found.length > 0 && (
        <ul className="sent-list">
          {found.map((song) => (
            <li key={song.id ?? song.url}>
              <button type="button" className="sent-row" onClick={() => onChange(songFromCatalog(song))}>
                <span className="vinyl" aria-hidden="true">{song.artwork && <img src={song.artwork} alt="" />}</span>
                <span>
                  <span className="sent-row__title">{song.title}</span>
                  <span className="sent-row__line">{song.artist}</span>
                </span>
                <Glyph name="plus" size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function VoiceAddin({ value, onChange }) {
  const [recording, setRecording] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [hint, setHint] = useState("");
  const [busy, setBusy] = useState(false);
  const chunks = useRef([]);
  useEffect(() => {
    if (!recording) return undefined;
    const timer = setInterval(() => {
      const seconds = Math.floor((Date.now() - recording.started) / 1000);
      setElapsed(seconds);
      if (seconds >= VOICE_MAX_SECONDS) stop();
    }, 250);
    return () => clearInterval(timer);
  }); // eslint-disable-line react-hooks/exhaustive-deps
  async function start() {
    setHint("");
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return setHint("voice notes aren’t supported on this device.");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const type = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm"].find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
      chunks.current = [];
      recorder.ondataavailable = (event) => event.data.size && chunks.current.push(event.data);
      recorder.start(250);
      haptic("medium");
      setElapsed(0);
      setRecording({ recorder, stream, started: Date.now() });
    } catch {
      setHint("the microphone isn’t allowed. you can turn it on in your phone’s settings.");
    }
  }
  function stop() {
    const current = recording;
    if (!current) return;
    setRecording(null);
    const seconds = Math.min(VOICE_MAX_SECONDS, (Date.now() - current.started) / 1000);
    current.recorder.onstop = async () => {
      current.stream.getTracks().forEach((track) => track.stop());
      if (seconds < 0.8) return setHint("hold on a little longer to record ♡");
      const mime = (current.recorder.mimeType || "audio/mp4").split(";")[0];
      const blob = new Blob(chunks.current, { type: mime });
      setBusy(true);
      try {
        const file = new File([blob], `voice.${mime.includes("webm") ? "webm" : "m4a"}`, { type: mime });
        const media = await sealAddin(file, { mime, duration: seconds });
        onChange({ media, seconds: Math.round(seconds), preview: URL.createObjectURL(blob) });
      } catch (error) {
        setHint(error?.message?.toLowerCase?.() ?? "that voice note couldn’t be sealed.");
      } finally {
        setBusy(false);
      }
    };
    current.recorder.stop();
  }
  if (value) {
    return (
      <div className="letter-voice">
        <span className="addin__icon" aria-hidden="true">
          <Glyph name="voice" />
        </span>
        <span>
          a voice note
          <small>{value.seconds}s, sealed with the letter</small>
        </span>
        <button type="button" className="mail-link" onClick={() => onChange(null)}>
          remove
        </button>
      </div>
    );
  }
  return (
    <div className="addin-voice">
      <button type="button" className="mail-pill mail-pill--soft" onClick={recording ? stop : start} disabled={busy} aria-pressed={Boolean(recording)}>
        <Glyph name="voice" size={18} />
        {busy ? "sealing it…" : recording ? `stop · ${elapsed}s` : "record a voice note"}
      </button>
      {hint && <p className="ritual-error">{hint}</p>}
    </div>
  );
}

function PhotoAddin({ value, onChange }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [hint, setHint] = useState("");
  async function pick(file) {
    if (!file) return;
    setBusy(true);
    setHint("");
    try {
      const small = await shrinkImage(file, 1600, 0.86).catch(() => file);
      const size = await createImageBitmap(small).then((b) => ({ width: b.width, height: b.height })).catch(() => ({}));
      const media = await sealAddin(small, { mime: small.type || "image/jpeg", ...size });
      onChange(media, URL.createObjectURL(small));
    } catch (error) {
      setHint(error?.message?.toLowerCase?.() ?? "that photo couldn’t be sealed.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="addin-photo">
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} data-testid="letter-photo-input" />
      {value ? (
        <div className="letter-polaroid">
          <img src={value.preview ?? mediaUrl(value.ref)} alt="the photo in your letter" />
          <button type="button" className="mail-link" onClick={() => onChange(null)} style={{ position: "absolute", bottom: 4, right: 8 }}>
            remove
          </button>
        </div>
      ) : (
        <button type="button" className="mail-pill mail-pill--soft" onClick={() => input.current?.click()} disabled={busy || !coreAvailable()}>
          <Glyph name="photo" size={18} />
          {busy ? "sealing it…" : "choose a photo"}
        </button>
      )}
      {hint && <p className="ritual-error">{hint}</p>}
    </div>
  );
}

/** "until" for a dated letter: 00:00 on its day where the partner is (the source app's rule). */
function unlockFor(day, tz) {
  return day ? opensAtMidnight(day, tz).toISOString() : null;
}

/**
 * The ritual. `existing`: a letter of this person's to change (its words, paper, seal and add-ins
 * come back); `items` are the core's (for the plus marks and the couple's open-when count).
 */
export function LetterRitual({ open, onClose, name, existing = null, items = [], initial = null, onSent, onDeleted }) {
  const save = useSaveLetter();
  const remove = useDeleteLetter();
  const clock = usePartnerClock();
  const [state, dispatch] = useReducer(ritual, null, () => ritualStart());
  const [addin, setAddin] = useState(null); // which add-in is open
  const [photoPreview, setPhotoPreview] = useState(null);
  const [voicePreview, setVoicePreview] = useState(null);
  const [sealDay, setSealDay] = useState("");
  const timers = useRef([]);

  useEffect(() => {
    if (!open) return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setAddin(null);
    setPhotoPreview(null);
    setVoicePreview(null);
    const from = existing
      ? {
          kind: existing.kind,
          title: existing.title,
          body: existing.body ?? "",
          whenKey: existing.whenKey,
          openWhen: existing.whenKey ? "" : (existing.openWhen ?? ""),
          paper: existing.paper ?? "cream",
          seal: existing.seal ?? "heart",
          font: existing.font ?? "hand",
          addins: existing.addins ?? {},
        }
      : { kind: initial?.kind ?? "note", ...(initial?.whenKey ? { whenKey: initial.whenKey } : {}) };
    dispatch({ type: "reset", state: ritualStart(from) });
    setSealDay(existing?.unlockAt && Date.parse(existing.unlockAt) > Date.now() ? dayItOpens(existing.unlockAt, clock.tz) : "");
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const { step, draft, error } = state ?? ritualStart();
  const set = (patch) => dispatch({ type: "set", patch });
  const gate = gateLetter({ ...draft, unlockAt: unlockFor(sealDay, clock.tz) }, items, { isNew: !existing });
  const fontVar = { "--letter-font": `"${fontFamily(draft.font)}", var(--hand)` };
  const choosing = ["paper", "seal", "write", "addins"].includes(step);
  const at = ["paper", "seal", "write", "addins"].indexOf(step);

  async function sealIt() {
    if (!sealable(draft)) return dispatch({ type: "seal" });
    dispatch({ type: "seal" });
    const still = reducedMotion() || document.documentElement.dataset.still === "1";
    const wait = (ms) => new Promise((resolve) => timers.current.push(setTimeout(resolve, still ? 0 : ms)));
    const sending = save.mutateAsync({ id: existing?.id, ...draft, unlockAt: unlockFor(sealDay, clock.tz) });
    await wait(900);
    dispatch({ type: "folded" });
    await wait(260);
    haptic("medium");
    await wait(560);
    try {
      const result = await sending;
      dispatch({ type: "pressed" });
      haptic("light");
      await wait(720);
      dispatch({ type: "flown", id: result.id });
      onSent?.(result);
    } catch (err) {
      dispatch({ type: "failed", message: err?.message ? `it didn’t send: ${String(err.message).toLowerCase()}` : undefined });
    }
  }

  const foot = choosing ? (
    <>
      {at > 0 ? (
        <button type="button" className="mail-pill mail-pill--ghost" onClick={() => dispatch({ type: "back" })}>
          back
        </button>
      ) : existing ? (
        <button
          type="button"
          className="mail-pill mail-pill--ghost"
          disabled={remove.isPending}
          onClick={() =>
            window.confirm(`Delete “${existing.title}” for both of you? ${DELETE_LINE}`) &&
            remove.mutate(existing.id, {
              onSuccess: () => {
                onDeleted?.();
                onClose();
              },
            })
          }
        >
          delete it
        </button>
      ) : null}
      {step === "addins" ? (
        <button type="button" className="mail-pill mail-pill--primary" onClick={sealIt} data-testid="seal-letter">
          seal it ♡
        </button>
      ) : (
        <button type="button" className="mail-pill mail-pill--primary" onClick={() => dispatch({ type: "next" })} data-testid="ritual-next">
          next
        </button>
      )}
    </>
  ) : step === "sent" ? (
    <button type="button" className="mail-pill mail-pill--primary" onClick={onClose}>
      done
    </button>
  ) : null;

  return (
    <MailSheet
      open={open}
      onClose={step === "fold" || step === "press" || step === "fly" ? undefined : onClose}
      full
      title={choosing ? STEP_TITLES[step] : step === "sent" ? "sealed and sent" : "sealing it…"}
      label="write a letter"
      foot={foot}
    >
      {choosing && (
        <div className="ritual-dots" aria-hidden="true">
          {[0, 1, 2, 3].map((n) => (
            <span key={n} data-on={n === at || undefined} />
          ))}
        </div>
      )}
      {choosing && STEP_LINES[step] && <p className="ritual-label">{STEP_LINES[step]}</p>}

      {step === "paper" && (
        <>
          <div className="paper-preview letter-paper" data-paper={draft.paper} style={fontVar}>
            <p className="ritual-field ritual-field--title">dear {name},</p>
            <p className="ritual-field" style={{ opacity: 0.55 }}>
              this is the paper your words will sit on ♡
            </p>
          </div>
          <ul className="choice-grid" role="radiogroup" aria-label="paper">
            {PAPERS.map((paper) => (
              <li key={paper.key}>
                <button type="button" role="radio" className="choice" aria-checked={draft.paper === paper.key} onClick={() => set({ paper: paper.key })}>
                  <span className="paper-swatch" data-paper={paper.key} />
                  {paper.label}
                  {!paper.free && <PlusMark />}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {step === "seal" && (
        <>
          <div style={{ width: 230, margin: "6px auto 18px" }}>
            <EnvelopeDrawing seal={draft.seal} />
          </div>
          <ul className="choice-grid" role="radiogroup" aria-label="wax seal">
            {SEALS.map((seal) => (
              <li key={seal.key}>
                <button type="button" role="radio" className="choice" aria-checked={draft.seal === seal.key} onClick={() => set({ seal: seal.key })}>
                  <WaxSeal seal={seal.key} size={42} />
                  {seal.label}
                  {!seal.free && <PlusMark />}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}

      {step === "write" && (
        <>
          <div className="ritual-row" role="radiogroup" aria-label="kind of letter">
            {KINDS.map(([key, label]) => (
              <button key={key} type="button" role="radio" className="ritual-chip" aria-checked={draft.kind === key} onClick={() => set({ kind: key })}>
                {label}
              </button>
            ))}
          </div>
          {draft.kind === "open_when" && (
            <>
              <p className="ritual-section">open when…</p>
              <div className="ritual-row" role="radiogroup" aria-label="open when">
                {OPEN_WHEN.map((topic) => (
                  <button key={topic.key} type="button" role="radio" className="ritual-chip" aria-checked={draft.whenKey === topic.key && !draft.openWhen} onClick={() => set({ whenKey: topic.key, openWhen: "" })}>
                    {topic.words}
                  </button>
                ))}
              </div>
              <input className="ritual-input" value={draft.openWhen ?? ""} maxLength={60} onChange={(e) => set({ openWhen: e.target.value, ...(e.target.value ? { whenKey: null } : {}) })} placeholder="or in your own words: it’s raining" aria-label="open when, in your own words" />
              {PLUS_ON && gate.over.openWhen && <p className="ritual-label" style={{ marginTop: 8 }}>more than two open-when letters is a plus thing <PlusMark /></p>}
              {topicOf(draft.whenKey)?.feelings.length > 0 && !draft.openWhen && <p className="ritual-label" style={{ marginTop: 8 }}>it finds {name} by itself when they say they feel this ♡</p>}
            </>
          )}
          <p className="ritual-section">in your hand</p>
          <div className="ritual-row" role="radiogroup" aria-label="handwriting">
            {LETTER_FONTS.map((font) => (
              <button key={font.key} type="button" role="radio" className="ritual-chip" data-font style={{ "--letter-font": `"${font.family}"` }} aria-checked={draft.font === font.key} onClick={() => set({ font: font.key })}>
                {font.label}
                {!font.free && <PlusMark />}
              </button>
            ))}
          </div>
          <div className="paper-preview letter-paper" data-paper={draft.paper} style={fontVar}>
            <input className="ritual-field ritual-field--title" value={draft.title ?? ""} maxLength={80} onChange={(e) => set({ title: e.target.value })} placeholder="a title for it" aria-label="title" data-testid="letter-title" />
            <textarea className="ritual-field ritual-field--body" value={draft.body ?? ""} maxLength={8000} onChange={(e) => set({ body: e.target.value })} placeholder={`dear ${name},`} aria-label="your letter" data-testid="letter-body" />
          </div>
          {draft.kind !== "open_when" && (
            <>
              <p className="ritual-section">keep it sealed until a day (optional)</p>
              <input className="ritual-input" type="date" value={sealDay} min={localDay(new Date(Date.now() + 86_400_000), clock.tz)} onChange={(e) => setSealDay(e.target.value)} aria-label="keep it sealed until" />
              {sealDay && <p className="ritual-label" style={{ marginTop: 8 }}>{name} sees it sealed, with its date, until {longDate(`${sealDay}T12:00:00`)} ♡</p>}
            </>
          )}
        </>
      )}

      {step === "addins" && (
        <>
          <div className="addin-grid">
            {[
              ["flower", "a pressed flower", "flower"],
              ["photo", "a photo", "photo"],
              ["song", "a song", "song"],
              ["voice", "a voice note", "voice"],
            ].map(([key, label, glyph]) => (
              <button key={key} type="button" className="addin" aria-pressed={Boolean(draft.addins?.[key]) || addin === key} onClick={() => setAddin(addin === key ? null : key)} data-testid={`addin-${key}`}>
                <span className="addin__icon" aria-hidden="true">
                  <Glyph name={glyph} />
                </span>
                <span>
                  {label}
                  <small>{draft.addins?.[key] ? "tucked in ♡" : "optional"}</small>
                </span>
              </button>
            ))}
          </div>
          {addin === "flower" && (
            <div className="addin-flowers" role="radiogroup" aria-label="pressed flower">
              {FLOWERS.map((flower) => (
                <button key={flower.key} type="button" role="radio" aria-checked={draft.addins?.flower === flower.key} onClick={() => dispatch({ type: "addin", key: "flower", value: draft.addins?.flower === flower.key ? null : flower.key })} data-testid={`flower-${flower.key}`}>
                  <PressedFlower kind={flower.key} size={30} />
                  {flower.label}
                </button>
              ))}
            </div>
          )}
          {addin === "photo" && (
            <div style={{ marginTop: 12 }}>
              <PhotoAddin
                value={draft.addins?.photo ? { ref: draft.addins.photo, preview: photoPreview } : null}
                onChange={(media, preview) => {
                  setPhotoPreview(preview ?? null);
                  dispatch({ type: "addin", key: "photo", value: media });
                }}
              />
            </div>
          )}
          {addin === "song" && (
            <div style={{ marginTop: 12 }}>
              <SongAddin value={draft.addins?.song ?? null} onChange={(song) => dispatch({ type: "addin", key: "song", value: song })} />
            </div>
          )}
          {addin === "voice" && (
            <div style={{ marginTop: 12 }}>
              <VoiceAddin
                value={draft.addins?.voice ? { ...draft.addins.voice, preview: voicePreview } : null}
                onChange={(voice) => {
                  setVoicePreview(voice?.preview ?? null);
                  dispatch({ type: "addin", key: "voice", value: voice ? { media: voice.media, seconds: voice.seconds } : null });
                }}
              />
            </div>
          )}
          {PLUS_ON && gate.plus.length > 0 && <p className="ritual-label" style={{ marginTop: 14 }}>a plus {gate.plus.join(" and ")} is in this letter <PlusMark /></p>}
        </>
      )}

      {!choosing && (
        <div className="ritual-stage" data-step={step} aria-live="polite">
          <div className="ritual-stage__paper letter-paper" data-paper={draft.paper} style={fontVar} aria-hidden="true">
            <p className="ritual-field ritual-field--title" style={{ padding: "20px 18px 0", fontSize: 20 }}>
              {draft.title}
            </p>
          </div>
          <div className="ritual-stage__flier">
            <div className="ritual-stage__envelope" style={{ position: "relative" }}>
              <EnvelopeDrawing seal={null} />
              <span className="ritual-stage__seal">
                <WaxSeal seal={draft.seal} size={52} />
              </span>
              {draft.addins?.flower && (
                <span style={{ position: "absolute", left: -6, top: 24, transform: "rotate(-24deg)" }} aria-hidden="true">
                  <PressedFlower kind={draft.addins.flower} size={30} />
                </span>
              )}
            </div>
          </div>
          {step === "sent" && (
            <div className="ritual-sent">
              <WaxSeal seal={draft.seal} size={56} />
              <h3>on its way</h3>
              <p>
                {sealDay
                  ? `${name} sees it sealed, with its date, until that morning ♡`
                  : draft.kind === "open_when"
                    ? `it waits with ${name} until they need it ♡`
                    : `${name} can open it now. you’ll see when they do ♡`}
              </p>
            </div>
          )}
          {error && <p className="ritual-error">{error}</p>}
        </div>
      )}
      {choosing && error && <p className="ritual-error" role="alert">{error}</p>}
    </MailSheet>
  );
}

// ---------- a sticky note or a ticket ----------

const NOTE_KINDS = [
  ["note", "little note"],
  ["surprise", "surprise"],
  ["update", "update"],
];
/** "2026-11-27T20:00" in the phone's time, for a datetime-local field. */
function localInput(date) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/**
 * A sticky note now ("note"), or a ticket for later ("ticket": a time, or "surprise me"), with a
 * paper colour. `existing`: a ticket to change before it goes (2l), or cancel.
 */
export function NoteSheet({ open, onClose, mode = "note", existing = null, name, onSent, onCancel, cancelling = false }) {
  const send = useSendNote();
  const edit = useEditNote();
  const [kind, setKind] = useState("note");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [colour, setColour] = useState("butter");
  const [when, setWhen] = useState("at");
  const [at, setAt] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    if (!open) return;
    setError("");
    setKind(existing?.kind ?? "note");
    setTitle(existing?.title ?? "");
    setBody(existing?.body ?? "");
    setColour(existing?.colour ?? "butter");
    setWhen("at");
    setAt(localInput(existing?.at ? new Date(existing.at) : new Date(Math.ceil((Date.now() + 60 * 60_000) / 900_000) * 900_000)));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const ticket = mode === "ticket" || Boolean(existing);
  const busy = send.isPending || edit.isPending;
  const ready = title.trim() && body.trim() && (!ticket || when === "surprise" || at);
  const stillEditable = !existing || editable(existing);

  async function go() {
    setError("");
    try {
      if (existing) {
        await edit.mutateAsync({ id: existing.id, kind, title: title.trim(), body: body.trim(), colour, sendAt: new Date(at).toISOString() });
        onSent?.({ edited: true });
      } else {
        const result = await send.mutateAsync({ kind, title: title.trim(), body: body.trim(), colour, when: ticket ? (when === "surprise" ? { mode: "surprise" } : { mode: "at", at: new Date(at).toISOString() }) : { mode: "now" } });
        haptic("light");
        onSent?.(result, { mode: ticket ? when : "now" });
      }
      onClose();
    } catch (err) {
      setError(err?.message ? String(err.message).toLowerCase() : "it didn’t send. try again ♡");
    }
  }
  return (
    <MailSheet
      open={open}
      onClose={onClose}
      title={existing ? "change this ticket" : ticket ? "a ticket for later" : "a little note"}
      foot={
        <>
          {existing && onCancel && (
            <button type="button" className="mail-pill mail-pill--ghost" disabled={cancelling} onClick={() => window.confirm(`Cancel “${existing.title}”? It won’t reach ${name}. ${DELETE_LINE}`) && onCancel(existing.id)}>
              cancel it
            </button>
          )}
          <button type="button" className="mail-pill mail-pill--primary" disabled={!ready || busy || !stillEditable} onClick={go} data-testid="note-send">
            {busy ? "…" : existing ? "save" : ticket ? "schedule it ♡" : "stick it on their board ♡"}
          </button>
        </>
      }
    >
      {!stillEditable && <p className="ritual-label">it’s already on its way ♡</p>}
      <div className="ritual-row" role="radiogroup" aria-label="kind of note">
        {NOTE_KINDS.map(([key, label]) => (
          <button key={key} type="button" role="radio" className="ritual-chip" aria-checked={kind === key} onClick={() => setKind(key)}>
            {label}
          </button>
        ))}
      </div>
      <div className="sticky" data-colour={colour} style={{ width: "100%", height: "auto", minHeight: 190, cursor: "text", display: "grid", gap: 8, gridTemplateRows: "auto 1fr" }}>
        <input className="ritual-field" style={{ color: "inherit", fontSize: 19, fontFamily: "var(--font-ui)", fontWeight: 700 }} value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="thinking of u" aria-label="title" data-testid="note-title" />
        <textarea className="ritual-field" style={{ color: "inherit", fontSize: 16, fontFamily: "var(--font-ui)", minHeight: 120 }} value={body} maxLength={1000} onChange={(e) => setBody(e.target.value)} placeholder="hope ur day is soft ♡" aria-label="the note" data-testid="note-body" />
      </div>
      <p className="ritual-section">its paper</p>
      <div className="ritual-row" role="radiogroup" aria-label="paper colour">
        {NOTE_COLOURS.map((key) => (
          <button key={key} type="button" role="radio" className="ritual-chip" aria-checked={colour === key} onClick={() => setColour(key)}>
            <span className="sticky" data-colour={key} style={{ width: 18, height: 18, padding: 0, boxShadow: "none" }} aria-hidden="true" />
            {key}
          </button>
        ))}
      </div>
      {ticket && (
        <>
          <p className="ritual-section">when it goes</p>
          {!existing && (
            <div className="ritual-row" role="radiogroup" aria-label="when">
              <button type="button" role="radio" className="ritual-chip" aria-checked={when === "at"} onClick={() => setWhen("at")}>
                at a time
              </button>
              <button type="button" role="radio" className="ritual-chip" aria-checked={when === "surprise"} onClick={() => setWhen("surprise")}>
                surprise me
              </button>
            </div>
          )}
          {when === "at" ? (
            <input className="ritual-input" type="datetime-local" value={at} min={localInput(new Date())} onChange={(e) => setAt(e.target.value)} aria-label="send at" data-testid="ticket-at" />
          ) : (
            <p className="ritual-label">a random moment inside {name}’s notification hours, later today or tomorrow ✧</p>
          )}
        </>
      )}
      {error && <p className="ritual-error" role="alert">{error}</p>}
    </MailSheet>
  );
}
