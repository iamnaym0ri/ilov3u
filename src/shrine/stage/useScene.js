// How the scene answers the music, and the scheme it stands in. The song's level is read eight times a
// second and written once, on the stage, as --pulse (0 quiet, 1 full) beside --breath (a slow sine, 6 s):
// whatever wants to move with the song reads them and lets a .25 s opacity transition smooth the steps.
// Nothing runs while no song plays.
import { useEffect, useSyncExternalStore } from "react";
import * as audio from "../../lib/shrineAudio.js";

const STEP = 125;
const little = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.littleMotion === "off";

/** A calm heartbeat for a song that can't be listened to (a subscriber's whole song): 66 a minute. */
export const steady = (ms) => {
  const beat = (ms / 910) % 1;
  return 0.3 + 0.42 * Math.exp(-beat * 3.2) + 0.12 * Math.sin(ms / 2600);
};

/** Writes --pulse and --breath on the stage while `playing`; the first three seconds open slowly. */
export function useScenePulse(stage, playing) {
  useEffect(() => {
    const el = stage.current;
    if (!playing || !el || little()) return undefined;
    const began = performance.now();
    let last = -1;
    let tick = 0;
    const timer = setInterval(() => {
      // Nothing to see behind the open editor; its own live shrine goes on.
      if (document.hidden || (document.documentElement.classList.contains("edit-sheet-open") && !el.classList.contains("live-shrine"))) return;
      const ms = performance.now() - began;
      const level = audio.songLevel?.();
      const opening = Math.min(1, ms / 3000);
      const pulse = (Number.isFinite(level) ? level : steady(ms)) * opening + 0.5 * Math.sin(Math.PI * opening) * (1 - opening);
      const next = Math.round(Math.max(0, Math.min(1, pulse)) * 25) / 25;
      if (next !== last) el.style.setProperty("--pulse", (last = next));
      if (tick++ % 4 === 0) el.style.setProperty("--breath", Math.round((0.5 + 0.5 * Math.sin((ms / 6000) * Math.PI * 2)) * 20) / 20);
    }, STEP);
    return () => {
      clearInterval(timer);
      el.style.removeProperty("--pulse");
      el.style.removeProperty("--breath");
    };
  }, [stage, playing]);
}

const root = () => globalThis.document?.documentElement;
const watch = (changed) => {
  const seen = new MutationObserver(changed);
  seen.observe(root(), { attributes: true, attributeFilter: ["data-scheme"] });
  return () => seen.disconnect();
};
/** "dark" or "light": the scheme the page is in now. */
export const usePageScheme = () => useSyncExternalStore(watch, () => (root().dataset.scheme === "dark" ? "dark" : "light"), () => "light");
