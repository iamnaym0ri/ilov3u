// The shrine's song, playing by itself (request 445 B1): the part its designer chose, on a loop, faded in
// and out, from the moment the shrine opens; quiet while muted (remembered on this phone), while
// another app plays, and once the shrine is left or the app goes to the background. What plays is
// said in lib/shrineAudio.js: the 30-second preview for everyone, the whole song from its chosen
// part only for an Apple Music subscriber whose designer picked a part past the preview.
import { useEffect, useRef, useState } from "react";
import { cleanClip, isMuted, loadPreview, onMuted, playPart, audioContext } from "../../lib/shrineAudio.js";
import { musicStatus, otherAudioPlaying, pauseFull, playFull } from "../../lib/music.js";

/** How long one song goes out while the next one comes in, as the page turns, in seconds. */
const CROSS = 0.9;

const visibleNow = () => typeof document === "undefined" || !document.hidden;

/**
 * `{ kind, playing, muted, held, setHeld }` for the shrine's newest song. `kind`: "loop" (plays here),
 * or "link" (Spotify, YouTube: a "listen" button opens their app). `held`: paused by a tap, this visit.
 */
export function useShrineSong(song, { enabled = true } = {}) {
  const [muted, setMutedNow] = useState(isMuted);
  const [held, setHeld] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [shown, setShown] = useState(visibleNow);
  // The part playing now and when this round of it began (the card's thin progress line).
  const [round, setRound] = useState(null);
  const kind = !song ? null : song.preview || song.catalogId ? "loop" : "link";
  const clipKey = JSON.stringify(song?.clip ?? null);
  const now = useRef(null);
  now.current = song?.id ?? null;

  useEffect(() => onMuted(setMutedNow), []);
  useEffect(() => {
    const seen = () => setShown(visibleNow());
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, []);

  useEffect(() => {
    if (!enabled || kind !== "loop" || muted || held || !shown) return undefined;
    let live = true;
    let part = null;
    let full = false;
    let again = 0;
    let waitTap = null;
    (async () => {
      // Never over another app's music or a call: the shrine stays quiet until next time.
      if (await otherAudioPlaying()) return;
      const clip = song.clip ?? { start: 0, length: 15 };
      if (clip.whole && song.catalogId && live) {
        const status = await musicStatus();
        if (status.subscriber && live) {
          // The whole song from its part, again at the part's end (MusicKit has no fades of its own).
          const once = async () => {
            if (!live) return;
            full = await playFull({ ...song, start: clip.start });
            if (live && full) {
              setPlaying(true);
              setRound({ start: clip.start, length: clip.length, at: Date.now() });
              again = setTimeout(once, clip.length * 1000);
            }
          };
          await once();
          if (full) return;
        }
      }
      const buffer = await loadPreview(song.preview).catch(() => null);
      if (!live || !buffer) return;
      const placed = cleanClip(clip.whole ? { length: clip.length } : clip, { duration: buffer.duration }) ?? { start: 0, length: 15 };
      const start = () => {
        if (!live || part) return;
        part = playPart(buffer, { start: placed.start, length: placed.length, loop: true, onLoop: (p) => live && setRound({ ...p, at: Date.now() }) });
        setPlaying(true);
      };
      // A phone that wants a touch first (Low Power Mode, an older WebKit): the first tap starts it.
      const ctx = audioContext();
      await ctx?.resume?.().catch?.(() => {});
      if (!ctx || ctx.state === "running") return start();
      waitTap = () => {
        ctx.resume?.().then?.(start, () => {});
        document.removeEventListener("pointerdown", waitTap, true);
      };
      document.addEventListener("pointerdown", waitTap, true);
    })();
    return () => {
      live = false;
      clearTimeout(again);
      if (waitTap) document.removeEventListener("pointerdown", waitTap, true);
      // Another shrine's song takes over: they cross. Anything else (muted, held, left): a soft end.
      part?.stop(now.current && now.current !== song?.id ? CROSS : undefined);
      if (full) pauseFull();
      setPlaying(false);
      setRound(null);
    };
  }, [enabled, kind, song?.id, song?.preview, song?.catalogId, clipKey, muted, held, shown]); // eslint-disable-line react-hooks/exhaustive-deps

  return { kind, playing, muted, held, setHeld, round };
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
