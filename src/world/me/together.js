// Something made of several painted pictures (play/games/_solo/paint.jsx) shows when the last of them is painted, not piece by piece:
// until then `ref` wears data-waits (settings.css keeps it unseen). The second time they're all there at once, and nothing waits.
import { useLayoutEffect } from "react";

const PATIENCE = 1600; // ms; a picture that couldn't be painted doesn't keep the others away
const unfinished = (node) => node.querySelector('span[aria-hidden="true"][style*="inline-block"]') !== null;

export function useTogether(ref) {
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node || !unfinished(node)) return undefined;
    node.toggleAttribute("data-waits", true);
    const show = () => {
      watcher.disconnect();
      clearTimeout(timer);
      node.removeAttribute("data-waits");
    };
    const watcher = new MutationObserver(() => unfinished(node) || show());
    watcher.observe(node, { childList: true, subtree: true });
    const timer = setTimeout(show, PATIENCE);
    return show;
  }, [ref]);
}
