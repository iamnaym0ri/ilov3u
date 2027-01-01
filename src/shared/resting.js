// While `ref` is off the screen, everything in it stands still (rest.js says how). It moves again well before it's seen: a fast flick
// goes eighty points in one picture of the screen, and the browser says so a picture or two later.
import { useEffect } from "react";
import { rest, restBy } from "./rest.js";

let eye = null; // one for all of them: they come and go in the same moment
export function useResting(ref) {
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return undefined;
    eye ??= new IntersectionObserver(restBy, { rootMargin: "240px 0px" });
    eye.observe(node);
    return () => {
      eye.unobserve(node);
      // (Only its section is left: what rests rests on, and the eye says so when they're back. Woken here, all of it would be told to
      // go, to stop and to go again with each visit.)
      if (!node.isConnected) rest(node, false);
    };
  }, [ref]);
}
