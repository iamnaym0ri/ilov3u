// The delivery service (docs/design/ENCRYPTION.md sections 2-4; phase 3c).
//
// The server relays and keeps sealed envelopes only: MLS messages, key packages, GroupInfo, item
// ciphertexts, key backup records, vaults and locations. It opens none of them. What it does decide:
// - one commit per epoch: the first to arrive wins; a commit made in an older epoch gets a 409;
// - each device's inbox, in order, deleted on ack (the exact entries read) and dropped after 30 days;
// - one order per space: every transaction that takes a `seq` (an item change or an inbox entry)
//   holds the space's seq lock (lockSeq) from before it takes one until it commits, so a lower seq
//   never commits after a higher one and a reader paging by seq never moves past a change still to
//   come (phase 5d, QC F1);
// - an item's latest version only, a tombstone after a delete, a view-once item's ciphertext gone
//   once viewed, and an item held back from the partner's devices until its `visible_at`;
// - a removed device's session ends with the commit that removes it (its device row is revoked);
// - a device a commit removes for being away (phase 6c, ENCRYPTION.md §12.4: no new leaf for 30
//   days, which every member checks) stays signed in, isn't handed that commit, and is marked
//   `away_at` until it rejoins as itself (self-heal) and commits again.
//
// Every function takes `db`, a db.forSpace handle (server/db/space.js), and `me`, the signed-in
// person (auth/session.js), plus `deviceId` where a device acts.

import { and, asc, eq, gt, inArray, isNotNull, isNull, lt, max, ne, or, sql } from "drizzle-orm";
import { schema } from "../db/client.js";
import { env } from "../env.js";
import { attachObjects, releaseItemObjects, removeObjects } from "./mediaObjects.js";
import { CertificateError, checkDeviceCertificate } from "./certificates.js";
import { revokeDevices as endDevices } from "../auth/tokens.js";
import { publish } from "./realtime.js";

const { devices, jarPulls, keyBackups, keyPackages, locations, mediaObjects, mlsCommits, mlsInbox, sealedItems, spaceMembers, spaces, users, vaults } = schema;


/** A device seen (its app's session) within this long can't be named away (QC6 F10). */
export const AWAY_SEEN_MS = 28 * 86_400_000;
export const ONE_TIME_KEY_PACKAGES = 10;
export const INBOX_DAYS = 30;
export const LOCATION_HOURS = 24;
const INBOX_PAGE = 200;
const CHANGES_PAGE = 200;

/** A refusal the routes turn into an HTTP answer. */
export class DeliveryError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
const fail = (status, code, extra) => {
  throw new DeliveryError(status, code, extra);
};

const daysAgo = (days, now = new Date()) => new Date(now.getTime() - days * 86_400_000);
const hoursAgo = (hours, now = new Date()) => new Date(now.getTime() - hours * 3_600_000);

// ---------- Devices ----------

/** The space's people (user ids), active only. */
async function peopleIn(db) {
  const rows = await db
    .select({ userId: spaceMembers.userId })
    .from(spaceMembers)
    .where(and(eq(spaceMembers.spaceId, db.spaceId), isNull(spaceMembers.leftAt)));
  return rows.map((r) => r.userId);
}

/** The space's live devices: every unrevoked device of its people. */
export async function spaceDevices(db, { withCertificates = false } = {}) {
  const people = await peopleIn(db);
  if (!people.length) return [];
  return db
    .select({ id: devices.id, userId: devices.userId, ...(withCertificates ? { certificate: devices.mlsCertificate } : {}) })
    .from(devices)
    .where(and(inArray(devices.userId, people), isNull(devices.revokedAt), sql`${devices.mlsCertificate} IS NOT NULL`))
    .orderBy(asc(devices.createdAt), asc(devices.id));
}

/** The device a request names, if it is this person's and live; else null. */
export async function liveDevice(db, me, deviceId) {
  if (!deviceId) return null;
  const [row] = await db
    .select({ id: devices.id, revokedAt: devices.revokedAt })
    .from(devices)
    .where(and(eq(devices.id, deviceId), eq(devices.userId, me.userId)));
  if (!row) return null;
  return row.revokedAt ? { revoked: true } : { id: row.id };
}

/**
 * Registers the certificate of the device this session signed in on (its id is the MLS device id;
 * the row was made at sign-in, auth/tokens.js). The server checks the certificate against the
 * account's registered key (lib/certificates.js); every client checks it again.
 */
