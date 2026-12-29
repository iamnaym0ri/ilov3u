// The games opened last on this phone, newest first (never sent anywhere): the row at the top of play.
import { localStore } from "../../lib/deviceUser.js";

const KEY = "ilov3u:play:lately";
const KEEP = 10;

export function lately() {
  try {
    const kept = JSON.parse(localStore.getItem(KEY) ?? "[]");
    return Array.isArray(kept) ? kept.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function playedNow(id) {
  try {
    localStore.setItem(KEY, JSON.stringify([id, ...lately().filter((other) => other !== id)].slice(0, KEEP)));
  } catch {
    // Not remembered: the row just stays as it is.
  }
}
