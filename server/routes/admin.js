import { Hono } from "hono";
import { z } from "zod";
import { getDb } from "../db/client.js";
import { HOLD_REASONS, HoldError, listHolds, placeHold, releaseHold } from "../lib/holds.js";
import { InviteError, makeReviewInvite } from "../lib/invites.js";
import { uuidParam } from "../lib/ids.js";
import { closeReport, REPORT_ITEMS_MAX, reportFileLinks } from "../lib/reports.js";
import { closeAccount, closeSpace, liftSuspension, ModerationError, NOTICE_MAX, noticeEveryone, noticeOne, removeReported, suspendUser, warnUser } from "../lib/moderation.js";

// The owner's operations (phase 6b), behind the ops key (app.js: /api/admin/*, auth/opsKey.js), for
// the tools in scripts/moderation/. Nothing here is reachable with a person's session.
//
//   GET  /admin/holds                    every hold not yet purged
//   POST /admin/holds                    { reportId } | { spaceId } | { userId }, with { reason }
//   POST /admin/holds/:id/release        lifts it (its copies stay their year)
//   POST /admin/review-invites           { id }: an invite made in the app kept open 14 days
//   POST /admin/reports/:id/files        short download links for a report's files (phase 6d, QC6
//                                        F7: the storage key stays on the server)
//   POST /admin/reports/:id/close        closes it: its 2 years start (QC6 F8)
//   POST /admin/reports/:id/remove       { itemIds }: removes reported items (lists/100 A3, gap 1)
//   POST /admin/accounts/:id/warn        { text, reportId? }: "a message from ilov3u" (gap 3)
//   POST /admin/accounts/:id/notice      { text, reportId? }: "info", a message for one person
//   POST /admin/accounts/:id/suspend     { text?, reportId?, erase? }: nothing works until lifted; the
//                                        phones wait and keep what they hold (#352). `erase`: every
//                                        device signed out, each phone erases what it kept
//   POST /admin/accounts/:id/unsuspend   { reportId? }
//   POST /admin/accounts/:id/close       { reportId? }: the account's own deletion
//   POST /admin/spaces/:id/close         { reportId? }: its 7 days start; nobody reopens it
//   POST /admin/notices                  { kind: update | breach | info, text }: every active account
export const holdAdminRoutes = new Hono();
export const reviewInviteAdminRoutes = new Hono();
export const reportAdminRoutes = new Hono();
export const accountAdminRoutes = new Hono();
export const spaceAdminRoutes = new Hono();
export const noticeAdminRoutes = new Hono();

const bad = (c) => c.json({ error: "bad_request", message: "That didn’t look right." }, 400);
const uuid = z.string().uuid();

holdAdminRoutes.get("/", async (c) => c.json({ holds: await listHolds(await getDb()) }));

holdAdminRoutes.post("/", async (c) => {
  const body = z
    .object({ reportId: uuid.optional(), spaceId: uuid.optional(), userId: uuid.optional(), reason: z.enum(HOLD_REASONS) })
    .strict()
    .safeParse(await c.req.json().catch(() => null));
  if (!body.success || !(body.data.reportId || body.data.spaceId || body.data.userId)) return bad(c);
  try {
    return c.json(await placeHold(await getDb(), body.data), 201);
  } catch (error) {
    if (error instanceof HoldError) return c.json({ error: error.code }, error.status);
    throw error;
  }
});

holdAdminRoutes.post(`/${uuidParam("id")}/release`, async (c) => {
  try {
    return c.json(await releaseHold(await getDb(), c.req.param("id")));
  } catch (error) {
    if (error instanceof HoldError) return c.json({ error: error.code }, error.status);
    throw error;
  }
});

