// The song's part (shrine v3), the way a story's music is chosen: the song on top and playing at once, its sound
// as a strip to slide under a window that stays put, how long, and the good spots to jump to. It plays on and
// on while they try; a new place is heard the moment the strip rests.
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import SongArtwork from "../../shared/music/SongArtwork.jsx";
import { CLIP_LENGTHS, PREVIEW_SECONDS, cleanClip, knownSong, readSong } from "../../lib/shrineAudio.js";
import { otherAudioPlaying } from "../../lib/music.js";
import { bestStart } from "../../lib/songSpots.js";
import { haptic } from "../../lib/native.js";
import PartStrip from "./PartStrip.jsx";
import { Icon } from "./parts.jsx";
import { clock, duck, hush, listen, listenWhole, onPlayer, playerState, songPlayable } from "./songs.js";

export const PART = "part"; // the player's key for this section
export const usePlayer = () => useSyncExternalStore(onPlayer, playerState, playerState);

/** The song's picture, name and artist, the same in every place that shows one. */
export function SongFace({ song, note = null }) {
  return (
    <>
      <span className="song-face__art">
        <SongArtwork song={song} eager />
      </span>
      <span className="song-face__words">
        <strong>{song.title ?? "a song"}</strong>
        <small>{[song.artist, note].filter(Boolean).join(" · ") || "from a link"}</small>
      </span>
    </>
  );
}

