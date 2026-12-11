// A person's account (ACCOUNTS.md sections 1, 5, 7 and 8): finding it by Apple's `sub`, its
// settings (time zone and quiet hours), the age question, deletion and the export.

import { and, eq, gt, inArray, isNull, lte, or } from "drizzle-orm";
import { schema } from "../db/client.js";
import { membershipOf } from "../db/members.js";
import { revokeAllDevices } from "../auth/tokens.js";
import { appleRevokeConfigured, revokeWithCode } from "../auth/apple.js";
import { leaveSpace } from "./spaceLife.js";
import { forgetUploadsOf } from "./mediaObjects.js";
import { heldUserIds } from "./holds.js";

const { users, userIdentities } = schema;

export const ADULT_AGE = 18;

// ---------- Apple ----------

/** The account an Apple `sub` signs in to, made on first sign-in. */
export async function findOrCreateAppleUser(db, sub) {
  const existing = await userForAppleSub(db, sub);
  if (existing) {
    await db.update(userIdentities).set({ lastUsedAt: new Date() }).where(eq(userIdentities.appleSub, sub));
    return { userId: existing, newAccount: false };
  }
  return db.transaction(async (tx) => {
    const [user] = await tx.insert(users).values({}).returning({ id: users.id });
    const made = await tx.insert(userIdentities).values({ userId: user.id, method: "apple", appleSub: sub, lastUsedAt: new Date() }).onConflictDoNothing().returning({ id: userIdentities.id });
    // Two first sign-ins at once: the other one won; use its account.
    if (!made.length) throw Object.assign(new Error("retry"), { retry: true });
    return { userId: user.id, newAccount: true };
  }).catch(async (error) => {
    if (!error.retry) throw error;
    return { userId: await userForAppleSub(db, sub), newAccount: false };
  });
}

/** The live account an Apple `sub` belongs to, or null. */
export async function userForAppleSub(db, sub) {
  const [row] = await db
    .select({ userId: userIdentities.userId })
    .from(userIdentities)
    .innerJoin(users, eq(users.id, userIdentities.userId))
    .where(and(eq(userIdentities.appleSub, sub), eq(users.status, "active")));
  return row?.userId ?? null;
}

/** A person's Apple `sub`s (usually one). */
export async function appleSubsOf(db, userId) {
  if (!userId) return [];
  const rows = await db.select({ sub: userIdentities.appleSub }).from(userIdentities).where(and(eq(userIdentities.userId, userId), eq(userIdentities.method, "apple")));
  return rows.map((r) => r.sub).filter(Boolean);
}

// ---------- Settings ----------

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;
export const isTimeZone = (tz) => {
  if (typeof tz !== "string" || !tz || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

/** What the account screen shows: { id, tz, quietHours, ageConfirmed, identities, createdAt }. */
export async function accountView(db, userId) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) return null;
  const identities = await db.select({ method: userIdentities.method, createdAt: userIdentities.createdAt }).from(userIdentities).where(eq(userIdentities.userId, userId));
  const [vault] = await db.select({ at: schema.vaults.updatedAt }).from(schema.vaults).where(eq(schema.vaults.userId, userId));
  return {
    id: user.id,
    tz: user.tz,
    quietHours: user.quietStart && user.quietEnd ? { start: user.quietStart, end: user.quietEnd } : null,
    ageConfirmed: Boolean(user.ageConfirmedAt),
    // Whether the account's keys exist (a phone without them restores rather than makes new ones).
    hasKeys: Boolean(user.accountKey),
    // Whether a recovery code locks a copy of them (ENCRYPTION.md section 4).
    hasRecovery: Boolean(vault),
    // Each person's own, on all their devices (phase 4a): locked notifications ("something new ♡",
    // cards behind Face ID, neutral widgets) and Face ID when the app opens. Both off by default.
    lockedNotifications: Boolean(user.lockedNotifications),
    appLock: Boolean(user.appLock),
    signIn: { apple: identities.some((i) => i.method === "apple"), passkeys: identities.filter((i) => i.method === "passkey").length },
    createdAt: user.createdAt.toISOString(),
  };
}

/**
 * Changes the time zone, quiet hours (`quietHours: null` turns them off), locked notifications and
 * the Face ID lock when the app opens.
 */
