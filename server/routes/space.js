import { Hono } from "hono";
import { z } from "zod";
import { meOf } from "../auth/session.js";
import { ablyConfigured, publish, rateLimiter } from "../lib/realtime.js";
import { liveToken } from "../lib/comingBack.js";
import { presenceOf, sayPresence } from "../lib/presence.js";
import { thumbSaid } from "../lib/thumbs.js";
import { ACTS } from "../../shared/petTwo.js";
import { later } from "../push/content.js";
import { getDb } from "../db/client.js";

// The space's live channel (lib/realtime.js). Phones only listen there; what they say goes
// through these routes, which put the speaker's own id or seat on it.

export const realtimeRoutes = new Hono();

// The token and the channel it opens ("space:<space id>"): the phone reads the name from here.
realtimeRoutes.get("/token", async (c) => {
  c.header("Cache-Control", "private, no-store");
  const token = await liveToken(await getDb(), meOf(c));
  return token ? c.json(token) : c.json({ error: "not_configured", message: "Live updates aren’t set up; the app checks every few seconds instead." }, 503);
});

export const spaceRoutes = new Hono();

const slowDown = (c) => c.json({ error: "slow_down", message: "One moment ♡" }, 429);

// "typing…": the composer sends it at most every 2.5 s while there's text, and once to stop. Only
// the server says it, on this space's channel alone, with the speaker's id (phase 5a); nothing is
// stored, and without Ably it's dropped.
const typingAllowed = rateLimiter({ per: 3, ms: 2000 });
const typingBody = z.object({ stop: z.boolean().optional() }).strict();
spaceRoutes.post("/typing", async (c) => {
  const body = typingBody.safeParse((await c.req.json().catch(() => null)) ?? {});
  if (!body.success) return c.json({ error: "bad_request", message: "That didn’t look right." }, 400);
  const me = meOf(c);
  if (!typingAllowed(me.userId)) return slowDown(c);
  const stop = Boolean(body.data.stop);
  // Said without waiting for Ably's answer (request 470): the typist's phone has no use for it.
  const sent = ablyConfigured();
  if (sent) later(publish(me.spaceId, "typing", { from: me.userId, ...(stop ? { stop: true } : {}) }));
  return c.json({ ok: true, sent });
});

// Whether the app is open on this phone (request 498; lib/presence.js): said when it comes to the
// front, when it leaves it, and every few minutes between. The partner hears it on the space's channel
// ("presence", only when it changed something), and the answer carries theirs, so a chat opened later
// is right too. Nothing is written down.
const presenceAllowed = rateLimiter({ per: 12, ms: 10_000 });
const presenceBody = z.object({ state: z.enum(["active", "idle", "inactive"]) }).strict();
export async function presenceRoute(c) {
  const body = presenceBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "bad_request", message: "That didn’t look right." }, 400);
  const me = meOf(c);
  if (!presenceAllowed(me.deviceId ?? me.userId)) return slowDown(c);
  sayPresence(me, body.data.state);
  return c.json({ ok: true, partner: me.partnerId ? presenceOf(me.partnerId) : null });
}
spaceRoutes.post("/presence", presenceRoute);

// The thumb kiss: a thumb was put down, is still held (said again every 2.5 s) or was lifted. Kept in memory for seconds
// (lib/thumbs.js), said on this space's channel alone, and the answer has the partner's and, when both are there, the
// moment both phones buzz, by this server's clock (`now` says what that is). Nothing is written down.
const thumbAllowed = rateLimiter({ per: 16, ms: 6000 });
const thumbBody = z.object({ down: z.boolean() }).strict();
spaceRoutes.post("/thumb", async (c) => {
  const body = thumbBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "bad_request", message: "That didn’t look right." }, 400);
  const me = meOf(c);
  if (!thumbAllowed(me.userId)) return slowDown(c);
  return c.json({ ok: true, ...thumbSaid(me, body.data.down) });
});

// One pet on two phones (round 15, shared/petTwo.js): it's called, it's stroked there, it strolls along, or somebody stands in a
// section, said as a scrambled mark only the two phones can read. Passed on with this server's clock on the space's channel alone;
// nothing is kept, not even in memory, and nothing is written down.
const petAllowed = rateLimiter({ per: 24, ms: 10_000 });
const part = z.number().min(0).max(1);
const petBody = z.discriminatedUnion("what", [
  z.object({ what: z.literal("at"), mark: z.string().regex(/^[A-Za-z0-9_-]{12}$/).nullable(), ask: z.literal(true).optional() }).strict(),
  z.object({ what: z.literal("call"), x: part, y: part }).strict(),
  z.object({ what: z.literal("stay") }).strict(),
  z.object({ what: z.literal("goes"), x: part, act: z.enum(ACTS) }).strict(),
]);
spaceRoutes.post("/pet", async (c) => {
  const body = petBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "bad_request", message: "That didn’t look right." }, 400);
  const me = meOf(c);
  if (!petAllowed(me.deviceId ?? me.userId)) return slowDown(c);
  const now = Date.now();
  const sent = ablyConfigured();
  if (sent) later(publish(me.spaceId, "pet", { from: me.userId, ...body.data, now }));
  return c.json({ ok: true, sent, now });
});

// Play together's quick, unsaved signals (a finger hovering, the dial moving, "typing…"): the latest
// per kind at most every 100 ms from one phone (src/world/play/together/useDuo.js). Phase 7a: only
// these small kinds, never words or drawings (the "ink" signals that carried a doodle's strokes
// through here are gone: a drawing travels sealed, ENCRYPTION.md decision 11).
const liveAllowed = rateLimiter({ per: 40, ms: 2000 });
const LIVE_MAX = 400;
export const LIVE_KINDS = new Set(["aim", "dial", "hold", "number", "peek", "reach", "typing"]);
const liveBody = z
  .object({
    game: z.string().regex(/^[a-z0-9][a-z0-9-]{0,47}$/),
    kind: z.string().regex(/^[a-z][a-z0-9-]{0,23}$/),
    data: z.unknown(),
  })
  .strict();
spaceRoutes.post("/live", async (c) => {
  const body = liveBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success || !LIVE_KINDS.has(body.data.kind) || JSON.stringify(body.data.data ?? null).length > LIVE_MAX) return c.json({ error: "bad_request", message: "That didn’t look right." }, 400);
  const me = meOf(c);
  if (!liveAllowed(me.userId)) return slowDown(c);
  // Dropped quietly without Ably: these signals are only ever a nicety.
  const sent = ablyConfigured();
  if (sent) later(publish(me.spaceId, "live", { game: body.data.game, from: me.seat, kind: body.data.kind, data: body.data.data ?? null }));
  return c.json({ ok: true, sent });
});
