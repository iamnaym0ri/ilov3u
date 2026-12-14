import { Hono } from "hono";
import { z } from "zod";
import { getDb } from "../db/client.js";
import { accountOf } from "../auth/session.js";
import { clientIpHash } from "../auth/rateLimit.js";
import { InviteError, acceptInvite, cancelInvite, createInvite, openInvites, readInvite } from "../lib/invites.js";
import { INVITE } from "../lib/ids.js";
import { apnsConfigured } from "../push/apns.js";

// Pairing invites (lib/invites.js), behind requireAccount (app.js).
//
//   POST   /invites              { id, card, offer }: id = the core's invite id (32 hex)
//   GET    /invites              one's own open invites
//   GET    /invites/:id          the sealed card and offer (or, for the inviter, its state and reply)
//   DELETE /invites/:id          cancel
//   POST   /invites/:id/accept   { reply }: makes the space
export const inviteRoutes = new Hono();

const b64 = (max) => z.string().min(1).max(Math.ceil((max * 4) / 3) + 4).regex(/^[A-Za-z0-9+/]*={0,2}$/);
const MESSAGES = {
  invite_gone: "This invite doesn’t work any more. Ask for a new one.",
  in_space: "You’re already in a space. Leave it first.",
  too_many_open: "You have three invites open. Cancel one first.",
  too_many_today: "That’s enough invites for today. Try again tomorrow.",
  rate_limited: "That’s a lot of tries. Wait a little and try again.",
  own_invite: "That’s your own invite. Send it to your partner.",
};
const run = async (c, task, status = 200) => {
  try {
    return c.json(await task(await getDb(), accountOf(c)), status);
  } catch (error) {
    if (error instanceof InviteError) return c.json({ error: error.code, message: MESSAGES[error.code] ?? "That didn’t work.", ...error.extra }, error.status);
    throw error;
  }
};
const bad = (c) => c.json({ error: "bad_request", message: "That didn’t look right." }, 400);

// The card is the inviter's name and picture, sealed (up to 96 KiB); the offer is ~120 bytes.
const createBody = z.object({ id: z.string().regex(/^[0-9a-f]{32}$/), card: b64(96 * 1024), offer: b64(512) }).strict();
inviteRoutes.post("/", async (c) => {
  const body = createBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return bad(c);
  return run(c, (db, me) => createInvite(db, me, body.data), 201);
});
// `joinPush`: this server tells the inviter when their invite is accepted (push/paired.js), so the app
// may promise it ("off it goes!"); without APNs it says nothing of the kind.
inviteRoutes.get("/", (c) => run(c, async (db, me) => ({ invites: await openInvites(db, me), joinPush: apnsConfigured() })));
inviteRoutes.get(`/${INVITE}`, (c) => run(c, (db, me) => readInvite(db, me, c.req.param("id"))));
inviteRoutes.delete(`/${INVITE}`, (c) => run(c, (db, me) => cancelInvite(db, me, c.req.param("id"))));
const acceptBody = z.object({ reply: b64(512) }).strict();
inviteRoutes.post(`/${INVITE}/accept`, async (c) => {
  const body = acceptBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return bad(c);
  return run(c, (db, me) => acceptInvite(db, me, c.req.param("id"), body.data, { ipHash: clientIpHash(c) }));
});
// Any other id is no invite, and answers exactly like an unknown one (never a plain 404 or a 500).
// It can't match anything, so it isn't counted against the accept limits.
const noInvite = (c) => c.json({ error: "invite_gone", message: MESSAGES.invite_gone }, 404);
inviteRoutes.on(["GET", "DELETE"], "/:other{[^/]+}", noInvite);
inviteRoutes.post("/:other{[^/]+}/accept", async (c) => (acceptBody.safeParse(await c.req.json().catch(() => null)).success ? noInvite(c) : bad(c)));
