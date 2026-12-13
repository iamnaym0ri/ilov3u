// Games and wins on the stats screen (phase 7): counted on this phone from every finished match's
// outcome (/me/duo/results: the game, when, the winning seat or "won together", never a board).
// "This week" is the same Monday-to-today as the rest of the screen (ilov3u-core stats.rs's weekStart).
import { otherSeat } from "../../../../shared/people.js";
import { localDay } from "../../../../shared/time.js";

const empty = () => ({ played: 0, mine: 0, theirs: 0, draws: 0, together: 0 });

/** Not finished, so not counted (as for plays and stickers, server/lib/games.js finishMatch). */
const UNFINISHED = new Set(["abandoned", "expired", "unplayed"]);

function add(totals, result, me) {
  totals.played += 1;
  if (result.kind === "versus") {
    if (result.winner === "draw") totals.draws += 1;
    else if (result.winner === me) totals.mine += 1;
    else if (result.winner === otherSeat(me)) totals.theirs += 1;
  } else if (result.won === true) {
    totals.together += 1;
  }
}

/** { thisWeek, allTime } of { played, mine, theirs, draws, together } for the person in seat `me`. */
export function gameTotals(results, me, { weekStart = null, zone } = {}) {
  const thisWeek = empty();
  const allTime = empty();
  for (const result of results ?? []) {
    if (!result || UNFINISHED.has(result.ended)) continue;
    add(allTime, result, me);
    if (weekStart && result.at && localDay(new Date(result.at), zone) >= weekStart) add(thisWeek, result, me);
  }
  return { thisWeek, allTime };
}
