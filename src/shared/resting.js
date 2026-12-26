// What nobody can see doesn't move: while `ref` is off the screen it wears data-resting, and everything in it
// stands still where it was (motion.css). It goes on from there as it comes back.
import { useEffect } from "react";

export function useResting(ref) {
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    const watcher = new IntersectionObserver((reports) => node.toggleAttribute("data-resting", !reports.at(-1).isIntersecting), { rootMargin: "60px 0px" });
    watcher.observe(node);
    return () => watcher.disconnect();
  }, [ref]);
}
