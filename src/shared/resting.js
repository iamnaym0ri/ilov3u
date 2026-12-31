// While `ref` is off the screen, everything in it stands still (rest.js says how).
import { useEffect } from "react";
import { rest, restBy } from "./rest.js";

let eye = null; // one for all of them: they come and go in the same moment
export function useResting(ref) {
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    eye ??= new IntersectionObserver(restBy, { rootMargin: "60px 0px" });
    eye.observe(node);
    return () => {
      eye.unobserve(node);
      rest(node, false);
    };
  }, [ref]);
}
