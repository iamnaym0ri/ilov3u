// Legal holds (phase 6b; ACCOUNTS.md section 6, docs/deploy.md "Moderation"). Moderation only: the
// routes are behind the ops key (app.js, /api/admin/holds), and scripts/moderation/hold.mjs calls
// them. Nobody in the app can see, place or lift one.
//
// A hold is on a space or on an account (or both, from a report: the space it came from and the
// person reported). While it is active (placed, not released, within its year):
// - the space's day-7 deletion waits (lib/spaceLife.js deleteClosedSpaces), and so does the day-7
//   deletion of every space a held account was in;
// - a held account's last deletion step, the users row, waits (lib/account.js finishDueDeletions).
//   Its sign-ins, sessions, devices and keys still go at once, as the person asked.
// From a report, the reported items are copied when the hold is placed: each sealed item as it is
// then (`held_items`, still ciphertext the server can't open) and its stored files
// (`holds/<hold id>/<object>`). The copies stay a year from the placing (18 U.S.C. 2258A(h): a
// provider keeps what it reported for a year), whatever happens to the space or the account, and
// releasing the hold early doesn't shorten that. The daily job deletes them after the year.

import { and, eq, gt, inArray, isNotNull, isNull, lte } from "drizzle-orm";
import { schema } from "../db/client.js";
import { errorLabel } from "./logSafe.js";
import { holdPath, holdPrefix, objectPath, storage } from "./storage.js";

const { legalHolds, heldItems, sealedItems, mediaObjects, spaceMembers, reports } = schema;

export const HOLD_DAYS = 365;
export const HOLD_REASONS = ["ncmec", "law_enforcement", "other"];

export class HoldError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

const active = (now) => and(isNull(legalHolds.releasedAt), gt(legalHolds.keepUntil, now));

/**
 * Places a hold. { reportId } holds the report's space and the person reported, and copies the
 * reported items; { spaceId } or { userId } holds just that. Returns the hold as listHolds shows it.
 */
export async function placeHold(db, { reportId = null, spaceId = null, userId = null, reason }, now = new Date()) {
  if (!HOLD_REASONS.includes(reason)) throw new HoldError(400, "bad_reason");
  let itemIds = [];
  if (reportId) {
    const [report] = await db.select().from(reports).where(eq(reports.id, reportId));
    if (!report) throw new HoldError(404, "no_report");
    spaceId = spaceId ?? report.spaceId;
    userId = userId ?? report.reportedId;
    itemIds = Array.isArray(report.itemIds) ? report.itemIds.filter((id) => typeof id === "string") : [];
  }
  if (!spaceId && !userId) throw new HoldError(400, "no_target");
  const keepUntil = new Date(now.getTime() + HOLD_DAYS * 86_400_000);
  const [hold] = await db.insert(legalHolds).values({ spaceId, userId, reportId, reason, placedAt: now, keepUntil }).returning();
  const copied = spaceId && itemIds.length ? await copyItems(db, hold.id, spaceId, itemIds, now) : { items: 0, files: 0, missing: [] };
  return { ...view(hold, now), copied };
}

/** Copies the items (their latest sealed version) and their stored files into the hold. */
async function copyItems(db, holdId, spaceId, itemIds, now) {
  const rows = await db.select().from(sealedItems).where(and(eq(sealedItems.spaceId, spaceId), inArray(sealedItems.id, itemIds)));
  const missing = itemIds.filter((id) => !rows.some((r) => r.id === id && r.ciphertext));
  let files = 0;
  for (const row of rows.filter((r) => r.ciphertext)) {
    const objects = await db.select({ id: mediaObjects.id }).from(mediaObjects).where(and(eq(mediaObjects.spaceId, spaceId), eq(mediaObjects.itemId, row.id), isNull(mediaObjects.removingAt)));
    const kept = [];
    for (const { id } of objects) {
      try {
        if (await storage().copy(objectPath(spaceId, id), holdPath(holdId, id))) kept.push({ object: id, path: holdPath(holdId, id) });
      } catch (error) {
        // No store configured: no file was ever stored.
        if (error?.status !== 503) throw error;
      }
    }
    files += kept.length;
    await db.insert(heldItems).values({
      holdId,
      spaceId,
      id: row.id,
      version: row.version,
      authorUserId: row.authorUserId,
      authorDeviceId: row.authorDeviceId,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
      paddedSize: row.paddedSize,
      ciphertext: row.ciphertext,
      commitment: row.commitment,
      visibleAt: row.visibleAt,
      viewOnce: row.viewOnce,
      files: kept,
      heldAt: now,
    });
  }
  return { items: rows.filter((r) => r.ciphertext).length, files, missing };
}

