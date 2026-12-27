// Sessions and devices (docs/design/ACCOUNTS.md section 2).
//
// Every sign-in is one device: a `devices` row, whose id is also the device's MLS id. A device has
// one live session at a time: an access token (random, 1 hour) and a refresh token (random, 60
// days). A refresh rotates both: the old row is stamped `rotated_at` and a new one takes over.
// A rotated refresh token coming back is one of two things (request 559): the answer never reached
// the phone (nothing newer was ever used), and it gets new tokens; or someone else holds a copy (a
// newer one was used), and every session of the device ends, but the device stays for its person's
// next sign-in. Only SHA-256 hashes of the tokens are stored.
//
// Tokens look like `a1.<base64url>` (access) and `r1.<base64url>` (refresh). The extension key
// (`ilu_…`) is the device's narrow key for its notification extension and widgets
// (auth/session.js lists what it reaches).

import { createHash, randomBytes } from "node:crypto";
import { and, asc, count, eq, inArray, isNotNull, isNull, lt, ne, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { schema } from "../db/client.js";

const { devices, extensionKeys, sessions } = schema;

export const ACCESS_SECONDS = 60 * 60;
export const REFRESH_DAYS = 60;
export const DEVICES_PER_PERSON = 5;
const EXTENSION_PREFIX = "ilu_";
// Avoid a database write on every request: last seen is updated at most this often.
const TOUCH_AFTER_MS = 10 * 60 * 1000;

export const sha256 = (value) => createHash("sha256").update(value).digest("base64url");
const token = (prefix) => `${prefix}.${randomBytes(32).toString("base64url")}`;
const isToken = (value, prefix) => typeof value === "string" && value.length === 46 && value.startsWith(`${prefix}.`);
export const isUuid = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/** A refusal the routes turn into an HTTP answer. */
export class AuthError extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}

// ---------- Devices ----------

const label = (platform, given) => String(given ?? "").trim().slice(0, 40) || (platform === "web" ? "Browser" : "iPhone");

/** A person's live devices, oldest first. */
export const liveDevices = (db, userId) =>
  db
    .select({ id: devices.id, platform: devices.platform, label: devices.label, createdAt: devices.createdAt, lastSeenAt: devices.lastSeenAt, push: devices.pushToken, certified: devices.mlsCertificate, awayAt: devices.awayAt })
    .from(devices)
    .where(and(eq(devices.userId, userId), isNull(devices.revokedAt)))
    .orderBy(asc(devices.createdAt));

/**
 * The device a sign-in lands on. A new install gets a new row; at the cap (5 live devices) the
 * sign-in is refused with the list, unless it names one of them to `replace` (the person has just
 * proved who they are, so they may sign a lost phone out from here).
 *
 * #359 2b: a phone whose session ran out (or was set aside for someone else's sign-in) sends that
 * session's refresh token back as `previous`. When it's this person's, on their own live device, the
 * sign-in carries on as that device: a new session, no new row, so the store's certificate, its inbox
 * and the push token still match the session. Request 559: a rotated or ended token names the device
 * as well (the person has just proved who they are). Never for another person or a revoked device:
 * those get a new row, as before.
 */
export async function deviceForSignIn(db, userId, { platform = "ios", label: given, appVersion = null, osVersion = null, replace = null, previous = null } = {}) {
  const same = await previousDevice(db, userId, previous);
  if (same) {
    await db
      .update(devices)
      .set({ label: label(platform, given), ...(appVersion ? { appVersion: appVersion.slice(0, 40) } : {}), ...(osVersion ? { osVersion: osVersion.slice(0, 40) } : {}) })
      .where(eq(devices.id, same));
    return same;
  }
  const live = await liveDevices(db, userId);
  if (live.length >= DEVICES_PER_PERSON) {
    if (!replace || !live.some((d) => d.id === replace)) {
      throw new AuthError(409, "too_many_devices", { devices: live.map(({ id, label: l, lastSeenAt }) => ({ id, label: l, lastSeenAt })) });
    }
    await revokeDevices(db, [replace]);
  }
  const [row] = await db
    .insert(devices)
    .values({ userId, platform: platform === "web" ? "web" : "ios", label: label(platform, given), appVersion: appVersion?.slice(0, 40) ?? null, osVersion: osVersion?.slice(0, 40) ?? null })
    .returning({ id: devices.id });
  return row.id;
}

