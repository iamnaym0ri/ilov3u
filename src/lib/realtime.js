// The space's live channel (server/lib/realtime.js, server/routes/space.js). GET /realtime/token
// answers with the channel's name ("space:<space id>") and a token that may only listen and be
// present there; whatever a phone says on it (typing, play signals) goes through the server.
import { API_ORIGIN, api } from "./api.js";

// The token comes with the catch-up that runs as the app opens or comes back (lib/comeBack.js,
// request 470), so connecting costs no request of its own. One that lies here longer than a minute
// is too old for Ably to take.
const GIVEN_FOR_MS = 60_000;
let given = null;
let coming = null;
/** The live token a catch-up brought (the same answer as GET /realtime/token). */
export function giveLiveToken(first) {
  given = first?.tokenRequest ? { first, at: Date.now() } : null;
}
/** A catch-up is on its way and may bring one. */
export function expectLiveToken(promise) {
  coming = promise;
  Promise.resolve(promise)
    .catch(() => {})
    .then(() => {
      if (coming === promise) coming = null;
    });
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
/** `patience`: how long to give a catch-up to begin (the app is just coming back). */
async function liveToken(patience = 0) {
  if (!coming && patience) await pause(patience);
  if (coming) await Promise.race([coming, pause(4000)]);
  const taken = given && Date.now() - given.at < GIVEN_FOR_MS ? given.first : null;
  given = null;
  return taken ?? api("/realtime/token");
}

/**
 * What the channel says again as a phone joins it: the last 2 minutes (Ably's own limit without
 * history). With the numbers in each event (the server's lib/send.js liveOf) that closes the moment
 * between a catch-up and the connection, without a second catch-up.
 */
const CHANNEL = { params: { rewind: "2m" } };

/**
 * Opens an Ably connection to this person's space: { client, channel, people }. The first token
 * comes with the channel's name, so opening costs one request; Ably asks again before the hour is
 * up. Each device is its own client id; `people` maps the space's devices to their person.
 */
export async function openSpaceChannel() {
  const first = await liveToken();
  // The flow server's stand-in for Ably (#281 A5), in development builds only (a production build
  // drops this branch and the module with it).
  if (import.meta.env.DEV && first.tokenRequest?.test === "ilov3u-test-live") {
    const { openTestChannel } = await import("./testLive.js");
    return openTestChannel(first, { origin: API_ORIGIN });
  }
  const { createClient } = await import("@ably/pubsub-device");
  let pending = first.tokenRequest;
  const client = createClient({
    authCallback: (_params, done) => {
      if (pending) {
        const token = pending;
        pending = null;
        done(null, token);
        return;
      }
      liveToken(250).then(({ tokenRequest }) => done(null, tokenRequest), (error) => done(error?.message ?? "auth", null));
    },
    echoMessages: false,
  });
  return { client, channel: client.channels.get(first.channel, CHANNEL), people: first.people ?? {} };
}