export async function registerDevice(db, me, { deviceId, certificate, signatureKey, platform, label }) {
  if (deviceId !== me.deviceId) fail(403, "wrong_device");
  const [existing] = await db.select({ userId: devices.userId, revokedAt: devices.revokedAt }).from(devices).where(eq(devices.id, deviceId));
  if (!existing || existing.userId !== me.userId) fail(404, "unknown_device");
  if (existing.revokedAt) fail(403, "revoked");
  const [user] = await db.select({ accountKey: users.accountKey }).from(users).where(eq(users.id, me.userId));
  try {
    checkDeviceCertificate(certificate, { userId: me.userId, deviceId, accountKeyB64: user?.accountKey ?? null, signatureKeyB64: signatureKey });
  } catch (error) {
    if (error instanceof CertificateError) fail(400, "bad_certificate", { reason: error.code });
    throw error;
  }
  await db
    .update(devices)
    .set({ mlsCertificate: certificate, mlsSignatureKey: signatureKey, ...(platform ? { platform } : {}), ...(label ? { label } : {}), lastSeenAt: new Date() })
    .where(eq(devices.id, deviceId));
  return { deviceId };
}

/**
 * Ends devices (auth/tokens.js revokeDevices: sessions, extension keys, push token, key
 * packages), and their inboxes and locations in this space.
 */
async function revokeDevices(db, ids) {
  if (!ids.length) return;
  await endDevices(db, ids);
  await db.delete(mlsInbox).where(inArray(mlsInbox.deviceId, ids));
  await db.delete(locations).where(inArray(locations.deviceId, ids));
}

/** Signing a device of one's own out (it also leaves the group by a proposal another device commits). */
export async function removeOwnDevice(db, me, deviceId) {
  const [row] = await db.select({ userId: devices.userId }).from(devices).where(eq(devices.id, deviceId));
  if (!row || row.userId !== me.userId) fail(404, "not_found");
  await (db.spaceId ? revokeDevices(db, [deviceId]) : endDevices(db, [deviceId]));
  return { ok: true };
}

/** The account key that belongs to this login: set once (starting over replaces it, startOver). */
export async function setAccountKey(db, me, accountKey) {
  const [row] = await db.select({ accountKey: users.accountKey }).from(users).where(eq(users.id, me.userId));
  if (row?.accountKey && row.accountKey !== accountKey) fail(409, "account_key_set");
  if (!row?.accountKey) await db.update(users).set({ accountKey, updatedAt: new Date() }).where(eq(users.id, me.userId));
  return { ok: true };
}

/** Whether `accountKey` is already the account's (a start over that went through, retried). */
export async function isAccountKey(db, me, accountKey) {
  const [row] = await db.select({ accountKey: users.accountKey }).from(users).where(eq(users.id, me.userId));
  return Boolean(row?.accountKey) && row.accountKey === accountKey;
}

/**
 * Starting over without the recovery key (ENCRYPTION.md §4, decision 3): the account's key is
 * replaced by the one this device made, the account's other devices are signed out, and its key
 * backups (wrapped under the old backup key) and vault are deleted. Nothing in the space opens for
 * the new key until the partner, having checked the new safety code in person, restores it: their
 * device commits the new device in and the old ones out (acceptCommit) and sends the item keys over
 * MLS. `db` is the space's handle when the person is in one.
 */
export async function startOver(db, me, accountKey) {
  if (!me.deviceId) fail(400, "device_required");
  return db.transaction(async (tx) => {
    const [row] = await tx.select({ accountKey: users.accountKey }).from(users).where(eq(users.id, me.userId));
    if (row?.accountKey === accountKey) return { ok: true };
    const others = await tx
      .select({ id: devices.id })
      .from(devices)
      .where(and(eq(devices.userId, me.userId), isNull(devices.revokedAt), ne(devices.id, me.deviceId)));
    const ids = others.map((d) => d.id);
    await (tx.spaceId ? revokeDevices(tx, ids) : endDevices(tx, ids));
    await tx.update(devices).set({ mlsCertificate: null, mlsSignatureKey: null }).where(eq(devices.id, me.deviceId));
    if (tx.spaceId) await tx.delete(keyBackups).where(eq(keyBackups.userId, me.userId));
    await tx.delete(vaults).where(eq(vaults.userId, me.userId));
    await tx.update(users).set({ accountKey, updatedAt: new Date() }).where(eq(users.id, me.userId));
    return { ok: true, signedOut: ids.length };
  });
}

/** What a device needs to know about the space: its people's account keys, devices and group. */
export async function spaceState(db, me) {
  const people = await peopleIn(db);
  const keys = people.length ? await db.select({ id: users.id, accountKey: users.accountKey }).from(users).where(inArray(users.id, people)) : [];
  const [space] = await db.select({ groupId: spaces.mlsGroupId, epoch: spaces.epoch, groupInfo: spaces.groupInfo }).from(spaces).where(eq(spaces.id, db.spaceId));
  return {
    spaceId: db.spaceId,
    me: me.userId,
    partner: me.partnerId ?? null,
    accountKeys: Object.fromEntries(keys.map((k) => [k.id, k.accountKey ?? null])),
    devices: await spaceDevices(db, { withCertificates: true }),
    groupId: space?.groupId ?? null,
    epoch: space?.epoch ?? 0,
    groupInfo: space?.groupInfo ?? null,
  };
}

// ---------- Key packages ----------

