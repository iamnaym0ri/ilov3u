// A sealed film for a <video> (round 7): read whole, played from memory. Given the app's own address itself, an iPhone's player
// often waits for ever, without data and without an error (measured 29 Dec), while a fetch of that address answers at once.
// Every place that shows the same film shares one copy; it goes when the last one has gone.
// Round 13: the app's films are played by its own viewer, from their files. What's left here is the shrine's own backdrop, which
// lies in the page: the app makes that one small first (ViewerCalmFilm.swift: silent, 720 across, about 10 MB for its fifteen
// seconds) and never hands the page one over 24 MB in one go (MediaScheme.swift). A browser still reads what it shows, whole.
import { useEffect, useState } from "react";
import { nativeViewer } from "../world/chat/viewerNative.js";
import { calmOf } from "../world/chat/viewerRules.js";
import { fileBytes, isPageMediaUrl } from "./media.js";

/** The app makes it small and silent, once; the bytes of that. */
async function calmBytes(src) {
  const response = await fetch(calmOf(src));
  if (!response.ok) throw new Error(`media ${response.status}`);
  return { bytes: await response.arrayBuffer(), type: response.headers.get("content-type") };
}

const held = new Map(); // src -> { users, url, made }

function hold(src) {
  let one = held.get(src);
  if (!one) {
    one = { users: 0, url: null };
    one.made = (nativeViewer() ? calmBytes(src) : fileBytes(src)).then(({ bytes, type }) => (one.url = URL.createObjectURL(new Blob([bytes], { type: type?.startsWith("video/") ? type : "video/mp4" }))));
    held.set(src, one);
  }
  one.users += 1;
  return one;
}
function letGo(src, one) {
  one.users -= 1;
  if (one.users) return;
  if (held.get(src) === one) held.delete(src);
  one.made.then((url) => URL.revokeObjectURL(url), () => {});
}

/** What a <video> can play for `src`: null until it's here (and while `on` is false). If it can't be read, the address itself. */
export function useFilmBytes(src, on = true) {
  const sealed = Boolean(on && src && isPageMediaUrl(src));
  const [ready, setReady] = useState(null); // { src, url }
  useEffect(() => {
    if (!sealed) return undefined;
    let gone = false;
    const one = hold(src);
    one.made.then((url) => gone || setReady({ src, url }), () => gone || setReady({ src, url: src }));
    return () => {
      gone = true;
      letGo(src, one);
      setReady(null);
    };
  }, [src, sealed]);
  if (!on || !src) return null;
  return sealed ? (ready?.src === src ? ready.url : null) : src;
}
