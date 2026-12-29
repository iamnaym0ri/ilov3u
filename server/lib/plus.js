// Plus on the server (lists/83, ACCOUNTS.md section 9, the intro design's PROPOSAL section 6).
//
// RevenueCat tells us about a purchase with a webhook. We never trust its body alone: the header's
// secret is checked in constant time, each event id is taken once, and then the customer is fetched
// again from RevenueCat, so events arriving twice or out of order end the same way. Plus status isn't
// content (it's not a message or a photo), so the server knowing it keeps the "can't read" promise.
//
// The keys are the owner's (docs/deploy.md): REVENUECAT_WEBHOOK_SECRET, REVENUECAT_SECRET_KEY and the
// app's public REVENUECAT_IOS_KEY. Missing, the webhook answers 503 and plus stays off; boot never fails.
// PLUS_SANDBOX_USERS lists the accounts (TestFlight, review) a sandbox purchase may unlock in
// production; elsewhere sandbox purchases count, as they're all there is.

import { createHash, timingSafeEqual } from "node:crypto";
import { eq, inArray } from "drizzle-orm";
import { schema } from "../db/client.js";
import { currentSpaceOf } from "../db/members.js";
import { env } from "../env.js";
import { entitlementFrom, plusFor, trialReminderDue, trialReminderWords } from "../../shared/plus.js";
import { publish } from "./realtime.js";

const RC_API = "https://api.revenuecat.com/v1/subscribers/";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const plusConfigured = (vars = process.env) => Boolean(vars.REVENUECAT_WEBHOOK_SECRET && vars.REVENUECAT_SECRET_KEY);
/** The app's public SDK key (RevenueCat's "public" iOS key: safe in an app), or null. */
export const publicKey = (vars = process.env) => vars.REVENUECAT_IOS_KEY || null;

const digest = (text) => createHash("sha256").update(String(text ?? ""), "utf8").digest();
/** The webhook's Authorization header against the secret, in constant time ("Bearer <secret>" or the bare secret). */
export function webhookAuthorized(header, secret = process.env.REVENUECAT_WEBHOOK_SECRET) {
  if (!secret || typeof header !== "string") return false;
  const given = header.startsWith("Bearer ") ? header.slice(7) : header;
  return timingSafeEqual(digest(given), digest(secret));
}

/** Sandbox purchases may unlock this account here? */
export function sandboxAllowed(userId, { vars = process.env, isProd = env.isProd } = {}) {
  if (!isProd) return true;
  return String(vars.PLUS_SANDBOX_USERS ?? "")
    .split(",")
    .map((id) => id.trim().toLowerCase())
    .filter(Boolean)
    .includes(String(userId).toLowerCase());
}

/** Our user id from an event: the app user id, else one of its aliases (never an anonymous id). */
export function userIdOf(event) {
  const ids = [event?.app_user_id, event?.original_app_user_id, ...(event?.aliases ?? [])];
  return ids.find((id) => typeof id === "string" && UUID.test(id))?.toLowerCase() ?? null;
}

/** Everyone an event is about: its own person, and both sides of a TRANSFER (restored under another account, which names nobody else). */
export function userIdsOf(event) {
  const moved = [event?.transferred_from, event?.transferred_to].flatMap((ids) => (Array.isArray(ids) ? ids : []));
  return [...new Set([userIdOf(event), ...moved.filter((id) => typeof id === "string" && UUID.test(id)).map((id) => id.toLowerCase())])].filter(Boolean).slice(0, 10);
}

/** RevenueCat's customer record, fetched fresh. `fetcher` is injectable for the tests. */
export async function fetchSubscriber(userId, { fetcher = fetch, key = process.env.REVENUECAT_SECRET_KEY } = {}) {
  const res = await fetcher(RC_API + encodeURIComponent(userId), { headers: { Authorization: `Bearer ${key}`, Accept: "application/json" } });
  if (!res.ok) throw new Error(`revenuecat ${res.status}`);
  const body = await res.json();
  return body?.subscriber ?? null;
}

/** Keeps what RevenueCat says now about this person's plus (an upsert; a trial reminder already sent stays sent). */
export async function keepEntitlement(db, userId, subscriber, now = new Date()) {
  const row = { ...entitlementFrom(subscriber), updatedAt: now };
  await db
    .insert(schema.entitlements)
    .values({ userId, ...row })
    .onConflictDoUpdate({ target: schema.entitlements.userId, set: row });
  return row;
}

