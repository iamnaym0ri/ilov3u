// The rows of "our memories" (round 7). Whatever was kept together stays together and has a row of its own: one picture
// the whole row in its own shape, two half and half, more like an album in the chat (chat/layout.js `mosaic`), several films a
// row to swipe through, a voice note, a letter, a note, a message. A day's rows stand under its date.
import { Suspense, lazy, memo, useMemo, useState } from "react";
import { mediaSrc } from "../../../lib/chatMedia.js";
import { useSongPreview } from "../../../lib/songCard.js";
import { namedTap, tapByKey } from "../../../../shared/taps.js";
import { Voice } from "../../../shared/Voice.jsx";
import { mosaic } from "../../chat/layout.js";
import { SignalGlyph } from "../../chat/signals.jsx";
import { useVeils } from "../../chat/media.jsx";
import { EmojiText } from "../../chat/emoji/EmojiText.jsx";
import { Photo } from "./Photo.jsx";
import NameTag from "./rings/NameTag.jsx";
import { ringOf } from "./rings/list.js";

// (The cards of the question game, loaded when one of them is kept.)
const KeptCard = lazy(() => import("../../play/ask/Kept.jsx").then(({ KeptCard: one }) => ({ default: one })));
export const KeptLook = lazy(() => import("../../play/ask/Kept.jsx").then(({ KeptLook: one }) => ({ default: one })));

