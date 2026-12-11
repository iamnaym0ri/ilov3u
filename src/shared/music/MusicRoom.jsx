import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "../WorldPrimitives.jsx";
import SongArtwork from "./SongArtwork.jsx";
import { musicStatus, openSong, pauseFull, playFull } from "../../lib/music.js";

// What's playing (phase 5b; MIGRATION-MAP section 5). The shrine's song and a chat song card play
// here: the whole song through MusicKit for an Apple Music subscriber, else its 30-second preview
// (the phone's lookup), else it opens in its own app (Spotify, YouTube). The old listening room (the
// home player, with uploads and YouTube's embedded player) is gone.
const MusicContext = createContext(null);
export const useMusic = () => useContext(MusicContext);

export function MusicProvider({ children }) {
  const [song, setSong] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [mode, setMode] = useState(null);
  const audio = useRef(null);
  const stop = useCallback(() => {
    audio.current?.pause();
    audio.current = null;
    if (mode === "full") pauseFull();
    setPlaying(false);
    setSong(null);
    setMode(null);
  }, [mode]);
  useEffect(() => {
    window.addEventListener("ilov3u:locked", stop);
    return () => window.removeEventListener("ilov3u:locked", stop);
  }, [stop]);
  useEffect(() => () => audio.current?.pause(), []);

  const play = useCallback(async (next, { full = true } = {}) => {
    if (!next) return;
    audio.current?.pause();
    audio.current = null;
    setSong(next);
    // A subscriber hears the whole song (Apple Music links); everyone else its preview.
    if (full && (await musicStatus()).subscriber && (await playFull(next))) {
      setMode("full");
      setPlaying(true);
      return;
    }
    if (next.preview) {
      const element = new Audio(next.preview);
      element.addEventListener("ended", () => setPlaying(false));
      element.addEventListener("pause", () => setPlaying(false));
      element.addEventListener("play", () => setPlaying(true));
      audio.current = element;
      setMode("preview");
      element.play().catch(() => setPlaying(false));
      return;
    }
    setMode(null);
    openSong(next.url);
  }, []);

  const toggle = useCallback(
    (next) => {
      if (song && next && song.url === next.url && playing) {
        if (mode === "full") pauseFull();
        else audio.current?.pause();
        setPlaying(false);
        return;
      }
      play(next);
    },
    [song, playing, mode, play],
  );

  const value = useMemo(() => ({ song, playing, mode, play, toggle, stop }), [song, playing, mode, play, toggle, stop]);
  return <MusicContext.Provider value={value}>{children}</MusicContext.Provider>;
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
