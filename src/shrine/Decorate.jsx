// Making your partner's shrine (lists/69, 71, 72, 74, 75; request 445 B1): the editor behind the pencil at the
// top left of the shrine, the designer's only way in. One sheet: the title at the start, save on the
// right (greyed until something changes), a swipe down closes it (asking "keep editing" or "discard"
// if something changed). Six sections in the shrine's own order, each opening softly, each with a
// small red dot once it holds a change: the photo (the shrine's own frame, the photo placed in it by
// dragging and pinching, the frames in a strip), the name (its preview, a wheel of fonts, any colour),
// the caption (a preview, the words), the pins, the song (Apple Music first, then the part that
// plays), the backdrop. Changes pile up while they work; save writes them all at once, and the shrine
// shows them at once (lib/shrine.js, optimistic), the partner hearing of them once the session ends.
//
// The free plan shows as a gold sparkle on what comes with plus and as counts ("3 of 8 free pins"),
// through shared/limits.js; while LIMITS_ON is false nothing stops (and while PLUS_ON is false plus
// appears nowhere). The design fields (the name, the caption, a pin's words) take plain letters only,
// with the hint saying where fancy letters live.
import { useEffect, useMemo, useRef, useState } from "react";
import { EditSheet } from "../shared/edit/EditPencil.jsx";
import SongArtwork from "../shared/music/SongArtwork.jsx";
import { shrinkImage } from "../lib/uploads.js";
import { mediaUrl } from "../lib/media.js";
import { askForMusic, musicStatus, searchCatalog, songFromCatalog, songFromLink } from "../lib/music.js";
import { ABOUT_ITEMS_MAX, BACKDROP_VIDEO_SECONDS, BACKGROUNDS, BIO_LINES_MAX, COLOUR_HEX, CROP_DEFAULT, FONTS, FRAMES, isHexColour } from "../../shared/shrine.js";
import { LIMITS_ON, PLUS_ON, SHRINE_LIMITS, shrineAllows } from "../../shared/limits.js";
import { openPaywall } from "../world/plus/open.js";
import { usePaid } from "../world/plus/usePlus.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../shared/plainLetters.js";
import { FrameSample, nameSize, placeLine } from "./stage/Stage.jsx";
import { PlusSparkle } from "./stage/art.jsx";
import Section from "./editor/Section.jsx";
import PhotoCrop from "./editor/PhotoCrop.jsx";
import FontWheel from "./editor/FontWheel.jsx";
import ColourPicker from "./editor/ColourPicker.jsx";
import ClipChooser from "./editor/ClipChooser.jsx";
import "./editor/editor.css";

export const TABS = [
  ["photo", "photo"],
  ["name", "name"],
  ["caption", "caption"],
  ["pins", "pins"],
  ["song", "song"],
  ["backdrop", "backdrop"],
];

const sizeOf = async (file) => {
  try {
    const bitmap = await createImageBitmap(file);
    return { mime: file.type || "image/jpeg", width: bitmap.width, height: bitmap.height };
  } catch {
    return { mime: file.type || "image/jpeg" };
  }
};
/** A photo redrawn on the phone (its location and camera data gone) before it's sealed. */
const cleanPhoto = async (file) => {
  const clean = await shrinkImage(file, 1800, 0.86);
  return { file: clean, size: await sizeOf(clean) };
};
/** A video's length, read on the phone (null when it can't be read). */
const videoSeconds = (file) =>
  new Promise((resolve) => {
    const video = document.createElement("video");
    const url = URL.createObjectURL(file);
    video.preload = "metadata";
    video.muted = true;
    video.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(video.duration) ? video.duration : null);
    };
    video.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    video.src = url;
  });

/**
 * A design field's text (lists/71): fancy letters made plain as they arrive, and whether that just
 * happened (the hint shows). Plain typing, accents and every script pass through untouched.
 */