/** #359 2b: the device of `previous` (a refresh token) when the sign-in may carry on as it, or null. */
async function previousDevice(db, userId, previous) {
  if (!isToken(previous, "r1")) return null;
  const [row] = await db
    .select({ deviceId: sessions.deviceId })
    .from(sessions)
    .innerJoin(devices, eq(devices.id, sessions.deviceId))
    .where(and(eq(sessions.refreshHash, sha256(previous)), eq(sessions.userId, userId), eq(devices.userId, userId), isNull(devices.revokedAt)));
  return row?.deviceId ?? null;
}

/**
 * Ends devices: their sessions and extension keys, their push token and their key packages. The MLS Remove is committed by another of the person's devices (ENCRYPTION.md
 * section 2); the space's devices list stops naming these at once.
 */
export async function revokeDevices(db, ids, now = new Date()) {
  if (!ids.length) return 0;
  const revoked = await db
    .update(devices)
    .set({ revokedAt: now, pushToken: null, widgetPushToken: null })
    .where(and(inArray(devices.id, ids), isNull(devices.revokedAt)))
    .returning({ id: devices.id });
  await db.update(sessions).set({ revokedAt: now }).where(and(inArray(sessions.deviceId, ids), isNull(sessions.revokedAt)));
  await db.update(extensionKeys).set({ revokedAt: now }).where(and(inArray(extensionKeys.deviceId, ids), isNull(extensionKeys.revokedAt)));
  await db.delete(schema.keyPackages).where(inArray(schema.keyPackages.deviceId, ids));
  // Their inbox rows and locations are space data: the delivery service stops filling them now,
  // and the 30-day and 24-hour jobs clear what's left.
  return revoked.length;
}

/**
 * #354 "go back": a sign-in that found someone else's ilov3u on the phone, backed out of. Its device
 * goes altogether, row and all (its sessions, extension key and key packages by the cascade), so the
 * person's account isn't left with a phone they never used: only their own live device, and only
 * while nothing was made with it (no MLS key or certificate yet). Whether it went.
 */
export async function forgetUnusedDevice(db, userId, deviceId) {
  const gone = await db
    .delete(devices)
    .where(and(eq(devices.id, deviceId), eq(devices.userId, userId), isNull(devices.revokedAt), isNull(devices.mlsCertificate), isNull(devices.mlsSignatureKey)))
    .returning({ id: devices.id });
  return gone.length > 0;
}

/**
 * #445 A1: signing out on purpose ends only the session. Its tokens run out now (the refresh then
 * answers `expired`, so the phone keeps what it holds), its extension key ends and its push tokens
 * go, but the device stays live: the next sign-in on this phone sends this session's refresh token
 * back as `previous` and carries on as the same device (deviceForSignIn), still in the space's group,
 * with nothing to restore. Whether the device was live.
 */
export async function endSessionKeepDevice(db, userId, deviceId, now = new Date()) {
  const [device] = await db
    .update(devices)
    .set({ pushToken: null, widgetPushToken: null })
    .where(and(eq(devices.id, deviceId), eq(devices.userId, userId), isNull(devices.revokedAt)))
    .returning({ id: devices.id });
  if (!device) return false;
  await db
    .update(sessions)
    .set({ accessExpiresAt: now, refreshExpiresAt: now })
    .where(and(eq(sessions.deviceId, deviceId), isNull(sessions.rotatedAt), isNull(sessions.revokedAt)));
  await db.update(extensionKeys).set({ revokedAt: now }).where(and(eq(extensionKeys.deviceId, deviceId), isNull(extensionKeys.revokedAt)));
  return true;
}

