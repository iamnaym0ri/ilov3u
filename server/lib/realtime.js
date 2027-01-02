import { randomUUID } from "node:crypto";
import { createHttpClient } from "@ably/pubsub-server";

// Live delivery through Ably (free tier). Ably never gets words: what passes through it is numbers
// and the same sealed bytes the server relays, which neither can open (SEALED_LIVE). The
// chat itself is sealed items (lib/delivery.js). Without ABLY_API_KEY the phones fall back to polling.
// Ably's own packages since 2026-11 (its MAU pricing refuses the old `ably` one with error 40168):
// @ably/pubsub-server here, signing with the API key, and @ably/pubsub-device on the phones.
//
// One live connection per phone, on one channel per space, "space:<space id>" (phase 5a): it wakes
// chat, cards, widgets and the shrine. What's said there, always by the server, which knows who is
// saying it:
//   sync     something changed for the core (routes/delivery.js). A send or a delete says its numbers
//            (lib/send.js liveOf), and with SEALED_LIVE its sealed message too, so the other phone
//            needs no request; anything else is empty and the phones catch up once. Builds up to 16
//            read nothing in it and sync, as before.
//   typing   { from: user id, stop? } (routes/space.js POST /space/typing)
//   presence { from: user id, state, at, now } the app opened, left or closed (routes/space.js POST
//            /space/presence; lib/presence.js keeps the last word in memory for an hour at most)
//   thumb    { from: user id, down, now }, and thumbs { at, now }: the thumb kiss (routes/space.js POST
//            /space/thumb; lib/thumbs.js keeps it in memory for seconds)
//   pet      { from: user id, what, mark?, x?, y?, act?, now }: one pet on two phones (routes/space.js POST /space/pet; nothing
//            of it is kept anywhere, and the mark of a section is scrambled)
//   space    { status, ... } pairing, closing, reopening (lib/invites.js, lib/spaceLife.js)
//   duo, here, live   play together (lib/duo.js, routes/space.js POST /space/live)
// and presence: each phone enters with its device id as the client id ("here now"; the token maps
// devices to people). A phone's token may only listen and be present there, for 15 minutes (a
// revoked device's token lapses that soon; QC F7): it can't publish.

/**
 * Whether the live event carries the sealed message itself (the owner's yes, request 474; the privacy
 * policy says so, section 9). Nothing here asks Ably to keep it past its own two minutes. Off
 * (ILOV3U_SEALED_LIVE=0, no release needed), the event carries numbers only and the phone makes one
 * small request.
 */
export const SEALED_LIVE = process.env.ILOV3U_SEALED_LIVE !== "0";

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

/**
 * What may go to the log of an Ably failure (#366): its code only. Ably's numeric code (40160,
 * 80000…), or a network error's own name (ECONNREFUSED); never its message text, which may hold a
 * key's name, a client id or a channel.
 */
export function failureCode(error) {
  const code = error?.code ?? error?.statusCode;
  if (Number.isInteger(code)) return String(code);
  if (typeof code === "string" && /^[A-Z][A-Z0-9_]{1,39}$/.test(code)) return code;
  return "unknown";
}

const LOG_EVERY_MS = 60_000;
const lastLogged = new Map();
/** `[live] <what> failed <code>`, at most once a minute for each code (#366): a broken key shows the same day. */
export function logFailure(what, error, { now = Date.now(), log = console.warn } = {}) {
  const code = failureCode(error);
  if (now - (lastLogged.get(code) ?? -Infinity) < LOG_EVERY_MS) return false;
  lastLogged.set(code, now);
  if (lastLogged.size > 200) lastLogged.clear();
  log(`[live] ${what} failed ${code}`);
  return true;
}

/** Says `name` on the space's channel. Never throws: a missed live event is caught up by the next fetch. */
export async function publish(spaceId, name, data) {
  if (!ablyConfigured() || !spaceId) return false;
  try {
    await client().channels.get(spaceChannel(spaceId)).publish(name, data);
    return true;
  } catch (error) {
    logFailure("publish", error);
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
    const refused = results.find((r) => r?.error);
    if (refused) logFailure("revoke", refused.error);
    return { ended: results.filter((r) => !r.error).length, failed: results.filter((r) => r.error).length };
  } catch (error) {
    logFailure("revoke", error);
    return { ended: 0, error: failureCode(error) };
  }
}

/** The live check's own channel (#366): no phone's token can listen there (only "space:<id>"). */
export const LIVE_CHECK_CHANNEL = "check:live";

/**
 * The daily job's check of the server's own Ably key (#366): it revokes the tokens of a client id
 * that belongs to nobody (a fresh uuid; this fails when the key's "revocable tokens" is off), then
 * says one empty message on a channel of its own, never a space's. One line goes to the log:
 * `[live-check] publish ok, revoke ok`, or the failed part's Ably code. Never the key, its name,
 * an id or Ably's words. Never throws.
 */
export async function checkLive({ log = console.log } = {}) {
  if (!ablyConfigured()) {
    log("[live-check] not configured");
    return { configured: false };
  }
  const part = async (run) => {
    try {
      const refused = await run();
      return refused ? failureCode(refused) : "ok";
    } catch (error) {
      return failureCode(error);
    }
  };
  const revoke = await part(async () => {
    const answer = await client().auth.revokeTokens([{ type: "clientId", value: randomUUID() }]);
    return (answer?.results ?? []).find((r) => r?.error)?.error ?? null;
  });
  const published = await part(async () => {
    await client().channels.get(LIVE_CHECK_CHANNEL).publish("check", null);
    return null;
  });
  const said = (name, result) => (result === "ok" ? `${name} ok` : `${name} failed ${result}`);
  log(`[live-check] ${said("publish", published)}, ${said("revoke", revoke)}`);
  return { configured: true, publish: published, revoke };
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