/** A device uploads one-time key packages (kept up to 10) and its last-resort one (replaced). */
export async function uploadKeyPackages(db, deviceId, { keyPackages: oneTime = [], lastResort }) {
  const [{ count }] = await db.select({ count: sql`count(*)::int` }).from(keyPackages).where(and(eq(keyPackages.deviceId, deviceId), eq(keyPackages.lastResort, false)));
  const room = Math.max(0, ONE_TIME_KEY_PACKAGES - count);
  const rows = oneTime.slice(0, room).map((keyPackage) => ({ deviceId, keyPackage }));
  if (rows.length) await db.insert(keyPackages).values(rows);
  if (lastResort) {
    await db.delete(keyPackages).where(and(eq(keyPackages.deviceId, deviceId), eq(keyPackages.lastResort, true)));
    await db.insert(keyPackages).values({ deviceId, keyPackage: lastResort, lastResort: true });
  }
  return { count: count + rows.length };
}

export async function keyPackageCount(db, deviceId) {
  const [{ count }] = await db.select({ count: sql`count(*)::int` }).from(keyPackages).where(and(eq(keyPackages.deviceId, deviceId), eq(keyPackages.lastResort, false)));
  return { count };
}

/**
 * Hands out one key package of a device in this space: a one-time one, deleted as it goes, or
 * the last-resort one, which stays.
 */
export async function claimKeyPackage(db, targetDeviceId) {
  const live = await spaceDevices(db);
  if (!live.some((d) => d.id === targetDeviceId)) fail(404, "not_found");
  return db.transaction(async (tx) => {
    const [oneTime] = await tx
      .select({ id: keyPackages.id, keyPackage: keyPackages.keyPackage })
      .from(keyPackages)
      .where(and(eq(keyPackages.deviceId, targetDeviceId), eq(keyPackages.lastResort, false)))
      .orderBy(asc(keyPackages.id))
      .limit(1)
      .for("update", { skipLocked: true });
    if (oneTime) {
      const gone = await tx.delete(keyPackages).where(eq(keyPackages.id, oneTime.id)).returning({ id: keyPackages.id });
      if (gone.length) return { deviceId: targetDeviceId, keyPackage: oneTime.keyPackage, lastResort: false };
    }
    const [last] = await tx.select({ keyPackage: keyPackages.keyPackage }).from(keyPackages).where(and(eq(keyPackages.deviceId, targetDeviceId), eq(keyPackages.lastResort, true)));
    if (!last) fail(404, "no_key_package");
    return { deviceId: targetDeviceId, keyPackage: last.keyPackage, lastResort: true };
  });
}

// ---------- Commits and messages ----------

// ---------- One order per space ----------

// The advisory lock class for a space's seq order (pg_advisory_xact_lock's first key; the second is
// the space id's hash). Two spaces whose ids share a hash only wait for each other now and then.
export const SEQ_LOCK = 0x11fe;

/**
 * Takes the space's seq lock for the rest of the transaction `tx` (released when it commits or rolls
 * back). Every transaction that takes a `seq` from `sealed_items` or `mls_inbox` calls this before
 * it does: then seqs commit in the order they were taken, within each space. (Without it, a seq
 * taken first could commit after a later one, and a reader in between, paging `seq > cursor` or
 * remembering the last seq it saw, would skip it for good.) Taking it twice in one transaction is
 * fine.
 */
export async function lockSeq(tx) {
  if (!tx.spaceId) throw new Error("the seq lock needs a space");
  await tx.execute(sql`select pg_advisory_xact_lock(${SEQ_LOCK}, hashtext(${tx.spaceId}))`);
}

/** Runs `run(tx)` in a transaction that holds the space's seq lock from the start. */
export function seqTransaction(db, run) {
  return db.transaction(async (tx) => {
    await lockSeq(tx);
    return run(tx);
  });
}

/**
 * An application message for every other live device, as the live event names it: each device's new
 * number and the one before it still in its inbox ({ deviceId: [seq, after] }; lib/send.js).
 */
export async function deliverIn(tx, deviceId, body) {
  const ids = (await spaceDevices(tx)).map((d) => d.id).filter((id) => id !== deviceId);
  if (!ids.length) return {};
  const before = await tx.select({ deviceId: mlsInbox.deviceId, last: max(mlsInbox.seq) }).from(mlsInbox).where(inArray(mlsInbox.deviceId, ids)).groupBy(mlsInbox.deviceId);
  const rows = await tx.insert(mlsInbox).values(ids.map((id) => ({ deviceId: id, kind: "message", body }))).returning({ deviceId: mlsInbox.deviceId, seq: mlsInbox.seq });
  return Object.fromEntries(rows.map((r) => [r.deviceId, [Number(r.seq), Number(before.find((b) => b.deviceId === r.deviceId)?.last ?? 0)]]));
}

/**
 * Puts one body into the inboxes of the given devices, in one insert (one order for all). `tx` is a
 * transaction holding the seq lock.
 */
async function deliver(tx, deviceIds, kind, body) {
  if (!deviceIds.length) return;
  await tx.insert(mlsInbox).values(deviceIds.map((deviceId) => ({ deviceId, kind, body })));
}

