// Ahead of time (request 470): while the app has nothing to do, what they're likely to open next is
// made ready from this phone: the other tabs' code, the chat's newest page, and the photo of each of
// the two shrines, opened and kept in memory, so it's there in the first frame. Small things only:
// nothing here fetches what isn't a tap away.
import { coreAvailable } from "./core.js";
import { prefetchChat } from "./chat.js";
import { shrineKey } from "./shrine.js";
import { mediaUrl } from "./media.js";
import { foldShrine } from "../../shared/shrine.js";

const idle = (fn, timeout = 2000) => (globalThis.requestIdleCallback ? requestIdleCallback(fn, { timeout }) : setTimeout(fn, 300));

// The opened photos, held so the page keeps them in memory while the shrine isn't on screen.
const held = new Map();
/** Opens `src` now and keeps it (the newest few). */
export function holdPhoto(src, most = 4) {
  if (!src || held.has(src) || typeof Image === "undefined") return;
  const img = new Image();
  img.src = src;
  held.set(src, img);
  for (const old of [...held.keys()].slice(0, -most)) held.delete(old);
}
// Signed out, or the space left: they go with the rest (lib/session.js).
globalThis.window?.addEventListener?.("ilov3u:locked", () => held.clear());

function holdShrines(queryClient) {
  const items = queryClient.getQueryData(shrineKey) ?? [];
  for (const whose of ["theirs", "mine"]) {
    const photo = foldShrine(items, { whose }).hero?.photo;
    if (photo) holdPhoto(mediaUrl(photo, "full"));
  }
}

/** Once the first screen is up, one thing at a time. `pages`: the tabs' own chunks. Returns a stop. */
export function prepareAhead(queryClient, pages = []) {
  let stopped = false;
  const jobs = [...(coreAvailable() ? [() => prefetchChat(queryClient), () => holdShrines(queryClient)] : []), ...pages];
  const next = () => {
    const job = jobs.shift();
    if (stopped || !job) return;
    Promise.resolve()
      .then(job)
      .catch(() => {})
      .then(() => idle(next));
  };
  const start = setTimeout(() => idle(next), 1200);
  return () => {
    stopped = true;
    clearTimeout(start);
  };
}
