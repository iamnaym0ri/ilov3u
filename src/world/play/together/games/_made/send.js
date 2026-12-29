// Made for each other (phase 7b): sending what was made. The made thing is sealed on this phone as
// a `play` item (src/lib/gameSeal.js), then the match starts pointing to it; the partner hears only
// "something new ♡". Used by the made games' own screens and by the solo games' "give it" buttons
// (the bouquet maker, the dress-up, the fortune slip), which start the match without its screen.
import { api } from "../../../../../lib/api.js";
import { sealPart } from "../../../../../lib/gameSeal.js";
import { rememberPart } from "../../sealedParts.js";
import { duoSummaryKey, duoKey } from "../../useDuo.js";

// What was given a moment ago, so its page can show it being wrapped and carried to their door, once.
const given = new Map();
export const markGiven = (game) => given.set(game, Date.now());
export const givenJustNow = (game) => Date.now() - (given.get(game) ?? 0) < 8000;

/** Seals `body` as the game's `part`; resolves with its id (remembered, so it shows at once). */
export async function sealMade(game, part, body) {
  const id = await sealPart(game, part, body);
  rememberPart(id, { game, part, ...body });
  markGiven(game);
  return id;
}

/**
 * Starts a made game outside its screen: `{ match, existing }`. `existing`: one is already waiting to
 * be opened (one live match per game), and this one wasn't sent.
 */
export async function startMade(game, options, { queryClient } = {}) {
  const answer = await api(`/me/duo/games/${game}/start`, { method: "POST", body: { options } });
  queryClient?.invalidateQueries({ queryKey: duoSummaryKey, exact: true });
  queryClient?.invalidateQueries({ queryKey: duoKey(game) });
  return answer;
}

/** The words for a start that found one already waiting. */
export const alreadyWaiting = (name) => `${name || "they"} haven’t opened the last one yet ♡ it’s still waiting`;