/** Every live device of a person, or all but one (`except`): "sign out other devices". */
export async function revokeAllDevices(db, userId, { except = null } = {}) {
  const rows = await db
    .select({ id: devices.id })
    .from(devices)
    .where(and(eq(devices.userId, userId), isNull(devices.revokedAt), ...(except ? [ne(devices.id, except)] : [])));
  await revokeDevices(db, rows.map((r) => r.id));
  return rows.map((r) => r.id);
}

// ---------- Sessions ----------

async function openSession(db, userId, deviceId, now) {
  const access = token("a1");
  const refresh = token("r1");
  const accessExpiresAt = new Date(now.getTime() + ACCESS_SECONDS * 1000);
  const refreshExpiresAt = new Date(now.getTime() + REFRESH_DAYS * 86_400_000);
  await db.insert(sessions).values({ deviceId, userId, accessHash: sha256(access), accessExpiresAt, refreshHash: sha256(refresh), refreshExpiresAt });
  return { accessToken: access, accessExpiresAt: accessExpiresAt.toISOString(), refreshToken: refresh, refreshExpiresAt: refreshExpiresAt.toISOString() };
}

/** A fresh session for a device that just signed in (any earlier one on the device ends). */
export async function startSession(db, userId, deviceId, now = new Date()) {
  await db.update(sessions).set({ revokedAt: now }).where(and(eq(sessions.deviceId, deviceId), isNull(sessions.revokedAt)));
  await db.update(devices).set({ lastSeenAt: now }).where(eq(devices.id, deviceId));
  return { deviceId, ...(await openSession(db, userId, deviceId, now)) };
}

/**
 * Trades a refresh token for new tokens, in one transaction (a device's refreshes go one after another).
 *
 * A rotated token coming back (request 559):
 * - nothing newer was ever used: the answer was lost on its way (the app closed, no connection), or
 *   two asked at once. The unused session ends and a new pair opens, as often as it takes;
 * - a newer one was used: someone holds a copy. Every session of the device ends, with its extension
 *   key and push tokens (endSessionKeepDevice), and the answer is `expired` with `reuse`: the phone
 *   keeps what it holds, and its person's next sign-in there carries on as the same device.
 *
 * The other refusals say `revoked` (signed out from another device, a suspension with --erase, a
 * closed account): the phone erases what it keeps; or `expired` (it ran out, or a newer sign-in on
 * the same device replaced it): the phone keeps it for the next sign-in (src/lib/api.js). An unknown
 * token is a device whose rows are gone (deleted with the account, or revoked more than 60 days ago):
 * it erases too. A live device's current session is never pruned (pruneSessions), and after a restore
 * from a backup (`fromBackup`) unknown and rotated tokens read as run out.
 *
 * A suspended account (#352) is answered 403 `account_suspended` with `suspended: true`, and its
 * token is left exactly as it was, neither rotated nor used up: the phone keeps it and what it
 * holds, and asks again whenever the app opens, until the suspension is lifted. The route adds our
 * words (routes/auth.js).
 */
// A session ended for this device: `suspended` too when moderation paused the account (#344 B4,
// finding 8: a suspension with --erase), so the phone says so in its own words rather than "signed
// out from another of your devices".
const ended = (row) => ({ revoked: true, ...(row.userStatus === "suspended" ? { suspended: true } : {}) });

/** The answer to a suspended account's refresh (#352); `userId` stays on the error, for the route. */
function suspendedError(userId) {
  const error = new AuthError(403, "account_suspended", { suspended: true });
  Object.defineProperty(error, "userId", { value: userId, enumerable: false });
  return error;
}

// #359 2a: after a restore from a backup (the server setting RESTORED_FROM_BACKUP, off by default;
// docs/LAUNCH-CHECKLIST.md), the database doesn't know the phones' newer tokens: an unknown token,
// and a reused one, are answered as run out, and nothing is revoked, so no phone erases what it
// holds. The person signs in again, and the phone keeps its store for them.
const ranOut = () => new AuthError(401, "signed_out", { expired: true });