/** Lifts a hold: the deletions it paused go on at the next daily job; its copies stay their year. */
export async function releaseHold(db, id, now = new Date()) {
  const [hold] = await db.update(legalHolds).set({ releasedAt: now }).where(and(eq(legalHolds.id, id), isNull(legalHolds.releasedAt))).returning();
  if (!hold) throw new HoldError(404, "no_hold");
  return view(hold, now);
}

const view = (h, now) => ({
  id: h.id,
  spaceId: h.spaceId,
  userId: h.userId,
  reportId: h.reportId,
  reason: h.reason,
  placedAt: h.placedAt.toISOString(),
  keepUntil: h.keepUntil.toISOString(),
  releasedAt: h.releasedAt?.toISOString() ?? null,
  purgedAt: h.purgedAt?.toISOString() ?? null,
  active: !h.releasedAt && h.keepUntil > now,
});

/** Every hold not yet purged, newest first, with how many items each copied. */
export async function listHolds(db, now = new Date()) {
  const rows = await db.select().from(legalHolds).where(isNull(legalHolds.purgedAt));
  const counts = rows.length ? await db.select({ holdId: heldItems.holdId, id: heldItems.id }).from(heldItems).where(inArray(heldItems.holdId, rows.map((r) => r.id))) : [];
  return rows
    .sort((a, b) => b.placedAt - a.placedAt)
    .map((h) => ({ ...view(h, now), items: counts.filter((c) => c.holdId === h.id).length }));
}

/** The spaces an active hold keeps: held spaces, and every space a held account was ever in. */
export async function heldSpaceIds(db, now = new Date()) {
  const holds = await db.select({ spaceId: legalHolds.spaceId, userId: legalHolds.userId }).from(legalHolds).where(active(now));
  const ids = new Set(holds.map((h) => h.spaceId).filter(Boolean));
  const users = holds.map((h) => h.userId).filter(Boolean);
  if (users.length) for (const r of await db.select({ spaceId: spaceMembers.spaceId }).from(spaceMembers).where(inArray(spaceMembers.userId, users))) ids.add(r.spaceId);
  return ids;
}

/** The accounts an active hold keeps (their last deletion step waits). */
export async function heldUserIds(db, now = new Date()) {
  const holds = await db.select({ userId: legalHolds.userId }).from(legalHolds).where(and(active(now), isNotNull(legalHolds.userId)));
  return new Set(holds.map((h) => h.userId));
}

/** The daily job: holds past their year lose their copies (rows and stored files). Returns how many. */
export async function purgeEndedHolds(db, now = new Date()) {
  const ended = await db.select({ id: legalHolds.id }).from(legalHolds).where(and(lte(legalHolds.keepUntil, now), isNull(legalHolds.purgedAt)));
  let purged = 0;
  for (const { id } of ended) {
    try {
      await storage().removePrefix(holdPrefix(id));
    } catch (error) {
      if (error?.status !== 503) {
        console.warn("[holds] copies not removed yet", errorLabel(error));
        continue;
      }
    }
    await db.delete(heldItems).where(eq(heldItems.holdId, id));
    await db.update(legalHolds).set({ purgedAt: now }).where(eq(legalHolds.id, id));
    purged += 1;
  }
  return purged;
}
