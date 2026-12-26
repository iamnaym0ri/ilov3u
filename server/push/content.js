// Content pushes (ENCRYPTION.md §6, §11; the layout is Appendix B, "Pushes"): what the core's items
// send. The server can't read an item, so it can't word one either: every content push is an alert
// with `mutable-content` and the neutral fallback "something new ♡", and the phone's notification
// service extension opens the item through the core and writes the real notification
// (core.handlePush). Beside the alert go the space and item ids, then, while they fit in Apple's
// 4 KB, the device's waiting MLS messages and the small sealed item, so the extension often needs
// no fetch at all. Never plain words.
//
// - Who: the partner's live devices with a push token. The author's own other devices catch up
//   on their next sync; when a held item goes out, the author's devices hear it went (2l,
//   pushDelivered: `delivered` and the ids, no sealed copy).
// - Quiet hours (lib/quietHours.js): passive and silent, as every push.
// - A per-device cap (CONTENT_PUSH_CAP): past it the alert is skipped; the message still waits in
//   the inbox, and the next push or the app opening picks it up.
// - Held items (`visible_at` in the future) aren't pushed when their key goes out: push/held.js
//   sends them when their time comes.

import { and, asc, eq, inArray, isNotNull, isNull, ne } from "drizzle-orm";
import { schema } from "../db/client.js";
import { personIsActive } from "../db/members.js";
import { limited } from "../auth/rateLimit.js";
import { errorLabel } from "../lib/logSafe.js";
import { inQuietHours, quietSettings } from "../lib/quietHours.js";
import { APNS_MAX_BYTES, ApnsNotification, apnsConfigured, deliverToDevices, hush } from "./apns.js";
import { pushWidgets } from "./widgets.js";

export const FALLBACK_WORDS = "something new ♡";
/** At most this many content pushes per receiving device in the window. */
export const CONTENT_PUSH_CAP = { limit: 30, ms: 10 * 60_000 };
const TTL_SECONDS = 24 * 60 * 60;
const MAX_MESSAGES = 20;

const { devices, mlsInbox, sealedItems, spaceMembers } = schema;

/**
 * One device's content push. `messages` are its waiting inbox entries ({ seq, kind, body }, oldest
 * first) and `sealed` the item's ciphertext and commitment: each goes in only while the whole
 * payload stays within 4 KB, the messages all or none (they must be processed in order), then the
 * sealed item.
 */
export function contentNotification({ spaceId, itemId, version = null, messages = [], sealed = null }, { quiet = false, now = Date.now() } = {}) {
  const note = new ApnsNotification({ expiry: Math.floor(now / 1000) + TTL_SECONDS });
  note.aps.alert = { body: FALLBACK_WORDS };
  note.aps.sound = "default";
  note.aps["mutable-content"] = 1;
  if (quiet) hush(note);
  const base = { v: 1, space: spaceId, item: itemId, ...(Number.isInteger(version) ? { version } : {}) };
  note.payload = { ilov3u: base };
  const fits = (extra) => {
    note.payload = { ilov3u: { ...note.payload.ilov3u, ...extra } };
    if (note.bytes <= APNS_MAX_BYTES) return true;
    const { [Object.keys(extra)[0]]: _, ...back } = note.payload.ilov3u;
    note.payload = { ilov3u: back };
    return false;
  };
  if (messages.length && messages.length <= MAX_MESSAGES) {
    fits({ messages: messages.map((m) => ({ seq: Number(m.seq), kind: m.kind, body: m.body })) });
  }
  if (sealed?.ciphertext && sealed?.commitment) fits({ sealed: { ciphertext: sealed.ciphertext, commitment: sealed.commitment } });
  return note;
}

/** The partner's user ids (the space's other member). */
async function partners(db, authorUserId) {
  const people = await db
    .select({ userId: spaceMembers.userId })
    .from(spaceMembers)
    .where(and(eq(spaceMembers.spaceId, db.spaceId), isNull(spaceMembers.leftAt), ne(spaceMembers.userId, authorUserId)));
  return people.map((p) => p.userId);
}

/** The partner's devices that can hear a push: live, with a token. */
async function partnerDevices(db, authorUserId) {
  const people = (await partners(db, authorUserId)).map((userId) => ({ userId }));
  if (!people.length) return [];
  return db
    .select()
    .from(devices)
    .where(and(inArray(devices.userId, people.map((p) => p.userId)), isNull(devices.revokedAt), isNotNull(devices.pushToken), isNotNull(devices.mlsCertificate), personIsActive(devices.userId)));
}