export function usePlainText(initial = "") {
  const [value, setValue] = useState(initial);
  const [hint, setHint] = useState(false);
  const onChange = (event) => {
    const raw = event.target.value;
    if (hadFancyLetters(raw)) {
      setHint(true);
      setValue(plainLetters(raw));
    } else setValue(raw);
  };
  return { value, setValue, onChange, hint };
}

function Hint({ show, id }) {
  return show ? (
    <p className="shrine-editor__hint" id={id} role="status">
      {FANCY_HINT}
    </p>
  ) : null;
}

/** The gate (lists/71): a plus choice stays unpicked once limits are on; while off, all pass. */
function useGate(shrine, what) {
  const paid = usePaid();
  const [gated, setGated] = useState(null);
  const pick = (item, onPick) => {
    if (!shrineAllows(shrine, what, item.key, { paid })) {
      setGated(item.key);
      return void openPaywall(`shrine:${what}`);
    }
    setGated(null);
    onPick(item.key);
  };
  const note = PLUS_ON && gated ? (
    <p className="shrine-editor__gate" role="status">
      that one comes with ilov3u plus
    </p>
  ) : null;
  return { pick, note };
}

/** A row of choices, each drawn; plus ones carry the gold sparkle, and say so to VoiceOver. `strip`: one sideways line. */
function Choices({ label, what, list, value, onPick, sample, shrine, strip = false }) {
  const gate = useGate(shrine, what);
  return (
    <fieldset className="shrine-editor__choices" data-what={what}>
      <legend>{label}</legend>
      <div role="radiogroup" aria-label={label} className={strip ? "frame-strip" : undefined}>
        {list.map((item) => (
          <button
            key={item.key}
            type="button"
            role="radio"
            aria-checked={value === item.key}
            onClick={() => gate.pick(item, onPick)}
            aria-label={`${item.label}${item.free || !PLUS_ON ? "" : ", with plus"}`}
          >
            {sample(item)}
            <span className="shrine-editor__choice-label">{item.label}</span>
            {PLUS_ON && !item.free && <PlusSparkle className="shrine-plus" />}
          </button>
        ))}
      </div>
      {gate.note}
    </fieldset>
  );
}

/** The free plan, counted: "3 of 8 free pins". Nothing is stopped while it's off. */
function Counted({ counts, what }) {
  const used = counts.counts[what];
  const limit = SHRINE_LIMITS[what];
  const over = counts.over[what];
  return (
    <p className="shrine-editor__count" data-over={over || undefined} role="status">
      {used} of {limit} free {what === "pins" ? "pins" : limit === 1 ? "song" : "songs"}
      {over ? (LIMITS_ON ? " · the rest come with ilov3u plus" : " · counted, and yours anyway while everything’s free") : ""}
    </p>
  );
}

/** The caption's words as one text: its lines, then (request 445 B1) a place and date folded in, so nothing is lost. */
export function captionText(bio) {
  const lines = [...(bio?.lines ?? [])];
  const where = placeLine(bio);
  if (where && lines.length < BIO_LINES_MAX) lines.push(where);
  return lines.join("\n");
}

/** The name's ink as CSS: a hex as itself, a named one through the stage's own colours. */
const inkProps = (colour) => (isHexColour(colour) ? { "data-colour": "custom", style: { "--stage-name": colour } } : { "data-colour": colour });

// ---------- photo ----------
function PhotoPart({ shrine, name, draft, set }) {
  const picker = useRef(null);
  return (
    <div className="shrine-editor__tab">
      <PhotoCrop src={draft.down ? null : draft.src} frame={draft.frame} crop={draft.crop} onCrop={(crop) => set({ crop })} onPick={() => picker.current?.click()} name={name} />
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        aria-label={`Choose a photo of ${name}`}
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          set({ file, src: URL.createObjectURL(file), crop: { ...CROP_DEFAULT }, down: false });
        }}
      />
      <Choices label="frame" what="frame" list={FRAMES} value={draft.frame} onPick={(frame) => set({ frame })} shrine={shrine} strip sample={(item) => <FrameSample frame={item.key} />} />
      {shrine.hero && !draft.down && (
        <button type="button" className="shrine-editor__quiet" onClick={() => set({ down: true, file: null, src: null })}>
          take the photo down
        </button>
      )}
    </div>
  );
}

