import { createHttpClient } from "@ably/pubsub-server";

// Live delivery through Ably (free tier). Only tiny events pass through Ably, never words or item
// ids; the chat itself is sealed items (lib/delivery.js). Without ABLY_API_KEY the phones fall back
// to polling.
// Ably's own packages since 2026-11 (its MAU pricing refuses the old `ably` one with error 40168):
// @ably/pubsub-server here, signing with the API key, and @ably/pubsub-device on the phones.
//
// One live connection per phone, on one channel per space, "space:<space id>" (phase 5a): it wakes
// chat, cards, widgets and the shrine. What's said there, always by the server, which knows who is
// saying it:
//   sync     something changed for the core (routes/delivery.js): the phones sync, nothing else in it
//   typing   { from: user id, stop? } (routes/space.js POST /space/typing)
//   space    { status, ... } pairing, closing, reopening (lib/invites.js, lib/spaceLife.js)
//   duo, here, live   play together (lib/duo.js, routes/space.js POST /space/live)
// and presence: each phone enters with its device id as the client id ("here now"; the token maps
// devices to people). A phone's token may only listen and be present there, for 15 minutes (a
// revoked device's token lapses that soon; QC F7): it can't publish.

export const spaceChannel = (spaceId) => `space:${spaceId}`;
export const TOKEN_TTL_MS = 15 * 60 * 1000;

let rest = null;
let injected = null;
/** Tests only: a stand-in for Ably's REST client ({ auth.createTokenRequest, auth.revokeTokens, channels.get().publish }). */
export function setRealtimeClient(fake) {
  injected = fake;
}
export const ablyConfigured = () => Boolean(injected || process.env.ABLY_API_KEY);
const client = () => injected ?? (rest ??= createHttpClient({ key: process.env.ABLY_API_KEY }));

/** Listen and be present on the space's own channel, nothing else. */
export const realtimeCapability = (spaceId) => ({ [spaceChannel(spaceId)]: ["subscribe", "presence"] });

/**
 * A short-lived token for one device (ACCOUNTS.md section 11), and the channel it opens. The client
 * id is the device id; `people` maps the space's live devices to their person, so presence still
 * says who is here.
 */
export async function realtimeToken(me, devices = []) {
  const clientId = me.deviceId ?? me.userId;
  const tokenRequest = await client().auth.createTokenRequest({ clientId, capability: realtimeCapability(me.spaceId), ttl: TOKEN_TTL_MS });
  return { channel: spaceChannel(me.spaceId), clientId, people: Object.fromEntries(devices.map((d) => [d.id, d.userId])), tokenRequest };
}

/** Says `name` on the space's channel. Never throws: a missed live event is caught up by the next fetch. */
export async function publish(spaceId, name, data) {
  if (!ablyConfigured() || !spaceId) return false;
  try {
    await client().channels.get(spaceChannel(spaceId)).publish(name, data);
    return true;
  } catch {
    return false;
  }
}

/**
 * Ends these devices' live connections now (#352 item 5: a suspension doesn't wait for a token's 15
 * minutes): Ably revokes every token it issued to their client ids (the device ids), and their
 * connections drop within seconds. The key must have Ably's "revocable tokens" turned on, before
 * the tokens were issued; without it, or on any error, they lapse as before and the phone, refused
 * at its next refresh, closes its own connection. Never throws. Resolves what Ably answered for each.
 */
export async function endLive(deviceIds) {
  if (!ablyConfigured() || !deviceIds.length) return { ended: 0, skipped: ablyConfigured() ? "no_devices" : "ably_not_configured" };
  try {
    const answer = await client().auth.revokeTokens(deviceIds.map((id) => ({ type: "clientId", value: id })));
    const results = answer?.results ?? [];
    return { ended: results.filter((r) => !r.error).length, failed: results.filter((r) => r.error).length };
  } catch (error) {
    return { ended: 0, error: String(error?.code ?? error?.message ?? "error").slice(0, 80) };
  }
}

/**
 * At most `per` calls in `ms` for one key (a person and what they're saying), in this server
 * instance's memory: enough to keep one phone's typing and drag signals to a trickle.
 */
export function rateLimiter({ per, ms }) {
  const seen = new Map();
  return (key, now = Date.now()) => {
    const recent = (seen.get(key) ?? []).filter((at) => now - at < ms);
    if (recent.length >= per) {
      seen.set(key, recent);
      return false;
    }
    recent.push(now);
    seen.set(key, recent);
    if (seen.size > 2000) for (const [old, times] of seen) if (!times.some((at) => now - at < ms)) seen.delete(old);
    return true;
  };
}