/**
 * A commit, made in `epoch`. The first commit for an epoch wins; any other gets a 409 with the
 * current epoch, and its device processes the winner from its inbox and tries again. The commit
 * goes to every other live device in the space, the Welcome to the devices it adds, and the
 * devices it removes (the committer's own live ones, or anyone's already signed out: a
 * partner-assisted restore) are revoked in the same transaction.
 */
export async function acceptCommit(db, me, deviceId, { epoch, commit, groupInfo, groupId, welcome, welcomeFor = [], removed = [], away = [] }) {
  return seqTransaction(db, async (tx) => {
    const live = await spaceDevices(tx);
    const liveIds = new Set(live.map((d) => d.id));
    for (const id of welcomeFor) if (!liveIds.has(id) || id === deviceId) fail(400, "bad_welcome_target");
    if (welcomeFor.length && !welcome) fail(400, "welcome_missing");
    let people = null;
    for (const id of removed) {
      const device = live.find((d) => d.id === id);
      if (device) {
        if (device.userId !== me.userId || id === deviceId) fail(400, "bad_removal");
        continue;
      }
      // A device already signed out, of someone in the space: its person started over, and the
      // partner's restore commit takes it out of the group (every client checks the commit).
      const [row] = await tx.select({ userId: devices.userId, revokedAt: devices.revokedAt }).from(devices).where(eq(devices.id, id));
      people ??= await peopleIn(tx);
      if (!row?.revokedAt || !people.includes(row.userId)) fail(400, "bad_removal");
    }
    // Away devices (phase 6c): anyone's in the space, still signed in, never the committer itself.
    // Whether each is really away is checked by every member's phone (its leaf's time). The server
    // also refuses one its app was seen from in the last 28 days (QC6 F10): otherwise any member
    // could name a live device and have this commit withheld from it. 28 days is the phones' 30 less
    // their 2 days' margin; only the app's own session counts (an extension key doesn't touch it).
    if (away.length) {
      const seen = await tx.select({ id: devices.id, lastSeenAt: devices.lastSeenAt }).from(devices).where(inArray(devices.id, away));
      const now = Date.now();
      for (const id of away) {
        const device = live.find((d) => d.id === id);
        if (!device || id === deviceId || removed.includes(id)) fail(400, "bad_away");
        people ??= await peopleIn(tx);
        if (!people.includes(device.userId)) fail(400, "bad_away");
        const lastSeen = seen.find((d) => d.id === id)?.lastSeenAt;
        if (lastSeen && now - lastSeen.getTime() < AWAY_SEEN_MS) fail(400, "away_recently_seen");
      }
    }
    // Compare and swap: only the commit made in the current epoch moves the space on.
    const moved = await tx
      .update(spaces)
      .set({ epoch: sql`${spaces.epoch} + 1`, groupInfo, ...(epoch === 0 && groupId ? { mlsGroupId: groupId } : {}) })
      .where(
        and(
          eq(spaces.id, tx.spaceId),
          eq(spaces.epoch, epoch),
          epoch === 0 ? (groupId ? or(isNull(spaces.mlsGroupId), eq(spaces.mlsGroupId, groupId)) : sql`false`) : sql`${spaces.mlsGroupId} IS NOT NULL`,
        ),
      )
      .returning({ epoch: spaces.epoch });
    if (!moved.length) {
      const [now] = await tx.select({ epoch: spaces.epoch }).from(spaces).where(eq(spaces.id, tx.spaceId));
      fail(409, "stale_epoch", { epoch: now?.epoch ?? 0 });
    }
    const inserted = await tx.insert(mlsCommits).values({ epoch, deviceId, commit, groupInfo }).onConflictDoNothing().returning({ epoch: mlsCommits.epoch });
    if (!inserted.length) fail(409, "stale_epoch", { epoch: epoch + 1 });
    const welcomed = new Set(welcomeFor);
    const gone = new Set([...removed, ...away]);
    await deliver(tx, [...liveIds].filter((id) => id !== deviceId && !welcomed.has(id) && !gone.has(id)), "commit", commit);
    await deliver(tx, welcomeFor, "welcome", welcome);
    await revokeDevices(tx, removed);
    if (away.length) await tx.update(devices).set({ awayAt: new Date() }).where(inArray(devices.id, away));
    // The removed ones are out of the group for good now: the daily job may delete their rows
    // after their 90 days (lib/account.js pruneRecords, lists/110 fix 1).
    if (removed.length) await tx.update(devices).set({ awayAt: new Date() }).where(and(inArray(devices.id, removed), isNotNull(devices.revokedAt)));
    // A device whose commit is accepted is in the group again (a rejoin included).
    await tx.update(devices).set({ awayAt: null }).where(and(eq(devices.id, deviceId), sql`${devices.awayAt} IS NOT NULL`));
    return { epoch: moved[0].epoch };
  });
}

