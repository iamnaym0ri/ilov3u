// The space's live channel (server/lib/realtime.js, server/routes/space.js). GET /realtime/token
// answers with the channel's name ("space:<space id>") and a token that may only listen and be
// present there; whatever a phone says on it (typing, play signals) goes through the server.
import { api } from "./api.js";

/**
 * Opens an Ably connection to this person's space: { client, channel, people }. The first token
 * comes with the channel's name, so opening costs one request; Ably asks again before the hour is
 * up. Each device is its own client id; `people` maps the space's devices to their person.
 */
export async function openSpaceChannel() {
  const first = await api("/realtime/token");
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
      api("/realtime/token").then(({ tokenRequest }) => done(null, tokenRequest), (error) => done(error?.message ?? "auth", null));
    },
    echoMessages: false,
  });
  return { client, channel: client.channels.get(first.channel), people: first.people ?? {} };
}
