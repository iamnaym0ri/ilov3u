// A space's life after pairing (ACCOUNTS.md sections 3, 6 and 7; ENCRYPTION.md section 8):
// leaving (and blocking), the 7 read-only days, reopening, and the daily delete.
//
// - Leaving closes the space for both at once: status `closing`, both memberships end, and
//   `delete_after` is 7 days on. Either person still reads it (auth/session.js answers every change
//   with `space_closed`), and either may pair with someone new meanwhile.
// - Within the 7 days whoever left may ask to reopen; the partner accepts or declines. Accepting
//   brings both back with a fresh MLS group (the old group's state is gone on every device; items
//   come back from the key backups). Not after a block, and not if either is now in another space.
// - The daily job deletes closed spaces once their 7 days are over: the group, inboxes and
//   GroupInfo, items and their stored files, both people's backup records, and the space and member
//   rows (everything a space holds cascades from `spaces`). Blocks and reports stay.

import { and, eq, inArray, isNull, lte, or, sql } from "drizzle-orm";
import { schema } from "../db/client.js";
import { forSpace } from "../db/space.js";
import { membershipOf } from "../db/members.js";
import { subHash } from "../auth/apple.js";
import { errorLabel } from "./logSafe.js";
import { spacePrefix, storage } from "./storage.js";
import { publish } from "./realtime.js";
import { heldSpaceIds } from "./holds.js";

const { blocks, spaceMembers, spaces, userIdentities } = schema;

export const GRACE_DAYS = 7;

export class SpaceError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
const fail = (status, code, extra) => {
  throw new SpaceError(status, code, extra);
};

// ---------- Blocks ----------

/** The keyed hashes of a person's Apple `sub`s (owner's call: a block outlives the account). */
async function subHashesOf(db, userId) {
  if (!userId) return [];
  const rows = await db.select({ sub: userIdentities.appleSub }).from(userIdentities).where(and(eq(userIdentities.userId, userId), eq(userIdentities.method, "apple")));
  return rows.map((r) => r.sub).filter(Boolean).map(subHash);
}

const matches = (idColumn, hashColumn, userId, hashes) =>
  hashes.length ? or(eq(idColumn, userId), sql`${hashColumn} ?| array[${sql.join(hashes.map((h) => sql`${h}`), sql`, `)}]::text[]`) : eq(idColumn, userId);

/** Whether either of two people has blocked the other (by account, or by Apple `sub` after a re-made account). */
export async function isBlocked(db, a, b) {
  if (!a || !b) return false;
  const [ha, hb] = await Promise.all([subHashesOf(db, a), subHashesOf(db, b)]);
  const [row] = await db
    .select({ id: blocks.id })
    .from(blocks)
    .where(
      or(
        and(matches(blocks.blockerId, blocks.blockerSubHashes, a, ha), matches(blocks.blockedId, blocks.blockedSubHashes, b, hb)),
        and(matches(blocks.blockerId, blocks.blockerSubHashes, b, hb), matches(blocks.blockedId, blocks.blockedSubHashes, a, ha)),
      ),
    )
    .limit(1);
  return Boolean(row);
}

/** Someone the person has shared a space with (the only people they can block or report). */
export async function sharedASpace(db, userId, otherId) {
  if (!otherId || otherId === userId) return false;
  const mine = db.select({ spaceId: spaceMembers.spaceId }).from(spaceMembers).where(eq(spaceMembers.userId, userId));
  const [row] = await db.select({ userId: spaceMembers.userId }).from(spaceMembers).where(and(eq(spaceMembers.userId, otherId), inArray(spaceMembers.spaceId, mine))).limit(1);
  return Boolean(row);
}

/** Blocks `blockedId` (idempotent). It stops invites both ways and pairing again. */
export async function block(db, blockerId, blockedId) {
  const [mine, theirs] = await Promise.all([subHashesOf(db, blockerId), subHashesOf(db, blockedId)]);
  await db
    .insert(blocks)
    .values({ blockerId, blockedId, blockerSubHashes: mine, blockedSubHashes: theirs })
    .onConflictDoUpdate({ target: [blocks.blockerId, blocks.blockedId], set: { blockerSubHashes: mine, blockedSubHashes: theirs } });
  // Their open invites to each other can't be used any more either (isBlocked checks at accept).
  return { ok: true };
}