export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, "0")}`;

// ---------- one picture ----------

/** What a tile shows of it: a film its first picture, a GIF its still. */
const stillOf = (item) => (item.type === "video" ? (item.poster ?? null) : item.type === "gif" ? { url: item.still ?? item.url } : item);
export const smallOf = (item) => mediaSrc(item.type === "image" && item.thumb ? { ...item, url: item.thumb } : stillOf(item));

// The addresses that have been on screen: on the next tab they're simply there, with no fading in a second time.
const seen = new Set();
const shown = (event) => {
  seen.add(event.currentTarget.getAttribute("src"));
  event.currentTarget.dataset.in = "";
};
/** `small`: a third of the row, where the phone's own small copy is sharp enough. */
function Picture({ item, small = false }) {
  const whole = mediaSrc(stillOf(item));
  const [plain, setPlain] = useState(false);
  const src = small && !plain ? smallOf(item) : whole;
  if (!src) return null;
  const known = seen.has(src);
  return (
    <img
      // (One that was there before this page could listen counts too.)
      ref={(img) => img?.complete && img.naturalWidth > 0 && shown({ currentTarget: img })}
      className="mm-pic"
      src={src}
      alt=""
      loading={known ? "eager" : "lazy"}
      decoding={known ? "sync" : "async"}
      draggable={false}
      data-in={known ? "" : undefined}
      data-sticker={item.type === "sticker" || undefined}
      onLoad={shown}
      onError={() => small && !plain && setPlain(true)}
    />
  );
}

/** Under Sensitive Content Warnings one of theirs stays blurred here too, until it's tapped. */
function useVeil(piece, who, bared) {
  const link = useMemo(() => [mediaSrc(piece.item) ?? ""], [piece.item]);
  return useVeils(link, who.mine(piece.memory))[0] !== "show" && !bared.has(piece.key);
}

/** The shape one picture has the whole row in: its own, with very tall and very wide ones gently capped. */
const shapeOf = ({ width, height }) => (width && height ? Math.min(2.2, Math.max(0.75, width / height)) : 1);

function Tile({ piece, who, bared, onOpen, small, solo }) {
  const { item, memory } = piece;
  const veil = useVeil(piece, who, bared);
  const what = item.type === "image" ? "photo" : item.type === "gif" ? "GIF" : item.type;
  return (
    <button type="button" className="mm-tile" data-piece={piece.key} data-veil={veil || undefined} style={solo ? { "--ar": shapeOf(item).toFixed(3) } : undefined} aria-label={veil ? "a picture that may be sensitive, blurred, tap to see it" : `a ${what}, ${who.line(memory)}`} onClick={() => onOpen(piece, veil)}>
      <Picture item={item} small={small} />
      {item.type === "gif" && <span className="mm-badge">GIF</span>}
    </button>
  );
}

/** The photos of one bundle, laid out by how many there are. */
function Album({ pieces, ...rest }) {
  const layout = mosaic(pieces.length);
  if (pieces.length === 1) {
    const [piece] = pieces;
    return (
      <div className="mm-album" data-of="1" data-sticker={piece.item.type === "sticker" || undefined}>
        <Tile piece={piece} solo {...rest} />
      </div>
    );
  }
  // (How many stand beside each one: a third of the row, a half, or the whole of it.)
  const beside = layout === "feature" ? ["big", 3, 3] : layout.flatMap((n) => Array(n).fill(n));
  return (
    <div className="mm-album" data-of={layout === "feature" ? "feature" : pieces.length}>
      {pieces.map((piece, i) => (
        <span key={piece.key} className="mm-cell" data-beside={beside[i]}>
          <Tile piece={piece} small={beside[i] === 3} {...rest} />
        </span>
      ))}
    </div>
  );
}

// ---------- films ----------

const Play = ({ size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M8.6 5.6v12.8c0 .8.9 1.3 1.6.8l9.2-6.4c.6-.4.6-1.2 0-1.6L10.2 4.8c-.7-.5-1.6 0-1.6.8Z" fill="currentColor" />
  </svg>
);
function Film({ piece, who, bared, onOpen, solo = false }) {
  const { item, memory } = piece;
  const veil = useVeil(piece, who, bared);
  const long = item.duration ? clock(item.duration) : "";
  return (
    <button type="button" className="mm-film" data-solo={solo || undefined} data-piece={piece.key} data-veil={veil || undefined} style={solo ? { "--ar": shapeOf(item).toFixed(3) } : undefined} aria-label={veil ? "a video that may be sensitive, blurred, tap to see it" : `play a video${long ? `, ${long}` : ""}, ${who.line(memory)}`} onClick={() => onOpen(piece, veil)}>
      <Picture item={item} />
      <span className="mm-film__play">
        <Play size={solo ? 28 : 22} />
      </span>
      {long && <b className="mm-badge">{long}</b>}
    </button>
  );
}
const Films = ({ pieces, ...rest }) =>
  pieces.length === 1 ? (
    <Film piece={pieces[0]} solo {...rest} />
  ) : (
    <div className="mm-reel">
      {pieces.map((piece) => (
        <Film key={piece.key} piece={piece} {...rest} />
      ))}
    </div>
  );

/** A bundle: its photos, its films under them, and the words it came with. */
function Bundle({ row, who, bared, onOpen }) {
  const words = row.memory.snapshot.body;
  const rest = { who, bared, onOpen };
  return (
    <article className="mm-bundle">
      {row.photos.length > 0 && <Album pieces={row.photos} {...rest} />}
      {row.films.length > 0 && <Films pieces={row.films} {...rest} />}
      <p className="mm-foot">
        {words && (
          <span className="mm-foot__words">
            <EmojiText text={words} map={row.memory.snapshot.emoji} />
          </span>
        )}
        <span>{who.small(row.memory)}</span>
      </p>
    </article>
  );
}

// ---------- a voice note, played where it is ----------

function VoiceRow({ memory, who, onMore }) {
  const face = who.face(memory);
  return (
    <article className="mm-voice" data-mine={who.mine(memory) || undefined}>
      <span className="mm-voice__face">
        <Photo picture={face.picture} name={face.name} ring={face.ring} size={52} flip={!who.mine(memory) && Boolean(ringOf(face.ring)?.faces)} together />
      </span>
      <div className="mm-voice__said">
        <button type="button" className="mm-voice__about" onClick={() => onMore(memory)} aria-label={`${who.line(memory)}. more`}>
          <b>{face.look ? <NameTag name={face.name} look={face.look} size={21} width={150} quiet /> : face.name}</b>
          <span>{who.time(memory)}</span>
          <svg width="18" height="6" viewBox="0 0 18 6" aria-hidden="true">
            <path d="M3 3h.01M9 3h.01M15 3h.01" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </button>
        {memory.snapshot.media ? <Voice media={memory.snapshot.media} bars={34} /> : <span className="mm-locked">this one is still unlocking</span>}
      </div>
    </article>
  );
}

// ---------- letters, notes, messages: each on its own paper ----------

export const wordsOf = (memory) => {
  const s = memory.snapshot;
  if (memory.kind === "message") {
    const tap = s.kind === "tap" ? (tapByKey[s.body] ?? (s.signal ? namedTap(s.body, s.signal) : null)) : null;
    if (s.kind === "song" && s.media?.url) return { song: s.media.url, text: s.body ?? "", paper: "say" };
    return { tap, text: tap ? tap.label : (s.body ?? ""), emoji: s.emoji, paper: "say" };
  }
  if (memory.kind === "jar") return { title: "from the jar", text: s.text, paper: "slip" };
  return { title: s.title, text: s.body, paper: memory.kind };
};

/** A song they sent: its cover, what it's called and who sings it (this phone asks the music service, as in the chat). */
export function Song({ url }) {
  const preview = useSongPreview(url).data;
  return (
    <span className="paper__song">
      <span className="paper__cover">{preview?.cover ? <img src={preview.cover} alt="" loading="lazy" referrerPolicy="no-referrer" draggable={false} /> : <span aria-hidden="true">♫</span>}</span>
      <b>{preview?.title ?? "a song"}</b>
      {preview?.artist && <span>{preview.artist}</span>}
    </span>
  );
}

function Paper({ memory, who, onOpen }) {
  const { title, text, tap, song, emoji, paper } = wordsOf(memory);
  return (
    <button type="button" className="paper" data-paper={paper} data-mine={(paper === "say" && who.mine(memory)) || undefined} data-song={song ? "" : undefined} aria-label={`${title ? `${title}. ` : ""}${song ? "a song" : text}. ${who.line(memory)}`} onClick={() => onOpen(memory)}>
      {tap && <SignalGlyph tap={tap} size={34} />}
      {title && <b>{title}</b>}
      {song && <Song url={song} />}
      {(text || !song) && <span className="paper__text"><EmojiText text={text} map={emoji} /></span>}
      <span className="paper__foot">{who.small(memory)}</span>
      {paper === "letter" && (
        <svg className="paper__seal" width="38" height="38" viewBox="0 0 30 30" aria-hidden="true">
          <path d="M15 1.5c3 0 4 2 6.5 2.5S26 6 26.5 8.5 28.5 12 28.5 15s-1.500 4-2 6.500-3 4-5.500 4.500-3.500 2.500-6 2.500-4-1.500-6.500-2.500-4.500-2-5-4.500-2-3.500-2-6.500S3 11 3.500 8.500s2.500-4 5-4.500S12 1.500 15 1.500Z" fill="var(--mat-ruby)" />
          <circle cx="15" cy="15" r="9" fill="none" stroke="var(--mat-ruby-line)" strokeWidth="1.3" />
          <path d="M15 20s-5-3-5-6.300A2.700 2.700 0 0 1 15 12.300a2.700 2.700 0 0 1 5 1.400c0 3.300-5 6.300-5 6.300Z" fill="var(--mat-ruby-line)" />
        </svg>
      )}
      {(paper === "note" || paper === "slip") && <span className="paper__tape" aria-hidden="true" />}
    </button>
  );
}

// ---------- a day ----------

/** `words`: the day's name and the smaller word beside it. `nth`: which day of theirs it was, when they've said since when. */
export const Day = memo(function Day({ day, words, nth, rows, who, bared, onOpen, onRead }) {
  return (
    <section className="mm-day" data-day={day}>
      <header className="mm-day__head">
        <h3>{words[0]}</h3>
        <span>{words[1]}</span>
        {nth > 0 && <i aria-label={`your day ${nth}`}>day {nth}</i>}
      </header>
      {rows.map((row) =>
        row.kind === "pictures" ? (
          <Bundle key={row.key} row={row} who={who} bared={bared} onOpen={onOpen} />
        ) : row.kind === "voice" ? (
          <VoiceRow key={row.key} memory={row.memory} who={who} onMore={onRead} />
        ) : row.kind === "question" ? (
          <Suspense key={row.key} fallback={<div className="mm-asked" aria-hidden="true" />}>
            <KeptCard memory={row.memory} onOpen={onRead} />
          </Suspense>
        ) : (
          <Paper key={row.key} memory={row.memory} who={who} onOpen={onRead} />
        ),
      )}
    </section>
  );
});
