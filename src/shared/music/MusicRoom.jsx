// The app's music, for every page that isn't the shrine (phase 5b; round 4). A song in the chat plays here in the
// service this person listens in (player.js, drivers.js): Apple Music and Apple's 30 seconds in its bubble, Spotify in
// its app, and YouTube on a card of its own over the chat, because its picture has to be seen. "how do you listen?"
// hangs here too, so any page can ask it.
import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../WorldPrimitives.jsx";
import { useModal } from "../edit/modal.js";
import { EASE, still } from "../edit/motion.js";
import { haptic } from "../../lib/native.js";
import { openSong } from "../../lib/music.js";
import SongArtwork from "./SongArtwork.jsx";
import HowSheet from "./HowSheet.jsx";
import { SongCard } from "../../shrine/stage/SongCard.jsx";
import { player, waysNow } from "./drivers.js";
import { askHow } from "./how.js";
import { useListens, useMember, wasAsked } from "./listen.js";

const MusicContext = createContext(null);
export const useMusic = () => useContext(MusicContext);
const usePlayer = () => useSyncExternalStore(player.watch, player.state, player.state);

/** The ways this person can hear `song`, best first (ways.js). */
export function useWays(song) {
  const listens = useListens();
  const member = useMember(listens === "apple");
  const { phase } = usePlayer();
  return useMemo(() => (song ? waysNow(song) : []), [song, listens, member, phase === "no"]); // eslint-disable-line react-hooks/exhaustive-deps
}

