// The surprise-push planner, limited to approved discoveries and current preferences. Since phase 6c
// (6b Unresolved 1) the server sends them itself: the 30-second timer (push/held.js) sends every
// planned push whose time has come (sendDuePlannedPushes), and the daily job plans each person's
// next local day as well as what's left of today (routes/jobs.js), so no time zone misses a day.
// A queue (QStash) can still be configured; the timer and a queued call claim each row once.
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { Client } from "../lib/queue.js";
import { schema } from "../db/client.js";
import { env } from "../env.js";
import { localDay, zonedInstant, zonedParts } from "../lib/time.js";
import { seededRandom } from "../engine/pick.js";
import { isApprovedPush } from "./approved.js";
import { userTz } from "../db/members.js";
import { afterQuietHours, inQuietHours, quietSettings } from "../lib/quietHours.js";
import { sendToSubscribers } from "./webpush.js";
export const DEFAULT_NOTIFICATION_SETTINGS = {
  enabled: true,
  perDay: 3,
  startHour: 10,
  endHour: 22,
};
export const qstashConfigured = () => Boolean(env.qstashToken);
export async function notificationSettings(db) {
  const [row] = await db
    .select()
    .from(schema.settings)
    .where(eq(schema.settings.key, "notifications"));
  return { ...DEFAULT_NOTIFICATION_SETTINGS, ...(row?.value ?? {}) };
}
/**
 * Plans `day`'s surprise notifications for `person` ({ userId, tz }: either member; the daily job
 * plans both) in the space `db` belongs to, inside their own hours in their own time zone.
 */
export async function planDay(
  db,
  day,
  bundle,
  settings = DEFAULT_NOTIFICATION_SETTINGS,
  person,
  { now = new Date() } = {},
) {
  if (!person?.userId) return { planned: 0, reason: "nobody to surprise" };
  // Their hours are only known with their zone: a guess would surprise them at night (request 498).
  if (!person.tz) return { planned: 0, reason: "no time zone yet" };
  const mine = eq(schema.plannedPushes.userId, person.userId);
  const existing = await db
    .select()
    .from(schema.plannedPushes)
    .where(and(mine, eq(schema.plannedPushes.day, day)));
  const signature = `${settings.enabled}:${settings.perDay}:${settings.startHour}:${settings.endHour}`;
  const approved = (bundle.pushes ?? []).filter(isApprovedPush);
  const current = existing.filter((r) => r.status === "planned");
  // Disable also invalidates deliveries already queued for subsequent days.
  if (!settings.enabled) {
    await db
      .update(schema.plannedPushes)
      .set({ status: "skipped", detail: "Notifications disabled" })
      .where(
        and(
          mine,
          eq(schema.plannedPushes.status, "planned"),
          gte(schema.plannedPushes.day, day),
        ),
      );
    return { planned: 0, reason: "notifications are turned off" };
  }
  if (
    current.length &&
    current.every(
      (r) => isApprovedPush(r.payload) && r.payload.schedule === signature,
    )
  )
    return { planned: 0, reason: "already planned", rows: current.length };
  // Preserve sent/sending/failed history; old QStash callbacks are harmless after invalidation.
  await db
    .update(schema.plannedPushes)
    .set({ status: "skipped", detail: "Superseded preferences or collection" })
    .where(
      and(
        mine,
        eq(schema.plannedPushes.day, day),
        eq(schema.plannedPushes.status, "planned"),
      ),
    );
  const attempted = existing.filter((r) =>
    ["sent", "sending", "failed"].includes(r.status),
  );
  const count = Math.min(
    approved.length,
    Math.max(0, settings.perDay - attempted.length),
  );
  const start = Math.max(
    zonedInstant(day, settings.startHour, 0, person.tz).getTime(),
    now.getTime() + 60_000,
  );
  const end = zonedInstant(day, settings.endHour, 0, person.tz).getTime();
  if (!count || end <= start)
    return { planned: 0, reason: "window or allowance already passed" };
  const random = seededRandom(day, "push-times");
  const inserted = [];
  const attemptedSlots = new Set(attempted.map((r) => r.slot));
  let slot = 0;
  // Planned pushes that would land in the person's quiet hours move to their end (lib/quietHours.js).
  const quiet = (await quietSettings(db, [person.userId]))[person.userId];
  for (let i = 0; i < count; i++) {
    while (attemptedSlots.has(slot)) slot++;
    const sendAt = afterQuietHours(quiet, new Date(
      start + ((end - start) * (i + 0.15 + random() * 0.65)) / count,
    ));
    const payload = { ...approved[i], schedule: signature };
    const [row] = await db
      .insert(schema.plannedPushes)
      .values({ userId: person.userId, day, slot, kind: "surprise", sendAt, payload })
      .onConflictDoUpdate({
        target: [schema.plannedPushes.userId, schema.plannedPushes.day, schema.plannedPushes.slot],
        set: { status: "planned", sendAt, payload, detail: null, sentAt: null },
        setWhere: eq(schema.plannedPushes.status, "skipped"),
      })
      .returning();
    if (row) inserted.push(row);
    slot++;
  }
  let scheduled = 0;
  if (qstashConfigured()) {
    const client = new Client({
      token: env.qstashToken,
      ...(env.qstashUrl ? { baseUrl: env.qstashUrl } : {}),
    });
    for (const row of inserted) {
      await client.publishJSON({
        url: new URL("/api/jobs/send-push", env.siteUrl).toString(),
        body: { spaceId: db.spaceId, id: row.id, sendAt: row.sendAt.toISOString() },
        notBefore: Math.floor(row.sendAt.getTime() / 1000),
        deduplicationId: `${db.spaceId}:${row.id}:${row.sendAt.getTime()}`,
        retries: 3,
      });
      scheduled++;
    }
  }
  return {
    planned: inserted.length,
    scheduled,
    times: inserted.map((r) => ({
      slot: r.slot,
      kind: r.kind,
      sendAt: r.sendAt,
    })),
  };
}
/** Recheck current preferences and eligibility immediately before an atomic claim. */
export async function claimPush(
  db,
  id,
  { expectedTime, allowEarly = false, now = new Date() } = {},
) {
  const [candidate] = await db
    .select()
    .from(schema.plannedPushes)
    .where(
      and(
        eq(schema.plannedPushes.id, id),
        eq(schema.plannedPushes.status, "planned"),
      ),
    );
  if (!candidate) return null;
  if (expectedTime && candidate.sendAt.toISOString() !== expectedTime)
    return null;
  if (!allowEarly && candidate.sendAt > now) return null;
  const settings = await notificationSettings(db);
  const tz = await userTz(db, candidate.userId);
  const hour = zonedParts(now, tz).hour;
  const rows = await db
    .select()
    .from(schema.plannedPushes)
    .where(and(eq(schema.plannedPushes.userId, candidate.userId), eq(schema.plannedPushes.day, candidate.day)));
  const used = rows.filter((r) =>
    ["sending", "sent", "failed"].includes(r.status),
  ).length;
  if (
    !settings.enabled ||
    !tz ||
    !isApprovedPush(candidate.payload) ||
    candidate.day !== localDay(now, tz) ||
    hour < settings.startHour ||
    hour >= settings.endHour ||
    used >= settings.perDay
  ) {
    await db
      .update(schema.plannedPushes)
      .set({
        status: "skipped",
        detail: "No longer eligible under current preferences",
      })
      .where(
        and(
          eq(schema.plannedPushes.id, id),
          eq(schema.plannedPushes.status, "planned"),
        ),
      );
    return null;
  }
  const conditions = [
    eq(schema.plannedPushes.id, id),
    eq(schema.plannedPushes.status, "planned"),
    eq(schema.plannedPushes.sendAt, candidate.sendAt),
  ];
  if (!allowEarly) conditions.push(lte(schema.plannedPushes.sendAt, now));
  // Quiet hours set since it was planned (phase 6c): it waits for their end, then is checked again
  // (past the person's hours by then, it's skipped).
  const quiet = (await quietSettings(db, [candidate.userId]))[candidate.userId];
  if (inQuietHours(quiet, now)) {
    await db
      .update(schema.plannedPushes)
      .set({ sendAt: afterQuietHours(quiet, now) })
      .where(and(...conditions));
    return null;
  }
  const [row] = await db
    .update(schema.plannedPushes)
    .set({ status: "sending" })
    .where(and(...conditions))
    .returning();
  return row ?? null;
}

