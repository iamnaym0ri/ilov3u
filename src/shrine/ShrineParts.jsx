// The shrine's parts (phase 5b), drawn from what `foldShrine` gives (shared/shrine.js): the hero photo
// in its frame, the music, the notices and the pinboard, and the look's animations. Each part keeps
// the source app's paper-and-lilac look (the public page's parts, the home pinboard).
import { useMemo, useState } from "react";
import { mediaUrl } from "../lib/media.js";
import { Modal } from "../shared/WorldPrimitives.jsx";
import StickerArt from "../shared/stickers/StickerArt.jsx";
import { MusicObject, useMusic } from "../shared/music/MusicRoom.jsx";
import SongArtwork from "../shared/music/SongArtwork.jsx";
import { phoneZone } from "../../shared/timeZone.js";
import { noticeWords } from "../../shared/shrine.js";
import { HEART } from "../../shared/reactions.js";

const glyph = (reaction) => (reaction === HEART ? "♥" : reaction);
const when = (ms) => {
  const minutes = Math.round((Date.now() - ms) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 60 * 24) return `${Math.round(minutes / 60)} h ago`;
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: phoneZone() }).format(new Date(ms)).toLowerCase();
};

/** The hero photo in the frame chosen for it; an empty frame asks for one. */
export function HeroFrame({ hero, names, onSwap }) {
  const [failed, setFailed] = useState(false);
  const src = hero?.photo ? mediaUrl(hero.photo, "full") : null;
  return (
    <figure className="shrine-hero" data-frame={hero?.frame ?? "paper"} data-focus={hero?.focus ?? "center"}>
      <div className="shrine-hero__frame">
        {src && !failed ? (
          <img src={src} alt={`${names} together`} onError={() => setFailed(true)} />
        ) : (
          <span className="shrine-hero__empty" aria-hidden="true">
            ♡
          </span>
        )}
      </div>
      <button type="button" className="shrine-hero__swap" onClick={onSwap} aria-label={hero ? "Swap the hero photo" : "Add a hero photo"}>
        {hero ? (hero.mine ? "swap ♡" : "swap it back ♡") : "add our photo ♡"}
      </button>
    </figure>
  );
}

