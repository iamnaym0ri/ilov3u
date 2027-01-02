// How much the question game is played, for everyone together (round 15): after a sitting the phone says how many cards of which deck were
// answered, and how far these two are through it, in tenths. The server adds it to the week's totals and forgets who said it (server/lib/
// games.js countCards). Never which questions, never an answer. Pure. scripts/test-ask-counts.mjs.
import { countsOf } from "./ask.js";
import { setOf } from "./askItems.js";

/** `{ decks: { ml: { n, far } } }` for the questions answered in a sitting, or null. */
export function playedBody(keys, book) {
  const decks = {};
  for (const key of new Set(keys)) {
    const deck = setOf(key), all = countsOf(book).sets[deck];
    if (!all) continue;
    decks[deck] ??= { n: 0, far: all.all ? Math.min(10, Math.floor((10 * (all.all - all.left)) / all.all)) : 0 };
    if (decks[deck].n < 60) decks[deck].n += 1;
  }
  return Object.keys(decks).length ? { decks } : null;
}
