// Pairing invites (ACCOUNTS.md section 3; the crypto is ENCRYPTION.md section 2 and Appendix B).
//
// The inviter's app makes a 128-bit secret and, through the core, derives the invite id (the only
// part the server sees), seals its card (name and picture) with the card key, and makes its offer
// (account key and MAC). It uploads { id, card, offer }; the link carries the secret in its
// fragment. The partner's app derives the same id from the link, fetches card and offer, checks
// the offer's MAC, and accepts with its reply (its own account key and MAC). The server makes the
// space (inviter seat a, joiner seat b) and keeps the reply for the inviter, whose device then
// founds the MLS group.
//
// An invite lasts 24 hours; an App Review invite (the ops key's, phase 6b) 14 days. Limits: 3 open
// invites per person and 10 a day; accepting 10 tries an hour per account and 30
// per IP. An unknown invite answers exactly as an expired, used or cancelled one, and so does one
// between blocked people. Someone in a space can't invite or accept.

import { and, count, eq, gt, gte, isNull, lt, or } from "drizzle-orm";
import { schema } from "../db/client.js";
import { membershipOf } from "../db/members.js";
import { isBlocked } from "./spaceLife.js";
import { publish } from "./realtime.js";
import { later } from "../push/content.js";
import { pushPaired } from "../push/paired.js";

const { invites, inviteAttempts, spaceMembers, spaces } = schema;

export const INVITE_HOURS = 24;
export const MAX_OPEN = 3;
export const MAX_PER_DAY = 10;
export const ACCEPTS_PER_HOUR_ACCOUNT = 10;
export const ACCEPTS_PER_HOUR_IP = 30;
// The invite id: 16 bytes, as 32 lowercase hex characters (the core's derivation).
export const INVITE_ID = /^[0-9a-f]{32}$/;

export class InviteError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
const fail = (status, code, extra) => {
  throw new InviteError(status, code, extra);
};
// The one answer for every invite that can't be used, whatever the reason.
const gone = () => fail(404, "invite_gone");

const usable = (now) => and(isNull(invites.acceptedAt), isNull(invites.canceledAt), gt(invites.expiresAt, now));

/** Makes an invite. `me` is { userId }. */
export async function createInvite(db, me, { id, card, offer }, now = new Date()) {
  if (!INVITE_ID.test(id)) fail(400, "bad_invite");
  if (await membershipOf(db, me.userId)) fail(409, "in_space");
  const [{ open }] = await db.select({ open: count() }).from(invites).where(and(eq(invites.inviterId, me.userId), usable(now)));
  if (open >= MAX_OPEN) fail(429, "too_many_open");
  const [{ today }] = await db.select({ today: count() }).from(invites).where(and(eq(invites.inviterId, me.userId), gt(invites.createdAt, new Date(now.getTime() - 86_400_000))));
  if (today >= MAX_PER_DAY) fail(429, "too_many_today");
  const expiresAt = new Date(now.getTime() + INVITE_HOURS * 3_600_000);
  const made = await db.insert(invites).values({ id, inviterId: me.userId, card, offer, createdAt: now, expiresAt }).onConflictDoNothing().returning({ id: invites.id });
  if (!made.length) fail(409, "invite_exists");
  return { id, expiresAt: expiresAt.toISOString() };
}

/** Cancels one's own unused invite. */
export async function cancelInvite(db, me, id, now = new Date()) {
  const done = await db
    .update(invites)
    .set({ canceledAt: now })
    .where(and(eq(invites.id, String(id)), eq(invites.inviterId, me.userId), isNull(invites.acceptedAt), isNull(invites.canceledAt)))
    .returning({ id: invites.id });
  if (!done.length) gone();
  return { ok: true };
}

/** One's own invites still open (for the invite screen). */
export async function openInvites(db, me, now = new Date()) {
  const rows = await db.select({ id: invites.id, createdAt: invites.createdAt, expiresAt: invites.expiresAt }).from(invites).where(and(eq(invites.inviterId, me.userId), usable(now)));
  return rows.map((r) => ({ id: r.id, createdAt: r.createdAt.toISOString(), expiresAt: r.expiresAt.toISOString() }));
}

/**
 * Reads an invite. The inviter sees its state (and, once accepted, the joiner's reply). Anyone else
 * sees the sealed card and the offer while it's usable, and "gone" otherwise (blocks included).
 */
export async function readInvite(db, me, id, now = new Date()) {
  if (!INVITE_ID.test(String(id))) gone();
  const [row] = await db.select().from(invites).where(eq(invites.id, id));
  if (!row) gone();
  if (row.inviterId === me.userId) {
    return {
      id: row.id,
      mine: true,
      expiresAt: row.expiresAt.toISOString(),
      canceled: Boolean(row.canceledAt),
      accepted: Boolean(row.acceptedAt),
      ...(row.acceptedAt ? { reply: row.reply, spaceId: row.spaceId, partnerId: row.acceptedBy } : {}),
    };
  }
  if (row.acceptedAt || row.canceledAt || row.expiresAt <= now) gone();
  if (await isBlocked(db, me.userId, row.inviterId)) gone();
  return { id: row.id, mine: false, card: row.card, offer: row.offer, expiresAt: row.expiresAt.toISOString() };
}