export function SongTools({ name, song, draft, set, status, onSearch, resting }) {
  const player = usePlayer();
  const url = song?.preview ?? null;
  const [read, setRead] = useState(null); // { url, seconds, table, spots }
  const facts = url ? (knownSong(url) ?? (read?.url === url ? read : null)) : null;
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const [note, setNote] = useState(null);
  const [live, setLive] = useState(null); // the second passing the window's edge while the strip moves
  const taps = useRef([]);
  const wanted = useRef(null); // where they last put it: kept while a longer length has no room for it
  const duration = Number.isFinite(song?.duration) ? Math.floor(song.duration) : 0;
  const canWhole = Boolean(status?.subscriber && song?.catalogId && duration > PREVIEW_SECONDS);
  const whole = canWhole && (Boolean(song?.clip?.whole) || !url);
  const previewSeconds = Math.min(PREVIEW_SECONDS, Math.floor((facts?.seconds ?? PREVIEW_SECONDS) + 0.2));
  const seconds = whole ? duration : previewSeconds;
  const now = cleanClip({ ...(song?.clip ?? { start: 0, length: 15 }), whole }, { duration: seconds });
  const playable = songPlayable(song) && (Boolean(url) || canWhole);

  /** Puts the part somewhere else (a new song's, or the one that's there) and says where that is. */
  const place = (change) => {
    const next = cleanClip({ ...now, ...change }, { duration: (change.whole ?? whole) ? duration : previewSeconds });
    set((d) => (d.add ? { clip: next } : { clips: { ...d.clips, [song.id]: next } }));
    return next;
  };
  const play = (part) => (part.whole ? listenWhole(PART, song, part) : listen(PART, song, { ...part, loop: true }).catch(() => setFailed(true)));

  // Opened, or another song: its sound is fetched, a new one starts at its best spot, and it plays.
  const opened = useRef(null);
  useEffect(() => {
    if (resting || !playable) return undefined;
    let here = true;
    (async () => {
      setFailed(false);
      let part = now;
      if (url) {
        const found = await readSong(url).catch(() => null);
        if (!here) return;
        if (found) {
          setRead({ url, ...found, buffer: null });
          if (draft.add && !draft.clip) {
            part = cleanClip({ start: bestStart(found.spots, { length: 15, seconds: found.seconds }), length: 15 }, { duration: found.seconds + 0.2 });
            set({ clip: part });
            wanted.current = part.start;
          }
        } else if (!whole) return setFailed(true);
      }
      // Never by itself over another app's music: the play button is right there.
      const first = opened.current !== song.url;
      opened.current = song.url;
      if (first && (await otherAudioPlaying())) return here && setNote("your own music is playing. tap play to hear this over it");
      if (here) play(part);
    })();
    return () => {
      here = false;
      hush();
    };
  }, [song?.id, song?.url, playable, resting, tries]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setNote(null);
    setLive(null);
    wanted.current = song?.clip?.start ?? null;
  }, [song?.id, song?.url]);
  // A lost connection that comes back: it tries again by itself.
  useEffect(() => {
    if (!failed) return undefined;
    const again = () => setTries((n) => n + 1);
    window.addEventListener("online", again);
    return () => window.removeEventListener("online", again);
  }, [failed]);

  if (!song)
    return (
      <div className="song-none">
        <button type="button" className="tool-button" data-main onClick={onSearch}>
          <Icon name="look" /> find a song
        </button>
        <p className="tool-help">{draft.off ? `the song comes off ${name}’s shrine when you save` : `it plays softly whenever ${name} opens the shrine`}</p>
      </div>
    );

  const mine = player.key === PART;
  const toggle = () => {
    setNote(null);
    if (mine) hush();
    else play(now);
    // On and off again and again: perhaps they hear nothing.
    const t = Date.now();
    taps.current = [...taps.current.filter((x) => t - x < 7000), t];
    if (taps.current.length >= 4) setNote("no sound? check the silent switch at the side, and the volume");
  };
  const setLength = (length) => {
    haptic("selection");
    if (!whole && length > PREVIEW_SECONDS) {
      if (!canWhole) return setNote(`${length} seconds takes the whole song, and only Apple Music members can play that here`);
      play(place({ start: 0, length, whole: true }));
      return setNote(`${length} seconds comes from the whole song`);
    }
    setNote(null);
    play(place({ length, start: wanted.current ?? now.start }));
  };
  /** Puts it at `start` because they asked for it there. */
  const put = (start) => {
    setLive(null);
    setNote(null);
    play(place({ start }));
    wanted.current = start;
  };
  const setWhole = (on) => {
    haptic("selection");
    setNote(null);
    const length = on ? now.length : Math.min(PREVIEW_SECONDS, now.length);
    const start = on || !facts ? 0 : bestStart(facts.spots, { length, seconds: facts.seconds });
    wanted.current = start;
    play(place({ start, length, whole: on }));
  };
  // Each spot is marked on the strip; its button goes there, or as near as a part this long can start.
  const last = seconds - now.length;
  const marks = whole ? [] : (facts?.spots ?? []);
  const spots = (last > 0 ? marks : []).map((spot) => ({ ...spot, to: Math.min(last, spot.at) })).filter((spot, i, all) => all.findIndex((x) => x.to === spot.to) === i);
  const at = live ?? now.start;
  const who = whole
    ? `${name} hears this part with Apple Music. without it, the 30 second preview plays`
    : now.length >= seconds
      ? `that’s all of Apple’s 30 second preview, and ${name} hears just this`
      : `from Apple’s 30 second preview, so ${name} hears just this`;
  return (
    <div className="song-tools">
      <div className="song-face song-tools__head">
        <SongFace song={song} />
        <button type="button" className="tool-button song-tools__change" onClick={onSearch} aria-label="Choose another song">
          change
        </button>
      </div>
      {!playable ? (
        <p className="tool-help">{songPlayable(song) ? "Apple has no preview of this one, so the shrine shows a “listen” button that opens Apple Music" : "this one can’t play inside ilov3u, so the shrine shows a “listen” button that opens its own app"}</p>
      ) : failed ? (
        <div className="song-tools__failed" role="status">
          <p className="tool-help">the song didn’t load. it’s kept, and you can choose its part once you’re back online</p>
          <button type="button" className="tool-button" onClick={() => setTries((n) => n + 1)}>
            try again
          </button>
        </div>
      ) : (
        <>
          <PartStrip
            key={`${song.url}:${whole}`}
            seconds={seconds}
            start={now.start}
            length={now.length}
            table={whole ? null : (facts?.table ?? null)}
            ruler={whole}
            spots={marks}
            round={mine && !player.loading && live === null ? player.round : null}
            onHold={() => duck(true)}
            onMove={setLive}
            onRest={put}
          />
          <div className="song-tools__row">
            <button type="button" className="song-play" onClick={toggle} aria-label={mine ? "Pause" : "Hear this part"} data-loading={(mine && player.loading) || undefined}>
              <Icon name={mine ? "pause" : "play"} />
            </button>
            <span className="song-tools__time" aria-hidden="true">
              <b>{clock(at)}</b>
              <span> to {clock(at + now.length)}</span>
            </span>
            <div className="tool-switch song-tools__lengths" role="radiogroup" aria-label="how long it plays, in seconds">
              {CLIP_LENGTHS.map((length) => (
                <button key={length} type="button" role="radio" aria-checked={now.length === length} data-far={(!whole && !canWhole && length > PREVIEW_SECONDS) || undefined} aria-label={`${length} seconds`} onClick={() => setLength(length)}>
                  {length}
                </button>
              ))}
            </div>
          </div>
          <div className="song-spots" data-sheet-no-drag>
            {canWhole && url && (
              <button type="button" aria-pressed={whole} onClick={() => setWhole(!whole)}>
                the whole song
              </button>
            )}
            {spots.map((spot) => (
              <button key={spot.key} type="button" aria-pressed={spot.to === at} onClick={() => (haptic("light"), put(spot.to))}>
                <Icon name="heart" />
                {spot.label}
              </button>
            ))}
            {!spots.length && !canWhole && <span className="tool-help">{!facts ? "listening to it…" : last > 0 ? "slide the bars to choose the part" : "choose 15 to pick a part of it"}</span>}
          </div>
        </>
      )}
      <p className="tool-help song-tools__line">
        <span role="status">{playable && !failed ? (note ?? who) : null}</span>
        <button type="button" className="tool-quiet" onClick={() => (hush(), haptic("light"), set({ add: null, from: null, clip: null, off: true }))}>
          take it off
        </button>
      </p>
    </div>
  );
}
