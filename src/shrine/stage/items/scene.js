// What the ledge and the gifts by the frame tell each other (they sit in two parts of the page): which
// thing is in someone's hand and which place it hovers over, and which little card is open.
// And what this phone remembers about a thing between its tap and its arrival.
import { useSyncExternalStore } from "react";
import { thingKey } from "./places.js";

/**
 * `placing`  null, or what is being placed: { kind, candle?, gift?, text?, moving: thing or null,
 *            spot: { where: "ledge" | "frame", n }, from: rect }
 * `card`     null, or the open card: { thing, rect }
 * `match`    the candle a match is at, by its key
 * `lift`     a thing that is about to come up with its note: { own, node, thing, write } (the ledge opens it: notes/)
 */
let state = { placing: null, card: null, match: null, lift: null };
const listeners = new Set();
const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const read = () => state;
export function setScene(change) {
  state = { ...state, ...(typeof change === "function" ? change(state) : change) };
  listeners.forEach((listener) => listener());
}
export const useScene = () => useSyncExternalStore(subscribe, read, read);
export const sceneNow = read;

// ---------- what this phone knows about a thing before the space does ----------

const known = new Map();
/** `about`: { slot?, arrive?: "land" | "match" | "catch" | "hang", moves? }. */
export const remember = (id, about) => known.set(id, { ...known.get(id), ...about });
/** By its id first; from then on by its own key, which outlives the temporary id. */
export function aboutThing(thing) {
  const key = thingKey(thing);
  if (known.has(thing.id) && !known.has(key)) known.set(key, known.get(thing.id));
  return known.get(key) ?? null;
}
export const forget = (thing, ...what) => {
  const about = aboutThing(thing);
  if (about) for (const name of what) delete about[name];
};
export const slotOf = (thing) => aboutThing(thing)?.slot ?? thing.slot;

// ---------- seen before (a candle the partner lit catches once, the first time it's seen) ----------

const SEEN = "ilov3u.shrine-seen";
export function readSeen() {
  try {
    return new Set(JSON.parse(localStorage.getItem(SEEN) ?? "[]"));
  } catch {
    return new Set();
  }
}
export function addSeen(keys) {
  if (!keys.length) return;
  try {
    localStorage.setItem(SEEN, JSON.stringify([...new Set([...readSeen(), ...keys])].slice(-60)));
  } catch {
    // private mode: it catches again next time
  }
}
