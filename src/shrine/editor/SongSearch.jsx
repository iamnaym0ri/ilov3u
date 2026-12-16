// Finding the song (shrine v3): over the whole sheet. It opens on songs, not on an empty field: the ones already
// used here, the ones just listened to, and what's most played on Apple Music today. Every song can be heard
// right in the list, one at a time; a tap on it takes it and goes on to its part.
import { useEffect, useRef, useState } from "react";
import { askForMusic, popularSongs, searchCatalog, songFromCatalog, songFromLink } from "../../lib/music.js";
import { haptic } from "../../lib/native.js";
import { Icon, doneTyping } from "./parts.jsx";
import { SongFace, usePlayer } from "./SongTools.jsx";
import { clock, heardSongs, hush, listen, noteHeard, songPlayable } from "./songs.js";

const known = new Map(); // a search already made this time: what it found
let popular = null; // today's, kept while the app runs
const isLink = (words) => /^\s*https?:\/\/\S+\s*$/i.test(words) || /(music\.apple|spotify|youtu\.?be|soundcloud)\.?\w*\/\S+/i.test(words);

function Row({ song, mark, player, onPick, onFail }) {
  const key = `row:${song.url}`;
  const mine = player.key === key;
  const round = mine && !player.loading ? player.round : null;
  const hear = () => {
    if (mine) return hush();
    noteHeard(song);
    listen(key, song).catch(onFail);
  };
  return (
    <li className="song-row" data-on={mine || undefined}>
      <button type="button" className="song-face song-row__pick" onClick={() => onPick(song)} aria-label={`Use ${song.title ?? "this song"}${song.artist ? ` by ${song.artist}` : ""}`}>
        <SongFace song={song} note={mark ?? (song.duration ? clock(song.duration) : null)} />
      </button>
      {song.preview ? (
        <button type="button" className="song-play song-play--small" onClick={hear} aria-label={mine ? `Stop ${song.title ?? "the song"}` : `Hear ${song.title ?? "the song"}`} data-loading={(mine && player.loading) || undefined}>
          <Icon name={mine ? "pause" : "play"} />
        </button>
      ) : (
        <small className="song-row__mute">{songPlayable(song) ? "no preview" : "a link"}</small>
      )}
      {round && <i key={round.at} className="song-row__run" style={{ animationDuration: `${round.length}s` }} aria-hidden="true" />}
    </li>
  );
}

