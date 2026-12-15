// Making your partner's shrine (lists/69, 71, 72, 74, 75): the editor behind the pencil, the designer's
// only. Six tabs, in the shrine's own order: the photo and its frame, the name and its style, the
// caption, the pins about them, their song, the backdrop. Each change is a sealed item (lib/shrine.js);
// the partner hears of the session's changes once it ends.
//
// The free plan shows as a gold sparkle on what comes with plus and as counts ("3 of 8 free pins"),
// through shared/limits.js; while LIMITS_ON is false nothing stops. The design fields (the name, the
// caption, a pin's words) take plain letters only, with the hint saying where fancy letters live.
import { useEffect, useState } from "react";
import { EditSheet } from "../shared/edit/EditPencil.jsx";
import SongArtwork from "../shared/music/SongArtwork.jsx";
import { shrinkImage } from "../lib/uploads.js";
import { askForMusic, musicStatus, searchCatalog, songFromCatalog, songFromLink } from "../lib/music.js";
import { ABOUT_ITEMS_MAX, BACKGROUNDS, BIO_LINES_MAX, COLOURS, FONTS, FRAMES } from "../../shared/shrine.js";
import { LIMITS_ON, PLUS_ON, SHRINE_LIMITS, shrineAllows } from "../../shared/limits.js";
import { openPaywall } from "../world/plus/open.js";
import { usePaid } from "../world/plus/usePlus.js";
import { FANCY_HINT, hadFancyLetters, plainLetters } from "../../shared/plainLetters.js";
import { FrameSample } from "./stage/Stage.jsx";
import { PlusSparkle } from "./stage/art.jsx";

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