/** Lifts one's own block. */
export async function unblock(db, blockerId, blockedId) {
  const gone = await db.delete(blocks).where(and(eq(blocks.blockerId, blockerId), eq(blocks.blockedId, blockedId))).returning({ id: blocks.id });
  return { ok: gone.length > 0 };
}

/** The people one has blocked. */
export async function blockedBy(db, blockerId) {
  const rows = await db.select({ userId: blocks.blockedId, createdAt: blocks.createdAt }).from(blocks).where(eq(blocks.blockerId, blockerId));
  return rows.filter((r) => r.userId).map((r) => ({ userId: r.userId, createdAt: r.createdAt.toISOString() }));
}

// ---------- Leaving ----------

/**
 * Leaves the space (`me`: an active membership, db/members.js): it closes for both at once, and is
 * deleted after 7 days. With `block`, the partner is blocked too.
 */
export async function leaveSpace(db, me, { block: alsoBlock = false, now = new Date() } = {}) {
  if (!me?.spaceId || me.readOnly) fail(409, "not_in_space");
  const deleteAfter = new Date(now.getTime() + GRACE_DAYS * 86_400_000);
  const closed = await db
    .update(spaces)
    .set({ status: "closing", closedAt: now, deleteAfter, closedBy: me.userId, closedReason: "left", reopenRequestedAt: null })
    .where(and(eq(spaces.id, me.spaceId), eq(spaces.status, "active")))
    .returning({ id: spaces.id });
  if (!closed.length) fail(409, "not_in_space");
  await db.update(spaceMembers).set({ leftAt: now }).where(and(eq(spaceMembers.spaceId, me.spaceId), isNull(spaceMembers.leftAt)));
  if (alsoBlock && me.partnerId) await block(db, me.userId, me.partnerId);
  await publish(me.spaceId, "space", { status: "closing", deleteAfter: deleteAfter.toISOString() }).catch(() => {});
  return { status: "closing", deleteAfter: deleteAfter.toISOString(), blocked: Boolean(alsoBlock && me.partnerId) };
}

/**
 * Moderation closes a space (lists/100 A4, the legal audit's gap 3; lib/moderation.js): as if both
 * had left, so its 7 read-only days start for both, and with nobody as the one who left, nobody can
 * ask to reopen it. Returns `{ status, deleteAfter }`, or null when it wasn't active.
 */
export async function closeSpaceForModeration(db, spaceId, now = new Date()) {
  const deleteAfter = new Date(now.getTime() + GRACE_DAYS * 86_400_000);
  const closed = await db
    .update(spaces)
    .set({ status: "closing", closedAt: now, deleteAfter, closedBy: null, closedReason: "moderation", reopenRequestedAt: null })
    .where(and(eq(spaces.id, spaceId), eq(spaces.status, "active")))
    .returning({ id: spaces.id });
  if (!closed.length) return null;
  await db.update(spaceMembers).set({ leftAt: now }).where(and(eq(spaceMembers.spaceId, spaceId), isNull(spaceMembers.leftAt)));
  await publish(spaceId, "space", { status: "closing", deleteAfter: deleteAfter.toISOString(), closedByUs: true }).catch(() => {});
  return { status: "closing", deleteAfter: deleteAfter.toISOString() };
}

async function closingSpace(db, me, now) {
  if (!me?.readOnly) fail(409, "not_closed");
  const [space] = await db.select().from(spaces).where(eq(spaces.id, me.spaceId));
  if (!space || space.status !== "closing" || !(space.deleteAfter > now)) fail(409, "not_closed");
  return space;
}

/** Whoever left asks to reopen (within the 7 days, without a block). */
export async function requestReopen(db, me, now = new Date()) {
  const space = await closingSpace(db, me, now);
  if (space.closedBy !== me.userId) fail(403, "not_yours");
  if (await isBlocked(db, me.userId, me.partnerId)) fail(409, "blocked");
  await db.update(spaces).set({ reopenRequestedAt: now }).where(eq(spaces.id, space.id));
  await publish(space.id, "space", { status: "closing", reopenRequested: true }).catch(() => {});
  return { reopenRequested: true };
}