export function MusicProvider({ children }) {
  const now = usePlayer();
  useEffect(() => {
    const stop = () => player.stop();
    window.addEventListener("ilov3u:locked", stop);
    return () => window.removeEventListener("ilov3u:locked", stop);
  }, []);
  // YouTube never plays on behind another app (the shrine's own card says so by itself).
  useEffect(() => {
    const seen = () => document.hidden && player.state().by === "youtube" && player.pause("away");
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, []);

  /** Plays it the best way there is; the first time ever it asks how they listen. `place`: whose card; `from`: its node. */
  const play = useCallback(async (next, { place = "room", from = null } = {}) => {
    if (!next) return;
    if (!wasAsked()) await askHow();
    const way = waysNow(next)[0];
    if (!way) return;
    if (way.by === "open") openSong(way.url);
    else player.hear(next, { place, from });
  }, []);
  const toggle = useCallback(
    (next, { place = "room", from = null } = {}) => {
      const { phase } = player.state();
      if (next && player.has(next, place) && ["playing", "loading", "paused", "tap"].includes(phase)) player.toggle(next, { place, from });
      else play(next, { place, from });
    },
    [play],
  );
  const stop = useCallback(() => player.stop(), []);
  const { song, phase, by, place, why } = now;
  const value = useMemo(
    () => ({ song, phase, by, place, why, playing: phase === "playing", mode: by === null ? null : by === "part" ? "preview" : "full", play, toggle, stop }),
    [song, phase, by, place, why, play, toggle, stop],
  );
  return (
    <MusicContext.Provider value={value}>
      {children}
      <SongRoom />
      <HowSheet />
    </MusicContext.Provider>
  );
}

const IN = 420;
/** A YouTube song that isn't the shrine's: its card comes out of the bubble that was tapped, and goes back into it. */
function SongRoom() {
  const now = usePlayer();
  const wanted = now.by === "youtube" && now.place !== "shrine" && now.phase !== "idle" && now.phase !== "over";
  const [here, setHere] = useState(false);
  const kept = useRef(null);
  if (wanted) kept.current = now;
  const room = useRef(null);
  const runs = useRef([]);
  const says = kept.current?.way ? "a song from the chat" : "";
  const ways = useWays(here || wanted ? (kept.current?.song ?? null) : null);

  useLayoutEffect(() => {
    if (wanted && !here) return void setHere(true);
    if (!here || !room.current) return undefined;
    const [shade, card] = [room.current.querySelector(".song-room__shade"), room.current.querySelector(".shrine-song")];
    if (!runs.current.length && wanted) {
      const calm = still();
      const from = kept.current?.from?.getBoundingClientRect?.() ?? null;
      const to = card.getBoundingClientRect();
      const y = from ? from.top + from.height / 2 - (to.top + 68) : 40;
      const x = from ? from.left + from.width / 2 - (to.left + to.width / 2) : 0;
      const small = from ? Math.max(0.6, Math.min(1, from.width / to.width)) : 0.94;
      runs.current = [
        shade.animate([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? 160 : IN, easing: "linear", fill: "both" }),
        card.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translate3d(${x}px, ${y}px, 0) scale(${small})`, transformOrigin: "50% 68px" }, { opacity: 1, offset: 0.3 }, { opacity: 1, transform: "none", transformOrigin: "50% 68px" }], { duration: calm ? 160 : IN, easing: EASE.go, fill: "both" }),
      ];
      return undefined;
    }
    if (wanted) {
      for (const run of runs.current) if (run.playbackRate < 0) run.reverse();
      return undefined;
    }
    // The drive-in folds first, most of the way; then the card goes home.
    const timer = setTimeout(() => {
      for (const run of runs.current) run.updatePlaybackRate(-1.5), run.play();
      const last = runs.current[1] ?? null;
      const gone = () => {
        runs.current = [];
        setHere(false);
      };
      if (last) last.finished.then(() => last.playbackRate < 0 && gone(), () => {});
      else gone();
    }, still() ? 0 : 420);
    return () => clearTimeout(timer);
  }, [wanted, here]);
  useModal(room, here && wanted, () => player.stop());

  if (!here || !kept.current?.song) return null;
  const { song, place } = kept.current;
  const { phase, why, way, mark } = kept.current;
  return createPortal(
    <div ref={room} className="song-room" role="dialog" aria-modal="true" aria-label={song.title ?? "a song"} tabIndex={-1}>
      <span className="song-room__shade" onClick={() => player.stop()} aria-hidden="true" />
      <SongCard
        songs={[song]}
        name=""
        says={says}
        place={place}
        player={{
          kind: "tube",
          playing: wanted && phase === "playing",
          phase: wanted ? phase : "over",
          trouble: why,
          ways,
          way: phase === "no" ? ways[0] : way,
          mark,
          film: wanted && way,
          toggle: () => (["playing", "loading", "paused", "tap"].includes(player.state().phase) ? player.toggle(song, { place }) : (player.hear(song, { place }))),
          other: (one) => player.hear(song, { place, by: one.by }),
          fold: () => player.stop(),
          how: () => void askHow(),
        }}
      />
    </div>,
    document.body,
  );
}

// `onToggle` and `playing` let a page run its own audio through the same object.
export function MusicObject({ song, compact = false, onPlay, onToggle, playing, label = "A LITTLE MUSIC FOR YOUR STAY" }) {
  const music = useMusic();
  const isThis = Boolean(song && music?.song?.url === song.url);
  const on = playing ?? (isThis && music?.playing);
  return (
    <button
      className={`music-object ${compact ? "music-object--compact" : ""}`}
      onClick={() => {
        if (!song) return;
        haptic("light");
        if (onToggle) return onToggle();
        onPlay?.();
        music?.toggle(song);
      }}
      disabled={!song}
      aria-label={song ? `${on ? "Pause" : "Play"} ${song.title ?? "the song"}` : "No song selected"}
      data-playing={on || undefined}
    >
      <span className="music-object__sleeve">
        <SongArtwork song={song} eager />
        <span className="music-object__disc" aria-hidden="true">
          <span />
        </span>
      </span>
      <span className="music-object__copy">
        <span className="micro-label">{label}</span>
        <strong>{song?.title ?? "Your music, here"}</strong>
        <small>{song?.artist ?? "Add a song when you decorate"}</small>
        <span className="music-object__listen">
          {on ? (music?.mode === "full" ? "Playing the whole song · tap to pause" : "Playing a preview · tap to pause") : song?.preview || song?.catalogId ? "Tap to play" : "Tap to open"}{" "}
          <Icon name={on ? "pause" : "play"} size={13} />
        </span>
      </span>
    </button>
  );
}
