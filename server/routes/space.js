import { Hono } from "hono";
import { z } from "zod";
import { meOf } from "../auth/session.js";
import { ablyConfigured, publish, rateLimiter } from "../lib/realtime.js";
import { liveToken } from "../lib/comingBack.js";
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