/** An MLS application message or proposal, to every other live device in the space. */
export async function relayMessage(db, deviceId, message) {
  return seqTransaction(db, async (tx) => {
    const live = await spaceDevices(tx);
    await deliver(tx, live.map((d) => d.id).filter((id) => id !== deviceId), "message", message);
    return { ok: true };
  });
}

/** The latest GroupInfo, for a device joining by external commit. */
export async function groupInfo(db) {
  const [space] = await db.select({ groupId: spaces.mlsGroupId, epoch: spaces.epoch, groupInfo: spaces.groupInfo }).from(spaces).where(eq(spaces.id, db.spaceId));
  if (!space?.groupInfo) fail(404, "no_group");
  return space;
}

/**
 * A device's inbox, oldest first. Anything older than 30 days is dropped first. With it, the space's
 * epoch, read before the entries (phase 6a, ENCRYPTION.md §12.3): every commit that moved the space
 * there was in this device's inbox by then (a commit's inbox rows are written in the transaction
 * that moves the epoch), so a device that has processed the whole inbox and is still behind it
 * missed a commit (dropped after 30 days, or refused) and rejoins.
 */
export async function readInbox(db, deviceId, { limit = INBOX_PAGE, now = new Date() } = {}) {
  await db.delete(mlsInbox).where(lt(mlsInbox.createdAt, daysAgo(INBOX_DAYS, now)));
  const [space] = db.spaceId ? await db.select({ epoch: spaces.epoch }).from(spaces).where(eq(spaces.id, db.spaceId)) : [];
  const rows = await db
    .select({ seq: mlsInbox.seq, kind: mlsInbox.kind, body: mlsInbox.body, at: mlsInbox.createdAt })
    .from(mlsInbox)
    .where(eq(mlsInbox.deviceId, deviceId))
    .orderBy(asc(mlsInbox.seq))
    .limit(Math.min(limit, INBOX_PAGE) + 1);
  const more = rows.length > Math.min(limit, INBOX_PAGE);
  return { messages: rows.slice(0, Math.min(limit, INBOX_PAGE)).map((r) => ({ seq: Number(r.seq), kind: r.kind, body: r.body, at: r.at })), more, epoch: Number(space?.epoch ?? 0) };
}

/** The most seqs one ack may name: one inbox page. */
export const ACK_BATCH = INBOX_PAGE;

/**
 * The device has processed these entries (the exact seqs it read): they go, and only they. An entry
 * the device never saw stays, whatever its seq (phase 5d, QC F1).
 */
export async function ackInbox(db, deviceId, seqs) {
  const wanted = [...new Set(seqs)].slice(0, ACK_BATCH);
  if (!wanted.length) return { deleted: 0 };
  const gone = await db.delete(mlsInbox).where(and(eq(mlsInbox.deviceId, deviceId), inArray(mlsInbox.seq, wanted))).returning({ seq: mlsInbox.seq });
  return { deleted: gone.length };
}

// ---------- Items ----------

// Only ever inside seqTransaction (or after lockSeq): see "One order per space" above.
const nextSeq = sql`nextval(pg_get_serial_sequence('sealed_items', 'seq'))`;

async function itemRow(db, id) {
  const [row] = await db.select().from(sealedItems).where(eq(sealedItems.id, id));
  return row ?? null;
}

/** How an item looks to one person's device: whole, held back (a stub), or a tombstone. */
export function itemView(row, me, now = new Date()) {
  if (row.deletedAt) return { id: row.id, version: row.version, deleted: true, deletedAt: row.deletedAt, seq: Number(row.seq) };
  const base = {
    id: row.id,
    version: row.version,
    author: { userId: row.authorUserId, deviceId: row.authorDeviceId },
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    visibleAt: row.visibleAt ?? null,
    viewOnce: row.viewOnce,
    seq: Number(row.seq),
  };
  if (row.authorUserId !== me.userId && row.visibleAt && row.visibleAt > now) return { ...base, held: true };
  if (row.viewedAt) return { ...base, viewed: true, viewedAt: row.viewedAt };
  return { ...base, paddedSize: row.paddedSize, ciphertext: row.ciphertext ?? null, commitment: row.commitment };
}

/**
 * Writes an item version. A new id is created; an existing one may be edited only by its author's
 * devices, with a higher version, and the server keeps only the latest. A deleted id stays deleted.
 * `media` names the sealed files the item carries (lib/mediaObjects.js): they're claimed by it and
 * go with it; files an earlier version named and this one doesn't are removed.
 */
export async function putItem(db, me, deviceId, id, input) {
  const { row, dropped } = await seqTransaction(db, async (tx) => {
    const out = await putItemIn(tx, me, deviceId, id, input);
    if (out.again) fail(409, "stale_version", { version: out.row.version });
    return out;
  });
  await removeObjects(db, dropped);
  return { id, version: input.version, seq: Number(row.seq), visibleAt: row.visibleAt?.toISOString() ?? null };
}