/** Whether this account or IP has used up its accept tries (and counts this one if not). */
async function overTheLimit(db, userId, ipHash, now) {
  const hourAgo = new Date(now.getTime() - 3_600_000);
  const [[mine], [fromIp]] = await Promise.all([
    db.select({ n: count() }).from(inviteAttempts).where(and(eq(inviteAttempts.userId, userId), gte(inviteAttempts.at, hourAgo))),
    db.select({ n: count() }).from(inviteAttempts).where(and(eq(inviteAttempts.ipHash, ipHash), gte(inviteAttempts.at, hourAgo))),
  ]);
  return mine.n >= ACCEPTS_PER_HOUR_ACCOUNT || fromIp.n >= ACCEPTS_PER_HOUR_IP;
}

/**
 * Accepts an invite with the joiner's reply: makes the space (inviter in seat a), once. Returns
 * { spaceId, partnerId }.
 */
export async function acceptInvite(db, me, id, { reply }, { ipHash, now = new Date() } = {}) {
  if (await overTheLimit(db, me.userId, ipHash, now)) fail(429, "rate_limited");
  const attempt = async (ok) => db.insert(inviteAttempts).values({ userId: me.userId, ipHash, ok, at: now });
  try {
    if (!INVITE_ID.test(String(id))) gone();
    const [row] = await db.select().from(invites).where(eq(invites.id, id));
    if (!row || row.acceptedAt || row.canceledAt || row.expiresAt <= now) gone();
    if (row.inviterId === me.userId) fail(409, "own_invite");
    if (await isBlocked(db, me.userId, row.inviterId)) gone();
    if (await membershipOf(db, me.userId)) fail(409, "in_space");
    if (await membershipOf(db, row.inviterId)) gone();
    const spaceId = await db.transaction(async (tx) => {
      // Single use: only the first accept stamps it.
      const taken = await tx
        .update(invites)
        .set({ acceptedAt: now, acceptedBy: me.userId, reply })
        .where(and(eq(invites.id, id), usable(now)))
        .returning({ id: invites.id });
      if (!taken.length) gone();
      const [space] = await tx.insert(spaces).values({}).returning({ id: spaces.id });
      await tx.insert(spaceMembers).values([
        { spaceId: space.id, userId: row.inviterId, seat: "a", joinedAt: now },
        { spaceId: space.id, userId: me.userId, seat: "b", joinedAt: now },
      ]);
      await tx.update(invites).set({ spaceId: space.id }).where(eq(invites.id, id));
      // Both are in a space now: their other open invites end.
      await tx
        .update(invites)
        .set({ canceledAt: now })
        .where(and(or(eq(invites.inviterId, row.inviterId), eq(invites.inviterId, me.userId)), usable(now)));
      return space.id;
    });
    await attempt(true);
    // The inviter's devices learn it from the space's channel (and GET /space's pairing).
    await publish(spaceId, "space", { status: "active", paired: true }).catch(() => {});
    // A closed app doesn't hear the channel: the inviter's own devices get a notification too. After
    // the answer, its errors caught (push/content.js later), so it can't fail or slow the accept.
    later(pushPaired(db, row.inviterId));
    return { spaceId, partnerId: row.inviterId };
  } catch (error) {
    if (error instanceof InviteError && error.status !== 429) await attempt(false);
    throw error;
  }
}

/** How long an App Review invite stays open (phase 6b). */
export const REVIEW_INVITE_DAYS = 14;

/**
 * An App Review invite (phase 6b, docs/deploy.md "App Review"): the owner makes an ordinary invite
 * in the app, signed in as the demo account, and the ops key (POST /api/admin/review-invites, by
 * scripts/moderation/review-invite.mjs, which works out the id from the link on the laptop) keeps it
 * open 14 days instead of 24 hours. It is still single use, and the link's secret never reaches the
 * server. Returns { id, expiresAt }.
 */
export async function makeReviewInvite(db, id, now = new Date()) {
  if (!INVITE_ID.test(String(id))) fail(400, "bad_invite");
  const expiresAt = new Date(now.getTime() + REVIEW_INVITE_DAYS * 86_400_000);
  const [row] = await db.update(invites).set({ expiresAt, review: true }).where(and(eq(invites.id, id), usable(now))).returning({ id: invites.id });
  if (!row) gone();
  return { id: row.id, expiresAt: expiresAt.toISOString() };
}

/**
 * The pairing the inviter's device still has to finish (GET /space): the accepted invite's reply,
 * until the space's MLS group is founded.
 */
export async function pendingPairing(db, me) {
  // The query below finds it by inviter, so the person who accepted never gets one.
  const [space] = await db.select({ groupId: spaces.mlsGroupId }).from(spaces).where(eq(spaces.id, me.spaceId));
  if (!space || space.groupId) return null;
  const [row] = await db.select({ id: invites.id, reply: invites.reply }).from(invites).where(and(eq(invites.spaceId, me.spaceId), eq(invites.inviterId, me.userId)));
  return row?.reply ? { inviteId: row.id, reply: row.reply } : null;
}

/**
 * Old invites and accept tries (the daily job): unused ones a day after they expire, used ones
 * after 30 days (their sealed card and keys aren't needed once the group is founded), tries after
 * a day.
 */
export async function pruneInvites(db, now = new Date()) {
  const dayAgo = new Date(now.getTime() - 86_400_000);
  const monthAgo = new Date(now.getTime() - 30 * 86_400_000);
  const a = await db
    .delete(invites)
    .where(or(and(isNull(invites.acceptedAt), lt(invites.expiresAt, dayAgo)), lt(invites.acceptedAt, monthAgo)))
    .returning({ id: invites.id });
  const b = await db.delete(inviteAttempts).where(lt(inviteAttempts.at, dayAgo)).returning({ id: inviteAttempts.id });
  return a.length + b.length;
}
