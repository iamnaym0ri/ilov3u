// Who is in which space (ACCOUNTS.md sections 3-7). A person has at most one active space; after
// leaving, the closed space stays readable for 7 days (lib/spaceLife.js), and a person with no
// active space reads that one, read-only.

import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import * as schema from "./schema.js";

/**
 * A row whose person (`userIdColumn`) is active (#352 item 5): a suspended account hears nothing,
 * no app, widget or web push, until it's lifted. Every push's targets carry it.
 */
export const personIsActive = (userIdColumn) => sql`exists (select 1 from ${schema.users} where ${schema.users.id} = ${userIdColumn} and ${schema.users.status} = 'active')`;

/**
 * Someone's space as their session sees it: the active one, or else the space they most recently
 * left while it is still in its 7 days (`readOnly`). Null with neither, or for an inactive account.
 * { userId, spaceId, seat, tz, partnerId, partnerSeat, partnerTz, spaceStatus, readOnly }
 */
export async function currentSpaceOf(db, userId, now = new Date()) {
  const active = await membershipOf(db, userId);
  if (active) return active;
  if (!userId) return null;
  const [left] = await db
    .select({ spaceId: schema.spaceMembers.spaceId, seat: schema.spaceMembers.seat, tz: schema.users.tz, status: schema.users.status })
    .from(schema.spaceMembers)
    .innerJoin(schema.users, eq(schema.users.id, schema.spaceMembers.userId))
    .innerJoin(schema.spaces, eq(schema.spaces.id, schema.spaceMembers.spaceId))
    .where(and(eq(schema.spaceMembers.userId, userId), eq(schema.spaces.status, "closing"), gt(schema.spaces.deleteAfter, now)))
    .orderBy(desc(schema.spaces.closedAt))
    .limit(1);
  if (!left || left.status !== "active") return null;
  const members = await db
    .select({ userId: schema.spaceMembers.userId, seat: schema.spaceMembers.seat, tz: schema.users.tz })
    .from(schema.spaceMembers)
    .innerJoin(schema.users, eq(schema.users.id, schema.spaceMembers.userId))
    .where(eq(schema.spaceMembers.spaceId, left.spaceId));
  const partner = members.find((m) => m.userId !== userId) ?? null;
  return { userId, spaceId: left.spaceId, seat: left.seat, tz: left.tz, partnerId: partner?.userId ?? null, partnerSeat: partner?.seat ?? null, partnerTz: partner?.tz ?? null, spaceStatus: "closing", readOnly: true };
}

/** Someone's active membership: their space, seat and partner, plus their own settings. */
export async function membershipOf(db, userId, { suspendedToo = false } = {}) {
  if (!userId) return null;
  const [mine] = await db
    .select({ spaceId: schema.spaceMembers.spaceId, seat: schema.spaceMembers.seat, tz: schema.users.tz, status: schema.users.status, spaceStatus: schema.spaces.status })
    .from(schema.spaceMembers)
    .innerJoin(schema.users, eq(schema.users.id, schema.spaceMembers.userId))
    .innerJoin(schema.spaces, eq(schema.spaces.id, schema.spaceMembers.spaceId))
    .where(and(eq(schema.spaceMembers.userId, userId), isNull(schema.spaceMembers.leftAt)))
    .limit(1);
  // A suspended account counts only for its own deletion (lib/account.js deleteAccount).
  const live = mine && (mine.status === "active" || (suspendedToo && mine.status === "suspended"));
  if (!live || mine.spaceStatus !== "active") return null;
  const members = await db
    .select({ userId: schema.spaceMembers.userId, seat: schema.spaceMembers.seat, tz: schema.users.tz })
    .from(schema.spaceMembers)
    .innerJoin(schema.users, eq(schema.users.id, schema.spaceMembers.userId))
    .where(and(eq(schema.spaceMembers.spaceId, mine.spaceId), isNull(schema.spaceMembers.leftAt)));
  const partner = members.find((m) => m.userId !== userId) ?? null;
  return {
    userId,
    spaceId: mine.spaceId,
    seat: mine.seat,
    tz: mine.tz,
    partnerId: partner?.userId ?? null,
    partnerSeat: partner?.seat ?? null,
    partnerTz: partner?.tz ?? null,
    spaceStatus: "active",
    readOnly: false,
  };
}

/** The active people of a space, with their seats and time zones. */
export async function membersOf(db, spaceId) {
  return db
    .select({ userId: schema.spaceMembers.userId, seat: schema.spaceMembers.seat, tz: schema.users.tz })
    .from(schema.spaceMembers)
    .innerJoin(schema.users, eq(schema.users.id, schema.spaceMembers.userId))
    .where(and(eq(schema.spaceMembers.spaceId, spaceId), isNull(schema.spaceMembers.leftAt)));
}

/** A person's own time zone (users.tz), or null for the default. */
export async function userTz(db, userId) {
  if (!userId) return null;
  const [row] = await db.select({ tz: schema.users.tz }).from(schema.users).where(eq(schema.users.id, userId));
  return row?.tz ?? null;
}

/**
 * Remembers the zone a person's phone reports (users.tz), so their days follow them. Only real IANA
 * names; anything else keeps what was there.
 */
export async function rememberTz(db, userId, tz) {
  if (!userId || typeof tz !== "string" || !tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
  } catch {
    return false;
  }
  const updated = await db
    .update(schema.users)
    .set({ tz, updatedAt: new Date() })
    .where(and(eq(schema.users.id, userId), sql`${schema.users.tz} IS DISTINCT FROM ${tz}`))
    .returning({ id: schema.users.id });
  return updated.length > 0;
}

