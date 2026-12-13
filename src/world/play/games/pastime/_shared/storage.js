// Where partner A left off, kept on this phone. Every read and write is guarded: private mode or a full
// disk just means the game starts fresh.
import { localStore } from "../../../../../lib/deviceUser.js";
const PREFIX = "ilov3u.pastime.";

export function load(key, fallback = null) {
  try {
    const raw = localStore.getItem(PREFIX + key);
    return raw == null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    if (value == null) localStore.removeItem(PREFIX + key);
    else localStore.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Nothing to do: the game still plays, it just won't remember.
  }
}