export async function updateAccount(db, userId, { tz, quietHours, lockedNotifications, appLock } = {}) {
  const set = { updatedAt: new Date() };
  if (typeof lockedNotifications === "boolean") set.lockedNotifications = lockedNotifications;
  if (typeof appLock === "boolean") set.appLock = appLock;
  if (tz !== undefined) {
    if (!isTimeZone(tz)) return { error: "bad_tz" };
    set.tz = tz;
  }
  if (quietHours !== undefined) {
    if (quietHours === null) Object.assign(set, { quietStart: null, quietEnd: null });
    else if (HHMM.test(quietHours?.start ?? "") && HHMM.test(quietHours?.end ?? "") && quietHours.start !== quietHours.end) Object.assign(set, { quietStart: quietHours.start, quietEnd: quietHours.end });
    else return { error: "bad_quiet_hours" };
  }
  await db.update(users).set(set).where(eq(users.id, userId));
  return { ok: true };
}

// ---------- Age (section 8) ----------

/** The calendar year everywhere on Earth has reached (the age question's year). */
export const ageYear = (now = new Date()) => new Date(now.getTime() - 12 * 3_600_000).getUTCFullYear();

/**
 * The sign-up's age question: a birth year, checked against 18+. A person born exactly 18 years
 * ago (by the year) is asked whether their birthday has passed. Or (phase 6b) `declared`: Apple's
 * Declared Age Range answered on the phone ("adult": 18 or over; "minor": under 18), where only that
 * word comes here and nothing Apple returned. Only the date it was confirmed is stored; someone
 * under 18 is told why, and the account just made is deleted.
 * Returns { ok } | { ask: "birthday" } | { underAge: true }.
 */
export async function confirmAge(db, userId, { birthYear, birthdayPassed, declared }, now = new Date()) {
  if (declared !== undefined) {
    if (declared !== "adult" && declared !== "minor") return { error: "bad_year" };
    return declared === "adult" ? ageConfirmed(db, userId, now) : underAge(db, userId);
  }
  // The year it is in the last time zone to reach it (UTC-12, phase 6a): on New Year's Eve in the
  // Americas UTC is already in the next year, and a person still in the old one must not count a
  // year older. (Someone born on 1 January answering in its first hours east of UTC is asked to
  // come back the next day.)
  const year = ageYear(now);
  if (!Number.isInteger(birthYear) || birthYear < year - 120 || birthYear > year) return { error: "bad_year" };
  const years = year - birthYear;
  let adult = years > ADULT_AGE;
  if (years === ADULT_AGE) {
    if (typeof birthdayPassed !== "boolean") return { ask: "birthday" };
    adult = birthdayPassed;
  }
  return adult ? ageConfirmed(db, userId, now) : underAge(db, userId);
}

async function ageConfirmed(db, userId, now) {
  await db.update(users).set({ ageConfirmedAt: now, updatedAt: now }).where(and(eq(users.id, userId), isNull(users.ageConfirmedAt)));
  return { ok: true };
}

async function underAge(db, userId) {
  await deleteAccount(db, userId, { reason: "under_age" });
  return { underAge: true };
}

// ---------- Deletion (section 7) ----------

const step = async (db, userId, name, task) => {
  const [row] = await db.select({ steps: schema.deletionRequests.steps }).from(schema.deletionRequests).where(eq(schema.deletionRequests.userId, userId));
  if (row?.steps?.[name]) return row.steps[name];
  const result = (await task()) ?? true;
  const stamp = typeof result === "string" ? result : new Date().toISOString();
  await db.update(schema.deletionRequests).set({ steps: { ...(row?.steps ?? {}), [name]: stamp } }).where(eq(schema.deletionRequests.userId, userId));
  return stamp;
};

/**
 * Deletes an account, step by step, each recorded in deletion_requests (ACCOUNTS.md section 7):
 * 1. the fresh sign-in is the route's (auth/apple.js or auth/passkeys.js);
 * 2. a space they're in closes, as leaving does (its 7 days still run for the partner);
 * 3. at once: sessions, devices, extension keys, push tokens, the vault, the key backups, key
 *    packages, web push, invites, link channels and every sign-in identity (Apple and passkeys);
 * 4. Apple's token is revoked (`appleCode`, a fresh authorization code), or the skip is recorded;
 * 5. the users row goes last: right away, or once the closed space is deleted, so the partner can
 *    still download what this person sent (`run_after`; the daily job finishes it).
 * Blocks and reports stay, and an active legal hold on the account keeps step 5 waiting (lib/holds.js).
 * Returns { done, runAfter }.
 */
