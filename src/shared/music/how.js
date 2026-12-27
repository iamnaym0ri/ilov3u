// "how do you listen?": the question that comes up the first time someone presses play on a song, and again whenever
// they want to change it. `askHow()` from anywhere; the sheet itself (HowSheet.jsx) hangs in MusicProvider.
import { useSyncExternalStore } from "react";
import { askForMusic } from "../../lib/music.js";
import { noteAsked, noteMember, setListens } from "./listen.js";

let asking = null; // { answer(service) }
const listeners = new Set();
const watch = (listener) => (listeners.add(listener), () => listeners.delete(listener));
const say = (next) => {
  asking = next;
  listeners.forEach((listener) => listener());
};

/** Asks; resolves with "apple", "spotify", "youtube", or null when it's put away without an answer. */
export function askHow() {
  asking?.answer(null);
  return new Promise((answer) => say({ answer }));
}
export const useAsking = () => Boolean(useSyncExternalStore(watch, () => asking, () => null));

/** Their answer, or null. Apple Music: the phone asks right away whether ilov3u may, and then it's known what plays. */
export async function answerHow(service) {
  const was = asking;
  if (!was) return;
  noteAsked();
  if (service) setListens(service);
  say(null);
  if (service === "apple") noteMember(await askForMusic().catch(() => null));
  was.answer(service);
}