/**
 * Sends a claimed planned push (`claimPush`'s row) and records how it went: sent, failed, or skipped
 * while the website is closed for the app surprise (shared/siteClosed.js). Returns the result.
 */
export async function sendPlannedPush(db, row, { send = sendToSubscribers, now = new Date() } = {}) {
  try {
    const result = await send(db, row.payload, { userId: row.userId, ttlSeconds: 3 * 60 * 60 });
    await db
      .update(schema.plannedPushes)
      .set({ status: result.held ? "skipped" : result.sent > 0 ? "sent" : "failed", sentAt: now, detail: JSON.stringify(result) })
      .where(eq(schema.plannedPushes.id, row.id));
    return result;
  } catch (error) {
    await db
      .update(schema.plannedPushes)
      .set({ status: "failed", detail: String(error.message).slice(0, 200) })
      .where(eq(schema.plannedPushes.id, row.id));
    return { sent: 0, failed: 1, error: error.name };
  }
}

const DUE_PAGE = 50;

/**
 * One space's planned pushes whose time has come (phase 6c): each claimed once (`claimPush`
 * checks the person's day, hours, allowance and quiet hours again), then sent. `db` is the space's
 * handle. Returns `[{ id, sent?, skipped? }]`.
 */
export async function sendDuePlannedPushes(db, { now = new Date(), send = sendToSubscribers } = {}) {
  const due = await db
    .select({ id: schema.plannedPushes.id })
    .from(schema.plannedPushes)
    .where(and(eq(schema.plannedPushes.status, "planned"), lte(schema.plannedPushes.sendAt, now)))
    .orderBy(asc(schema.plannedPushes.sendAt))
    .limit(DUE_PAGE);
  const out = [];
  for (const { id } of due) {
    const row = await claimPush(db, id, { now });
    if (!row) {
      out.push({ id, skipped: true });
      continue;
    }
    const result = await sendPlannedPush(db, row, { send, now });
    out.push({ id, sent: result.sent > 0 });
  }
  return out;
}
