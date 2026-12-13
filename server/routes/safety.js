import { Hono } from "hono";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { getDb, schema } from "../db/client.js";
import { currentSpaceOf } from "../db/members.js";
import { accountOf } from "../auth/session.js";
import { REASONS, REPORT_FILES_MAX, REPORT_ITEMS_MAX, ReportError, createReportUpload, fileReport, moderationKey } from "../lib/reports.js";
import { limited, tooMany } from "../auth/rateLimit.js";
import { block, blockedBy, sharedASpace, unblock } from "../lib/spaceLife.js";
import { uuidParam } from "../lib/ids.js";

// Reports and blocks (ACCOUNTS.md section 6), behind requireAccount (app.js). Both work without
// leaving, and in a closed space's 7 days.
//
//   GET    /reports/key       { available, publicKey }: what the phone seals a report to
//   POST   /reports/files     { size } → { id, upload }: one reported file, sealed again on the
//                             phone under a key only the sealed report carries (phase 6a)
//   POST   /reports           { reportedId, reason, itemIds, files, sealed }
//   GET    /blocks            the people one has blocked
//   POST   /blocks            { userId } (someone one shares or shared a space with) | { inviteId }
//   DELETE /blocks/:userId
export const reportRoutes = new Hono();
export const blockRoutes = new Hono();

const bad = (c) => c.json({ error: "bad_request", message: "That didn’t look right." }, 400);

reportRoutes.get("/key", (c) => c.json(moderationKey()));

const reportBody = z
  .object({
    reportedId: z.string().uuid(),
    reason: z.enum(REASONS),
    itemIds: z.array(z.string().uuid()).max(REPORT_ITEMS_MAX).default([]),
    files: z.array(z.string().regex(/^[A-Za-z0-9_-]{22}$/)).max(REPORT_FILES_MAX).default([]),
    sealed: z.string().min(1).max(17 * 1024 * 1024).regex(/^[A-Za-z0-9+/]*={0,2}$/),
  })
  .strict();
const reportError = (c, error) => {
  if (!(error instanceof ReportError)) throw error;
  const message = error.code === "reports_unavailable" ? "Reporting isn’t available yet." : error.code === "rate_limited" ? "That’s a lot of reports today. Try again tomorrow." : "That report couldn’t be sent.";
  return c.json({ error: error.code, message }, error.status);
};

reportRoutes.post("/files", async (c) => {
  const body = z.object({ size: z.number().int() }).strict().safeParse(await c.req.json().catch(() => null));
  if (!body.success) return bad(c);
  const me = accountOf(c);
  if (limited(`report-files:${me.userId}`, 60, 10 * 60 * 1000)) return tooMany(c);
  try {
    return c.json(await createReportUpload(await getDb(), me, body.data, { origin: new URL(c.req.url).origin }), 201);
  } catch (error) {
    if (error?.status === 503 && !(error instanceof ReportError)) return c.json({ error: "not_configured", message: "File storage isn't connected yet." }, 503);
    return reportError(c, error);
  }
});

reportRoutes.post("/", async (c) => {
  const body = reportBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return bad(c);
  const db = await getDb();
  const me = accountOf(c);
  const space = await currentSpaceOf(db, me.userId);
  try {
    return c.json(await fileReport(db, { userId: me.userId, spaceId: space?.spaceId ?? null }, body.data), 201);
  } catch (error) {
    return reportError(c, error);
  }
});

blockRoutes.get("/", async (c) => c.json({ blocked: await blockedBy(await getDb(), accountOf(c).userId) }));

blockRoutes.post("/", async (c) => {
  const body = z.object({ userId: z.string().uuid().optional(), inviteId: z.string().regex(/^[0-9a-f]{32}$/).optional() }).strict().safeParse(await c.req.json().catch(() => null));
  if (!body.success || (!body.data.userId === !body.data.inviteId)) return bad(c);
  const db = await getDb();
  const me = accountOf(c);
  let target = body.data.userId ?? null;
  if (body.data.inviteId) {
    // Blocking whoever sent an invite one was given (it then stops working).
    const [invite] = await db.select({ inviterId: schema.invites.inviterId }).from(schema.invites).where(eq(schema.invites.id, body.data.inviteId));
    target = invite?.inviterId ?? null;
  } else if (!(await sharedASpace(db, me.userId, target))) target = null;
  if (!target || target === me.userId) return c.json({ error: "not_found", message: "There’s nobody to block there." }, 404);
  return c.json(await block(db, me.userId, target));
});

blockRoutes.delete(`/${uuidParam("userId")}`, async (c) => {
  const userId = z.string().uuid().safeParse(c.req.param("userId"));
  if (!userId.success) return bad(c);
  return c.json(await unblock(await getDb(), accountOf(c).userId, userId.data));
});
