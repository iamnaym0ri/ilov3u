// Quiet hours on the server (ACCOUNTS.md section 5, decision 7). The rules themselves are shared
// with the phones (shared/quietHours.js). During them pushes still arrive, passive and silent
// (push/apns.js `hush`). Since phase 5a (the owner's call, A7) no item's `visible_at` is moved here:
// the phone moves a scheduled note or a surprise itself, and a dated letter keeps its midnight and
// arrives silently. The server still moves what it times itself: a jar note's morning (lib/jars.js)
// and the planned pushes (push/planner.js).

import { inArray } from "drizzle-orm";
import { schema } from "../db/client.js";
import { afterQuietHours, inQuietHours } from "../../shared/quietHours.js";

export { afterQuietHours, inQuietHours };

/** People's quiet-hour settings by user id: { [userId]: { tz, quietStart, quietEnd } }. */
export async function quietSettings(db, userIds) {
  const ids = [...new Set(userIds.filter(Boolean))];
  if (!ids.length) return {};
  const rows = await db.select({ id: schema.users.id, tz: schema.users.tz, quietStart: schema.users.quietStart, quietEnd: schema.users.quietEnd }).from(schema.users).where(inArray(schema.users.id, ids));
  return Object.fromEntries(rows.map((r) => [r.id, r]));
}

/** `date` moved past `userId`'s quiet hours, if it falls in them. */
export async function releaseFor(db, userId, date) {
  if (!date || !userId) return date;
  const person = (await quietSettings(db, [userId]))[userId];
  return afterQuietHours(person, date);
}
