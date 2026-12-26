// Finding the song (shrine v3, round 2): the tools grow tall for it and the shrine's song card stays in sight above.
// It opens on songs, not on an empty field: the ones already used here, the ones just listened to, and what's most
// played on Apple Music today. A tap on a song plays it at once, right in the list, one at a time; "use it" beside
// the one that plays takes it and goes on to its part.
import { useEffect, useRef, useState } from "react";
import SongArtwork from "../../shared/music/SongArtwork.jsx";
import { askForMusic, popularSongs, searchCatalog, songFromCatalog, songFromLink } from "../../lib/music.js";
import { haptic } from "../../lib/native.js";
import { Icon, doneTyping } from "./parts.jsx";
import { usePlayer } from "./usePlayer.js";
import { clock, heardSongs, hush, listen, noteHeard } from "./songs.js";

const known = new Map(); // a search already made this time: what it found
let popular = null; // today's, kept while the app runs
const isLink = (words) => /^\s*https?:\/\/\S+\s*$/i.test(words) || /(music\.apple|spotify|youtu\.?be|soundcloud)\.?\w*\/\S+/i.test(words);

function Row({ song, mark, player, onPick, onFail }) {
  const key = `row:${song.url}`;
  const mine = player.key === key;
  const loading = mine && player.loading;
  const can = Boolean(song.preview);
  const title = song.title ?? "this song";
  const hear = () => {
    // (Nothing to hear: a tap takes it.)
    if (!can) return onPick(song);
    if (mine) return hush();
    haptic("selection");
    noteHeard(song);
    listen(key, song).catch(onFail);
  };
  return (
    <li className="song-row" data-on={mine || undefined} data-mute={!can || undefined}>
      <button type="button" className="song-row__hear" onClick={hear} aria-label={can ? `${mine ? "Stop" : "Hear"} ${title}${song.artist ? ` by ${song.artist}` : ""}` : `Use ${title}`}>
        <span className="song-row__art">
          <SongArtwork song={song} />
          {can && (
            <span className="song-row__over" data-loading={loading || undefined} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
        </span>
        <span className="song-row__words">
          <strong>{song.title ?? "a song"}</strong>
          <small>{[song.artist, mark ?? (can ? (song.duration ? clock(song.duration) : null) : "no preview")].filter(Boolean).join(" · ") || "from a link"}</small>
        </span>
      </button>
      <button type="button" className="song-row__use" data-show={mine || !can || undefined} inert={!mine && can} onClick={() => onPick(song)} aria-label={`Use ${title}`}>
        use it
      </button>
    </li>
  );
}

/** `songs`: this shrine's own, newest first. `onPick(song, older)`: `older` is the shrine's item it came from. */
export default function SongSearch({ name, songs, current, status, setStatus, typing, onPick, onClose }) {
  const player = usePlayer();
  const field = useRef(null);
  const [term, setTerm] = useState("");
  const [found, setFound] = useState(null); // { term, songs, link }
  const [looking, setLooking] = useState(false);
  const [trouble, setTrouble] = useState(null); // "offline", "denied", or a sentence about the link
  const [tries, setTries] = useState(0);
  const [best, setBest] = useState(popular);
  const [asking, setAsking] = useState(false);
  const [recent] = useState(heardSongs);
  const words = term.trim();
  const can = status?.available !== false;
  const ask = Boolean(can && status && !status.authorized);

  useEffect(() => {
    if (!popular && status?.authorized)
      popularSongs().then((list) => {
        if (!list.length) return;
        popular = list.map(songFromCatalog);
        setBest(popular);
      });
  }, [status?.authorized, tries]);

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
    const again = () => setTries((n) => n + 1);
    window.addEventListener("online", again);
    return () => window.removeEventListener("online", again);
  }, []);

  const pick = (song, older = null) => {
    haptic("light");
    doneTyping();
    noteHeard(song);
    hush();
    onPick(song, older);
  };
  const row = (song, i, { mark = null, older = null } = {}) => <Row key={`${older?.id ?? song.url}:${i}`} song={song} mark={mark} player={player} onFail={() => setTrouble("offline")} onPick={(one) => pick(one, older)} />;
  const used = songs.filter((s, i) => songs.findIndex((x) => x.url === s.url) === i);
  const listened = recent.filter((s) => !used.some((u) => u.url === s.url)).slice(0, 4);
  const played = (best ?? []).filter((s) => !used.some((u) => u.url === s.url));
  const offline = trouble === "offline";
  // What the list shows, so another list can come in softly in its place.
  const view = !words ? "songs" : offline || trouble ? "trouble" : found?.songs.length ? `found:${found.term}` : looking ? "looking" : "none";

  return (
    <>
      <div className="song-find__bar" data-typed>
        <button
          type="button"
          className="song-find__back"
          aria-label="Back"
          onClick={() => {
            doneTyping();
            hush();
            onClose();
          }}
        >
          <Icon name="back" />
        </button>
        <label className="song-find__field" data-looking={looking || undefined}>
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
          <button
            type="button"
            className="song-find__clear"
            data-show={Boolean(term) || undefined}
            inert={!term}
            aria-label="Clear"
            onPointerDown={(event) => event.preventDefault()}
            onClick={() => {
              setTerm("");
              field.current?.focus();
            }}
          >
            <Icon name="cross" />
          </button>
        </label>
      </div>
      {/* A finger on the list puts the keyboard away, as iPhone's own lists do. */}
      <div className="song-find__list" data-typing={typing || undefined} onTouchMove={() => doneTyping()}>
        <div key={view} className="song-find__view">
          {ask && !isLink(words) && (
            <div className="song-find__say">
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
            <div className="song-find__say" role="status">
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
              {[0, 1, 2, 3].map((i) => (
                <li key={i} className="song-row" style={{ "--i": i }} aria-hidden="true">
                  <b />
                  <span>
                    <i />
                    <i />
                  </span>
                </li>
              ))}
            </ul>
          )}
          {words && found && !found.songs.length && !looking && !trouble && (
            <div className="song-find__say" role="status">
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
                <div className="song-find__say">
                  <p>{can ? `a song for ${name}` : "paste a song’s link"}</p>
                  <small>{can ? "type a title or an artist, or paste a link" : "in Apple Music, Spotify or YouTube: share, then copy link"}</small>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </>
  );
}