/** The partner accepts: both are back, with a new MLS group to make. */
export async function acceptReopen(db, me, now = new Date()) {
  const space = await closingSpace(db, me, now);
  if (space.closedBy === me.userId) fail(403, "not_yours");
  if (!space.reopenRequestedAt) fail(409, "no_request");
  if (await isBlocked(db, me.userId, me.partnerId)) fail(409, "blocked");
  if ((await membershipOf(db, me.userId)) || (await membershipOf(db, me.partnerId))) fail(409, "in_another_space");
  await db.transaction(async (tx) => {
    await tx
      .update(spaces)
      .set({ status: "active", closedAt: null, deleteAfter: null, closedBy: null, closedReason: null, reopenRequestedAt: null, mlsGroupId: null, epoch: 0, groupInfo: null })
      .where(eq(spaces.id, space.id));
    await tx.update(spaceMembers).set({ leftAt: null }).where(eq(spaceMembers.spaceId, space.id));
    // The old group is gone on every device: a fresh one starts at epoch 0.
    const scoped = forSpace(tx, space.id);
    await scoped.delete(schema.mlsCommits);
    await scoped.delete(schema.mlsInbox);
  });
  await publish(space.id, "space", { status: "active", reopened: true }).catch(() => {});
  return { status: "active" };
}

/** The partner declines. */
export async function declineReopen(db, me, now = new Date()) {
  const space = await closingSpace(db, me, now);
  if (space.closedBy === me.userId) fail(403, "not_yours");
  await db.update(spaces).set({ reopenRequestedAt: null }).where(eq(spaces.id, space.id));
  return { reopenRequested: false };
}

// ---------- The daily delete ----------

/**
 * Deletes every closed space whose 7 days are over, except those an active legal hold keeps
 * (lib/holds.js: they wait, unseen by either person, until it's lifted or its year ends). Returns
 * how many were due.
 */
export async function deleteClosedSpaces(db, now = new Date()) {
  const due = await db.select({ id: spaces.id }).from(spaces).where(and(eq(spaces.status, "closing"), lte(spaces.deleteAfter, now)));
  const held = due.length ? await heldSpaceIds(db, now) : new Set();
  let deleted = 0;
  for (const { id } of due) {
    if (held.has(id)) continue;
    // Stored files first, through the storage adapter (lib/storage.js): the whole spaces/<id>/
    // folder. If storage can't be reached, the space waits for the next day's run.
    try {
      await storage().removePrefix(spacePrefix(id));
    } catch (error) {
      // No store configured means no file was ever stored (uploads need one): nothing to remove.
      if (error?.status !== 503) {
        console.warn("[spaces] files not removed yet", errorLabel(error));
        continue;
      }
    }
    const gone = await db.delete(spaces).where(and(eq(spaces.id, id), eq(spaces.status, "closing"))).returning({ id: spaces.id });
    deleted += gone.length;
  }
  // The spaces actually deleted: not one a legal hold keeps, or one whose files are still there.
  return deleted;
}

/** A space as its person sees it, for GET /space. */
export async function spaceView(db, me, now = new Date()) {
  const [space] = await db.select().from(spaces).where(eq(spaces.id, me.spaceId));
  if (!space) return null;
  return {
    id: space.id,
    status: space.status,
    readOnly: Boolean(me.readOnly),
    me: { id: me.userId, seat: me.seat },
    partner: me.partnerId ? { id: me.partnerId, seat: me.partnerSeat } : null,
    group: { founded: Boolean(space.mlsGroupId), epoch: space.epoch },
    ...(space.status === "closing"
      ? {
          closedAt: space.closedAt?.toISOString() ?? null,
          deleteAfter: space.deleteAfter?.toISOString() ?? null,
          leftByMe: space.closedBy === me.userId,
          // ilov3u closed it after a report (lib/moderation.js closeSpace): neither of them left.
          closedByUs: space.closedReason === "moderation",
          reopenRequested: Boolean(space.reopenRequestedAt),
          canReopen: space.closedBy === me.userId && space.deleteAfter > now,
        }
      : {}),
  };
}