/** Asks RevenueCat about this person now, keeps the answer and tells both phones (the partner's unlocks at once). */
export async function readAgain(db, userId, { fetcher = fetch, vars = process.env, now = new Date() } = {}) {
  await keepEntitlement(db, userId, await fetchSubscriber(userId, { fetcher, key: vars.REVENUECAT_SECRET_KEY }), now);
  const space = await currentSpaceOf(db, userId, now);
  if (space?.spaceId) await publish(space.spaceId, "plus", { changed: true }).catch(() => {});
}

/** The plus both of them see, for one person (theirs, or their partner's while they share a space). */
export async function plusOf(db, userId, now = new Date(), { vars = process.env, isProd = env.isProd } = {}) {
  const space = await currentSpaceOf(db, userId, now);
  const ids = [userId, space?.partnerId].filter(Boolean);
  const rows = ids.length ? await db.select().from(schema.entitlements).where(inArray(schema.entitlements.userId, ids)) : [];
  const mine = rows.find((r) => r.userId === userId) ?? null;
  const theirs = space?.partnerId ? (rows.find((r) => r.userId === space.partnerId) ?? null) : null;
  const status = plusFor({ mine, theirs, now, sandboxOk: (who) => sandboxAllowed(who === "me" ? userId : space?.partnerId, { vars, isProd }) });
  return { ...status, spaceId: space?.spaceId ?? null };
}

/**
 * One webhook event: taken once by its id, then everyone it is about read again (readAgain). -> { status, body }
 */
export async function handleWebhook(db, { header, event }, { fetcher = fetch, vars = process.env, now = new Date() } = {}) {
  if (!plusConfigured(vars)) return { status: 503, body: { error: "not_configured" } };
  if (!webhookAuthorized(header, vars.REVENUECAT_WEBHOOK_SECRET)) return { status: 401, body: { error: "unauthorized" } };
  const id = typeof event?.id === "string" ? event.id.slice(0, 200) : null;
  const type = typeof event?.type === "string" ? event.type.slice(0, 60) : "UNKNOWN";
  if (!id) return { status: 400, body: { error: "bad_request" } };
  const about = userIdsOf(event);
  const taken = await db.insert(schema.revenuecatEvents).values({ id, userId: about[0] ?? null, type }).onConflictDoNothing().returning({ id: schema.revenuecatEvents.id });
  if (!taken.length) return { status: 200, body: { ok: true, repeat: true } };
  if (!about.length || type === "TEST") return { status: 200, body: { ok: true } };
  const known = await db.select({ id: schema.users.id }).from(schema.users).where(inArray(schema.users.id, about));
  try {
    for (const { id: userId } of known) await readAgain(db, userId, { fetcher, vars, now });
  } catch (error) {
    // Let RevenueCat send it again: forget that we took it.
    await db.delete(schema.revenuecatEvents).where(eq(schema.revenuecatEvents.id, id));
    throw error;
  }
  return { status: 200, body: { ok: true } };
}

/** The hourly sweep's part: the payer's trial reminder, 2 days before it ends, once (push; the app shows a banner too). */
export async function sweepTrialReminders(db, now = new Date(), { send } = {}) {
  const rows = await db.select().from(schema.entitlements).where(eq(schema.entitlements.periodType, "trial"));
  let reminded = 0;
  for (const row of rows) {
    if (!trialReminderDue(row, now)) continue;
    const [who] = await db.select({ tz: schema.users.tz, locked: schema.users.lockedNotifications, status: schema.users.status }).from(schema.users).where(eq(schema.users.id, row.userId));
    if (who?.status === "active" && send) {
      // Locked notifications: words that say what it's about to the payer, and nothing to anybody else.
      const words = trialReminderWords(row, who.tz || "UTC", { quiet: Boolean(who.locked) });
      await send(db, { title: "ilov3u", body: words.body, navigate: "/world/me/plus" }, { userIds: [row.userId], ttlSeconds: 24 * 60 * 60 }).catch(() => {});
    }
    await db.update(schema.entitlements).set({ trialRemindedAt: now }).where(eq(schema.entitlements.userId, row.userId));
    reminded += 1;
  }
  return reminded;
}