export async function refreshSession(db, refreshToken, now = new Date(), options = {}) {
  if (!isToken(refreshToken, "r1")) throw new AuthError(401, "signed_out");
  // A refusal is returned, not thrown, inside: what it ended has to stay ended.
  const { refusal, session } = await db.transaction((tx) => turnSession(tx, sha256(refreshToken), now, options));
  if (refusal) throw refusal;
  return session;
}

async function turnSession(db, refreshHash, now, { fromBackup = false }) {
  const refuse = (refusal) => ({ refusal });
  const [known] = await db.select({ deviceId: sessions.deviceId }).from(sessions).where(eq(sessions.refreshHash, refreshHash));
  if (!known) return refuse(fromBackup ? ranOut() : new AuthError(401, "signed_out"));
  // One at a time per device: whoever waited reads below what the one before left.
  await db.select({ id: devices.id }).from(devices).where(eq(devices.id, known.deviceId)).for("update");
  const [row] = await db
    .select({ id: sessions.id, userId: sessions.userId, deviceId: sessions.deviceId, refreshExpiresAt: sessions.refreshExpiresAt, rotatedAt: sessions.rotatedAt, revokedAt: sessions.revokedAt, deviceRevokedAt: devices.revokedAt, userStatus: schema.users.status })
    .from(sessions)
    .innerJoin(devices, eq(devices.id, sessions.deviceId))
    .innerJoin(schema.users, eq(schema.users.id, sessions.userId))
    .where(eq(sessions.refreshHash, refreshHash));
  if (!row) return refuse(new AuthError(401, "signed_out"));
  if (row.deviceRevokedAt) return refuse(new AuthError(401, "signed_out", ended(row)));
  // Before the expiry: a phone kept waiting past its 60 days still shows our words, not a sign-in.
  if (row.userStatus === "suspended") return refuse(suspendedError(row.userId));
  if (row.userStatus !== "active") return refuse(new AuthError(401, "signed_out", ended(row)));
  // Replaced by a newer sign-in on this same device, or past its time: nothing is taken away.
  if (row.revokedAt || row.refreshExpiresAt <= now) return refuse(ranOut());
  if (row.rotatedAt) {
    if (fromBackup) return refuse(ranOut());
    if (!(await neverArrived(db, row, now))) {
      await endSessionKeepDevice(db, row.userId, row.deviceId, now);
      return refuse(new AuthError(401, "signed_out", { expired: true, reuse: true }));
    }
    // The one nobody got ends (as rotated, so its token may still come back the same way).
    await db.update(sessions).set({ rotatedAt: now }).where(and(eq(sessions.deviceId, row.deviceId), isNull(sessions.rotatedAt), isNull(sessions.revokedAt)));
  } else {
    await db.update(sessions).set({ rotatedAt: now, usedAt: sql`coalesce(${sessions.usedAt}, ${now.toISOString()}::timestamptz)` }).where(eq(sessions.id, row.id));
  }
  await db.update(devices).set({ lastSeenAt: now }).where(eq(devices.id, row.deviceId));
  return { session: { deviceId: row.deviceId, ...(await openSession(db, row.userId, row.deviceId, now)) } };
}

/** Whether every session after the rotated `row`, the device's live one with them, was never used. */
async function neverArrived(db, row, now) {
  const later = await db
    .select({ usedAt: sessions.usedAt, rotatedAt: sessions.rotatedAt, revokedAt: sessions.revokedAt, refreshExpiresAt: sessions.refreshExpiresAt })
    .from(sessions)
    .where(and(eq(sessions.deviceId, row.deviceId), ne(sessions.id, row.id), sql`(${sessions.createdAt} > (select s.created_at from sessions s where s.id = ${row.id}) or (${sessions.rotatedAt} is null and ${sessions.revokedAt} is null))`));
  const current = later.find((s) => !s.rotatedAt && !s.revokedAt);
  return Boolean(current && current.refreshExpiresAt > now) && later.every((s) => !s.usedAt);
}

