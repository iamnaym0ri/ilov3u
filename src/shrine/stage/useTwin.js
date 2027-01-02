// The same thing drawn twice (the editor lays a copy of the shrine over the page, and takes it away again):
// the second one takes up every motion exactly where the first has it, so a cloud never jumps back.
import { useLayoutEffect } from "react";

/** `ref`'s node carries `data-twin={id}`; what it holds must be drawn the same in both. */
export function useTwin(ref, id) {
  useLayoutEffect(() => {
    const mine = ref.current;
    // (No editor, no copy. This runs each time a section comes back, and the question below makes the browser work out the whole page.)
    if (!mine || !globalThis.document?.querySelector(".live-shrine")) return;
    if (!id || !mine.getAnimations || mine.closest("[data-off]")) return;
    const first = [...document.querySelectorAll("[data-twin]")].find((node) => node !== mine && node.dataset.twin === id && !node.closest("[data-off]"));
    if (!first) return;
    // Both lists are in the order of the page, so the same motions stand at the same places.
    const from = first.getAnimations({ subtree: true });
    const to = mine.getAnimations({ subtree: true });
    if (from.length !== to.length) return;
    to.forEach((motion, i) => {
      const other = from[i];
      if (motion.animationName !== other.animationName) return;
      // The same start on the same clock: no drift, however long the first picture of the copy takes.
      if (other.startTime !== null) motion.startTime = other.startTime;
      else if (other.currentTime !== null) motion.currentTime = other.currentTime;
    });
  }, [ref, id]);
}
