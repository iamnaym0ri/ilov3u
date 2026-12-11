// Times the phone works out for its partner (phase 4c), in the partner's own time zone, from the
// space data it already has (GET /session: the partner's zone, the space's notification hours).
// The server never learns that an item is a surprise or a dated letter: it sees a `visible_at`, and
// since phase 5a never moves it (the phone moves a surprise past the partner's quiet hours itself,
// shared/quietHours.js sendAtFor; a dated letter keeps its midnight and arrives silently).
import { addDays, localDay, zonedInstant } from "./time.js";

/** The space's notification hours when the phone hasn't heard them (server/push/planner.js). */
export const DEFAULT_HOURS = Object.freeze({ startHour: 10, endHour: 22 });

/**
 * "Surprise me": a random moment inside the notification hours (`{ startHour, endHour }`), in the
 * recipient's zone `tz`: later today when there's room, else tomorrow.
 */
export function surpriseTime(hours = DEFAULT_HOURS, now = new Date(), random = Math.random, tz = undefined) {
  const today = localDay(now, tz);
  for (const day of [today, addDays(today, 1)]) {
    const start = Math.max(zonedInstant(day, hours.startHour, 0, tz).getTime(), now.getTime() + 5 * 60_000);
    const end = zonedInstant(day, hours.endHour, 0, tz).getTime() - 10 * 60_000;
    if (end - start >= 20 * 60_000) return new Date(start + random() * (end - start));
  }
  return new Date(now.getTime() + 5 * 60_000);
}

/** A dated letter opens at 00:00 on its day (YYYY-MM-DD) in the receiver's zone `tz`. */
export const opensAtMidnight = (day, tz) => zonedInstant(day, 0, 0, tz);

/** The day (YYYY-MM-DD) a dated letter opens on, in the receiver's zone (for changing one). */
export const dayItOpens = (date, tz) => localDay(new Date(date), tz);