/**
 * Request 559: a phone whose store is gone while its session lived on (ilov3u deleted and installed again: the
 * Keychain stays) can't come back as the device it was: that one's keys went with the store, and its place
 * in the space's group is still taken. It becomes a new device before it restores: the old one ends in the
 * same transaction, so there's never one more. It takes the session's own refresh token besides its access
 * token (an access token alone never outlives its hour). A device that has no keys yet stays as it is
 * (`same`). Returns the new session, or null when the tokens aren't this session's.
 */
export async function renewDevice(db, auth, refreshToken, now = new Date()) {
  if (!isToken(refreshToken, "r1")) return null;
  return db.transaction(async (tx) => {
    const [device] = await tx.select().from(devices).where(and(eq(devices.id, auth.deviceId), eq(devices.userId, auth.userId), isNull(devices.revokedAt))).for("update");
    const [session] = await tx
      .select({ id: sessions.id })
      .from(sessions)
      .where(and(eq(sessions.id, auth.sessionId), eq(sessions.refreshHash, sha256(refreshToken)), isNull(sessions.rotatedAt), isNull(sessions.revokedAt)));
    if (!device || !session) return null;
    if (!device.mlsCertificate && !device.mlsSignatureKey) return { same: true };
    await revokeDevices(tx, [device.id], now);
    const { platform, label: name, appVersion, osVersion } = device;
    const [made] = await tx.insert(devices).values({ userId: auth.userId, platform, label: name, appVersion, osVersion }).returning({ id: devices.id });
    return startSession(tx, auth.userId, made.id, now);
  });
}

const myPlace = alias(schema.spaceMembers, "my_place");
const theirPlace = alias(schema.spaceMembers, "their_place");
const them = alias(schema.users, "them");

/**
 * Who an access token belongs to, with what every request of someone in a space asks next, in the
 * same trip (request 470: it was four): whether they said they're an adult, and their active space
 * with its partner, as db/members.js membershipOf gives it. `space` is null without an active one
 * (the caller then looks for a closing one). Returns { auth, adult, space }, or null for a token
 * that doesn't work; `auth` is { userId, deviceId, sessionId }.
 */
export async function verifyAccess(db, accessToken, now = new Date()) {
  if (!isToken(accessToken, "a1")) return null;
  const { users, spaces } = schema;
  const [row] = await db
    .select({
      id: sessions.id, userId: sessions.userId, deviceId: sessions.deviceId, accessExpiresAt: sessions.accessExpiresAt, usedAt: sessions.usedAt, lastSeenAt: devices.lastSeenAt,
      ageConfirmedAt: users.ageConfirmedAt, tz: users.tz,
      spaceId: myPlace.spaceId, seat: myPlace.seat, spaceStatus: spaces.status,
      partnerId: theirPlace.userId, partnerSeat: theirPlace.seat, partnerTz: them.tz,
    })
    .from(sessions)
    .innerJoin(devices, eq(devices.id, sessions.deviceId))
    .innerJoin(users, eq(users.id, sessions.userId))
    .leftJoin(myPlace, and(eq(myPlace.userId, sessions.userId), isNull(myPlace.leftAt)))
    .leftJoin(spaces, eq(spaces.id, myPlace.spaceId))
    .leftJoin(theirPlace, and(eq(theirPlace.spaceId, myPlace.spaceId), ne(theirPlace.userId, sessions.userId), isNull(theirPlace.leftAt)))
    .leftJoin(them, eq(them.id, theirPlace.userId))
    .where(and(eq(sessions.accessHash, sha256(accessToken)), isNull(sessions.rotatedAt), isNull(sessions.revokedAt), isNull(devices.revokedAt), eq(users.status, "active")))
    .limit(1);
  if (!row || row.accessExpiresAt <= now) return null;
  // Its answer reached the phone: from here on, an older token coming back is a copy (refreshSession).
  if (!row.usedAt) await db.update(sessions).set({ usedAt: now }).where(and(eq(sessions.id, row.id), isNull(sessions.usedAt)));
  if (now - row.lastSeenAt > TOUCH_AFTER_MS) await db.update(devices).set({ lastSeenAt: now }).where(eq(devices.id, row.deviceId));
  const space = row.spaceId && row.spaceStatus === "active"
    ? { userId: row.userId, spaceId: row.spaceId, seat: row.seat, tz: row.tz, partnerId: row.partnerId, partnerSeat: row.partnerSeat, partnerTz: row.partnerTz, spaceStatus: "active", readOnly: false }
    : null;
  return { auth: { userId: row.userId, deviceId: row.deviceId, sessionId: row.id }, adult: Boolean(row.ageConfirmedAt), space };
}