/** A device's waiting inbox entries, oldest first (at most MAX_MESSAGES + 1, to tell "too many"). */
async function waiting(db, deviceId) {
  return db
    .select({ seq: mlsInbox.seq, kind: mlsInbox.kind, body: mlsInbox.body })
    .from(mlsInbox)
    .where(eq(mlsInbox.deviceId, deviceId))
    .orderBy(asc(mlsInbox.seq))
    .limit(MAX_MESSAGES + 1);
}

/** Only the partner's widgets draw again; nothing is said (a jar note joining its jar, push/held.js). */
export async function wakePartnerWidgets(db, itemId, now = new Date()) {
  const [item] = await db.select({ author: sealedItems.authorUserId }).from(sealedItems).where(eq(sealedItems.id, itemId));
  return item ? pushWidgets(db, await partners(db, item.author), { now }) : null;
}

/**
 * Pushes one item to the partner's devices. `db` is the space's handle. Returns what was sent
 * (counts and per-device outcomes; `capped` for devices past the cap); nothing when APNs isn't
 * configured. The caller decides when: push/held.js claims an item before calling this.
 */
export async function pushItem(db, { itemId, now = new Date() }) {
  if (!apnsConfigured()) return { sent: 0, failed: 0, targets: 0, skipped: "apns_not_configured" };
  const [item] = await db.select().from(sealedItems).where(eq(sealedItems.id, itemId));
  if (!item || item.deletedAt || item.viewedAt) return { sent: 0, failed: 0, targets: 0, skipped: "gone" };
  // The partner's widgets wake too (push/widgets.js), notifications on or off.
  const widgets = await pushWidgets(db, await partners(db, item.authorUserId), { now }).catch(() => ({ sent: 0, targets: 0 }));
  const targets = await partnerDevices(db, item.authorUserId);
  if (!targets.length) return { sent: 0, failed: 0, targets: 0, widgets };
  const quiet = await quietSettings(db, [...new Set(targets.map((d) => d.userId))]);
  const capped = [];
  const notes = new Map();
  const sealed = item.ciphertext && !(item.visibleAt && item.visibleAt > now) ? { ciphertext: item.ciphertext, commitment: item.commitment } : null;
  for (const device of targets) {
    if (limited(`content-push:${device.id}`, CONTENT_PUSH_CAP.limit, CONTENT_PUSH_CAP.ms, now.getTime())) {
      capped.push(device.id);
      continue;
    }
    const messages = await waiting(db, device.id);
    notes.set(
      device.id,
      contentNotification(
        { spaceId: db.spaceId, itemId: item.id, version: item.version, messages: messages.length > MAX_MESSAGES ? [] : messages, sealed },
        { quiet: inQuietHours(quiet[device.userId], now), now: now.getTime() },
      ),
    );
  }
  const result = await deliverToDevices(db, targets, (device) => notes.get(device.id) ?? null);
  return { ...result, capped, widgets };
}

/**
 * 2l: tells an item's writer that it went out (push/held.js, when a scheduled note or a dated
 * letter is released to the partner). Their own live devices get a content push with `delivered`
 * beside the ids, the same neutral words as every push, and no sealed copy (they have it): their
 * phone words it ("your note arrived", core notify.rs present_delivered). Jar notes never come here.
 */
export async function pushDelivered(db, { itemId, now = new Date() }) {
  if (!apnsConfigured()) return { sent: 0, failed: 0, targets: 0, skipped: "apns_not_configured" };
  const [item] = await db.select().from(sealedItems).where(eq(sealedItems.id, itemId));
  if (!item || item.deletedAt || item.viewedAt) return { sent: 0, failed: 0, targets: 0, skipped: "gone" };
  const targets = await db
    .select()
    .from(devices)
    .where(and(eq(devices.userId, item.authorUserId), isNull(devices.revokedAt), isNotNull(devices.pushToken), isNotNull(devices.mlsCertificate), personIsActive(devices.userId)));
  if (!targets.length) return { sent: 0, failed: 0, targets: 0 };
  const quiet = await quietSettings(db, [item.authorUserId]);
  const capped = [];
  const notes = new Map();
  for (const device of targets) {
    if (limited(`content-push:${device.id}`, CONTENT_PUSH_CAP.limit, CONTENT_PUSH_CAP.ms, now.getTime())) {
      capped.push(device.id);
      continue;
    }
    const note = contentNotification({ spaceId: db.spaceId, itemId: item.id, version: item.version }, { quiet: inQuietHours(quiet[device.userId], now), now: now.getTime() });
    note.payload = { ilov3u: { ...note.payload.ilov3u, delivered: true } };
    notes.set(device.id, note);
  }
  const result = await deliverToDevices(db, targets, (device) => notes.get(device.id) ?? null);
  return { ...result, capped };
}

