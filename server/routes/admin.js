import { Hono } from "hono";
import { z } from "zod";
import { getDb } from "../db/client.js";
import { HOLD_REASONS, HoldError, listHolds, placeHold, releaseHold } from "../lib/holds.js";
import { InviteError, makeReviewInvite } from "../lib/invites.js";
import { uuidParam } from "../lib/ids.js";
import { closeReport, reportFileLinks } from "../lib/reports.js";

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
export const holdAdminRoutes = new Hono();
export const reviewInviteAdminRoutes = new Hono();
export const reportAdminRoutes = new Hono();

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
