import webpush from "web-push";
import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { schema } from "../db/client.js";
import { env } from "../env.js";
import { apnsConfigured, sendNative } from "./apns.js";
import { membersOf, personIsActive } from "../db/members.js";
import { inQuietHours, quietSettings } from "../lib/quietHours.js";

let configured = false;

export function webPushConfigured() {
  return Boolean(env.vapidPublicKey && env.vapidPrivateKey);
}

/** Either kind of notification can reach a person: web push (browsers, home-screen web app) or the iPhone app. */
export function pushConfigured() {
  return webPushConfigured() || apnsConfigured();
}

function configure() {
  if (configured) return;
  if (!webPushConfigured()) throw new Error("VAPID keys are not configured");
  // Apple rejects localhost-style subjects, so use the real site (or a real mailto: in VAPID_SUBJECT).
  webpush.setVapidDetails(env.vapidSubject || env.siteUrl, env.vapidPublicKey, env.vapidPrivateKey);
  configured = true;
}

/**
 * Declarative Web Push (iOS 18.4+ shows it without running any code); other browsers hand the same
 * JSON to the service worker. `navigate` must be an absolute URL.
 */
export function buildPayload({ title, body, navigate = "/world", badge = 1 }, { quiet = false } = {}) {
  const url = new URL(navigate, env.siteUrl).toString();
  return JSON.stringify({
    web_push: 8030,
    // The recipient's quiet hours (lib/quietHours.js): it still arrives, silently.
    notification: { title: title.slice(0, 60), body: body.slice(0, 160), navigate: url, app_badge: String(Math.max(1, badge)), ...(quiet ? { silent: true } : {}) },
  });
}

/**
 * Sends to one person of the space (`userId`), or to both when none is given: every stored web
 * subscription of theirs and every install of the iPhone app. `db` is the space's handle
 * (db.forSpace). Removes subscriptions the browser dropped and tokens Apple says are gone.
 */
export async function sendToSubscribers(db, message, { userId: asked = null, ttlSeconds = 6 * 60 * 60, appOnly = false } = {}) {
  const members = await membersOf(db, db.spaceId);
  const people = members.filter((m) => (asked ? m.userId === asked : true));
  if (!people.length) return { sent: 0, failed: 0, targets: 0 };
  const userIds = people.map((m) => m.userId);
  const [web, native] = await Promise.all([
    // `appOnly`: things only the app can open (play together's turns), so a laptop browser stays quiet.
    webPushConfigured() && !appOnly ? sendWebPush(db, message, { userIds, ttlSeconds }) : { sent: 0, failed: 0, targets: 0 },
    sendNative(db, message, { userIds, ttlSeconds }).catch((error) => ({ sent: 0, failed: 0, targets: 0, error: String(error.message).slice(0, 200) })),
  ]);
  return {
    sent: web.sent + native.sent,
    failed: web.failed + native.failed,
    targets: web.targets + native.targets,
    ...(native.targets || native.error ? { app: { sent: native.sent, targets: native.targets, ...(native.error ? { error: native.error } : {}) } } : {}),
  };
}

// Someone with the iPhone app hears through the app, so their iPhone/iPad web subscriptions (the old
// Home Screen web app) stay quiet; otherwise every notification would arrive twice. Other browsers, like a laptop, still hear. A deleted app's token is
// cleared when Apple says it's gone (apns.js), and the web copy speaks again.
const APPLE_MOBILE = /\b(?:iPhone|iPad|iPod)\b/;
export function webTargets(subs, appUsers) {
  return subs.filter((sub) => !(appUsers.has(sub.userId) && APPLE_MOBILE.test(sub.userAgent ?? "")));
}

async function usersWithTheApp(db, userIds) {
  if (!apnsConfigured()) return new Set();
  const rows = await db
    .select({ userId: schema.devices.userId })
    .from(schema.devices)
    .where(and(inArray(schema.devices.userId, userIds), isNotNull(schema.devices.pushToken), isNull(schema.devices.revokedAt), personIsActive(schema.devices.userId)));
  return new Set(rows.map((row) => row.userId));
}

async function sendWebPush(db, message, { userIds, ttlSeconds = 6 * 60 * 60 } = {}) {
  configure();
  const subs = await db.select().from(schema.pushSubscriptions).where(and(inArray(schema.pushSubscriptions.userId, userIds), personIsActive(schema.pushSubscriptions.userId)));
  const targets = webTargets(subs, await usersWithTheApp(db, userIds));
  const quiet = await quietSettings(db, userIds);
  const results = [];

  for (const sub of targets) {
    try {
      const hush = inQuietHours(quiet[sub.userId]);
      await webpush.sendNotification({ endpoint: sub.endpoint, keys: sub.keys }, buildPayload(message, { quiet: hush }), { TTL: ttlSeconds, urgency: hush ? "low" : "high", timeout: 10_000 });
      await db.update(schema.pushSubscriptions).set({ lastSuccessAt: new Date(), lastError: null }).where(eq(schema.pushSubscriptions.id, sub.id));
      results.push({ id: sub.id, ok: true });
    } catch (error) {
      const status = error.statusCode ?? null;
      if (status === 404 || status === 410) {
        await db.delete(schema.pushSubscriptions).where(eq(schema.pushSubscriptions.id, sub.id));
      } else {
        await db
          .update(schema.pushSubscriptions)
          .set({ lastError: `${status ?? "error"}: ${String(error.body ?? error.message).slice(0, 200)}` })
          .where(eq(schema.pushSubscriptions.id, sub.id));
      }
      results.push({ id: sub.id, ok: false, status });
    }
  }
  return { sent: results.filter((r) => r.ok).length, failed: results.filter((r) => !r.ok).length, targets: targets.length };
}
