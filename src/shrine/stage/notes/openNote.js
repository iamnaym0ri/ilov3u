// A note with a thing (round 3): whatever somebody left can carry a few words. The thing rises from its place to the
// middle of the screen, a folded paper comes out from behind it and opens under it; closing runs the same film
// backwards. One at a time, for the whole shrine: `openNote` from anywhere, NoteHost.jsx draws it.
import { useSyncExternalStore } from "react";

let state = null;
let count = 0;
const listeners = new Set();
const set = (next) => {
  state = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const read = () => state;

/**
 *   node    the element on the page that is the thing (hidden while it's up, back when it lands)
 *   art     draws it in a box of 96 to 120 (the shelf's things), or of `ratio`: an element, or `(note) => element` for
 *           one that shows when there are words with it (gifts.jsx `Item`'s `note`)
 *   before  the same for how it looks in its place, if that's another way (hung by the frame)
 *   ratio   height by width, for anything else (without it: the node's own)
 *   title   the small line over the words        words   what is written
 *   by      the small line under them            said    a line under the paper ("a heart went back to mochi")
 *   heart   the thing has just been thanked: its heart drops in when it lands
 *   acts    [{ label, run, how }] under the paper. `how`: "land" (it goes back to its place first, then `run()`),
 *           "hand" (the paper folds, and `run(box)` takes the thing from where it is), "gone" (it floats off, `run()`),
 *           "write" (the paper can be written on)
 *   write   { now, placeholder, label, without, save(words), hand(words, box), left } : how it's written.
 *           `now`: it opens to be written at once. With `hand` it's taken from there; else it goes back to its place.
 *   onOpen(), onGone(seen)  `seen`: it lay open, however short
 */
export function openNote(options) {
  if (state) return false;
  set({ id: ++count, ...options });
  return true;
}
export const dropNote = (id) => state?.id === id && set(null);
export const useNote = () => useSyncExternalStore(subscribe, read, read);
export const noteUp = () => state !== null;

// ---------- read before (on this phone): what's new shakes harder ----------

const READ = "ilov3u.shrine-read";
const markOf = (key, words) => {
  let n = 5381;
  for (const letter of String(words)) n = (n * 33 + letter.codePointAt(0)) % 4294967291;
  return `${key}:${n.toString(36)}`;
};
let known = null;
const kept = () => {
  if (known) return known;
  try {
    known = new Set(JSON.parse(localStorage.getItem(READ) ?? "[]"));
  } catch {
    known = new Set();
  }
  return known;
};
export const hasRead = (key, words) => kept().has(markOf(key, words));
export function setRead(key, words) {
  kept().add(markOf(key, words));
  try {
    localStorage.setItem(READ, JSON.stringify([...kept()].slice(-200)));
  } catch {
    // private mode: it's new again next time
  }
}

// ---------- begun and not finished: it's still there the next time ----------

const drafts = new Map();
export const draftOf = (key) => (key ? (drafts.get(key) ?? "") : "");
export const keepDraft = (key, words) => key && (words ? drafts.set(key, words) : drafts.delete(key));
