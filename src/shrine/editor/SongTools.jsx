// The song's part (shrine v3, round 2), the way a story's music is chosen: the song on top, its cover large and its
// colours on the paper, and its sound as a strip to slide under a window that stays put, how long, and the good spots
// to jump to. It plays on and on while they try; a new place is heard the moment the strip holds still.
import { useEffect, useRef, useState } from "react";
import SongArtwork from "../../shared/music/SongArtwork.jsx";
import { CLIP_LENGTHS, PREVIEW_SECONDS, cleanClip, knownSong, readSong } from "../../lib/shrineAudio.js";
import { otherAudioPlaying } from "../../lib/music.js";
import { bestStart } from "../../lib/songSpots.js";
import { haptic } from "../../lib/native.js";
import PartStrip from "./PartStrip.jsx";
import SongLinks, { LinksRow } from "./SongLinks.jsx";
import SongSearch from "./SongSearch.jsx";
import { Icon, Switch } from "./parts.jsx";
import { clock, duck, hush, listen, listenWhole, songPlayable } from "./songs.js";
import { PART, usePlayer } from "./usePlayer.js";
import { usePartnerListens } from "../../shared/music/listen.js";
import { linksFor } from "../../shared/music/ways.js";
import "./songLinks.css";

export { PART, usePlayer };

/**
 * The cover's colours over the top of the paper: the picture itself, drawn four dots wide and left to the phone to
 * spread out. (Nothing is read from it, so it works for any cover, and nothing is blurred live.)
 */
function Wash({ src }) {
  const [layers, setLayers] = useState([]);
  useEffect(() => {
    let here = true;
    if (!src) return void setLayers([]);
    const pic = new Image();
    pic.referrerPolicy = "no-referrer";
    pic.onload = () => here && setLayers((was) => [...was.slice(-1), { src, pic }]);
    pic.src = src;
    return () => {
      here = false;
    };
  }, [src]);
  return (
    <span className="song-wash" aria-hidden="true">
      {layers.map((one) => (
        <canvas
          key={one.src}
          width={4}
          height={4}
          ref={(node) => {
            if (!node || node.dataset.drawn) return;
            node.dataset.drawn = "";
            node.getContext("2d")?.drawImage(one.pic, 0, 0, 4, 4);
          }}
        />
      ))}
    </span>
  );
}

/** The same song in the other services, right after it was chosen, or from its tools (a part of the editor by itself). */
export function SongLinker({ name, song, draft, set, onClose }) {
  const listens = usePartnerListens();
  if (!song) return null;
  return <SongLinks name={name} song={song} listens={listens} onClose={onClose} onLinks={(links) => set((d) => (d.add ? { links } : { linked: { ...d.linked, [song.id]: links } }))} />;
}

/**
 * Finding a song. (A part of the editor by itself: the tools grow for it and shrink again.) `onChosen()`: another song
 * than the one that's there was taken; its links come next, unless the partner listens on Apple Music.
 */
export function SongFinder({ name, shrine, song, status, setStatus, typing, set, onClose, onChosen }) {
  const listens = usePartnerListens();
  return (
    <SongSearch
      name={name}
      songs={shrine.songs.filter((s) => s.mine)}
      current={song}
      status={status}
      setStatus={setStatus}
      typing={typing}
      onClose={onClose}
      onPick={(picked, older) => {
        onClose();
        // The one that's there already: nothing to change.
        if (older && older.id === shrine.songs.find((s) => s.mine)?.id) return set({ add: null, from: null, clip: null, links: null, off: false });
        const { url, title, artist, cover, preview, catalogId, duration } = picked;
        const links = older?.links ?? null;
        const add = { url, title, artist, cover, preview, ...(catalogId ? { catalogId } : {}), ...(duration ? { duration } : {}) };
        set({ add, from: older?.id ?? null, clip: older?.clip ?? null, links, off: false });
        if (listens !== "apple" && !links?.[listens ?? "youtube"] && !linksFor(add).youtube) onChosen?.();
      }}
    />
  );
}

export function SongTools({ name, song, draft, set, status, onSearch, onLinks, resting }) {
  const player = usePlayer();
  const listens = usePartnerListens();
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

  const links = linksFor(song);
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
    if (length === now.length) return;
    haptic("selection");
    setNote(null);
    play(place({ length, start: wanted.current ?? now.start }));
  };
  /** Puts it at `start` because they asked for it there. (It may be playing from there already.) */
  const put = (start) => {
    setLive(null);
    setNote(null);
    const next = place({ start });
    wanted.current = start;
    if (mine && !player.loading && player.round?.start === next.start && Math.round(player.round.length) === next.length) duck(false);
    else play(next);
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
  const lengths = CLIP_LENGTHS.filter((length) => length === now.length || (whole ? length >= 10 && length <= duration : length <= Math.max(PREVIEW_SECONDS, seconds)));
  const who = whole
    ? `with Apple Music ${name} hears this part of the song. without it, its 30 second preview plays`
    : now.length >= seconds
      ? `this is all of Apple’s 30 second preview, and ${name} hears just this`
      : `these are the 30 seconds Apple lets everyone hear. ${name} hears the part in the frame`;
  return (
    <>
      <Wash src={song.cover ?? null} />
      <div className="song-head">
        <span className="song-head__art" data-playing={(mine && !player.loading) || undefined}>
          <SongArtwork song={song} eager />
        </span>
        <div className="song-head__words">
          <strong>{song.title ?? "a song"}</strong>
          <small>{song.artist ?? "from a link"}</small>
          <div className="song-head__do">
            <button type="button" className="tool-button" onClick={onSearch} aria-label="Choose another song">
              change
            </button>
            <button type="button" className="tool-quiet" onClick={() => (hush(), haptic("light"), set({ add: null, from: null, clip: null, links: null, off: true }))}>
              take it off
            </button>
          </div>
        </div>
      </div>
      {!playable ? (
        <p className="tool-help">
          {links.youtube
            ? `YouTube plays this one on the shrine, with its picture, once ${name} taps it`
            : songPlayable(song)
              ? `Apple has no preview of this one. with Apple Music ${name} hears all of it, else it opens there`
              : "this one opens in its own app. with a YouTube link it plays right on the shrine"}
        </p>
      ) : failed ? (
        <div className="song-failed" role="status">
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
            round={mine && !player.loading && (live === null || player.round?.start === live) ? player.round : null}
            onHold={() => duck(true)}
            onMove={setLive}
            onTry={(start) => play(cleanClip({ ...now, start }, { duration: seconds }))}
            onRest={put}
          />
          <div className="song-row-of">
            <button type="button" className="song-play" onClick={toggle} aria-label={mine ? "Pause" : "Hear this part"} data-loading={(mine && player.loading) || undefined}>
              <span data-on={!mine || undefined}>
                <Icon name="play" />
              </span>
              <span data-on={mine || undefined}>
                <Icon name="pause" />
              </span>
            </button>
            <b className="song-time" aria-hidden="true">
              {clock(at)}
            </b>
            <Switch className="song-lengths" label="how long it plays, in seconds" items={lengths.map((length) => ({ key: length, label: `${length}`, say: `${length} seconds` }))} value={now.length} onPick={setLength} />
          </div>
          {(spots.length > 0 || (canWhole && url)) && (
            <div className="song-spots">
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
            </div>
          )}
          <p className="tool-help song-who" role="status" data-note={note ? "" : undefined}>
            {note ?? who}
          </p>
        </>
      )}
      {(listens !== "apple" || links.youtube || links.spotify) && <LinksRow name={name} song={song} listens={listens} onOpen={() => (hush(), onLinks?.())} />}
    </>
  );
}
