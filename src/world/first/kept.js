// What this phone remembers of "moving in" and the tour, for the person signed in on it. Small, and only here; that it was put away
// or finished for good is also told to their other phones (shared/checkin.js, two of the quiet `hints`).
import { useSyncExternalStore } from "react";
import { localStore, onDeviceUser, storeOf } from "../../lib/deviceUser.js";

const KEY = "firsts";
const listeners = new Set();
let now; // (undefined: not read yet)
const read = () => {
  try {
    const found = JSON.parse(localStore.getItem(KEY) ?? "null");
    return found && typeof found === "object" ? found : {};
  } catch {
    return {};
  }
};
export const keptNow = () => (now ??= read());
const tell = () => listeners.forEach((fn) => fn());
onDeviceUser(() => ((now = undefined), tell()));

/** Whether the button was there the last time `user` had the app open, also before the session has said who that is. */
export function carriedLast(user) {
  try {
    const { shown, more } = JSON.parse(storeOf(user).getItem(KEY) ?? "null") ?? {};
    return Boolean(shown || (more && !more.over));
  } catch {
    return false;
  }
}

/** Changes some of it: { list: what steps.js `look` answers, asked, kissed, tour }. */
export function keep(part) {
  now = { ...keptNow(), ...part };
  try {
    localStore.setItem(KEY, JSON.stringify(now));
  } catch {
    // (No room: it's remembered until the app is closed.)
  }
  tell();
}
export const useKept = () =>
  useSyncExternalStore(
    (fn) => (listeners.add(fn), () => listeners.delete(fn)),
    keptNow,
    keptNow,
  );
