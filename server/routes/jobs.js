import { createHash, timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { and, eq } from "drizzle-orm";
import { Receiver } from "../lib/queue.js";
import { getDb, schema } from "../db/client.js";
import { forSpace } from "../db/space.js";
import { membersOf } from "../db/members.js";
import { env } from "../env.js";
import { addDays, localDay } from "../lib/time.js";
import { prepareDay } from "../engine/daily.js";
import { deleteClosedSpaces } from "../lib/spaceLife.js";
import { finishDueDeletions, pruneRecords } from "../lib/account.js";
import { pruneModeration } from "../lib/moderation.js";
import { retryRemovals, sweepUnclaimed } from "../lib/mediaObjects.js";
import { purgeClosedReports, sweepReportUploads } from "../lib/reports.js";
import { purgeEndedHolds } from "../lib/holds.js";
import { pruneSessions } from "../auth/tokens.js";
import { pruneChallenges } from "../auth/challenges.js";
import { pruneInvites } from "../lib/invites.js";
import { pruneLinks } from "../lib/linkChannels.js";
import { checkLive } from "../lib/realtime.js";
import {
  DEFAULT_NOTIFICATION_SETTINGS,
  claimPush,
  planDay,
  sendPlannedPush,
} from "../push/planner.js";
import { pruneDelivery } from "../lib/delivery.js";
import { sweepSpace } from "../lib/sweeps.js";
import { pushDueItems } from "../push/held.js";

export const jobRoutes = new Hono();

// Two ways in, both authenticated: the cron sends `Authorization: Bearer <CRON_SECRET>`, a queue
// signs the raw body with its signing keys.

/** The cron's header, compared in constant time (both sides hashed first, so lengths can't leak). */
export function cronHeaderOk(header, secret = env.cronSecret) {
  if (!secret || typeof header !== "string" || !header.startsWith("Bearer ")) return false;
  const digest = (value) => createHash("sha256").update(value, "utf8").digest();
  return timingSafeEqual(digest(header.slice("Bearer ".length)), digest(secret));
}

async function authorize(c) {
  if (cronHeaderOk(c.req.header("authorization")))
    return { via: "cron", body: null };

  const signature = c.req.header("upstash-signature");
  if (signature && env.qstashCurrentSigningKey && env.qstashNextSigningKey) {
    const receiver = new Receiver({
      currentSigningKey: env.qstashCurrentSigningKey,
      nextSigningKey: env.qstashNextSigningKey,
    });
    const body = await c.req.text();
    const valid = await receiver.verify({ signature, body }).catch(() => false);
    if (valid) return { via: "qstash", body };
  }
  return null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Every open space, each as its own scoped handle (server/db/space.js). */
async function activeSpaces() {
  const raw = await getDb();
  const rows = await raw.select({ id: schema.spaces.id }).from(schema.spaces).where(eq(schema.spaces.status, "active"));
  return rows.map((row) => forSpace(raw, row.id));
}

/** The space a queued job names in its body, or null. */
async function spaceOfJob(body) {
  if (typeof body?.spaceId !== "string" || !UUID.test(body.spaceId)) return null;
  const raw = await getDb();
  const [row] = await raw.select({ id: schema.spaces.id }).from(schema.spaces).where(eq(schema.spaces.id, body.spaceId));
  return row ? forSpace(raw, row.id) : null;
}

const readBody = async (c, caller) => {
  try {
    return JSON.parse(caller.body ?? (await c.req.text()) ?? "{}") ?? {};
  } catch {
    return {};
  }
};

/** Prepares `day`'s bundle and plans its surprise pushes for `person` ({ userId, tz }), in their own day. */
export async function runDailyAndPlan(db, day, options = {}, person, { now = new Date() } = {}) {
  const report = await prepareDay(db, day, options, person.userId);
  const [dayRow] = await db
    .select()
    .from(schema.days)
    .where(and(eq(schema.days.userId, person.userId), eq(schema.days.day, day)));
  const [settingsRow] = await db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, "notifications"));
  const settings = {
    ...DEFAULT_NOTIFICATION_SETTINGS,
    ...(settingsRow?.value ?? {}),
  };
  const pushes = dayRow
    ? await planDay(db, day, dayRow.bundle, settings, person, { now })
    : { planned: 0, reason: "no bundle" };
  return { ...report, pushes };
}

/**
 * Both people's days in one space, each in their own time zone (phase 6c, 6b Unresolved 1): what's
 * left of today, and the next local day in full. The job runs at 04:00 UTC, when the Americas'
 * day is ending and Asia's is half over, so each day is planned the day before; the push timer
 * sends each one when its time comes (push/planner.js sendDuePlannedPushes).
 */