// Pushes go out after the answer: a slow gateway never holds up the sender. The tests (and a clean
// shutdown) wait for them with settlePushes().
const inFlight = new Set();

/**
 * "a message from ilov3u" is waiting (lists/109 rule 3). The notice's own words are readable by the
 * server (account_notices.text), so they never ride in a push: the alert is the same neutral words
 * every push shows, and the app reads the notice when it opens (GET /api/account `notices`). No
 * `mutable-content`: there is nothing for the extension to open. Tapping it opens the app.
 */
export function noticeNotification({ quiet = false, now = Date.now() } = {}) {
  const note = new ApnsNotification({ expiry: Math.floor(now / 1000) + TTL_SECONDS });
  note.aps.alert = { body: FALLBACK_WORDS };
  note.aps.sound = "default";
  if (quiet) hush(note);
  note.payload = { navigate: "/world", kind: "notice" };
  return note;
}

/** The wordless push to these people's live app installs, each in their own quiet hours. */
export async function pushNotice(db, userIds, { now = new Date(), batch = NOTICE_PUSH_BATCH } = {}) {
  if (!apnsConfigured()) return { sent: 0, failed: 0, targets: 0, groupsFailed: 0, skipped: "apns_not_configured" };
  const everyone = [...new Set(userIds)].filter(Boolean);
  const total = { sent: 0, failed: 0, targets: 0, groupsFailed: 0 };
  // A notice to everyone (lists/111 fix 2, lists/113 fix 6): 1,000 people per group, so no statement
  // nears Postgres's parameter limit; a group that fails (the database or Apple's gateway refusing
  // for a moment) is counted and logged, and the groups after it still go.
  for (let start = 0; start < everyone.length; start += batch) {
    const people = everyone.slice(start, start + batch);
    try {
      const targets = await db
        .select()
        .from(devices)
        .where(and(inArray(devices.userId, people), isNull(devices.revokedAt), isNotNull(devices.pushToken), personIsActive(devices.userId)));
      if (!targets.length) continue;
      const quiet = await quietSettings(db, [...new Set(targets.map((d) => d.userId))]);
      const notes = new Map(people.map((who) => [who, noticeNotification({ quiet: inQuietHours(quiet[who], now), now: now.getTime() })]));
      const { sent, failed } = await deliverToDevices(db, targets, (device) => notes.get(device.userId) ?? null);
      total.sent += sent;
      total.failed += failed;
      total.targets += targets.length;
    } catch (error) {
      total.groupsFailed += 1;
      console.error("[notice-push] a group failed; the rest go on:", errorLabel(error));
    }
  }
  return total;
}
export const NOTICE_PUSH_BATCH = 1000;

/** Runs a push without holding up the request that caused it. */
export function later(promise) {
  const tracked = Promise.resolve(promise)
    .catch((error) => console.error("[content-push]", errorLabel(error)))
    .finally(() => inFlight.delete(tracked));
  inFlight.add(tracked);
  return tracked;
}

/** Waits for every push still going out. */
export async function settlePushes() {
  while (inFlight.size) await Promise.all([...inFlight]);
}

/**
 * The item a key message (POST /mls/messages with `itemId`) is about, if its push should go now:
 * it's this person's, alive, and not pushed yet. A held one is marked `waiting` for push/held.js;
 * one that's visible is marked `sent` here, so it goes once. Returns true when the caller should push.
 */
export async function claimForPush(db, me, itemId, now = new Date()) {
  const [item] = await db
    .select({ authorUserId: sealedItems.authorUserId, visibleAt: sealedItems.visibleAt, deletedAt: sealedItems.deletedAt, pushState: sealedItems.pushState })
    .from(sealedItems)
    .where(eq(sealedItems.id, itemId));
  if (!item || item.authorUserId !== me.userId || item.deletedAt || item.pushState) return false;
  const held = item.visibleAt && item.visibleAt > now;
  const moved = await db
    .update(sealedItems)
    .set({ pushState: held ? "waiting" : "sent" })
    .where(and(eq(sealedItems.id, itemId), isNull(sealedItems.pushState)))
    .returning({ id: sealedItems.id });
  return moved.length > 0 && !held;
}