/** Whether `me` may write `version` of an item that reads `existing` now (null: a new one); else a refusal. */
export function checkWrite(existing, me, version) {
  if (!existing) return;
  if (existing.deletedAt) fail(410, "deleted");
  if (existing.authorUserId !== me.userId) fail(403, "not_author");
  if (version <= existing.version) fail(409, "stale_version", { version: existing.version });
  // An extension key (widgets, Siri, the notification cards) only creates (phase 4c, QC F9): new
  // versions of letters and notes are the app's. (A retried create still gets the 409 above.)
  if (me.extension) fail(403, "create_only");
}

/**
 * Inside a transaction that holds the seq lock: the write itself. { row, after, dropped, created },
 * where `after` is the space's newest change before it, or { again: true, row } when this very version is
 * already there. `push` (lib/send.js): its key message goes in the same transaction, so its push is
 * claimed with it, as push/content.js claimForPush does for the two-request way.
 */
export async function putItemIn(tx, me, deviceId, id, input, { push = false } = {}) {
  // The time is the writer's phone's (phase 5a, the owner's call A7): a scheduled note or a surprise
  // comes already moved past the partner's quiet hours (shared/quietHours.js sendAtFor), and a dated
  // letter keeps its midnight and arrives silently (push/content.js hushes it). Nothing moves here.
  const visibleAt = input.visibleAt ? new Date(input.visibleAt) : null;
  const existing = await itemRow(tx, id);
  if (existing && !existing.deletedAt && existing.authorUserId === me.userId && existing.version === input.version && existing.commitment === input.commitment) return { again: true, row: existing, dropped: [] };
  checkWrite(existing, me, input.version);
  const [last] = await tx.select({ seq: max(sealedItems.seq) }).from(sealedItems);
  const values = {
    version: input.version,
    authorDeviceId: deviceId,
    paddedSize: input.paddedSize,
    ciphertext: input.ciphertext,
    commitment: input.commitment,
    visibleAt,
    viewOnce: Boolean(input.viewOnce),
    viewedAt: null,
    updatedAt: new Date(),
  };
  const [row] = existing
    ? await tx.update(sealedItems).set({ ...values, seq: nextSeq }).where(eq(sealedItems.id, id)).returning()
    : await tx.insert(sealedItems).values({ id, authorUserId: me.userId, ...values, ...(push ? { pushState: visibleAt && visibleAt > new Date() ? "waiting" : "sent" } : {}) }).returning();
  const dropped = await attachObjects(tx, me, id, input.media ?? []);
  return { row, after: Number(last?.seq ?? 0), dropped, created: !existing };
}

/** One item as this person's device may see it. */
export async function getItem(db, me, id) {
  const row = await itemRow(db, id);
  if (!row) fail(404, "not_found");
  const view = itemView(row, me);
  if (view.deleted) fail(410, "deleted", { deletedAt: view.deletedAt });
  if (view.held) fail(403, "held", { visibleAt: view.visibleAt });
  if (view.viewed) fail(410, "viewed");
  return view;
}

/** The most ids one `POST /items/fetch` may name (phase 5b: a week offline catches up in pages). */
export const FETCH_BATCH = 100;

/**
 * Several items at once (phase 5b, the catch-up after a while offline): each id answered either as
 * an item view (`items`, as `getItem` gives it) or refused (`refused`: `{ id, error, visibleAt? }`
 * with `held`, `viewed`, `deleted` or `not_found`), so a phone that was away for a week asks for
 * 100 items per request instead of one each.
 */
export async function getItems(db, me, ids) {
  const wanted = [...new Set(ids)].slice(0, FETCH_BATCH);
  const rows = wanted.length ? await db.select().from(sealedItems).where(inArray(sealedItems.id, wanted)) : [];
  const byId = new Map(rows.map((row) => [row.id, row]));
  const now = new Date();
  const items = [];
  const refused = [];
  for (const id of wanted) {
    const row = byId.get(id);
    if (!row) {
      refused.push({ id, error: "not_found" });
      continue;
    }
    const view = itemView(row, me, now);
    if (view.deleted) refused.push({ id, error: "deleted", deletedAt: view.deletedAt });
    else if (view.held) refused.push({ id, error: "held", visibleAt: view.visibleAt });
    else if (view.viewed) refused.push({ id, error: "viewed" });
    else items.push(view);
  }
  return { items, refused };
}

/** Changes since a cursor (`seq`): items, held-back stubs and tombstones, oldest change first. */
export async function itemChanges(db, me, since = 0, { limit = CHANGES_PAGE } = {}) {
  const page = Math.min(limit, CHANGES_PAGE);
  const rows = await db.select().from(sealedItems).where(gt(sealedItems.seq, since)).orderBy(asc(sealedItems.seq)).limit(page + 1);
  const now = new Date();
  const items = rows.slice(0, page).map((row) => itemView(row, me, now));
  return { items, cursor: items.length ? items[items.length - 1].seq : since, more: rows.length > page };
}

