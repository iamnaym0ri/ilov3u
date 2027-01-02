// Whether "what's new" was opened since the last news: a small dot on settings' row until then. This phone's own, per person.
import { useSyncExternalStore } from "react";
import { localStore } from "../../../lib/deviceUser.js";

/** Which news acts.jsx tells: a new word here with every new round of them. */
const NEWS_ROUND = "2027-01-02, pictures";
const KEY = "ilov3u:news-seen";
const listeners = new Set();
const read = () => {
  try {
    return localStore.getItem(KEY);
  } catch {
    return null;
  }
};
export function markNewsSeen() {
  try {
    if (read() !== NEWS_ROUND) localStore.setItem(KEY, NEWS_ROUND);
  } catch {
    // (a full or closed store: the dot stays, nothing else)
  }
  listeners.forEach((tell) => tell());
}
/** True until this round of news was opened once. */
export const useUnseenNews = () =>
  useSyncExternalStore(
    (tell) => (listeners.add(tell), () => listeners.delete(tell)),
    () => read() !== NEWS_ROUND,
    () => false,
  );
