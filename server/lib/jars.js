// The jar (phase 4a; MIGRATION-MAP.md sections 2 and 6): one per person, filled by their partner.
// Its notes are sealed items (`{ jar, text, feelings }` inside the ciphertext), so the server can't
// read them, or pick one: the draw happens on the owner's phone (ilov3u-core items.rs). The server
// keeps only what the jar's pushes need:
//
// - `jar_pulls`: which items are jar notes (one row each, written when the note is filled, gone
//   with the item: bounded) and when each was first drawn (`pulled_at`). Every later pull, and the
//   draw's "seen" rotation, stay on the owner's phone.
// - `jars`: when the owner last heard of new notes (`announced_at`: the notes released together one
//   morning make one content push) and of notes still undrawn that evening (`reminded_at`: at most
//   one reminder a day).
//
// A note's release time is its `visible_at`: the owner's next 08:00 (GET /jars/release), which
// putItem moves past the owner's quiet hours (lib/quietHours.js). Every push here is a content push
// (push/content.js): "something new ♡" and ids, never words; the phone words it.

import { and, asc, eq, gt, inArray, isNull, lt, lte, ne, or } from "drizzle-orm";
import { schema } from "../db/client.js";
import { addDays, localDay, zonedInstant, zonedParts } from "./time.js";
import { afterQuietHours, inQuietHours, quietSettings } from "./quietHours.js";

const { jars, jarPulls, sealedItems, spaceMembers } = schema;

export const JAR_RELEASE_HOUR = 8;
export const JAR_REMINDER_HOUR = 19;

