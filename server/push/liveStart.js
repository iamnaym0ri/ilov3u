// A drawing on the lock screen (request 503): Apple's push-to-start for a Live Activity (iOS 17.2+).
//
// The server can't tell a drawing from any other item, so it never starts one by itself: the phone that
// got the drawing asks, with the key its extensions have, for itself only. The push carries an opaque
// id the phone made up, the neutral words every push has, and no sound (the notification had its own).
// Nothing is stored: not the token, not the id. In that person's quiet hours nothing is started.
import { and, eq, isNull } from "drizzle-orm";
import { schema } from "../db/client.js";
import { env } from "../env.js";
import { limited } from "../auth/rateLimit.js";
import { inQuietHours, quietSettings } from "../lib/quietHours.js";
import { ApnsNotification, apnsConfigured, postToApns } from "./apns.js";
import { FALLBACK_WORDS } from "./content.js";

export const LIVE_START_CAP = { limit: 12, ms: 60 * 60_000 };
/** How long it stays on the lock screen (iOS's own limit for a Live Activity). */
export const LIVE_HOURS = 8;

export function liveStartNotification({ id }, { now = Date.now() } = {}) {
  const seconds = Math.floor(now / 1000);
  // A minute to arrive: later, it isn't a surprise any more.
  const note = new ApnsNotification({ topic: `${env.apnsBundleId}.push-type.liveactivity`, pushType: "liveactivity", priority: 10, expiry: seconds + 60 });
  note.aps = {
    timestamp: seconds,
    event: "start",
    "attributes-type": "DrawnAttributes",
    attributes: {},
    "content-state": { id },
    "stale-date": seconds + LIVE_HOURS * 3600,
    alert: { title: FALLBACK_WORDS, body: "" },
  };
  return note;
}

/** Starts it on the phone that asked: { started } and why not. */
export async function startOnLockScreen(db, me, { token, id }, { now = new Date() } = {}) {
  if (!apnsConfigured()) return { started: false, reason: "not_configured" };
  const [device] = await db
    .select({ id: schema.devices.id, environment: schema.devices.pushEnv })
    .from(schema.devices)
    .where(and(eq(schema.devices.id, me.deviceId), eq(schema.devices.userId, me.userId), isNull(schema.devices.revokedAt)));
  if (!device) return { started: false, reason: "gone" };
  if (limited(`live-start:${device.id}`, LIVE_START_CAP.limit, LIVE_START_CAP.ms, now.getTime())) return { started: false, reason: "slow_down" };
  const quiet = await quietSettings(db, [me.userId]);
  if (inQuietHours(quiet[me.userId], now)) return { started: false, reason: "quiet" };
  const note = liveStartNotification({ id }, { now: now.getTime() });
  let answer = await postToApns(device.environment === "development" ? "development" : "production", token, note);
  if (device.environment !== "development" && answer.status === 400 && answer.reason === "BadDeviceToken") answer = await postToApns("development", token, note);
  return { started: answer.status === 200, ...(answer.status === 200 ? {} : { reason: "apple" }) };
}