export async function deleteAccount(db, userId, { appleCode = null, appleRevoked = null, reason = "requested", now = new Date() } = {}) {
  const [user] = await db.select({ status: users.status }).from(users).where(eq(users.id, userId));
  if (!user) return { done: true };
  // Read before the account stops counting as active.
  const member = await membershipOf(db, userId);
  await db.insert(schema.deletionRequests).values({ userId, runAfter: now, steps: { reason } }).onConflictDoNothing();
  await db.update(users).set({ status: "deleting", updatedAt: now }).where(eq(users.id, userId));

  // 2. The space.
  await step(db, userId, "space_closed", async () => {
    if (member) await leaveSpace(db, member, { block: false, now });
  });
  // 3. Everything that signs in or holds keys.
  await step(db, userId, "devices", () => revokeAllDevices(db, userId));
  await step(db, userId, "keys", async () => {
    const devices = await db.select({ id: schema.devices.id }).from(schema.devices).where(eq(schema.devices.userId, userId));
    if (devices.length) await db.delete(schema.keyPackages).where(inArray(schema.keyPackages.deviceId, devices.map((d) => d.id)));
    await db.delete(schema.vaults).where(eq(schema.vaults.userId, userId));
    // Their key backups, in every space they were ever in (a space table: named by space_id).
    const spaces = await db.select({ id: schema.spaceMembers.spaceId }).from(schema.spaceMembers).where(eq(schema.spaceMembers.userId, userId));
    if (spaces.length) await db.delete(schema.keyBackups).where(and(inArray(schema.keyBackups.spaceId, spaces.map((s) => s.id)), eq(schema.keyBackups.userId, userId)));
    await db.update(schema.devices).set({ pushToken: null, widgetPushToken: null, mlsCertificate: null, mlsSignatureKey: null }).where(eq(schema.devices.userId, userId));
    await db.delete(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.userId, userId));
    await db.delete(schema.invites).where(and(eq(schema.invites.inviterId, userId), isNull(schema.invites.acceptedAt)));
    await db.delete(schema.linkChannels).where(eq(schema.linkChannels.userId, userId));
    await db.delete(schema.authChallenges).where(eq(schema.authChallenges.userId, userId));
  });
  // 4. Apple.
  await step(db, userId, "apple", async () => {
    if (appleRevoked) return appleRevoked;
    if (!appleCode) return (await db.select({ id: userIdentities.id }).from(userIdentities).where(and(eq(userIdentities.userId, userId), eq(userIdentities.method, "apple")))).length ? "skipped: no code" : "no apple sign-in";
    if (!appleRevokeConfigured()) return "skipped: not configured";
    await revokeWithCode(appleCode);
    await db.update(schema.deletionRequests).set({ appleRevokedAt: now }).where(eq(schema.deletionRequests.userId, userId));
  });
  await step(db, userId, "identities", () => db.delete(userIdentities).where(eq(userIdentities.userId, userId)));
  // Uploads no item claims go now; files their items carry stay for the partner's 7 days and go
  // with the space (deleteClosedSpaces), or with the account row (finishDeletion) if any is left.
  await step(db, userId, "media", () => forgetUploadsOf(db, userId));

  // 5. The row itself: once no closed space of theirs is still in its 7 days.
  const runAfter = (await closingUntil(db, userId, now)) ?? now;
  await db.update(schema.deletionRequests).set({ runAfter }).where(eq(schema.deletionRequests.userId, userId));
  // A legal hold on the account (lib/holds.js) keeps the row until it's lifted; the daily job finishes.
  if (runAfter <= now && !(await heldUserIds(db, now)).has(userId)) return { done: await finishDeletion(db, userId, now), runAfter: runAfter.toISOString() };
  return { done: false, runAfter: runAfter.toISOString() };
}

/** When the last closed space this person was in is deleted (null when there's none in its 7 days; a held one past its 7 days no longer counts). */
async function closingUntil(db, userId, now = new Date()) {
  const rows = await db
    .select({ at: schema.spaces.deleteAfter })
    .from(schema.spaceMembers)
    .innerJoin(schema.spaces, eq(schema.spaces.id, schema.spaceMembers.spaceId))
    .where(and(eq(schema.spaceMembers.userId, userId), eq(schema.spaces.status, "closing"), gt(schema.spaces.deleteAfter, now)));
  return rows.reduce((latest, r) => (!latest || r.at > latest ? r.at : latest), null);
}

