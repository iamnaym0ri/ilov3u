// One request for opening the app, coming back to it and a connection that was away too long
// (request 470): the core's catch-up (POST /mls/sync), whose answer also carries what the page used
// to ask on its own each time: the session, the account, the space's life, the games and the live
// connection's token (the server's lib/comingBack.js). Each goes into the query its screens read,
// and what's the same stays the same object, so nothing is drawn again.
import { useSyncExternalStore } from "react";
import { api, sessionTokens } from "./api.js";
import { accountKey, connectCore, coreStarted, spaceLifeKey } from "./account.js";
import { coreAvailable, defaultCore } from "./core.js";
import { keepAnswer } from "./firstFrame.js";
import { toPage } from "./media.js";
import { expectLiveToken, giveLiveToken } from "./realtime.js";
import { sessionKey, sessionOnly } from "./session.js";

/** The games' summary (GET /me/duo; src/world/play/together/useDuo.js). */
export const duoSummaryKey = ["me", "duo"];

/**
 * How long ago a catch-up may have started for a new connection to need none: Ably says again what
 * was said on the channel in the last 2 minutes as a phone joins it (lib/realtime.js `rewind`), and
 * each event names the one before it, so nothing between the two is missed.
 */
export const REWIND_COVERS_MS = 100_000;

let caughtUpFrom = 0;
/** Whether a catch-up that went well started within `ms`. */
export const caughtUpWithin = (ms, now = Date.now()) => now - caughtUpFrom < ms;

function take(queryClient, app) {
  if (!app) return;
  const user = sessionTokens()?.userId;
  const { session, account, space, duo, live } = toPage(app);
  // Another person's answer (a sign-in changed meanwhile) is nobody's.
  if (session?.me?.id && session.me.id !== user) return;
  if (live) giveLiveToken(live);
  if (session?.me) queryClient.setQueryData(sessionKey, sessionOnly(session));
  if (account) {
    queryClient.setQueryData(accountKey, account);
    keepAnswer(user, "account", account);
  }
  if (space) {
    queryClient.setQueryData(spaceLifeKey, space);
    keepAnswer(user, "space-life", space);
  }
  if (duo) {
    const before = queryClient.getQueryData(duoSummaryKey);
    // A match ended meanwhile: the finished ones are counted again.
    if (queryClient.setQueryData(duoSummaryKey, duo) !== before) queryClient.invalidateQueries({ queryKey: ["me", "duo-results"] });
  }
}

async function run(queryClient) {
  await coreStarted();
  if (!(await connectCore())) return false;
  const from = Date.now();
  let status;
  try {
    status = await defaultCore().sync({ app: true });
  } catch {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return false;
    // The core's request was refused or didn't get through: the page's own asks, which refreshes
    // the token or says the session ended (lib/api.js). Then once more.
    const session = await api("/session").catch(() => null);
    if (!session?.me) return false;
    queryClient.setQueryData(sessionKey, sessionOnly(session));
    status = await defaultCore().sync({ app: true }).catch(() => null);
    if (!status) return false;
  }
  caughtUpFrom = from;
  take(queryClient, status?.app);
  return true;
}

let running = null;
const watching = new Set();
const say = () => watching.forEach((fn) => fn());
const watch = (fn) => {
  watching.add(fn);
  return () => watching.delete(fn);
};
/** Whether a catch-up is under way (a link to something that may be in it waits for it). */
export const useComingBack = () => useSyncExternalStore(watch, () => Boolean(running), () => false);

/** Catches up once; whoever asks meanwhile shares it. Resolves whether it got through. Never throws. */
export function comeBack(queryClient) {
  if (!coreAvailable()) return Promise.resolve(false);
  if (running) return running;
  running = run(queryClient)
    .catch(() => false)
    .finally(() => {
      running = null;
      say();
    });
  expectLiveToken(running);
  say();
  return running;
}
