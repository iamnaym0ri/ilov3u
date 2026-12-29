// Opening the mending sheet from a broken flame, on Us or in the chat (MendHost draws it, once, in the app's shell), and
// what was looked at on this phone: then the dot on the flame goes, and "mochi mended our streak" isn't said again.
import { localStore } from "../../lib/deviceUser.js";

export const MEND_EVENT = "ilov3u:mend";
export const openMend = (broken) => window.dispatchEvent(new CustomEvent(MEND_EVENT, { detail: broken }));

const LOOKED = "streak-looked";
export const LOOKED_EVENT = "ilov3u:streak-looked";
/** { broken: the days whose dot was seen, mended: the partner's mend that was said }. */
export function lookedAt() {
  try {
    return JSON.parse(localStore.getItem(LOOKED) ?? "null") ?? {};
  } catch {
    return {};
  }
}
export function nowLooked(change) {
  try {
    localStore.setItem(LOOKED, JSON.stringify({ ...lookedAt(), ...change }));
  } catch {
    // private mode: it's said again next time
  }
  window.dispatchEvent(new Event(LOOKED_EVENT));
}
