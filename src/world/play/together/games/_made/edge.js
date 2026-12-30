// A table that runs to the screen's sides and foot, although the game on it sits in the frame: `--mk-edge` on the node is where its far
// edge lies from the top of the sheet, and the node's ::before is pinned to the screen from there down (gift.css, `.mk-edge`).
import { useLayoutEffect } from "react";

export function useEdge(ref, again) {
  useLayoutEffect(() => {
    const node = ref.current;
    const sheet = node?.closest(".game-sheet");
    if (!sheet) return undefined;
    // (By offsets, not by where it is right now: the sheet may still be on its way in.)
    const measure = () => {
      let y = 0;
      for (let each = node; each && each !== sheet; each = each.offsetParent) y += each.offsetTop;
      node.style.setProperty("--mk-edge", `${y}px`);
    };
    measure();
    const watch = new ResizeObserver(measure);
    for (let each = node; each && each !== sheet; each = each.parentElement) watch.observe(each);
    return () => watch.disconnect();
  }, [ref, again]);
}
