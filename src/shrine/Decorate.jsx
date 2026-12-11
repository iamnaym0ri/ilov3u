// Decorating the shrine for each other (phase 5b): the hero photo and its frame, pins, songs, the look
// (background, font, colour, animation) and the bio. Each change is a sealed item and posts a notice
// to the partner (lib/shrine.js). The free plan's limits show as counts here (shared/limits.js
// `countShrine`): nothing is stopped while everything is free.
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Modal } from "../shared/WorldPrimitives.jsx";
import SongArtwork from "../shared/music/SongArtwork.jsx";
import { shrinkImage } from "../lib/uploads.js";
import { coreAvailable, defaultCore } from "../lib/core.js";
import { askForMusic, musicStatus, searchCatalog, songFromCatalog, songFromLink } from "../lib/music.js";
import { ANIMATIONS, BACKGROUNDS, COLOURS, FONTS, FRAMES, PIN_COLOURS, PIN_STYLES } from "../../shared/shrine.js";
import { LIMITS_ON, SHRINE_LIMITS } from "../../shared/limits.js";

export const TABS = [
  ["hero", "photo"],
  ["pins", "pins"],
  ["song", "music"],
  ["look", "look"],
  ["bio", "bio"],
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

function Choices({ label, list, value, onPick, name }) {
  return (
    <fieldset className="decorate-choices">
      <legend>{label}</legend>
      <div role="radiogroup" aria-label={label}>
        {list.map((item) => (
          <button
            key={item.key}
            type="button"
            role="radio"
            aria-checked={value === item.key}
            data-swatch={`${name}-${item.key}`}
            onClick={() => onPick(item.key)}
            aria-label={`${item.label}${item.free ? "" : " (paid)"}`}
          >
            <span className="decorate-choices__sample" aria-hidden="true" />
            <span>{item.label}</span>
            {!item.free && <small className="decorate-paid">✦ paid</small>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/** The free plan, counted: "13 of 12 free pins". Nothing is stopped while it's off. */
function Counted({ counts, what }) {
  const used = counts.counts[what];
  const limit = SHRINE_LIMITS[what];
  const over = counts.over[what];
  return (
    <p className="decorate-count" data-over={over || undefined} role="status">
      {used} of {limit} free {what === "pins" ? "pins" : limit === 1 ? "song" : "songs"}
      {over ? (LIMITS_ON ? " · the rest come with ilov3u plus" : " · counted, and yours anyway while everything's free") : ""}
    </p>
  );
}

function HeroTab({ shrine, actions, close, setBusy }) {
  const [frame, setFrame] = useState(shrine.hero?.frame ?? "paper");
  const [file, setFile] = useState(null);
  const save = async () => {
    setBusy("saving your photo…");
    try {
      if (file) {
        const { file: clean, size } = await cleanPhoto(file);
        await actions.setHero({ file: clean, size, frame });
      } else if (shrine.hero) {
        await actions.setHero({ photo: shrine.hero.photo, frame, focus: shrine.hero.focus });
      }
      close();
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="decorate-tab">
      <label className="decorate-file">
        <span>{file ? file.name || "a photo" : shrine.hero ? "choose a new photo" : "choose our photo"}</span>
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-label="Choose the hero photo" />
      </label>
      <Choices label="frame" name="frame" list={FRAMES} value={frame} onPick={setFrame} />
      <div className="decorate-actions">
        <button type="button" className="button-plum" onClick={save} disabled={!file && !shrine.hero}>
          put it up ♡
        </button>
        {shrine.hero && (
          <button type="button" className="quiet-button" onClick={() => actions.clearHero().then(close)}>
            take the photo down
          </button>
        )}
      </div>
    </div>
  );
}

function useMemories() {
  return useQuery({
    queryKey: ["core", "shrine", "memories"],
    enabled: coreAvailable(),
    meta: { persist: false },
    queryFn: async () => {
      const core = defaultCore();
      const marks = (await core.items({ kinds: ["memory"] })).filter((m) => m.state === "open");
      const out = [];
      for (const mark of marks.slice(-30).reverse()) {
        const parent = await core.open(mark.body?.parent).catch(() => null);
        if (parent?.state === "open" && parent.body?.text) out.push({ id: parent.id, text: String(parent.body.text).slice(0, 200) });
      }
      return out;
    },
  });
}

function PinsTab({ shrine, counts, actions, close, setBusy }) {
  const [type, setType] = useState("note");
  const [text, setText] = useState("");
  const [colour, setColour] = useState("cream");
  const [style, setStyle] = useState("pin");
  const [file, setFile] = useState(null);
  const [link, setLink] = useState("");
  const [error, setError] = useState(null);
  const memories = useMemories();
  const pin = async (extra = {}) => {
    setError(null);
    setBusy("pinning…");
    try {
      if (type === "photo") {
        if (!file) throw new Error("Choose a photo to pin.");
        const { file: clean, size } = await cleanPhoto(file);
        await actions.addPin({ type, text, colour, style, file: clean, size });
      } else if (type === "song") {
        const song = await songFromLink(link);
        if (song.error) throw new Error(song.error);
        await actions.addPin({ type, url: song.url, text: [song.title, song.artist].filter(Boolean).join(" · ") || text, colour, style });
      } else {
        await actions.addPin({ type, text, colour, style, ...extra });
      }
      close();
    } catch (e) {
      setError(e.message || "That didn’t pin. Try again?");
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="decorate-tab">
      <Counted counts={counts} what="pins" />
      <div className="decorate-segments" role="tablist" aria-label="What to pin">
        {["note", "photo", "song", "memory"].map((t) => (
          <button key={t} type="button" role="tab" aria-selected={type === t} onClick={() => setType(t)}>
            {t}
          </button>
        ))}
      </div>
      {type === "photo" && (
        <label className="decorate-file">
          <span>{file ? file.name || "a photo" : "choose a photo"}</span>
          <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} aria-label="Choose a photo to pin" />
        </label>
      )}
      {type === "song" && <input className="decorate-input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="an Apple Music, Spotify or YouTube link" aria-label="A song link to pin" inputMode="url" />}
      {type === "memory" ? (
        <ul className="decorate-memories">
          {(memories.data ?? []).map((m) => (
            <li key={m.id}>
              <button type="button" onClick={() => pin({ ref: m.id, text: m.text })}>
                “{m.text}”
              </button>
            </li>
          ))}
          {memories.data?.length === 0 && <li className="decorate-hint">Keep a message in “our memories” in the chat, then pin it here.</li>}
        </ul>
      ) : (
        <>
          <textarea className="decorate-input" value={text} onChange={(e) => setText(e.target.value)} maxLength={400} rows={3} placeholder={type === "note" ? "a little note…" : "a caption (optional)"} aria-label="The pin's words" />
          <Choices label="paper" name="pin" list={PIN_COLOURS.map((key) => ({ key, label: key, free: true }))} value={colour} onPick={setColour} />
          <Choices label="pinned with" name="pinstyle" list={PIN_STYLES.map((key) => ({ key, label: key === "tape" ? "washi tape" : "a pushpin", free: true }))} value={style} onPick={setStyle} />
          <button type="button" className="button-plum" onClick={() => pin()} disabled={type === "note" && !text.trim()}>
            pin it ♡
          </button>
        </>
      )}
      {error && <p className="decorate-error" role="alert">{error}</p>}
      {shrine.pins.some((p) => p.mine) && (
        <details className="decorate-mine">
          <summary>your pins</summary>
          <ul>
            {shrine.pins
              .filter((p) => p.mine)
              .map((p) => (
                <li key={p.id}>
                  <span>{p.text || p.type}</span>
                  <button type="button" onClick={() => actions.removePin(p.id)} aria-label={`Unpin ${p.text || p.type}`}>
                    unpin
                  </button>
                </li>
              ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function SongTab({ shrine, counts, actions, close, setBusy }) {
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
    <div className="decorate-tab">
      <Counted counts={counts} what="songs" />
      {/* Each row's words label its field only: a button inside a <label> isn't a button of its own to VoiceOver. */}
      <div className="decorate-label">
        <label htmlFor="decorate-song-link">paste a song link</label>
        <span className="decorate-row">
          <input id="decorate-song-link" className="decorate-input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Apple Music, Spotify or YouTube" inputMode="url" />
          <button type="button" onClick={fromLink} disabled={!link.trim()}>
            add
          </button>
        </span>
      </div>
      {status?.available && (
        <div className="decorate-label">
          <label htmlFor="decorate-song-search">or search Apple Music</label>
          <span className="decorate-row">
            <input id="decorate-song-search" className="decorate-input" value={term} onChange={(e) => setTerm(e.target.value)} placeholder="a song or an artist" />
            <button type="button" onClick={search} disabled={!term.trim()}>
              search
            </button>
          </span>
        </div>
      )}
      {results.length > 0 && (
        <ul className="decorate-results">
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
      {status && !status.subscriber && <p className="decorate-hint">Songs play a 30-second preview; Apple Music subscribers hear the whole song. Spotify and YouTube open in their own apps.</p>}
      {error && <p className="decorate-error" role="alert">{error}</p>}
      {shrine.songs.some((s) => s.mine) && (
        <ul className="decorate-mine">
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
      )}
    </div>
  );
}

function LookTab({ shrine, actions, close, setBusy }) {
  const [look, setLook] = useState(shrine.look);
  const save = async () => {
    setBusy("redecorating…");
    try {
      await actions.setLook({ background: look.background, font: look.font, colour: look.colour, animation: look.animation });
      close();
    } finally {
      setBusy(null);
    }
  };
  const set = (key) => (value) => setLook((current) => ({ ...current, [key]: value }));
  return (
    <div className="decorate-tab">
      <Choices label="background" name="bg" list={BACKGROUNDS} value={look.background} onPick={set("background")} />
      <Choices label="font" name="font" list={FONTS} value={look.font} onPick={set("font")} />
      <Choices label="colour" name="colour" list={COLOURS} value={look.colour} onPick={set("colour")} />
      <Choices label="animation" name="anim" list={ANIMATIONS} value={look.animation} onPick={set("animation")} />
      <button type="button" className="button-plum" onClick={save}>
        redecorate ♡
      </button>
    </div>
  );
}

function BioTab({ shrine, actions, close, setBusy }) {
  const [text, setText] = useState((shrine.bio?.lines ?? []).join("\n"));
  const save = async () => {
    setBusy("saving…");
    try {
      await actions.setBio(text);
      close();
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="decorate-tab">
      <textarea className="decorate-input" rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder={"a few lines about the two of you\n(one per line, six at most)"} aria-label="The bio" />
      <button type="button" className="button-plum" onClick={save}>
        save the bio ♡
      </button>
    </div>
  );
}

/** The decorate sheet, open at `tab`. */
export default function Decorate({ tab, setTab, shrine, counts, actions, onClose }) {
  const [busy, setBusy] = useState(null);
  const props = { shrine, counts, actions, close: onClose, setBusy };
  return (
    <Modal title="decorate for each other" onClose={onClose} className="decorate-sheet">
      <div className="decorate-tabs" role="tablist" aria-label="What to decorate">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>
      {tab === "hero" && <HeroTab {...props} />}
      {tab === "pins" && <PinsTab {...props} />}
      {tab === "song" && <SongTab {...props} />}
      {tab === "look" && <LookTab {...props} />}
      {tab === "bio" && <BioTab {...props} />}
      {busy && (
        <p className="decorate-busy" role="status">
          {busy}
        </p>
      )}
    </Modal>
  );
}