reviewInviteAdminRoutes.post("/", async (c) => {
  const body = z.object({ id: z.string().regex(/^[0-9a-f]{32}$/) }).strict().safeParse(await c.req.json().catch(() => null));
  if (!body.success) return bad(c);
  try {
    return c.json(await makeReviewInvite(await getDb(), body.data.id), 201);
  } catch (error) {
    if (error instanceof InviteError) return c.json({ error: error.code, message: "That invite is used, cancelled, expired or unknown: make a new one in the app." }, error.status);
    throw error;
  }
});

reportAdminRoutes.post(`/${uuidParam("id")}/files`, async (c) => {
  const links = await reportFileLinks(await getDb(), c.req.param("id"), { origin: new URL(c.req.url).origin });
  return links ? c.json(links) : c.json({ error: "not_found" }, 404);
});

reportAdminRoutes.post(`/${uuidParam("id")}/close`, async (c) => {
  const closed = await closeReport(await getDb(), c.req.param("id"));
  return closed ? c.json(closed) : c.json({ error: "not_found" }, 404);
});

// ---------- Moderation's actions (lists/100 A3-A5; lib/moderation.js; scripts/moderation/) ----------

const moderated = async (c, run) => {
  try {
    const out = await run(await getDb());
    return out ? c.json(out) : c.json({ error: "not_found" }, 404);
  } catch (error) {
    if (error instanceof ModerationError) return c.json({ error: error.code, ...error.extra }, error.status);
    throw error;
  }
};
const input = async (c, shape) => z.object(shape).strict().safeParse(await c.req.json().catch(() => null));
const reportId = uuid.optional();
const text = z.string().max(NOTICE_MAX);

reportAdminRoutes.post(`/${uuidParam("id")}/remove`, async (c) => {
  // An item id is the phone's own uuid; all a report can name go in one call (#344 B5, finding 9).
  const body = await input(c, { itemIds: z.array(uuid).min(1).max(REPORT_ITEMS_MAX) });
  if (!body.success) return bad(c);
  return moderated(c, (db) => removeReported(db, c.req.param("id"), body.data.itemIds));
});

accountAdminRoutes.post(`/${uuidParam("id")}/warn`, async (c) => {
  const body = await input(c, { text, reportId });
  if (!body.success) return bad(c);
  return moderated(c, (db) => warnUser(db, c.req.param("id"), body.data));
});

// A notice for one person (#344 B4, finding 16): "info", such as telling a reporter we acted. Not a
// warning, and not logged as one.
accountAdminRoutes.post(`/${uuidParam("id")}/notice`, async (c) => {
  const body = await input(c, { text, reportId });
  if (!body.success) return bad(c);
  return moderated(c, (db) => noticeOne(db, c.req.param("id"), body.data));
});

accountAdminRoutes.post(`/${uuidParam("id")}/suspend`, async (c) => {
  const body = await input(c, { text: text.optional(), reportId, erase: z.boolean().optional() });
  if (!body.success) return bad(c);
  return moderated(c, (db) => suspendUser(db, c.req.param("id"), body.data));
});

accountAdminRoutes.post(`/${uuidParam("id")}/unsuspend`, async (c) => {
  const body = await input(c, { reportId });
  if (!body.success) return bad(c);
  return moderated(c, (db) => liftSuspension(db, c.req.param("id"), body.data));
});

accountAdminRoutes.post(`/${uuidParam("id")}/close`, async (c) => {
  const body = await input(c, { reportId });
  if (!body.success) return bad(c);
  return moderated(c, (db) => closeAccount(db, c.req.param("id"), body.data));
});

spaceAdminRoutes.post(`/${uuidParam("id")}/close`, async (c) => {
  const body = await input(c, { reportId });
  if (!body.success) return bad(c);
  return moderated(c, (db) => closeSpace(db, c.req.param("id"), body.data));
});

noticeAdminRoutes.post("/", async (c) => {
  const body = await input(c, { kind: z.enum(["update", "breach", "info"]), text });
  if (!body.success) return bad(c);
  return moderated(c, (db) => noticeEveryone(db, body.data));
});
