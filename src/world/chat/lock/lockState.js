// The chat lock's state on this device. The choice lives on this phone only (phase 5b: the look moved
// into sealed items the partner can read, and whether someone locks their chat isn't the partner's
// to see). Whether the chat is open right now lives only in memory: closing the app forgets it.

import { localStore } from "../../../lib/deviceUser.js";
export const DEFAULT_LOCK = { on: false, after: 60, previews: false };
const LOCAL = "ilov3u:chat-lock";

export function readLocalLock() {
  try {
    const value = JSON.parse(localStore.getItem(LOCAL) ?? "null");
    return value && typeof value.on === "boolean" ? value : null;
  } catch {
    return null;
  }
}

export function rememberLockLocally(lock) {
  try {
    localStore.setItem(LOCAL, JSON.stringify({ ...DEFAULT_LOCK, ...lock }));
  } catch {
    // Private storage off: the lock lasts until the app closes.
  }
}

/** This person's lock settings on this phone (the look sheet passes the latest as `prefs.lock`). */
export function lockPrefs(prefs) {
  if (prefs?.lock && typeof prefs.lock.on === "boolean") return { ...DEFAULT_LOCK, ...prefs.lock };
  return readLocalLock() ?? DEFAULT_LOCK;
}

let unlocked = false;
let leftAt = null;

/** Whether the chat may show now, given how long partner A has been away. */
export const stillOpen = (after) => unlocked && (leftAt === null || Date.now() - leftAt <= after * 1000);
export function markUnlocked() {
  unlocked = true;
  leftAt = null;
}
/** Partner A left the chat or the app: the clock starts. */
export function markLeft() {
  if (unlocked && leftAt === null) leftAt = Date.now();
}
/** Partner A is back: still open if partner A wasn't away for longer than partner A chose. */
export function markBack(after) {
  if (leftAt !== null && Date.now() - leftAt > after * 1000) unlocked = false;
  leftAt = null;
  return unlocked;
}
export function relock() {
  unlocked = false;
  leftAt = null;
}

if (typeof window !== "undefined") window.addEventListener("ilov3u:locked", relock);
