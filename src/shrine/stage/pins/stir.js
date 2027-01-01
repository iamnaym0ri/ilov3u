// At rest the board is quiet, not dead: now and then one thing on it stirs, a polaroid on its pin, a rosette, an
// envelope that can't wait. One at a time, with long rests, and only what's in sight (round 2; round 3: a pin may
// bring its own).
import { useEffect, useRef } from "react";
import { play, still, turns } from "../items/motion.js";
import { performing } from "../taps/perform.js";

const own = new WeakMap();
/** What `ref`'s pin does when it's its turn. Its node carries `data-lively="own"`. */
export function useStir(ref, stir) {
  const latest = useRef(stir);
  latest.current = stir;
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    own.set(node, () => latest.current?.());
    return () => void own.delete(node);
  }, [ref]);
}

const STIRS = {
  hang: (node) => play(node, turns([0, 1.5, -1.1, 0.6, 0]), { duration: 2600 }),
  wave: (node) => play(node, turns([0, -4, 3, -1.6, 0]), { duration: 1500 }),
  own: (node) => own.get(node)?.(),
};

/** `key`: changes when other pins are on the board. */
export function useStirring(root, on, key) {
  useEffect(() => {
    if (!on || !root.current || typeof IntersectionObserver === "undefined") return undefined;
    const near = new Set();
    const watcher = new IntersectionObserver((entries) => entries.forEach((e) => (e.isIntersecting ? near.add(e.target) : near.delete(e.target))), { threshold: 0.35 });
    root.current.querySelectorAll("[data-lively]").forEach((node) => watcher.observe(node));
    let timer = 0;
    let last = null;
    const next = () => {
      const all = [...near].filter((node) => (node !== last || near.size === 1) && !performing(node));
      // (No root: the section has just been left, and this is about to be stopped.)
      if (root.current && all.length && !still() && document.visibilityState !== "hidden") {
        last = all[Math.floor(Math.random() * all.length)];
        STIRS[last.dataset.lively]?.(last);
      }
      timer = setTimeout(next, 5200 + Math.random() * 4200);
    };
    timer = setTimeout(next, 2600);
    return () => {
      clearTimeout(timer);
      watcher.disconnect();
    };
  }, [root, on, key]);
}
