// How the scene answers the music, and the scheme it stands in. The song's level is read four times a
// second and written as --pulse (0 quiet, 1 full) on the few things that move with it (MOVERS), which let a .4 s
// transition smooth the steps. Never on the stage itself: a frame's thousands of little shapes would all be gone
// through again for it (round 10). And only when it has changed enough to be seen, never while the scene is scrolled away.
// Nothing runs while no song plays.
import { useEffect, useSyncExternalStore } from "react";
import * as audio from "../../lib/shrineAudio.js";

const STEP = 250;
const SEEN = 0.07; // a smaller step nobody sees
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
    // (Kept from the scrolling itself: asked for here, the browser would lay out the whole page for it, four times a second.)
    let away = null;
    const scrolled = () => (away = scrollY > innerHeight * 1.2);
    addEventListener("scroll", scrolled, { passive: true });
    const timer = setInterval(() => {
      // Nothing to see behind the open editor; its own live shrine goes on.
      if (document.hidden || (document.documentElement.classList.contains("edit-sheet-open") && !el.classList.contains("live-shrine"))) return;
      const ms = performance.now() - began;
      const level = audio.songLevel?.();
      const opening = Math.min(1, ms / 3000);
      const pulse = (Number.isFinite(level) ? level : steady(ms)) * opening + 0.5 * Math.sin(Math.PI * opening) * (1 - opening);
      if (away ?? scrolled()) return;
      const next = Math.round(Math.max(0, Math.min(1, pulse)) * 25) / 25;
      const same = Math.abs(next - last) < SEEN;
      if (tick++ % 4 === 0) {
        // (a candle was lit, a frame has come)
        const now = [...el.querySelectorAll(MOVERS)];
        const fresh = now.filter((one) => !movers.includes(one));
        movers = now;
        if (same) for (const one of fresh) one.style.setProperty("--pulse", last);
      }
      if (same) return;
      last = next;
      for (const one of movers) one.style.setProperty("--pulse", next);
    }, STEP);
    return () => {
      clearInterval(timer);
      removeEventListener("scroll", scrolled);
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