/** The shrine's song (the newest), and the rest as its playlist. */
export function ShrineMusic({ songs, onAdd }) {
  const music = useMusic();
  const [first, ...rest] = songs;
  if (!first)
    return (
      <button type="button" className="shrine-music shrine-music--empty" onClick={onAdd}>
        <span aria-hidden="true">♫</span> add a song for the two of you
      </button>
    );
  return (
    <section className="shrine-music" aria-label="Our song">
      <MusicObject song={first} compact label="OUR SONG ♡" />
      {rest.length > 0 && (
        <ol className="shrine-music__list" aria-label="The playlist">
          {rest.map((song) => (
            <li key={song.id}>
              <button type="button" onClick={() => music?.toggle(song)} data-playing={(music?.song?.url === song.url && music?.playing) || undefined}>
                <SongArtwork song={song} />
                <span>
                  <strong>{song.title ?? "a song"}</strong>
                  <small>{song.artist ?? ""}</small>
                </span>
              </button>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

const QUICK = [HEART, "🥹", "✨", "😂"];

/** Reactions on a notice or a pin: what's there, and this person's own to set or take back. */
export function Reactions({ parentId, reactions = [], onReact, label }) {
  const mine = reactions.find((r) => r.mine)?.reaction ?? null;
  return (
    <span className="shrine-reactions" role="group" aria-label={`Reactions to ${label}`}>
      {reactions
        .filter((r) => !r.mine)
        .map((r) => (
          <span key={r.id} className="shrine-reactions__theirs" aria-label={`their ${glyph(r.reaction)}`}>
            {glyph(r.reaction)}
          </span>
        ))}
      {QUICK.map((reaction) => (
        <button
          key={reaction}
          type="button"
          aria-pressed={mine === reaction}
          aria-label={`React ${glyph(reaction)} to ${label}`}
          onClick={() => onReact(parentId, mine === reaction ? null : reaction)}
        >
          {glyph(reaction)}
        </button>
      ))}
    </span>
  );
}

/** What changed lately: each notice in words, with its reactions. */
export function Notices({ notices, partnerName, onReact }) {
  const shown = notices.slice(0, 5);
  if (!shown.length) return null;
  return (
    <section className="shrine-notices" aria-labelledby="shrine-notices-title">
      <h2 id="shrine-notices-title" className="micro-label">
        LATELY ON THE SHRINE ✧
      </h2>
      <ul>
        {shown.map((notice) => {
          const words = noticeWords(notice, partnerName);
          return (
            <li key={notice.id} data-mine={notice.mine || undefined}>
              <span className="shrine-notices__words">{words}</span>
              <time>{when(notice.at)}</time>
              {notice.mine ? (
                <span className="shrine-reactions" aria-label={`Reactions to ${words}`}>
                  {notice.reactions.map((r) => (
                    <span key={r.id} className="shrine-reactions__theirs" aria-label={`their ${glyph(r.reaction)}`}>
                      {glyph(r.reaction)}
                    </span>
                  ))}
                </span>
              ) : (
                <Reactions parentId={notice.id} reactions={notice.reactions} onReact={onReact} label={words} />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const TILTS = [-1.8, 1.4, -0.9, 2.1, -1.3, 0.7, 1.9, -2.2];
function hash(text) {
  let value = 0;
  for (const char of String(text)) value = (value * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(value);
}

function PinBody({ pin }) {
  const music = useMusic();
  if ((pin.type === "photo" || pin.type === "drawing") && pin.photo)
    return (
      <>
        <img className="shrine-pin__photo" src={mediaUrl(pin.photo, "full")} alt={pin.text || (pin.type === "drawing" ? "a doodle" : "a photo")} loading="lazy" />
        {pin.text && <p className="home-pin__text">{pin.text}</p>}
      </>
    );
  if (pin.type === "song" && pin.url)
    return (
      <button type="button" className="shrine-pin__song" onClick={() => music?.toggle({ url: pin.url, title: pin.text || null })}>
        ♫ {pin.text || "a song"}
      </button>
    );
  if (pin.type === "memory") return <blockquote className="shrine-pin__memory">“{pin.text || "a memory"}”</blockquote>;
  return <p className="home-pin__text">{pin.text}</p>;
}

/** The pinboard: every pin either of them put up, oldest first; a tap opens its notes. */
export function ShrineBoard({ pins, partnerName, onReact, onComment, onUncomment, onRemove, onAdd }) {
  const [open, setOpen] = useState(null);
  const [draft, setDraft] = useState("");
  const viewing = useMemo(() => pins.find((pin) => pin.id === open) ?? null, [pins, open]);
  return (
    <section className="home-board shrine-board" id="shrine-pinboard" aria-labelledby="shrine-board-title">
      <header className="home-board__head">
        <h2 id="shrine-board-title" className="home-board__title">
          the pinboard
        </h2>
        <button type="button" className="shrine-board__add" onClick={onAdd} aria-label="Pin something">
          + pin
        </button>
      </header>
      <div className="home-board__notes">
        {pins.map((pin) => (
          <article
            key={pin.id}
            className="home-pin shrine-pin"
            data-type={pin.type}
            data-style={pin.style}
            data-colour={pin.colour}
            style={{ "--tilt": `${pin.tilt || TILTS[hash(pin.id) % TILTS.length]}deg`, "--shift": "0px" }}
          >
            <span className={pin.style === "tape" ? "home-pin__tape" : "home-pin__pushpin"} aria-hidden="true" />
            <span className="home-pin__label">{pin.mine ? "from you ♡" : `from ${partnerName} ♡`}</span>
            <PinBody pin={pin} />
            <footer className="home-pin__foot">
              <Reactions parentId={pin.id} reactions={pin.reactions} onReact={onReact} label={pin.text || `a ${pin.type}`} />
              <button type="button" className="shrine-pin__notes" onClick={() => setOpen(pin.id)} aria-label={`Notes on ${pin.text || `a ${pin.type}`}`}>
                💬 {pin.comments.length || ""}
              </button>
            </footer>
            {pin.sticker && <StickerArt art={pin.sticker} size={46} className="home-pin__sticker" />}
          </article>
        ))}
        {!pins.length && <p className="home-board__hint">Pin a note, a photo, a song or a memory for each other. Either of you can add to the board.</p>}
      </div>
      {viewing && (
        <Modal title={viewing.text || "A pin"} onClose={() => setOpen(null)} className="shrine-pin-dialog">
          <div className="shrine-pin-dialog__pin">
            <PinBody pin={viewing} />
          </div>
          <ul className="shrine-comments">
            {viewing.comments.map((c) => (
              <li key={c.id} data-mine={c.mine || undefined}>
                <span>{c.text}</span>
                <small>{c.mine ? "you" : partnerName}</small>
                {c.mine && (
                  <button type="button" onClick={() => onUncomment(c.id)} aria-label="Take back this note">
                    ×
                  </button>
                )}
              </li>
            ))}
          </ul>
          <form
            className="shrine-comments__new"
            onSubmit={(event) => {
              event.preventDefault();
              onComment(viewing.id, draft).then(() => setDraft(""));
            }}
          >
            <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={300} placeholder="leave a little note…" aria-label="A note on this pin" />
            <button type="submit" disabled={!draft.trim()}>
              leave it
            </button>
          </form>
          {viewing.mine && (
            <button type="button" className="quiet-button shrine-pin-dialog__remove" onClick={() => onRemove(viewing.id).then(() => setOpen(null))}>
              take it off the board
            </button>
          )}
        </Modal>
      )}
    </section>
  );
}

/** The look's animation over the shrine (hearts, sparkles, petals or bubbles); none when still. */
export function ShrineAnimation({ animation }) {
  if (!animation || animation === "none") return null;
  const glyphs = { hearts: ["♡", "♥", "♡"], sparkles: ["✦", "✧", "⋆"], petals: ["❀", "✿", "❁"], bubbles: ["○", "◦", "○"] }[animation] ?? ["✧"];
  return (
    <div className="shrine-anim" data-animation={animation} aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => (
        <span key={i} style={{ "--i": i, left: `${(i * 37 + 5) % 100}%`, animationDelay: `${(i % 7) * -1.3}s` }}>
          {glyphs[i % glyphs.length]}
        </span>
      ))}
    </div>
  );
}
