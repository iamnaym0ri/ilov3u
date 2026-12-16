// What the phone keeps for its first frame (request 470): the server's last word about this person,
// the session (who the two are, their space), the account and the space's life, so a cold start
// draws the app at once, also without a connection. The one catch-up behind it (lib/comeBack.js)
// brings what changed.
//
// Kept under the person's own name on this phone (lib/deviceUser.js, wiped with them), in the app
// and in a space only, and only read for the session this phone still holds (lib/api.js tokens): a
// session that ended or is paused shows the sign-in as before. No token, no name and no word of
// theirs is in it: ids, times, settings. The moderation's notices aren't kept, they come fresh.
import { coreAvailable } from "./core.js";
import { restoreSession, sessionPaused, sessionTokens } from "./api.js";
import { storeOf } from "./deviceUser.js";

const NAMES = ["session", "account", "space-life"];
const keyOf = (name) => `last:${name}`;

function read(user, name) {
  try {
    return JSON.parse(storeOf(user).getItem(keyOf(name)) ?? "null");
  } catch {
    return null;
  }
}

/** Keeps the server's word `name` for `user`; the rest only once the session says they're in a space. */
export function keepAnswer(user, name, value) {
  if (!user || !coreAvailable()) return;
  try {
    const store = storeOf(user);
    if (name === "session" && !value?.space) return dropAnswers(user);
    if (!value) return store.removeItem(keyOf(name));
    const { notices: _notices, ...rest } = value; // eslint-disable-line no-unused-vars
    const text = JSON.stringify(rest);
    if (store.getItem(keyOf(name)) !== text) store.setItem(keyOf(name), text);
  } catch {
    // Storage refused: the next start asks the server, as before.
  }
}

/** Forgets them (the session ended, the space did). */
export function dropAnswers(user) {
  if (!user) return;
  try {
    for (const name of NAMES) storeOf(user).removeItem(keyOf(name));
  } catch {
    // Nothing was kept there either.
  }
}

/** The kept word `name` for the session this phone holds, or null. */
export async function keptAnswer(name) {
  if (!coreAvailable()) return null;
  await restoreSession();
  const user = sessionTokens()?.userId;
  if (!user || sessionPaused()) return null;
  const session = read(user, "session");
  if (!session?.space || session.me?.id !== user) return null;
  return name === "session" ? session : read(user, name);
}

/**
 * A query's read: the first one in this launch answers with what was kept, every later one asks
 * (`ask`) and keeps the answer.
 */
export function keptFirst(name, ask) {
  let first = true;
  return async (context) => {
    const kept = first ? await keptAnswer(name) : null;
    first = false;
    if (kept) return kept;
    const answer = await ask(context);
    keepAnswer(sessionTokens()?.userId, name, answer);
    return answer;
  };
}

// While the app is open in a space, the one catch-up and the live connection keep these answers (and
// the games' summary) current, so no screen asks for them on its own (lib/appLive.js useAppLive).
let keeping = 0;
/** Says the one catch-up is at work until the returned function is called. */
export function keepCurrent() {
  keeping += 1;
  return () => {
    keeping -= 1;
  };
}
export const keptCurrent = () => keeping > 0;
/** For a query the catch-up keeps current: never stale while it does, else after `ms`. */
export const staleAfter = (ms) => () => (keptCurrent() ? Infinity : ms);