// ---------- name ----------
function NamePart({ shrine, partner, draft, set }) {
  const shown = draft.name.trim() || partner;
  const quick = Object.entries(COLOUR_HEX).map(([key, hex]) => ({ hex, label: key }));
  const hex = isHexColour(draft.colour) ? draft.colour : COLOUR_HEX[draft.colour] ?? COLOUR_HEX.plum;
  const fontGate = useGate(shrine, "font");
  return (
    <div className="shrine-editor__tab">
      <div className="name-preview" aria-hidden="true">
        <span className="shrine-ink shrine-editor__font name-preview__text" data-font={draft.font} {...inkProps(draft.colour)} style={{ ...(inkProps(draft.colour).style ?? {}), "--name-size": `${nameSize(shown, 300)}px` }}>
          {shown}
        </span>
      </div>
      <div className="shrine-editor__field">
        <label htmlFor="shrine-name-field">what you call {partner}</label>
        <input
          id="shrine-name-field"
          className="shrine-editor__input"
          value={draft.name}
          onChange={(event) => {
            const raw = event.target.value;
            set({ name: hadFancyLetters(raw) ? plainLetters(raw) : raw, hint: draft.hint || hadFancyLetters(raw) });
          }}
          onBlur={() => set({ name: plainLetters(draft.name) })}
          placeholder={partner}
          maxLength={40}
          autoComplete="off"
          aria-describedby={draft.hint ? "shrine-name-hint" : undefined}
        />
        <Hint show={draft.hint} id="shrine-name-hint" />
      </div>
      <p className="shrine-editor__label">style</p>
      <div className="shrine-ink" {...inkProps(draft.colour)}>
        <FontWheel fonts={FONTS} value={draft.font} text={shown} onChange={(font) => fontGate.pick(FONTS.find((f) => f.key === font), (key) => set({ font: key }))} label="style" />
      </div>
      {fontGate.note}
      <p className="shrine-editor__label">ink</p>
      <ColourPicker value={hex} quick={quick} onChange={(colour) => set({ colour })} />
    </div>
  );
}

// ---------- caption ----------
function CaptionPart({ name, draft, set, photoSrc, look }) {
  const first = draft.text.split("\n").find((l) => l.trim()) ?? "";
  return (
    <div className="shrine-editor__tab">
      <div className="caption-preview" aria-hidden="true">
        <span className="caption-preview__photo">{photoSrc ? <img src={photoSrc} alt="" /> : null}</span>
        <span>
          <p className="caption-preview__name shrine-ink shrine-editor__font" data-font={look.font} {...inkProps(look.colour)}>
            {name}
          </p>
          <p className="caption-preview__line">{first || `a line under ${name}’s portrait`}</p>
        </span>
      </div>
      <div className="shrine-editor__field">
        <label htmlFor="shrine-caption-field">a line under {name}’s portrait</label>
        <textarea
          id="shrine-caption-field"
          className="shrine-editor__input"
          rows={4}
          value={draft.text}
          onChange={(event) => {
            const raw = event.target.value;
            set({ text: hadFancyLetters(raw) ? plainLetters(raw) : raw, hint: draft.hint || hadFancyLetters(raw) });
          }}
          aria-describedby="shrine-caption-help"
        />
        <p className="shrine-editor__help" id="shrine-caption-help">
          one per line, {BIO_LINES_MAX} at most: they take turns, a new one each day
        </p>
        <Hint show={draft.hint} />
      </div>
    </div>
  );
}

