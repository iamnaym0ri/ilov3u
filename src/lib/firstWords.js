// What someone wants to say first, written while they wait for their person (world/onboarding/Meanwhile.jsx). It stays
// on this phone, like anything half written, and stands in the chat's field once they're both there: they send it
// themselves. Gone with the first message sent.
import { localStore } from "./deviceUser.js";

const KEY = "first-words";
export const FIRST_WORDS_MAX = 500;

export function firstWords() {
  try {
    return localStore.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}
export function keepFirstWords(words) {
  const clean = String(words ?? "").trim().slice(0, FIRST_WORDS_MAX);
  try {
    if (clean) localStore.setItem(KEY, clean);
    else localStore.removeItem(KEY);
  } catch {
    /* nowhere to keep them */
  }
  return clean;
}
