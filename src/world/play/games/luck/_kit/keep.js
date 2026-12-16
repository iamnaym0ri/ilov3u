// A round in progress on the luck shelf, kept on this phone (request 481 A).
import { localStore } from "../../../../../lib/deviceUser.js";

const keyFor = (game) => `ilov3u:luck-round:${game}`;

/** The kept round, if `fits` says it still can be played. */
export function keptRound(game, fits) {
  try {
    const kept = JSON.parse(localStore.getItem(keyFor(game)) ?? "null");
    return kept && fits(kept) ? kept : null;
  } catch {
    return null;
  }
}

export function keepRound(game, round) {
  try {
    if (round) localStore.setItem(keyFor(game), JSON.stringify(round));
    else localStore.removeItem(keyFor(game));
  } catch {
    // No room or no storage: the next visit starts afresh.
  }
}
