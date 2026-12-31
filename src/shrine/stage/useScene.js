// How the scene answers the music, and the scheme it stands in. The song's level is read eight times a
// second and written as --pulse (0 quiet, 1 full) on the few things that move with it (MOVERS), which let a .25 s
// transition smooth the steps. Never on the stage itself: a frame's thousands of little shapes would all be gone
// through again for it (round 10).
// Nothing runs while no song plays.
import { useEffect, useSyncExternalStore } from "react";
import * as audio from "../../lib/shrineAudio.js";

const STEP = 125;
const MOVERS = ".scene__glow, .fr-halo, .fp[data-beat] > svg, .fp[data-beat] > .fp-glow, .it-fire__lean, .ledge-halo";
const little = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.littleMotion === "off";

/** A calm heartbeat for a song that can't be listened to (a subscriber's whole song): 66 a minute. */
export const steady = (ms) => {
  const beat = (ms / 910) % 1;
  return 0.3 + 0.42 * Math.exp(-beat * 3.2) + 0.12 * Math.sin(ms / 2600);
};

/** Writes --pulse on what moves in the stage while `playing`; the first three seconds open slowly. */
export function useScenePulse(stage, playing) {
  useEffect(() => {
    const el = stage.current;
    if (!playing || !el || little()) return undefined;
    const began = performance.now();
    let last = -1;
    let tick = 0;
    let movers = [];
    const timer = setInterval(() => {
      // Nothing to see behind the open editor; its own live shrine goes on.
      if (document.hidden || (document.documentElement.classList.contains("edit-sheet-open") && !el.classList.contains("live-shrine"))) return;
      const ms = performance.now() - began;
      const level = audio.songLevel?.();
      const opening = Math.min(1, ms / 3000);
      const pulse = (Number.isFinite(level) ? level : steady(ms)) * opening + 0.5 * Math.sin(Math.PI * opening) * (1 - opening);
      const next = Math.round(Math.max(0, Math.min(1, pulse)) * 25) / 25;
      const looked = tick++ % 8 === 0; // (a candle was lit, a frame has come)
      if (looked) movers = [...el.querySelectorAll(MOVERS)];
      if (next === last && !looked) return;
      last = next;
      for (const one of movers) one.style.setProperty("--pulse", next);
    }, STEP);
    return () => {
      clearInterval(timer);
      for (const one of el.querySelectorAll(MOVERS)) one.style.removeProperty("--pulse");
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
