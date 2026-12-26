// What this phone keeps about the couple's own emoji, for its owner alone: which are loved and the order they were put
// in (only the items' ids, no names and no pictures), and the one that's half made. Under the person's own name on this
// phone (lib/deviceUser.js), wiped with them.
import { useSyncExternalStore } from "react";
import { deviceUser, localStore, onDeviceUser } from "../../../lib/deviceUser.js";

const LOVED = "emoji-loved";
const ORDER = "emoji-order";
const HALF = "emoji-half";

const read = (key, fallback) => {
  try {
    return JSON.parse(localStore.getItem(key) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
};
const write = (key, value) => {
  try {
    if (value === null) localStore.removeItem(key);
    else localStore.setItem(key, JSON.stringify(value));
  } catch {
    // Full or refused: it holds until the app closes.
  }
};
const ids = (value) => (Array.isArray(value) ? value.filter((id) => typeof id === "string") : []);

let lists = null;
const ears = new Set();
const now = () => (lists ??= { loved: ids(read(LOVED, [])), order: ids(read(ORDER, [])) });
const change = (part) => {
  lists = { ...now(), ...part };
  ears.forEach((fn) => fn());
};
onDeviceUser(() => {
  lists = null;
  half = undefined;
  ears.forEach((fn) => fn());
});
const watch = (fn) => {
  ears.add(fn);
  return () => ears.delete(fn);
};

/** { loved: [ids], order: [ids] } */
export const useKept = () => useSyncExternalStore(watch, now);

export function love(id, on) {
  const loved = now().loved.filter((x) => x !== id);
  if (on) loved.unshift(id);
  write(LOVED, loved);
  change({ loved });
}
export function setOrder(order) {
  write(ORDER, order);
  change({ order });
}
export function setLoved(loved) {
  write(LOVED, loved);
  change({ loved });
}

/** In the order they were put in; the ones never moved come first, newest first (that's where a new one lands). */
export function inOrder(list, order) {
  const place = new Map(order.map((id, i) => [id, i]));
  const at = (emoji) => (place.has(emoji.id) ? place.get(emoji.id) : -1);
  return [...list].sort((a, b) => at(a) - at(b) || b.createdAt - a.createdAt || (a.id < b.id ? 1 : -1));
}

/** The emoji used in this person's own messages, last used first (`messages`: the chat's, oldest first). */
export function usedLately(messages, me, max = 14) {
  const out = [];
  for (let i = (messages?.length ?? 0) - 1; i >= 0 && out.length < max; i--) {
    const message = messages[i];
    if (message.sender !== me || !message.emoji) continue;
    for (const id of Object.values(message.emoji)) if (!out.includes(id)) out.push(id);
  }
  return out;
}

// ---------- the one that's half made ----------
// In memory whole (its photo too); on the phone its strokes, colours and name, so also a call that made iOS close the
// app leaves the drawing where it was. The photo itself is never written down: it's still in their photos.
let half;
const PLAIN = ["strokes", "ink", "width", "name", "edge"];
export const halfMade = () => (half === undefined ? (half = read(HALF, null)) : half);
export function keepHalf(part) {
  if (half?.shot && (part === null || (part.shot && part.shot.src !== half.shot.src))) URL.revokeObjectURL(half.shot.src);
  half = part === null ? null : { ...(halfMade() ?? {}), ...part };
}
/** Writes it down (as they pause, and as the app leaves). */
export function writeHalf() {
  if (!deviceUser()) return;
  const plain = half && Object.fromEntries(PLAIN.filter((key) => half[key] !== undefined).map((key) => [key, half[key]]));
  write(HALF, plain && (plain.strokes?.length || plain.name) ? plain : null);
}
