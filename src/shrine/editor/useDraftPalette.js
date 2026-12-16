// The photo's colours inside the editor (shrine v3): kept ones at once, a photo chosen a moment ago worked out
// on the phone (in memory: it has no name to be kept under yet), and the old ones until then.
import { useEffect, useRef, useState } from "react";
import { blendPalettes, readPalette, toneOf, usePhotoPalette } from "../../lib/palette.js";

const read = new Map();
/** A picture from this phone's library (an object URL): its palette, or the last one while it's worked out. */
function useLocalPalette(src) {
  const [, again] = useState(0);
  const last = useRef(null);
  useEffect(() => {
    if (!src || read.has(src)) return undefined;
    let live = true;
    readPalette(src).then((palette) => {
      read.set(src, palette);
      if (live) again((n) => n + 1);
    });
    return () => {
      live = false;
    };
  }, [src]);
  if (!src) return null;
  if (read.has(src)) last.current = read.get(src);
  return last.current;
}

/** The page's palette for the draft's photo and backdrop (Decorate.jsx `useView`), as the page works it out, and how light their own backdrop is (`tone`, null for ours). */
export function useDraftPalette({ hero, look }) {
  const own = look.backdrop;
  const photo = usePhotoPalette(hero.stored, null);
  const backdrop = usePhotoPalette(null, own?.stored ?? null);
  const newPhoto = useLocalPalette(hero.src && !hero.stored ? hero.src : null);
  const newBackdrop = useLocalPalette(own?.kind === "photo" && !own.stored ? own.src : null);
  const tone = own?.kind !== "photo" ? null : own.stored ? toneOf(own.stored.key) : (newBackdrop?.tone ?? null);
  return { palette: blendPalettes(newPhoto ?? photo, newBackdrop ?? backdrop), tone };
}