/** A row of choices, each drawn; plus ones carry the gold sparkle, and say so to VoiceOver. */
function Choices({ label, what, list, value, onPick, sample, shrine }) {
  const paid = usePaid();
  const [gated, setGated] = useState(null);
  return (
    <fieldset className="shrine-editor__choices" data-what={what}>
      <legend>{label}</legend>
      <div role="radiogroup" aria-label={label}>
        {list.map((item) => (
          <button
            key={item.key}
            type="button"
            role="radio"
            aria-checked={value === item.key}
            onClick={() => {
              // The gate (lists/71): a plus choice stays unpicked once limits are on; while off, all pass.
              if (!shrineAllows(shrine, what, item.key, { paid })) {
                setGated(item.key);
                return void openPaywall(`shrine:${what}`);
              }
              setGated(null);
              onPick(item.key);
            }}
            aria-label={`${item.label}${item.free || !PLUS_ON ? "" : ", with plus"}`}
          >
            {sample(item)}
            <span className="shrine-editor__choice-label">{item.label}</span>
            {PLUS_ON && !item.free && <PlusSparkle className="shrine-plus" />}
          </button>
        ))}
      </div>
      {PLUS_ON && gated && (
        <p className="shrine-editor__gate" role="status">
          that one comes with ilov3u plus
        </p>
      )}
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

function Save({ children, onClick, disabled }) {
  return (
    <button type="button" className="shrine-pill shrine-editor__save" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

const FOCUS = [
  ["top", "top"],
  ["center", "middle"],
  ["bottom", "bottom"],
];

function PhotoTab({ shrine, name, actions, close, setBusy }) {
  const [frame, setFrame] = useState(shrine.hero?.frame ?? "plain");
  const [focus, setFocus] = useState(shrine.hero?.focus ?? "center");
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const save = async () => {
    setBusy("putting it up…");
    setError(null);
    try {
      if (file) {
        const { file: clean, size } = await cleanPhoto(file);
        await actions.setHero({ file: clean, size, frame, focus });
      } else if (shrine.hero) {
        await actions.setHero({ photo: shrine.hero.photo, frame, focus });
      }
      close();
    } catch (e) {
      // request 445: the photo stays chosen, so saving again is the retry.
      setError(file ? "couldn’t save the photo, try again." : e.message || "That didn’t go up. Try again?");
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="shrine-editor__tab">
      <label className="shrine-editor__file">
        <span>{file ? file.name || "a photo" : shrine.hero ? "choose a new photo" : `choose a photo of ${name}`}</span>
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-label={`Choose a photo of ${name}`} />
      </label>
      <div className="shrine-editor__segments" role="radiogroup" aria-label="Which part of the photo shows">
        {FOCUS.map(([key, label]) => (
          <button key={key} type="button" role="radio" aria-checked={focus === key} onClick={() => setFocus(key)}>
            {label}
          </button>
        ))}
      </div>
      <Choices label="frame" what="frame" list={FRAMES} value={frame} onPick={setFrame} shrine={shrine} sample={(item) => <FrameSample frame={item.key} />} />
      {error && <p className="shrine-editor__error" role="alert">{error}</p>}
      <div className="shrine-editor__actions">
        <Save onClick={save} disabled={!file && !shrine.hero}>
          put it up
        </Save>
        {shrine.hero && (
          <button type="button" className="shrine-editor__quiet" onClick={() => actions.clearHero().then(close)}>
            take the photo down
          </button>
        )}
      </div>
    </div>
  );
}

function NameTab({ shrine, partner, actions, close, setBusy }) {
  const name = usePlainText(shrine.look.name ?? "");
  const [font, setFont] = useState(shrine.look.font);
  const [colour, setColour] = useState(shrine.look.colour);
  const shown = name.value.trim() || partner;
  const save = async () => {
    setBusy("saving…");
    try {
      await actions.setLook({ name: name.value.trim() || null, font, colour });
      close();
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="shrine-editor__tab">
      <div className="shrine-editor__field">
        <label htmlFor="shrine-name-field">what you call {partner}</label>
        <input
          id="shrine-name-field"
          className="shrine-editor__input"
          value={name.value}
          onChange={name.onChange}
          onBlur={() => name.setValue((v) => plainLetters(v))}
          placeholder={partner}
          maxLength={40}
          autoComplete="off"
          aria-describedby={name.hint ? "shrine-name-hint" : undefined}
        />
        <Hint show={name.hint} id="shrine-name-hint" />
      </div>
      <Choices
        label="style"
        what="font"
        list={FONTS}
        value={font}
        onPick={setFont}
        shrine={shrine}
        sample={(item) => (
          <span className="shrine-editor__font" data-font={item.key} aria-hidden="true">
            {shown}
          </span>
        )}
      />
      <Choices label="ink" what="colour" list={COLOURS} value={colour} onPick={setColour} shrine={shrine} sample={(item) => <span className="shrine-editor__colour" data-colour={item.key} aria-hidden="true" />} />
      <Save onClick={save}>save the name</Save>
    </div>
  );
}

function CaptionTab({ shrine, name, actions, close, setBusy }) {
  const lines = usePlainText((shrine.bio?.lines ?? []).join("\n"));
  const place = usePlainText(shrine.bio?.place ?? "");
  const [date, setDate] = useState(shrine.bio?.date ?? "");
  const save = async () => {
    setBusy("saving…");
    try {
      await actions.setBio(lines.value, { place: place.value, date });
      close();
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="shrine-editor__tab">
      <div className="shrine-editor__field">
        <label htmlFor="shrine-caption-field">a line under {name}’s portrait</label>
        <textarea id="shrine-caption-field" className="shrine-editor__input" rows={4} value={lines.value} onChange={lines.onChange} aria-describedby="shrine-caption-help" />
        <p className="shrine-editor__help" id="shrine-caption-help">
          one per line, {BIO_LINES_MAX} at most: they take turns, a new one each day
        </p>
        <Hint show={lines.hint} />
      </div>
      <div className="shrine-editor__pair">
        <div className="shrine-editor__field">
          <label htmlFor="shrine-place-field">where</label>
          <input id="shrine-place-field" className="shrine-editor__input" value={place.value} onChange={place.onChange} maxLength={60} placeholder="a place" />
          <Hint show={place.hint} />
        </div>
        <div className="shrine-editor__field">
          <label htmlFor="shrine-date-field">when</label>
          <input id="shrine-date-field" className="shrine-editor__input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>
      </div>
      <Save onClick={save}>save the caption</Save>
    </div>
  );
}

/** The kinds of pin, in the board's order; the words each asks for. */
export const PIN_KINDS = [
  { key: "reasons", label: "reasons i love you", list: true, help: "one reason per line: they show one at a time" },
  { key: "favourites", label: "favourites", list: true, help: "one per line" },
  { key: "amazing", label: "amazing at", list: true, help: "a few words each, one per line: each becomes a sticker" },
  { key: "says", label: "things they say", list: true, help: "one per line" },
  { key: "cheer", label: "how to cheer them up", list: true, help: "one per line: tick them off as you do them" },
  { key: "wishlist", label: "little wishlist", list: true, help: "one per line: they can add their own" },
  { key: "photo", label: "polaroid", list: false, help: "a photo and a few words" },
];
const kindOf = (pin) => (pin.type === "photo" ? "photo" : pin.about);

function PinsTab({ shrine, name, counts, actions, close, setBusy }) {
  const [kind, setKind] = useState("reasons");
  const [editing, setEditing] = useState(null);
  const words = usePlainText("");
  const [file, setFile] = useState(null);
  const [error, setError] = useState(null);
  const spec = PIN_KINDS.find((k) => k.key === kind);
  const mine = shrine.pins.filter((p) => p.mine && PIN_KINDS.some((k) => k.key === kindOf(p)));
  const startEdit = (pin) => {
    setEditing(pin.id);
    setKind(kindOf(pin));
    words.setValue(pin.items.length ? pin.items.join("\n") : pin.text ?? "");
  };
  const pin = async () => {
    setError(null);
    setBusy(editing ? "saving…" : "pinning…");
    try {
      const lines = words.value.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, ABOUT_ITEMS_MAX);
      if (kind === "photo") {
        if (editing) await actions.editPin(editing, { text: words.value.trim() });
        else {
          if (!file) throw new Error("Choose a photo to pin.");
          const { file: clean, size } = await cleanPhoto(file);
          await actions.addPin({ type: "photo", text: words.value.trim(), file: clean, size });
        }
      } else if (editing) {
        await actions.editPin(editing, { items: lines.map(plainLetters) });
      } else {
        if (!lines.length) throw new Error("Write at least one line.");
        await actions.addPin({ type: "note", about: kind, items: lines });
      }
      close();
    } catch (e) {
      setError(e.message || "That didn’t pin. Try again?");
    } finally {
      setBusy(null);
    }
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
          <span>{file ? file.name || "a photo" : "choose a photo"}</span>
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
        <Save onClick={pin} disabled={kind === "photo" ? !editing && !file : !words.value.trim()}>
          {editing ? "save the pin" : "pin it"}
        </Save>
        {editing && (
          <button type="button" className="shrine-editor__quiet" onClick={() => {
              setEditing(null);
              words.setValue("");
            }}>
            back to a new pin
          </button>
        )}
      </div>
      {mine.length > 0 && (
        <section className="shrine-editor__mine" aria-label="Your pins">
          <h3>your pins</h3>
          <ul>
            {mine.map((p) => (
              <li key={p.id}>
                <span>{PIN_KINDS.find((k) => k.key === kindOf(p))?.label}</span>
                <button type="button" onClick={() => startEdit(p)} aria-label={`Change ${PIN_KINDS.find((k) => k.key === kindOf(p))?.label}`}>
                  change
                </button>
                <button type="button" onClick={() => actions.removePin(p.id)} aria-label={`Unpin ${PIN_KINDS.find((k) => k.key === kindOf(p))?.label}`}>
                  unpin
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function SongTab({ shrine, name, counts, actions, close, setBusy }) {
  const [link, setLink] = useState("");
  const [term, setTerm] = useState("");
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    musicStatus().then(setStatus);
  }, []);
  const add = async (song) => {
    setError(null);
    setBusy("adding the song…");
    try {
      await actions.addSong(song);
      close();
    } catch (e) {
      setError(e.message || "That song didn’t add. Try again?");
    } finally {
      setBusy(null);
    }
  };
  const fromLink = async () => {
    const song = await songFromLink(link);
    if (song.error) return setError(song.error);
    await add(song);
  };
  const search = async () => {
    setError(null);
    try {
      if (!status?.authorized) setStatus({ ...(status ?? {}), ...(await askForMusic()) });
      setResults(await searchCatalog(term));
    } catch {
      setError("Apple Music search isn’t on for this app yet. Paste a link instead.");
    }
  };
  return (
    <div className="shrine-editor__tab">
      <Counted counts={counts} what="songs" />
      <div className="shrine-editor__field">
        <label htmlFor="shrine-song-link">a song for {name}: paste its link</label>
        <span className="shrine-editor__row">
          <input id="shrine-song-link" className="shrine-editor__input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Apple Music, Spotify or YouTube" inputMode="url" />
          <button type="button" className="shrine-pill shrine-pill--quiet" onClick={fromLink} disabled={!link.trim()}>
            add
          </button>
        </span>
      </div>
      {status?.available && (
        <div className="shrine-editor__field">
          <label htmlFor="shrine-song-search">or search Apple Music</label>
          <span className="shrine-editor__row">
            <input id="shrine-song-search" className="shrine-editor__input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="a song or an artist" />
            <button type="button" className="shrine-pill shrine-pill--quiet" onClick={search} disabled={!term.trim()}>
              search
            </button>
          </span>
        </div>
      )}
      {results.length > 0 && (
        <ul className="shrine-editor__results">
          {results.map((song) => (
            <li key={song.id}>
              <button type="button" onClick={() => add(songFromCatalog(song))}>
                <SongArtwork song={{ cover: song.artwork }} />
                <span>
                  <strong>{song.title}</strong>
                  <small>{song.artist}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {status && !status.subscriber && <p className="shrine-editor__help">Songs play a 30-second preview; Apple Music subscribers hear the whole song. Spotify and YouTube open in their own apps.</p>}
      {error && <p className="shrine-editor__error" role="alert">{error}</p>}
      {shrine.songs.some((s) => s.mine) && (
        <section className="shrine-editor__mine" aria-label="Your songs">
          <ul>
            {shrine.songs
              .filter((s) => s.mine)
              .map((s) => (
                <li key={s.id}>
                  <span>{s.title ?? s.url}</span>
                  <button type="button" onClick={() => actions.removeSong(s.id)} aria-label={`Remove ${s.title ?? "this song"}`}>
                    remove
                  </button>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function BackdropTab({ shrine, actions, close, setBusy }) {
  const [background, setBackground] = useState(shrine.look.background);
  const save = async () => {
    setBusy("redecorating…");
    try {
      await actions.setLook({ background });
      close();
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="shrine-editor__tab">
      <Choices label="behind the shrine" what="background" list={BACKGROUNDS} value={background} onPick={setBackground} shrine={shrine} sample={(item) => <span className="shrine-editor__bg" data-bg={item.key} aria-hidden="true" />} />
      <Save onClick={save}>save the backdrop</Save>
    </div>
  );
}

/** The editor's inside: the tabs and the open tab (lists/101 B1: rendered alone by the tests). */
export function DecoratePanel({ tab, setTab, shrine, name: partner, counts, actions, onClose }) {
  const [busy, setBusy] = useState(null);
  const name = shrine.look.name ?? partner;
  const props = { shrine, name, partner, counts, actions, close: onClose, setBusy };
  return (
    <div className="shrine-editor">
      <div className="shrine-editor__tabs" role="tablist" aria-label="What to change">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>
      {tab === "photo" && <PhotoTab {...props} />}
      {tab === "name" && <NameTab {...props} />}
      {tab === "caption" && <CaptionTab {...props} />}
      {tab === "pins" && <PinsTab {...props} />}
      {tab === "song" && <SongTab {...props} />}
      {tab === "backdrop" && <BackdropTab {...props} />}
      {busy && (
        <p className="shrine-editor__busy" role="status">
          {busy}
        </p>
      )}
    </div>
  );
}

/** The editor, open at `tab`. `shrine` is the partner's (the one this phone makes). */
export default function Decorate(props) {
  const name = props.shrine.look.name ?? props.name;
  return (
    // lists/101 B1: the house sheet, like "your half" on Us: below the status bar, rounded, the same bar.
    <EditSheet open title={`${name}’s shrine`} variant="us" onClose={props.onClose}>
      <DecoratePanel {...props} />
    </EditSheet>
  );
}
