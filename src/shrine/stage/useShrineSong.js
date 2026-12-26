// The shrine's song, playing by itself (request 445 B1): the part its designer chose, on a loop, faded in
// and out, from the moment the shrine opens; quiet while muted (remembered on this phone), while another
// app plays, and once the shrine is left or the app goes to the background. A tap plays it whatever else is
// on. When it plays and why it doesn't is songPlayer.js; what plays is said in lib/shrineAudio.js: the
// 30-second preview for everyone, the whole song from its chosen part only for an Apple Music subscriber
// whose designer picked a part past the preview.
import { useEffect, useState, useSyncExternalStore } from "react";
import { cleanClip, isMuted, loadPreview, onMuted, onSoundState, playAloud, playPart, renewSound, restSound, setMuted, soundRuns, wakeSound } from "../../lib/shrineAudio.js";
import { fullState, musicStatus, otherAudioPlaying, pauseFull, playFull } from "../../lib/music.js";
import { makeSongPlayer } from "./songPlayer.js";

const visibleNow = () => typeof document === "undefined" || !document.hidden;

const makePlayer = () => {
  const hears = new Set();
  const player = makeSongPlayer({
    sound: {
      aloud: (on) => playAloud(hears, on),
      wake: wakeSound,
      renew: renewSound,
      running: soundRuns,
      sleep: restSound,
      onState: (listener) => hears.add(listener),
      load: loadPreview,
      play: (buffer, part, { onLoop }) => playPart(buffer, { start: part.start, length: part.length, loop: true, onLoop }),
    },
    music: { status: musicStatus, play: (song, start) => playFull({ ...song, start }), pause: pauseFull, state: fullState, others: otherAudioPlaying },
    clip: (clip, duration) => cleanClip(clip.whole ? { length: clip.length } : clip, { duration }) ?? { start: 0, length: 15 },
  });
  return { ...player, listen: () => onSoundState((running) => hears.forEach((listener) => listener(running))) };
};

/**
 * `{ kind, playing, muted, held, round, trouble, toggle }` for the shrine's newest song. `kind`: "loop" (plays
 * here), or "link" (Spotify, YouTube: a "listen" button opens their app). `playing`: it's heard. `held`:
 * paused by a tap, this visit. `trouble`: why it's quiet when it should play, or null ("other", "interrupted",
 * "load", "touch": songPlayer.js). `round`: the part playing and when this round of it began.
 */
export function useShrineSong(song, { enabled = true } = {}) {
  const [player] = useState(makePlayer);
  const { playing, round, trouble } = useSyncExternalStore(player.watch, player.state, player.state);
  const held = useSyncExternalStore(player.watch, player.held, player.held);
  const muted = useSyncExternalStore(onMuted, isMuted, isMuted);
  const kind = !song ? null : song.preview || song.catalogId ? "loop" : "link";
  const songKey = JSON.stringify(song ? [song.id, song.preview, song.catalogId, song.clip] : null);

  useEffect(() => {
    const stops = [
      player.listen(),
      // Unmuting is always a tap's doing.
      onMuted((on) => (on ? player.set({ muted: true }) : player.unmute())),
    ];
    const seen = () => player.set({ shown: visibleNow() });
    const touched = () => player.touched();
    document.addEventListener("visibilitychange", seen);
    document.addEventListener("pointerup", touched, true);
    return () => {
      document.removeEventListener("visibilitychange", seen);
      document.removeEventListener("pointerup", touched, true);
      stops.forEach((stop) => stop());
      player.end();
    };
  }, [player]);
  useEffect(() => {
    player.set({ song: kind === "loop" ? song : null, enabled, muted: isMuted(), shown: visibleNow() });
  }, [player, enabled, kind, songKey]); // eslint-disable-line react-hooks/exhaustive-deps

  const [toggle] = useState(() => () => (isMuted() ? setMuted(false) : player.toggle()));
  return { kind, playing, muted, held, round, trouble, toggle };
}

/** The other shrine's song, opened ahead (its preview only), so that turning to it has no silence in the middle. */
export function useSongAhead(song, wanted) {
  const preview = wanted ? song?.preview : null;
  useEffect(() => {
    if (!preview) return undefined;
    const timer = setTimeout(() => loadPreview(preview).catch(() => {}), 1800);
    return () => clearTimeout(timer);
  }, [preview]);
}