/** Deletes an item: its author only. The ciphertext, files and both people's backup records go; a tombstone stays. */
export async function deleteItem(db, me, id) {
  const { result, files } = await seqTransaction(db, async (tx) => {
    const row = await itemRow(tx, id);
    if (!row) fail(404, "not_found");
    if (row.authorUserId !== me.userId) fail(403, "not_author");
    if (row.deletedAt) return { result: { id, deletedAt: row.deletedAt }, files: [] };
    return { result: await tombstoneItem(tx, id), files: await releaseItemObjects(tx, id) };
  });
  await removeObjects(db, files);
  return result;
}

/**
 * Moderation removes reported items (lists/100 A3, the legal audit's gap 1; lib/moderation.js):
 * each the way its author's own delete goes (a tombstone, its backups and files), without the
 * author check, in one seq transaction. Both phones drop it at their next sync, with its key, its
 * body, its opened copies and its notification. Returns `{ removed, already, missing }` (ids).
 */
export async function removeItems(db, ids, now = new Date()) {
  const { removed, already, missing, files } = await seqTransaction(db, async (tx) => {
    const out = { removed: [], already: [], missing: [], files: [] };
    for (const id of ids) {
      const row = await itemRow(tx, id);
      if (!row) out.missing.push(id);
      else if (row.deletedAt) out.already.push(id);
      else {
        await tombstoneItem(tx, id, now);
        out.files.push(...(await releaseItemObjects(tx, id)));
        out.removed.push(id);
      }
    }
    return out;
  });
  await removeObjects(db, files);
  return { removed, already, missing };
}

/** `tx` holds the seq lock (taken again here, in case a caller didn't). */
async function tombstoneItem(tx, id, deletedAt = new Date()) {
  await lockSeq(tx);
  await tx
    .update(sealedItems)
    .set({ ciphertext: null, commitment: null, paddedSize: null, visibleAt: null, deletedAt, updatedAt: deletedAt, seq: nextSeq })
    .where(eq(sealedItems.id, id));
  await tx.delete(keyBackups).where(eq(keyBackups.itemId, id));
  // A jar note leaves the jar (lib/jars.js): nothing of it stays.
  await tx.delete(jarPulls).where(eq(jarPulls.itemId, id));
  return { id, deletedAt };
}

/**
 * The server deletes a sealed upload (`media` item) a plain feature named and has let go of (a
 * doodle deleted, a song's cover changed; lib/mediaRefs.js): a tombstone like the author's own
 * delete, and its files go. Only `authorId`'s own item, and only a file item (one with stored
 * objects): a letter, note or any other item is never dropped this way. Returns the files removed.
 */
export async function dropItem(db, id, { authorId } = {}) {
  const { files } = await seqTransaction(db, async (tx) => {
    const row = await itemRow(tx, id);
    if (!row || row.deletedAt || !authorId || row.authorUserId !== authorId) return { files: [] };
    const [file] = await tx.select({ id: mediaObjects.id }).from(mediaObjects).where(eq(mediaObjects.itemId, id)).limit(1);
    if (!file) return { files: [] };
    await tombstoneItem(tx, id);
    return { files: await releaseItemObjects(tx, id) };
  });
  await removeObjects(db, files);
  return files.length;
}

/** A view-once item was opened by its recipient: the ciphertext and its files go. */
export async function markViewed(db, me, id) {
  const { result, files } = await seqTransaction(db, async (tx) => {
    const row = await itemRow(tx, id);
    if (!row || row.deletedAt) fail(404, "not_found");
    if (!row.viewOnce) fail(400, "not_view_once");
    if (row.authorUserId === me.userId) fail(403, "own_item");
    if (row.visibleAt && row.visibleAt > new Date()) fail(403, "held", { visibleAt: row.visibleAt });
    if (row.viewedAt) return { result: { id, viewedAt: row.viewedAt }, files: [] };
    const viewedAt = new Date();
    await tx.update(sealedItems).set({ ciphertext: null, viewedAt, updatedAt: viewedAt, seq: nextSeq }).where(eq(sealedItems.id, id));
    await tx.delete(keyBackups).where(eq(keyBackups.itemId, id));
    return { result: { id, viewedAt }, files: await releaseItemObjects(tx, id) };
  });
  await removeObjects(db, files);
  return result;
}

// ---------- Key backups, vaults, locations ----------

/** Adds (or replaces with a later version) one item key to this person's backup. View-once items never are. */
export async function putBackup(db, me, itemId, { version, record }) {
  const row = await itemRow(db, itemId);
  if (!row || row.deletedAt || row.viewedAt) fail(404, "not_found");
  if (row.viewOnce) fail(400, "view_once");
  if (version !== row.version) fail(409, "stale_version", { version: row.version });
  await db
    .insert(keyBackups)
    .values({ userId: me.userId, itemId, version, record })
    .onConflictDoUpdate({ target: [keyBackups.userId, keyBackups.itemId], set: { version, record, createdAt: new Date() } });
  return { ok: true };
}

/** The most records one `PUT /items/backups` may carry (phase 5b). */
export const BACKUP_BATCH = 100;

/**
 * Several key backup records at once (phase 5b): each stored as `putBackup` would, and answered
 * one by one (`results`: `{ id, status }`, 200 or the status `putBackup` would have refused it with).
 */
