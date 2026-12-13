// WidgetKit push updates (iOS 26; ios/App/Widgets/Notes/NotesWidgetPush.swift): a push of type
// `widgets` to a device's widget token wakes its widgets, which reload their timelines from the
// core's store on the phone. It carries nothing but `content-changed`: no ids, no words. It reaches
// the widgets even when notifications are off, and for items held for quiet hours.
//
// One per real change: a content item that would push (push/content.js pushItem) also wakes the
// partner's widgets. Apple budgets these like reloads, so a device gets at most WIDGET_PUSH_CAP.
import { and, eq, inArray, isNotNull, isNull } from "drizzle-orm";
import { schema } from "../db/client.js";
import { personIsActive } from "../db/members.js";
import { env } from "../env.js";
import { limited } from "../auth/rateLimit.js";
import { ApnsNotification, postToApns } from "./apns.js";

export const WIDGET_PUSH_CAP = { limit: 12, ms: 60 * 60_000 };
const DEAD = new Set(["BadDeviceToken", "Unregistered", "DeviceTokenNotForTopic"]);

/** The `widgets` push: content changed, nothing more. */
export function widgetsNotification({ now = Date.now() } = {}) {
  const note = new ApnsNotification({ topic: `${env.apnsBundleId}.push-type.widgets`, pushType: "widgets", priority: 5, expiry: Math.floor(now / 1000) + 3600 });
  note.aps["content-changed"] = true;
  return note;
}

/** Wakes these people's widgets (`db` the space's or any handle): { sent, targets }. */
export async function pushWidgets(db, userIds, { now = new Date() } = {}) {
  if (!userIds.length) return { sent: 0, targets: 0 };
  const targets = await db
    .select({ id: schema.devices.id, token: schema.devices.widgetPushToken, environment: schema.devices.widgetPushEnv })
    .from(schema.devices)
    .where(and(inArray(schema.devices.userId, userIds), isNull(schema.devices.revokedAt), isNotNull(schema.devices.widgetPushToken), personIsActive(schema.devices.userId)));
  let sent = 0;
  for (const device of targets) {
    if (limited(`widget-push:${device.id}`, WIDGET_PUSH_CAP.limit, WIDGET_PUSH_CAP.ms, now.getTime())) continue;
    const answer = await postToApns(device.environment === "development" ? "development" : "production", device.token, widgetsNotification({ now: now.getTime() }));
    if (answer.status === 200) sent++;
    else if (answer.status === 410 || DEAD.has(answer.reason)) {
      await db.update(schema.devices).set({ widgetPushToken: null }).where(eq(schema.devices.id, device.id));
    }
  }
  return { sent, targets: targets.length };
}
