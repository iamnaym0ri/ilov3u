// "It's done", said by the island at the top (shared/SaidIsland.jsx, round 6): kept in our memories, saved to your photos.
// One at a time; a new one takes the place of the last.
import { useSyncExternalStore } from "react";

let now = null;
let count = 0;
const listeners = new Set();
const tell = () => listeners.forEach((listener) => listener());

/**
 * `title`: what happened; `text`: of what; `thumbs`: up to three small pictures of it; `mark`: "heart" | "out" | "photos";
 * `to`: where a tap goes.
 */
export function said({ title, text = "", thumbs = [], mark = "heart", to = null }) {
  now = { id: ++count, title, text, thumbs: thumbs.filter(Boolean).slice(0, 3), mark, to };
  tell();
  globalThis.window?.dispatchEvent(new CustomEvent("ilov3u:said", { detail: now })); // (the app's full-screen viewer lies over the island and says it itself)
}
export function unsaid(id) {
  if (now?.id !== id) return;
  now = null;
  tell();
}
export const useSaid = () =>
  useSyncExternalStore(
    (listener) => (listeners.add(listener), () => listeners.delete(listener)),
    () => now,
    () => null,
  );

/** Where our memories are. */
export const SHELF = "/world/me?shelf=photo#memories";
/** The words for what's now on the shelf: `n` of a bundle of `of` pictures, just added or taken off. */
export function keptWords({ keep, n = 1, of = 1, now: there = n, what = "picture" }) {
  if (!keep) return { title: n > 1 ? `${n} taken out` : "taken out", text: "it’s still in your chat", mark: "out" };
  return { title: "kept in our memories", text: of === 1 ? "on both your phones" : there >= of ? `all ${of} ${what}s` : `${there} of ${of} ${what}s`, mark: "heart" };
}