export async function putBackups(db, me, records) {
  const results = [];
  for (const { id, version, record } of records.slice(0, BACKUP_BATCH)) {
    try {
      await putBackup(db, me, id, { version, record });
      results.push({ id, status: 200 });
    } catch (error) {
      if (!(error instanceof DeliveryError)) throw error;
      results.push({ id, status: error.status });
    }
  }
  return { results };
}

/** This person's whole key backup in this space (a recovered device reads history from it). */
export async function listBackups(db, me) {
  const rows = await db.select({ itemId: keyBackups.itemId, version: keyBackups.version, record: keyBackups.record }).from(keyBackups).where(eq(keyBackups.userId, me.userId)).orderBy(asc(keyBackups.itemId));
  return { backups: rows };
}

export async function putVault(db, me, sealed) {
  await db.insert(vaults).values({ userId: me.userId, sealed }).onConflictDoUpdate({ target: vaults.userId, set: { sealed, updatedAt: new Date() } });
  return { ok: true };
}

export async function getVault(db, me) {
  const [row] = await db.select({ sealed: vaults.sealed, updatedAt: vaults.updatedAt }).from(vaults).where(eq(vaults.userId, me.userId));
  if (!row) fail(404, "no_vault");
  return row;
}

/** A device's latest location replaces its previous one. */
export async function putLocation(db, me, deviceId, { ciphertext, commitment, paddedSize }) {
  const updatedAt = new Date();
  await db
    .insert(locations)
    .values({ deviceId, userId: me.userId, ciphertext, commitment, paddedSize, updatedAt })
    .onConflictDoUpdate({ target: [locations.deviceId], set: { ciphertext, commitment, paddedSize, updatedAt } });
  return { updatedAt };
}

/** The other devices' latest locations from the last 24 hours (older ones are deleted first). */
export async function listLocations(db, deviceId) {
  await db.delete(locations).where(lt(locations.updatedAt, hoursAgo(LOCATION_HOURS)));
  const rows = await db
    .select({ deviceId: locations.deviceId, userId: locations.userId, ciphertext: locations.ciphertext, commitment: locations.commitment, paddedSize: locations.paddedSize, updatedAt: locations.updatedAt })
    .from(locations)
    .where(ne(locations.deviceId, deviceId));
  return { locations: rows };
}

/**
 * Turning distance off (phase 5c, ENCRYPTION.md section 3): every location row of mine in this
 * space goes, from each of my devices, at once (the sweep would only take them after 24 hours).
 */
export async function forgetLocations(db, me) {
  const gone = await db.delete(locations).where(eq(locations.userId, me.userId)).returning({ deviceId: locations.deviceId });
  return { deleted: gone.length };
}

/** A view-once item nobody opened goes after this many days (ENCRYPTION.md decision 8). */
export const VIEW_ONCE_DAYS = 14;

/**
 * View-once items still unopened after 14 days (phase 5a, E8): gone as if they'd been viewed. The
 * ciphertext, backups (there are none for view-once) and files go, and every device hears it as a
 * "viewed" change and drops its key. Returns how many went.
 */
export async function expireViewOnce(db, now = new Date()) {
  const due = await db
    .select({ id: sealedItems.id })
    .from(sealedItems)
    .where(and(eq(sealedItems.viewOnce, true), isNull(sealedItems.viewedAt), isNull(sealedItems.deletedAt), lt(sealedItems.createdAt, daysAgo(VIEW_ONCE_DAYS, now))));
  let expired = 0;
  for (const { id } of due) {
    const files = await seqTransaction(db, async (tx) => {
      const [row] = await tx
        .update(sealedItems)
        .set({ ciphertext: null, viewedAt: now, updatedAt: now, seq: nextSeq })
        .where(and(eq(sealedItems.id, id), isNull(sealedItems.viewedAt), isNull(sealedItems.deletedAt)))
        .returning({ id: sealedItems.id });
      if (!row) return [];
      expired += 1;
      await tx.delete(keyBackups).where(eq(keyBackups.itemId, id));
      return releaseItemObjects(tx, id);
    });
    await removeObjects(db, files);
  }
  // The phones learn it at their next sync; one open now hears it at once (lib/realtime.js).
  if (expired) await publish(db.spaceId, "sync", {});
  return expired;
}

/** The daily sweep for one space: inboxes past 30 days, locations past 24 hours, view-once past 14 days. */
export async function pruneDelivery(db, now = new Date()) {
  const inbox = await db.delete(mlsInbox).where(lt(mlsInbox.createdAt, daysAgo(INBOX_DAYS, now))).returning({ seq: mlsInbox.seq });
  const located = await db.delete(locations).where(lt(locations.updatedAt, hoursAgo(LOCATION_HOURS, now))).returning({ deviceId: locations.deviceId });
  const viewOnce = await expireViewOnce(db, now);
  return { inbox: inbox.length, locations: located.length, viewOnce };
}