export async function planSpaceDays(db, { now = new Date() } = {}) {
  const people = await membersOf(db, db.spaceId);
  const result = { people: [] };
  for (const person of people) {
    const today = localDay(now, person.tz);
    for (const day of [today, addDays(today, 1)]) result.people.push(await runDailyAndPlan(db, day, {}, person, { now }));
  }
  return result;
}

async function runDaily(c) {
  const caller = await authorize(c);
  if (!caller)
    return c.json(
      { error: "unauthorized", message: "This job needs a valid signature." },
      401,
    );
  const spaces = [];
  for (const db of await activeSpaces()) {
    const result = await planSpaceDays(db);
    result.sources = result.people.flatMap((r) => r.sources ?? []);
    // The delivery service's sweep: inboxes past 30 days, locations past 24 hours.
    result.delivery = await pruneDelivery(db).catch((error) => ({ error: error.name }));
    // The hourly sweep's work too (lib/sweeps.js runs it on the server's own timer).
    result.swept = await sweepSpace(db).catch((error) => ({ error: error.name }));
    // Held items whose time came while nothing swept (push/held.js runs on a timer too).
    result.held = await pushDueItems(db).then((pushed) => pushed.length, (error) => ({ error: error.name }));
    spaces.push(result);
  }
  const accounts = await runAccountsDaily(await getDb()).catch((error) => ({ error: error.name }));
  // The server's own Ably key, revoke and publish (#366): one line in the log; it never fails the job.
  await checkLive().catch(() => console.log("[live-check] failed unknown"));
  // Counts only: a space's id or content never goes to the log.
  console.log("[jobs] daily", caller.via, JSON.stringify({ spaces: spaces.length, failed: spaces.flatMap((r) => r.sources?.filter((s) => !s.ok) ?? []).length, accounts }));
  return c.json({ ok: true, via: caller.via, result: { spaces: spaces.length, accounts } });
}

/**
 * The accounts side of the daily job (ACCOUNTS.md sections 6 and 7): closed spaces past their 7
 * days are deleted (unless a legal hold keeps them), deletions waiting on them finish, and old
 * sessions, challenges, invites and link channels go. Returns counts.
 */
export async function runAccountsDaily(db, now = new Date()) {
  const spacesDeleted = await deleteClosedSpaces(db, now);
  const deletionsFinished = await finishDueDeletions(db, now);
  const pruned = (await pruneSessions(db, now)) + (await pruneChallenges(db, now)) + (await pruneInvites(db, now)) + (await pruneLinks(db, now));
  // Sealed uploads no item claimed within a day, and removals the storage refused before (lib/mediaObjects.js).
  const uploadsSwept = await sweepUnclaimed(db, now).catch(() => 0);
  const removalsRetried = await retryRemovals(db, now).catch(() => 0);
  const reportUploadsSwept = await sweepReportUploads(db, now).catch(() => 0);
  // Legal holds past their year: their copies go (lib/holds.js).
  const holdsPurged = await purgeEndedHolds(db, now).catch(() => 0);
  // Reports closed 2 years ago, with their files, unless a hold names them (QC6 F8).
  const reportsPurged = await purgeClosedReports(db, now).catch(() => 0);
  // Removed devices after 90 days, deletion notes after a year (lists/100 A9); moderation's log
  // after 2 years and seen notices after one (lib/moderation.js).
  const records = await pruneRecords(db, now).catch(() => ({ devices: 0, kept: 0, deletionNotes: 0 }));
  const moderation = await pruneModeration(db, now).catch(() => ({ actions: 0, notices: 0 }));
  return { spacesDeleted, deletionsFinished, pruned, uploadsSwept, removalsRetried, reportUploadsSwept, holdsPurged, reportsPurged, records, moderation };
}

jobRoutes.get("/backstop", runDaily);
jobRoutes.post("/daily", runDaily);

// Little notes, letters and the jar's announcements and reminders were their own jobs until phase
// 4a; they're sealed items now, released at their visible-at time by push/held.js (with the jar's
// one-push-per-morning and evening reminder, lib/jars.js), so those jobs are gone.

jobRoutes.post("/send-push", async (c) => {
  const caller = await authorize(c);
  if (!caller)
    return c.json(
      { error: "unauthorized", message: "This job needs a valid signature." },
      401,
    );
  const payload = await readBody(c, caller);
  const id = payload.id;
  const expectedTime = payload.sendAt;
  if (typeof id !== "string" || !UUID.test(id))
    return c.json({ error: "bad_request", message: "Missing push id." }, 400);

  const db = await spaceOfJob(payload);
  if (!db) return c.json({ ok: true, skipped: true });
  const row = await claimPush(db, id, { expectedTime });
  // Already sent, or never existed: acknowledge so QStash stops retrying.
  if (!row) return c.json({ ok: true, skipped: true });

  const result = await sendPlannedPush(db, row);
  if (result.error) return c.json({ ok: false, message: "The push couldn’t be sent." }, 500);
  return c.json({ ok: true, result });
});