/** The last step: the users row (its devices, sessions and the rest go with it). */
async function finishDeletion(db, userId, now = new Date()) {
  // Anything of theirs still stored (a space that was never closed, a removal that failed), through
  // the storage adapter before the rows that name it go with the account.
  await forgetUploadsOf(db, userId, { all: true });
  await db.delete(users).where(eq(users.id, userId));
  await db.update(schema.deletionRequests).set({ doneAt: now, steps: { ...((await stepsOf(db, userId)) ?? {}), user: now.toISOString() } }).where(eq(schema.deletionRequests.userId, userId));
  return true;
}

const stepsOf = async (db, userId) => (await db.select({ steps: schema.deletionRequests.steps }).from(schema.deletionRequests).where(eq(schema.deletionRequests.userId, userId)))[0]?.steps;

/** The daily job: deletions whose last step is due (their closed space is gone). */
export async function finishDueDeletions(db, now = new Date()) {
  const due = await db
    .select({ userId: schema.deletionRequests.userId })
    .from(schema.deletionRequests)
    .where(and(isNull(schema.deletionRequests.doneAt), lte(schema.deletionRequests.runAfter, now)));
  let done = 0;
  const held = due.length ? await heldUserIds(db, now) : new Set();
  for (const { userId } of due) {
    if (held.has(userId) || (await closingUntil(db, userId, now))) continue;
    await finishDeletion(db, userId, now);
    done += 1;
  }
  return done;
}

// ---------- Export (section 7) ----------

const iso = (d) => (d ? d.toISOString() : null);

/**
 * The account's own records as JSON (Settings → Your data). What a space holds is end-to-end
 * encrypted and exported on the phone instead.
 */
export async function exportAccount(db, userId) {
  const [user] = await db.select().from(users).where(eq(users.id, userId));
  if (!user) return null;
  const [identities, devices, memberships, invites, blocks, reports] = await Promise.all([
    db.select().from(userIdentities).where(eq(userIdentities.userId, userId)),
    db.select().from(schema.devices).where(eq(schema.devices.userId, userId)),
    db.select().from(schema.spaceMembers).where(eq(schema.spaceMembers.userId, userId)),
    db.select().from(schema.invites).where(or(eq(schema.invites.inviterId, userId), eq(schema.invites.acceptedBy, userId))),
    db.select().from(schema.blocks).where(eq(schema.blocks.blockerId, userId)),
    db.select().from(schema.reports).where(eq(schema.reports.reporterId, userId)),
  ]);
  return {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, status: user.status, tz: user.tz, quietHours: user.quietStart ? { start: user.quietStart, end: user.quietEnd } : null, accountKey: user.accountKey, ageConfirmedAt: iso(user.ageConfirmedAt), createdAt: iso(user.createdAt) },
    signIn: identities.map((i) => ({ method: i.method, ...(i.method === "passkey" ? { credentialId: i.credentialId } : {}), createdAt: iso(i.createdAt), lastUsedAt: iso(i.lastUsedAt) })),
    devices: devices.map((d) => ({ id: d.id, platform: d.platform, label: d.label, appVersion: d.appVersion, osVersion: d.osVersion, createdAt: iso(d.createdAt), lastSeenAt: iso(d.lastSeenAt), revokedAt: iso(d.revokedAt), push: Boolean(d.pushToken) })),
    spaces: memberships.map((m) => ({ spaceId: m.spaceId, seat: m.seat, joinedAt: iso(m.joinedAt), leftAt: iso(m.leftAt) })),
    invites: invites.map((i) => ({ id: i.id, mine: i.inviterId === userId, createdAt: iso(i.createdAt), expiresAt: iso(i.expiresAt), acceptedAt: iso(i.acceptedAt), canceledAt: iso(i.canceledAt) })),
    blocks: blocks.map((b) => ({ blockedId: b.blockedId, createdAt: iso(b.createdAt) })),
    reports: reports.map((r) => ({ id: r.id, reportedId: r.reportedId, reason: r.reason, createdAt: iso(r.createdAt), status: r.status })),
  };
}