export class JarError extends Error {
  constructor(status, code) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

/** The next 08:00 in `tz` at or after `now`. */
export function nextRelease(now = new Date(), tz = undefined) {
  const today = localDay(now, tz);
  const at = zonedInstant(today, JAR_RELEASE_HOUR, 0, tz);
  return now.getTime() <= at.getTime() ? at : zonedInstant(addDays(today, 1), JAR_RELEASE_HOUR, 0, tz);
}

/**
 * When a note put in `ownerId`'s jar now joins it: their next 08:00, or the end of their quiet
 * hours when 08:00 falls inside them (2c Unresolved 5). Until their phone has said its zone, the
 * writer's (`writerTz`) stands in: nearer than UTC (request 498).
 */
export async function releaseTime(db, ownerId, now = new Date(), { writerTz = null } = {}) {
  const person = (await quietSettings(db, [ownerId]))[ownerId];
  return afterQuietHours(person, nextRelease(now, person?.tz ?? writerTz ?? undefined));
}

/** A space's other member (the jar owner when `userId` writes). */
async function partnerOf(db, userId) {
  const [row] = await db
    .select({ userId: spaceMembers.userId })
    .from(spaceMembers)
    .where(and(eq(spaceMembers.spaceId, db.spaceId), isNull(spaceMembers.leftAt), ne(spaceMembers.userId, userId)));
  return row?.userId ?? null;
}

/** A writer puts their sealed item `itemId` in their partner's jar. Idempotent. */
export async function addJarNote(db, me, itemId) {
  const [item] = await db.select().from(sealedItems).where(eq(sealedItems.id, itemId));
  if (!item || item.deletedAt) throw new JarError(404, "not_found");
  if (item.authorUserId !== me.userId) throw new JarError(403, "not_author");
  const ownerId = me.partnerId ?? (await partnerOf(db, me.userId));
  if (!ownerId) throw new JarError(409, "no_partner");
  await db.insert(jars).values({ ownerId }).onConflictDoNothing();
  await db.insert(jarPulls).values({ itemId }).onConflictDoNothing();
  return { itemId, visibleAt: item.visibleAt?.toISOString() ?? null };
}

/** The owner first drew the note `itemId` from their jar (a note their partner wrote). */
export async function markPulled(db, me, itemId, now = new Date()) {
  const [row] = await db
    .select({ pulledAt: jarPulls.pulledAt, author: sealedItems.authorUserId, deletedAt: sealedItems.deletedAt })
    .from(jarPulls)
    .innerJoin(sealedItems, and(eq(sealedItems.spaceId, jarPulls.spaceId), eq(sealedItems.id, jarPulls.itemId)))
    .where(eq(jarPulls.itemId, itemId));
  if (!row || row.deletedAt) throw new JarError(404, "not_found");
  if (row.author === me.userId) throw new JarError(403, "not_your_jar");
  if (row.pulledAt) return { itemId, pulledAt: row.pulledAt.toISOString() };
  await db.update(jarPulls).set({ pulledAt: now }).where(and(eq(jarPulls.itemId, itemId), isNull(jarPulls.pulledAt)));
  return { itemId, pulledAt: now.toISOString() };
}

/** The jar note an item is, if it is one: `{ ownerId }` (the author's partner). */
/** Whether an item is a jar note (it has its jar_pulls row): push/held.js tells no writer of one. */
export async function isJarNote(db, itemId) {
  const [row] = await db.select({ itemId: jarPulls.itemId }).from(jarPulls).where(eq(jarPulls.itemId, itemId));
  return Boolean(row);
}

async function jarNoteOf(db, itemId) {
  const [row] = await db
    .select({ author: sealedItems.authorUserId })
    .from(jarPulls)
    .innerJoin(sealedItems, and(eq(sealedItems.spaceId, jarPulls.spaceId), eq(sealedItems.id, jarPulls.itemId)))
    .where(eq(jarPulls.itemId, itemId));
  if (!row) return null;
  const ownerId = await partnerOf(db, row.author);
  return ownerId ? { ownerId } : null;
}

/**
 * Held items (push/held.js) ask this before their push: a jar note released with others is
 * announced once. True when the item's push should go (and, for a jar note, it's the
 * announcement); false when another note of the same release already told its owner.
 */
export async function announceRelease(db, item, now = new Date()) {
  const jar = await jarNoteOf(db, item.id);
  if (!jar) return true;
  const releasedAt = item.visibleAt ?? now;
  await db.insert(jars).values({ ownerId: jar.ownerId }).onConflictDoNothing();
  // One compare-and-set: only the first note of a release moves `announced_at` past it.
  const moved = await db
    .update(jars)
    .set({ announcedAt: now })
    .where(and(eq(jars.ownerId, jar.ownerId), or(isNull(jars.announcedAt), lt(jars.announcedAt, releasedAt))))
    .returning({ ownerId: jars.ownerId });
  return moved.length > 0;
}

/**
 * The evening reminder: once a day, from 19:00 in the owner's time zone and outside their quiet
 * hours, when a note released today is still undrawn, its content push goes again (the phone words
 * it as the jar's). Returns the reminders sent, as { ownerId, itemId }.
 */
export async function remindJars(db, { now = new Date(), push } = {}) {
  const rows = await db.select().from(jars);
  if (!rows.length) return [];
  const people = await quietSettings(db, rows.map((r) => r.ownerId));
  const out = [];
  for (const jar of rows) {
    const person = people[jar.ownerId];
    // Without their zone there is no evening to remind them in (request 498).
    if (!person?.tz) continue;
    const { tz } = person;
    if (zonedParts(now, tz).hour < JAR_REMINDER_HOUR || inQuietHours(person, now)) continue;
    const today = localDay(now, tz);
    if (jar.remindedAt && localDay(jar.remindedAt, tz) === today) continue;
    const start = zonedInstant(today, 0, 0, tz);
    const [undrawn] = await db
      .select({ id: sealedItems.id })
      .from(jarPulls)
      .innerJoin(sealedItems, and(eq(sealedItems.spaceId, jarPulls.spaceId), eq(sealedItems.id, jarPulls.itemId)))
      .where(and(isNull(jarPulls.pulledAt), isNull(sealedItems.deletedAt), lte(sealedItems.visibleAt, now), gt(sealedItems.visibleAt, start), ne(sealedItems.authorUserId, jar.ownerId)))
      .orderBy(asc(sealedItems.visibleAt))
      .limit(1);
    if (!undrawn) continue;
    const claimed = await db
      .update(jars)
      .set({ remindedAt: now })
      .where(and(eq(jars.ownerId, jar.ownerId), or(isNull(jars.remindedAt), lt(jars.remindedAt, start))))
      .returning({ ownerId: jars.ownerId });
    if (!claimed.length) continue;
    if (push) await push(db, { itemId: undrawn.id, now });
    out.push({ ownerId: jar.ownerId, itemId: undrawn.id });
  }
  return out;
}

/** A deleted item leaves the jar (its row goes with it). */
export async function forgetJarNotes(db, itemIds) {
  if (!itemIds.length) return 0;
  const gone = await db.delete(jarPulls).where(inArray(jarPulls.itemId, itemIds)).returning({ id: jarPulls.itemId });
  return gone.length;
}