/** `songs`: this shrine's own, newest first. `onPick(song, older)`: `older` is the shrine's item it came from. */
export default function SongSearch({ open, name, songs, current, status, setStatus, onPick, onClose }) {
  const player = usePlayer();
  const field = useRef(null);
  const [term, setTerm] = useState("");
  const [found, setFound] = useState(null); // { term, songs, link }
  const [looking, setLooking] = useState(false);
  const [trouble, setTrouble] = useState(null); // "offline", "denied", or a sentence about the link
  const [tries, setTries] = useState(0);
  const [best, setBest] = useState(popular);
  const [asking, setAsking] = useState(false);
  const [recent, setRecent] = useState(heardSongs);
  const words = term.trim();
  const can = status?.available !== false;
  const ask = Boolean(can && status && !status.authorized);

  useEffect(() => {
    if (!open) return;
    setRecent(heardSongs());
    if (!popular && status?.authorized)
      popularSongs().then((list) => {
        if (!list.length) return;
        popular = list.map(songFromCatalog);
        setBest(popular);
      });
  }, [open, status?.authorized, tries]);
  // Left: the field is empty next time.
  useEffect(() => {
    if (open) return undefined;
    const timer = setTimeout(() => {
      setTerm("");
      setFound(null);
      setTrouble(null);
    }, 320);
    return () => clearTimeout(timer);
  }, [open]);

  // As they type. What was found stays until the next songs are there, so the list never blinks empty.
  useEffect(() => {
    setTrouble((t) => (t === "denied" ? t : null));
    if (!words) {
      setFound(null);
      setLooking(false);
      return undefined;
    }
    const link = isLink(words);
    if (!link && (!can || ask)) return undefined;
    const before = known.get(words.toLowerCase());
    if (before) {
      setLooking(false);
      setFound(before);
      return undefined;
    }
    let here = true;
    setLooking(true);
    const timer = setTimeout(
      async () => {
        try {
          let next;
          if (link) {
            const one = await songFromLink(words);
            if (one.error) {
              if (here) {
                setFound(null);
                setTrouble("that link isn’t from Apple Music, Spotify or YouTube");
              }
              return;
            }
            next = { term: words, songs: [one], link: true };
          } else next = { term: words, songs: (await searchCatalog(words, { limit: 20 })).map(songFromCatalog), link: false };
          known.set(words.toLowerCase(), next);
          if (here) setFound(next);
        } catch (error) {
          if (!here) return;
          if (error?.code === "not_authorized") setStatus({ ...status, authorized: false });
          else setTrouble("offline");
        } finally {
          if (here) setLooking(false);
        }
      },
      link ? 0 : 240,
    );
    return () => {
      here = false;
      clearTimeout(timer);
    };
  }, [words, tries, can, ask]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return undefined;
    const again = () => setTries((n) => n + 1);
    window.addEventListener("online", again);
    return () => window.removeEventListener("online", again);
  }, [open]);

  const pick = (song, older = null) => {
    haptic("light");
    doneTyping();
    noteHeard(song);
    hush();
    onPick(song, older);
  };
  const row = (song, i, { mark = null, older = null } = {}) => (
    <Row key={`${older?.id ?? song.url}:${i}`} song={song} mark={mark} player={player} onFail={() => setTrouble("offline")} onPick={(one) => pick(one, older)} />
  );
  const used = songs.filter((s, i) => songs.findIndex((x) => x.url === s.url) === i);
  const listened = recent.filter((s) => !used.some((u) => u.url === s.url)).slice(0, 4);
  const played = (best ?? []).filter((s) => !used.some((u) => u.url === s.url));
  const offline = trouble === "offline";

  return (
    <div className="song-search" data-open={open || undefined} inert={!open} data-sheet-no-drag role="group" aria-label="find a song">
      <div className="song-search__bar">
        <button
          type="button"
          className="song-search__back"
          aria-label="Back"
          onClick={() => {
            doneTyping();
            hush();
            onClose();
          }}
        >
          <Icon name="back" />
        </button>
        <label className="song-search__field" data-looking={looking || undefined}>
          <Icon name="look" />
          <input
            ref={field}
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
            placeholder={can ? "a song, an artist, or a link" : "paste a song’s link"}
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-label={can ? "a song, an artist, or a link from Apple Music, Spotify or YouTube" : "a song’s link"}
          />
          {term && (
            <button
              type="button"
              className="song-search__clear"
              aria-label="Clear"
              onPointerDown={(event) => event.preventDefault()}
              onClick={() => {
                setTerm("");
                field.current?.focus();
              }}
            >
              <Icon name="cross" />
            </button>
          )}
        </label>
      </div>
      {/* A finger on the list puts the keyboard away, as iPhone's own lists do. */}
      <div className="song-search__list" onTouchMove={() => doneTyping()}>
        {ask && !isLink(words) && (
          <div className="song-search__say">
            <p>{trouble === "denied" ? "Apple Music is off for ilov3u" : "look on Apple Music"}</p>
            <small>{trouble === "denied" ? "turn it on in Settings, Apps, ilov3u. a pasted link works without it" : "iPhone asks once if ilov3u may. you don’t need a membership"}</small>
            {trouble !== "denied" && (
              <button
                type="button"
                className="tool-button"
                data-main
                disabled={asking}
                onClick={async () => {
                  setAsking(true);
                  const answer = await askForMusic().catch(() => ({ authorized: false }));
                  setAsking(false);
                  setStatus({ ...status, ...answer });
                  if (!answer.authorized) setTrouble("denied");
                }}
              >
                {asking ? "asking…" : "yes, look there"}
              </button>
            )}
          </div>
        )}
        {trouble && trouble !== "denied" && (
          <div className="song-search__say" role="status">
            <p>{offline ? "can’t reach Apple Music right now" : trouble}</p>
            {offline && (
              <>
                <small>it looks again by itself once you’re back online</small>
                <button
                  type="button"
                  className="tool-button"
                  onClick={() => {
                    setTrouble(null);
                    setTries((n) => n + 1);
                  }}
                >
                  try again
                </button>
              </>
            )}
          </div>
        )}
        {words && found?.songs.length > 0 && !offline && <ul className="song-rows">{found.songs.map((song, i) => row(song, i, found.link ? { mark: "from your link" } : {}))}</ul>}
        {words && looking && !found?.songs.length && (
          <ul className="song-rows song-rows--ghost" aria-label="looking">
            {[0, 1, 2, 3, 4].map((i) => (
              <li key={i} className="song-row" style={{ "--i": i }} aria-hidden="true">
                <b />
                <i />
              </li>
            ))}
          </ul>
        )}
        {words && found && !found.songs.length && !looking && !trouble && (
          <div className="song-search__say" role="status">
            <p>{`nothing called “${found.term}”`}</p>
            <small>try just the artist, or fewer words. a link from Apple Music, Spotify or YouTube works here too</small>
          </div>
        )}
        {!words && (
          <>
            {used.length > 0 && (
              <section>
                <h3>{`your songs for ${name}`}</h3>
                <ul className="song-rows">{used.map((s, i) => row(s, i, { mark: s.url === current?.url ? "on the shrine" : null, older: s }))}</ul>
              </section>
            )}
            {listened.length > 0 && (
              <section>
                <h3>you just listened to</h3>
                <ul className="song-rows">{listened.map((s, i) => row(s, i))}</ul>
              </section>
            )}
            {played.length > 0 && !ask && (
              <section>
                <h3>most played on Apple Music today</h3>
                <ul className="song-rows">{played.map((s, i) => row(s, i))}</ul>
              </section>
            )}
            {!used.length && !listened.length && !played.length && !ask && !trouble && (
              <div className="song-search__say">
                <p>{can ? `a song for ${name}` : "paste a song’s link"}</p>
                <small>{can ? "type a title or an artist, or paste a link" : "in Apple Music, Spotify or YouTube: share, then copy link"}</small>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