/**
 * Session rows past their refresh expiry (the daily job). Rotated rows stay until then, so a stolen
 * refresh token still trips the reuse check for as long as it could have worked.
 *
 * #359 2a: except a live device's current session (neither rotated nor revoked): it stays after it
 * runs out, so a phone away longer than 60 days still hears "expired" and keeps what it holds for the
 * next sign-in (which carries on as the same device: deviceForSignIn `previous`). Without its row the
 * refresh found nothing, the answer had no `expired`, and the phone read it as signed out from
 * elsewhere and erased itself. A device has one current session at a time (startSession); a revoked
 * device's are revoked with it (revokeDevices), so they go after their 60 days as before.
 */
export async function pruneSessions(db, now = new Date()) {
  const revokedDevices = db.select({ id: devices.id }).from(devices).where(isNotNull(devices.revokedAt));
  const gone = await db
    .delete(sessions)
    .where(and(lt(sessions.refreshExpiresAt, now), or(isNotNull(sessions.rotatedAt), isNotNull(sessions.revokedAt), inArray(sessions.deviceId, revokedDevices))))
    .returning({ id: sessions.id });
  return gone.length;
}

// ---------- Extension keys ----------

/** A new extension key for a device of `userId` (shown once); the device's older one stops working. */
export async function newExtensionKey(db, userId, deviceId, now = new Date()) {
  const [device] = await db.select({ id: devices.id }).from(devices).where(and(eq(devices.id, deviceId), eq(devices.userId, userId), isNull(devices.revokedAt)));
  if (!device) return null;
  await db.update(extensionKeys).set({ revokedAt: now }).where(and(eq(extensionKeys.deviceId, deviceId), isNull(extensionKeys.revokedAt)));
  const key = `${EXTENSION_PREFIX}${randomBytes(32).toString("base64url")}`;
  await db.insert(extensionKeys).values({ deviceId, keyHash: sha256(key) });
  return { key };
}

/** Who an extension key belongs to ({ userId, deviceId, extension: true }), or null. */
export async function verifyExtensionKey(db, key, now = new Date()) {
  if (typeof key !== "string" || !key.startsWith(EXTENSION_PREFIX) || key.length > 80) return null;
  const [row] = await db
    .select({ id: extensionKeys.id, lastUsedAt: extensionKeys.lastUsedAt, deviceId: devices.id, userId: devices.userId })
    .from(extensionKeys)
    .innerJoin(devices, eq(devices.id, extensionKeys.deviceId))
    .innerJoin(schema.users, eq(schema.users.id, devices.userId))
    .where(and(eq(extensionKeys.keyHash, sha256(key)), isNull(extensionKeys.revokedAt), isNull(devices.revokedAt), eq(schema.users.status, "active")));
  if (!row) return null;
  if (!row.lastUsedAt || now - row.lastUsedAt > TOUCH_AFTER_MS) await db.update(extensionKeys).set({ lastUsedAt: now }).where(eq(extensionKeys.id, row.id));
  return { userId: row.userId, deviceId: row.deviceId, extension: true };
}

/** How many live devices a person has (for the cap's tests and the devices screen). */
export async function liveDeviceCount(db, userId) {
  const [{ n }] = await db.select({ n: count() }).from(devices).where(and(eq(devices.userId, userId), isNull(devices.revokedAt)));
  return n;
}
