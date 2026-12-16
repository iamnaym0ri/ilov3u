// What this phone keeps of the games (request 481 A): moves and reports still to send, boards, and
// rounds in progress. Signing out drops them; leaving the space and deleting the account wipe
// everything this person had here anyway (lib/deviceUser.js wipeDeviceUser). The artsy shelf's
// finished pictures, looks and bouquets are keepsakes, not games: they wait for the same person.
import { storeOf } from "./deviceUser.js";

const PREFIXES = ["ilov3u-games-", "ilov3u-duo", "ilov3u.pastime.", "ilov3u:brain:", "ilov3u:dex:", "ilov3u:luck"];
/** Choices, not games: how-tos already read, sounds, the rhythm game's timing for this phone. */
const CHOICES = /seen-help|howto|muted|:sound$|:calm$|:offset$/;

export function forgetGames(user) {
  if (!user) return;
  try {
    const store = storeOf(user);
    for (const key of store.keys()) if (PREFIXES.some((prefix) => key.startsWith(prefix)) && !CHOICES.test(key)) store.removeItem(key);
  } catch {
    // Storage refused: nothing was kept there either.
  }
}