// ---------- pins ----------
/** The kinds of pin, in the board's order; the words each asks for (request 445 B1: eight). */
export const PIN_KINDS = [
  { key: "reasons", label: "reasons i love you", list: true, help: "one reason per line: they show one at a time" },
  { key: "favourites", label: "favourites", list: true, help: "one per line" },
  { key: "amazing", label: "amazing at", list: true, help: "a few words each, one per line: each becomes a sticker" },
  { key: "says", label: "things they say", list: true, help: "one per line" },
  { key: "cheer", label: "how to cheer them up", list: true, help: "one per line: tick them off as you do them" },
  { key: "wishlist", label: "little wishlist", list: true, help: "one per line: they can add their own" },
  { key: "firsts", label: "our firsts", list: true, help: "one per line: the first date, the first trip, the first “i love you”" },
  { key: "photo", label: "polaroid", list: false, help: "a photo and a few words" },
];
const kindOf = (pin) => (pin.type === "photo" ? "photo" : pin.about);
const linesOf = (text) => text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, ABOUT_ITEMS_MAX);

function PinsPart({ shrine, name, counts, pins, setPins }) {
  const [kind, setKind] = useState("reasons");
  const [editing, setEditing] = useState(null);
  const words = usePlainText("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const spec = PIN_KINDS.find((k) => k.key === kind);
  const mine = shrine.pins.filter((p) => p.mine && PIN_KINDS.some((k) => k.key === kindOf(p)) && !pins.removes.includes(p.id));
  const startEdit = (pin) => {
    setEditing(pin.id);
    setKind(kindOf(pin));
    words.setValue(pins.edits[pin.id] ?? (pin.items.length ? pin.items.join("\n") : pin.text ?? ""));
  };
  // Kept in the draft (saved with everything else); the field empties for the next one.
  const keep = () => {
    setError(null);
    if (editing) {
      setPins({ ...pins, edits: { ...pins.edits, [editing]: words.value } });
      setEditing(null);
      words.setValue("");
      return;
    }
    if (kind === "photo" && !file) return setError("Choose a photo to pin.");
    if (kind !== "photo" && !linesOf(words.value).length) return setError("Write at least one line.");
    setPins({ ...pins, adds: [...pins.adds, { kind, text: words.value, file, at: Date.now() }] });
    words.setValue("");
    setFile(null);
  };
  return (
    <div className="shrine-editor__tab">
      <Counted counts={counts} what="pins" />
      {!editing && (
        <Choices
          label={`pin something about ${name}`}
          what="pin"
          list={PIN_KINDS.map((k) => ({ ...k, free: SHRINE_LIMITS.pinTypes.includes(k.key) }))}
          value={kind}
          onPick={setKind}
          shrine={shrine}
          sample={(item) => <span className="shrine-editor__pin" data-kind={item.key} aria-hidden="true" />}
        />
      )}
      {kind === "photo" && !editing && (
        <label className="shrine-editor__file">
          <span>{file ? "a photo, ready" : "choose a photo"}</span>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-label="Choose a photo to pin" />
        </label>
      )}
      <div className="shrine-editor__field">
        <label htmlFor="shrine-pin-field">{spec.label}</label>
        <textarea id="shrine-pin-field" className="shrine-editor__input" rows={spec.list ? 5 : 2} value={words.value} onChange={words.onChange} maxLength={spec.list ? 2_900 : 400} aria-describedby="shrine-pin-help" />
        <p className="shrine-editor__help" id="shrine-pin-help">
          {spec.help}
        </p>
        <Hint show={words.hint} />
      </div>
      {error && <p className="shrine-editor__error" role="alert">{error}</p>}
      <div className="shrine-editor__actions">
        <button type="button" className="shrine-pill shrine-pill--quiet" onClick={keep} disabled={kind === "photo" ? !editing && !file : !words.value.trim()}>
          {editing ? "keep this change" : "add to the board"}
        </button>
        {editing && (
          <button
            type="button"
            className="shrine-editor__quiet"
            onClick={() => {
              setEditing(null);
              words.setValue("");
            }}
          >
            back to a new pin
          </button>
        )}
      </div>
      {(mine.length > 0 || pins.adds.length > 0) && (
        <section className="shrine-editor__mine" aria-label="Your pins">
          <h3>your pins</h3>
          <ul>
            {pins.adds.map((add) => (
              <li key={add.at} data-new>
                <span>{PIN_KINDS.find((k) => k.key === add.kind)?.label} · new</span>
                <button type="button" onClick={() => setPins({ ...pins, adds: pins.adds.filter((a) => a !== add) })} aria-label={`Leave out the new ${PIN_KINDS.find((k) => k.key === add.kind)?.label}`}>
                  leave out
                </button>
              </li>
            ))}
            {mine.map((p) => {
              const label = PIN_KINDS.find((k) => k.key === kindOf(p))?.label;
              return (
                <li key={p.id}>
                  <span>
                    {label}
                    {pins.edits[p.id] !== undefined ? " · changed" : ""}
                  </span>
                  <button type="button" onClick={() => startEdit(p)} aria-label={`Change ${label}`}>
                    change
                  </button>
                  <button type="button" onClick={() => setPins({ ...pins, removes: [...pins.removes, p.id] })} aria-label={`Unpin ${label}`}>
                    unpin
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

// ---------- song ----------
function SongPart({ shrine, name, counts, song, setSong }) {
  const [link, setLink] = useState("");
  const [term, setTerm] = useState("");
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    musicStatus().then(setStatus);
  }, []);
  // Results as they type (a moment after the last letter).
  useEffect(() => {
    const words = term.trim();
    if (!words) return setResults([]);
    let live = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      setError(null);
      try {
        if (!status?.authorized) {
          const asked = await askForMusic();
          if (live) setStatus((s) => ({ ...(s ?? {}), ...asked }));
        }
        const found = await searchCatalog(words);
        if (live) setResults(found);
      } catch {
        if (live) setError("Apple Music search isn’t on for this app yet. Paste a link instead.");
      } finally {
        if (live) setSearching(false);
      }
    }, 280);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [term]); // eslint-disable-line react-hooks/exhaustive-deps
  const fromLink = async () => {
    setError(null);
    const found = await songFromLink(link);
    if (found.error) return setError(found.error);
    setSong({ ...song, add: found, clip: found.preview ? { start: 0, length: 15 } : null });
    setLink("");
  };
  const current = song.add ?? shrine.songs.find((s) => s.mine && !song.removes.includes(s.id)) ?? null;
  const currentClip = song.add ? song.clip : current ? (song.clips[current.id] ?? current.clip ?? { start: 0, length: 15 }) : null;
  const setClip = (clip) => (song.add ? setSong({ ...song, clip }) : setSong({ ...song, clips: { ...song.clips, [current.id]: clip } }));
  const playable = current && (current.preview || current.catalogId);
  return (
    <div className="shrine-editor__tab">
      <Counted counts={counts} what="songs" />
      {status?.available !== false && (
        <div className="shrine-editor__field">
          <label htmlFor="shrine-song-search">a song for {name}: search Apple Music</label>
          <input id="shrine-song-search" className="shrine-editor__input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="a song or an artist" type="search" enterKeyHint="search" autoComplete="off" />
          {searching && <p className="shrine-editor__help">looking…</p>}
        </div>
      )}
      {results.length > 0 && (
        <ul className="shrine-editor__results song-search__results">
          {results.map((found) => (
            <li key={found.id}>
              <button
                type="button"
                aria-pressed={song.add?.catalogId === found.id}
                onClick={() => {
                  setSong({ ...song, add: songFromCatalog(found), clip: { start: 0, length: 15 } });
                  setResults([]);
                  setTerm("");
                }}
              >
                <SongArtwork song={{ cover: found.artwork }} />
                <span>
                  <strong>{found.title}</strong>
                  <small>{found.artist}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="shrine-editor__field">
        <label htmlFor="shrine-song-link">or paste a link</label>
        <span className="shrine-editor__row">
          <input id="shrine-song-link" className="shrine-editor__input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Apple Music, Spotify or YouTube" inputMode="url" />
          <button type="button" className="shrine-pill shrine-pill--quiet" onClick={fromLink} disabled={!link.trim()}>
            add
          </button>
        </span>
      </div>
      {current && (
        <section className="shrine-editor__song" aria-label="the song">
          <div className="shrine-editor__song-row">
            <SongArtwork song={current} />
            <span>
              <strong>{current.title ?? current.url}</strong>
              <small>{song.add ? "new · saved with everything else" : current.artist}</small>
            </span>
            <button
              type="button"
              className="shrine-editor__quiet"
              onClick={() => (song.add ? setSong({ ...song, add: null, clip: null }) : setSong({ ...song, removes: [...song.removes, current.id] }))}
              aria-label={`Remove ${current.title ?? "this song"}`}
            >
              remove
            </button>
          </div>
          {playable ? (
            <ClipChooser song={current} clip={currentClip} onClip={setClip} subscriber={Boolean(status?.subscriber)} />
          ) : (
            <p className="shrine-editor__help">Spotify and YouTube can’t play inside the app, so the shrine shows a “listen” button that opens their app.</p>
          )}
        </section>
      )}
      {error && <p className="shrine-editor__error" role="alert">{error}</p>}
    </div>
  );
}

// ---------- backdrop ----------
function BackdropPart({ shrine, draft, set }) {
  const picker = useRef(null);
  const [error, setError] = useState(null);
  const gate = useGate(shrine, "background");
  const list = BACKGROUNDS.filter((b) => b.key !== "custom");
  return (
    <div className="shrine-editor__tab">
      <Choices label="behind the shrine" what="background" list={list} value={draft.key} onPick={(key) => set({ key })} shrine={shrine} sample={(item) => <span className="shrine-editor__bg" data-bg={item.key} aria-hidden="true" />} />
      <div className="shrine-editor__own">
        <button
          type="button"
          className="shrine-editor__own-pick"
          aria-pressed={draft.key === "custom"}
          onClick={() => gate.pick(BACKGROUNDS.find((b) => b.key === "custom"), () => picker.current?.click())}
        >
          <span className="shrine-editor__own-thumb">
            {draft.src && draft.kind === "video" ? <video src={draft.src} muted playsInline loop autoPlay aria-hidden="true" /> : draft.src ? <img src={draft.src} alt="" /> : null}
          </span>
          <span>
            <strong>your own</strong>
            <small>{`a photo, or a video up to ${BACKDROP_VIDEO_SECONDS} seconds (it plays muted, on a loop)`}</small>
          </span>
          {PLUS_ON && <PlusSparkle className="shrine-plus" />}
        </button>
        {gate.note}
        <input
          ref={picker}
          type="file"
          accept="image/*,video/*"
          hidden
          aria-label="Choose a photo or a video for the backdrop"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file) return;
            setError(null);
            const kind = file.type.startsWith("video/") ? "video" : "photo";
            if (kind === "video") {
              const seconds = await videoSeconds(file);
              if (seconds === null || seconds > BACKDROP_VIDEO_SECONDS + 0.5) return setError(`that video is longer than ${BACKDROP_VIDEO_SECONDS} seconds. trim it in Photos first?`);
            }
            set({ key: "custom", file, kind, src: URL.createObjectURL(file) });
          }}
        />
        {error && <p className="shrine-editor__error" role="alert">{error}</p>}
      </div>
    </div>
  );
}

// ---------- the editor ----------
const sameCrop = (a, b) => a.x === b.x && a.y === b.y && a.zoom === b.zoom;

/** The draft: what the shrine is now, and what they've changed so far, section by section. */
function useDraft(shrine) {
  const start = useMemo(
    () => ({
      photo: { file: null, src: shrine.hero ? mediaUrl(shrine.hero.photo, "full") : null, frame: shrine.hero?.frame ?? "plain", crop: shrine.hero?.crop ?? { ...CROP_DEFAULT }, down: false },
      name: { name: shrine.look.name ?? "", font: shrine.look.font, colour: shrine.look.colour, hint: false },
      caption: { text: captionText(shrine.bio), hint: false },
      backdrop: { key: shrine.look.background, file: null, kind: shrine.look.backdrop?.kind ?? null, src: shrine.look.backdrop ? mediaUrl(shrine.look.backdrop.media, "full") : null },
    }),
    [], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const [draft, setDraft] = useState(start);
  const [pins, setPins] = useState({ adds: [], edits: {}, removes: [] });
  const [song, setSong] = useState({ add: null, clip: null, clips: {}, removes: [] });
  const part = (key) => (change) => setDraft((d) => ({ ...d, [key]: { ...d[key], ...change } }));
  const p = draft.photo;
  const n = draft.name;
  const changed = {
    photo: Boolean(p.file) || p.down || p.frame !== start.photo.frame || !sameCrop(p.crop, start.photo.crop),
    name: n.name.trim() !== start.name.name.trim() || n.font !== start.name.font || n.colour !== start.name.colour,
    caption: draft.caption.text.trim() !== (shrine.bio?.lines ?? []).join("\n").trim() && draft.caption.text.trim() !== start.caption.text.trim(),
    pins: pins.adds.length > 0 || pins.removes.length > 0 || Object.keys(pins.edits).length > 0,
    song: Boolean(song.add) || song.removes.length > 0 || Object.keys(song.clips).length > 0,
    backdrop: draft.backdrop.key !== start.backdrop.key || Boolean(draft.backdrop.file),
  };
  return { draft, part, pins, setPins, song, setSong, changed, dirty: Object.values(changed).some(Boolean) };
}

/** Everything changed, written at once (each shows on the shrine straight away; failures say so with a retry). */
async function saveAll({ shrine, draft, pins, song, changed, actions }) {
  const jobs = [];
  const p = draft.photo;
  if (changed.photo) {
    if (p.down && shrine.hero) jobs.push(actions.clearHero());
    else if (p.file) jobs.push(cleanPhoto(p.file).then(({ file, size }) => actions.setHero({ file, size, frame: p.frame, crop: p.crop })));
    else if (shrine.hero) jobs.push(actions.setHero({ photo: shrine.hero.photo, frame: p.frame, crop: p.crop }));
  }
  const look = {};
  if (changed.name) Object.assign(look, { name: draft.name.name.trim() || null, font: draft.name.font, colour: draft.name.colour });
  const b = draft.backdrop;
  if (changed.backdrop && b.key !== "custom") look.background = b.key;
  if (changed.backdrop && b.key === "custom" && !b.file && shrine.look.backdrop) look.background = "custom";
  if (Object.keys(look).length) jobs.push(actions.setLook(look));
  if (changed.backdrop && b.key === "custom" && b.file) {
    const ready = b.kind === "photo" ? cleanPhoto(b.file) : Promise.resolve({ file: b.file, size: { mime: b.file.type } });
    jobs.push(ready.then(({ file, size }) => actions.setBackdrop({ file, kind: b.kind, size })));
  }
  if (changed.caption) jobs.push(actions.setBio(draft.caption.text));
  for (const id of pins.removes) jobs.push(actions.removePin(id));
  for (const [id, text] of Object.entries(pins.edits)) {
    const pin = shrine.pins.find((x) => x.id === id);
    if (!pin || pins.removes.includes(id)) continue;
    jobs.push(kindOf(pin) === "photo" ? actions.editPin(id, { text: text.trim() }) : actions.editPin(id, { items: linesOf(text).map(plainLetters) }));
  }
  for (const add of pins.adds) {
    if (add.kind === "photo") jobs.push(cleanPhoto(add.file).then(({ file, size }) => actions.addPin({ type: "photo", text: add.text.trim(), file, size })));
    else jobs.push(actions.addPin({ type: "note", about: add.kind, items: linesOf(add.text) }));
  }
  for (const id of song.removes) jobs.push(actions.removeSong(id));
  for (const [id, clip] of Object.entries(song.clips)) if (!song.removes.includes(id)) jobs.push(actions.setSongClip(id, clip));
  if (song.add) jobs.push(actions.addSong({ ...song.add, ...(song.clip ? { clip: song.clip } : {}) }));
  // Each shows at once; a failure is told with "try again" (lib/optimistic.js). Nothing waits here.
  for (const job of jobs) job?.catch?.(() => {});
}

/** The editor's inside: the sections (lists/101 B1: rendered alone by the tests). `tab`: the one open first. */
export function DecoratePanel({ tab, setTab, shrine, name: partner, counts, actions, onClose, state }) {
  const own = useDraft(shrine);
  const d = state ?? own;
  const [open, setOpen] = useState(tab ?? "photo");
  const name = d.draft.name.name.trim() || shrine.look.name || partner;
  const photoSrc = d.draft.photo.down ? null : d.draft.photo.src;
  const summaries = {
    photo: d.draft.photo.down ? "taken down" : FRAMES.find((f) => f.key === d.draft.photo.frame)?.label,
    name: FONTS.find((f) => f.key === d.draft.name.font)?.label,
    caption: d.draft.caption.text.split("\n").find((l) => l.trim()) ?? "",
    pins: `${shrine.pins.filter((p) => p.mine).length + d.pins.adds.length - d.pins.removes.length} on the board`,
    song: d.song.add?.title ?? shrine.songs.find((s) => s.mine)?.title ?? "",
    backdrop: BACKGROUNDS.find((b) => b.key === d.draft.backdrop.key)?.label,
  };
  const toggle = (key) => {
    setOpen((now) => (now === key ? null : key));
    setTab?.(key);
  };
  return (
    <div className="shrine-editor shrine-editor--sections">
      <Section id="photo" title="photo" summary={summaries.photo} open={open === "photo"} changed={d.changed.photo} onToggle={() => toggle("photo")}>
        <PhotoPart shrine={shrine} name={name} draft={d.draft.photo} set={d.part("photo")} />
      </Section>
      <Section id="name" title="name" summary={summaries.name} open={open === "name"} changed={d.changed.name} onToggle={() => toggle("name")}>
        <NamePart shrine={shrine} partner={partner} draft={d.draft.name} set={d.part("name")} />
      </Section>
      <Section id="caption" title="caption" summary={summaries.caption} open={open === "caption"} changed={d.changed.caption} onToggle={() => toggle("caption")}>
        <CaptionPart name={name} draft={d.draft.caption} set={d.part("caption")} photoSrc={photoSrc} look={{ font: d.draft.name.font, colour: d.draft.name.colour }} />
      </Section>
      <Section id="pins" title="pins" summary={summaries.pins} open={open === "pins"} changed={d.changed.pins} onToggle={() => toggle("pins")}>
        <PinsPart shrine={shrine} name={name} counts={counts} pins={d.pins} setPins={d.setPins} />
      </Section>
      <Section id="song" title="song" summary={summaries.song} open={open === "song"} changed={d.changed.song} onToggle={() => toggle("song")}>
        <SongPart shrine={shrine} name={name} counts={counts} song={d.song} setSong={d.setSong} />
      </Section>
      <Section id="backdrop" title="backdrop" summary={summaries.backdrop} open={open === "backdrop"} changed={d.changed.backdrop} onToggle={() => toggle("backdrop")}>
        <BackdropPart shrine={shrine} draft={d.draft.backdrop} set={d.part("backdrop")} />
      </Section>
      {onClose && null}
      {actions && null}
    </div>
  );
}

/** The editor, open at `tab`. `shrine` is the partner's (the one this phone makes). */
export default function Decorate(props) {
  const state = useDraft(props.shrine);
  const name = props.shrine.look.name ?? props.name;
  return (
    // lists/101 B1: the house sheet, like "your half" on Us: below the status bar, rounded, the same bar.
    <EditSheet
      open
      title={`${name}’s shrine`}
      variant="us"
      titleStart
      saveLabel="save"
      dirty={state.dirty}
      saveDisabled={!state.dirty}
      onClose={props.onClose}
      onSave={() => {
        saveAll({ shrine: props.shrine, draft: state.draft, pins: state.pins, song: state.song, changed: state.changed, actions: props.actions });
        return Promise.resolve();
      }}
    >
      <DecoratePanel {...props} state={state} />
    </EditSheet>
  );
}
