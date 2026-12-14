// The server's own hourly sweep (phase 5d; QC phase 5, F3 and F5). It runs when the server starts,
// then every hour, on this process's timer (as push/held.js does), so what it promises doesn't wait
// for the external daily cron:
// - a device's location older than 24 hours goes (ENCRYPTION.md section 7: none outlives about 25
//   hours, even if no phone reads it; a read and turning distance off delete sooner);
// - each person's day bundle and drawer open older than 7 days go (`days`, `drawers`): the drawer
//   only needs today's, and the sticker book (kv `stickers`) keeps what was collected, by day;
// - a planned push (`planned_pushes`: the day's surprise and special pushes) goes 7 days after its
//   day once it's done with: sent, failed or skipped (phase 6a, 5d Unresolved 1). One still planned
//   or sending stays for the push job;
// - play together (phase 7a, decision 8): a match with no move for 7 days expires, and at day 3
//   whoever's move it is hears "your move" once (lib/duo.js sweepMatches).
// Counts only ever reach the log; never a space's id.

import { and, inArray, lt } from "drizzle-orm";
import { getDb, schema } from "../db/client.js";
import { forSpace } from "../db/space.js";
import { errorLabel } from "./logSafe.js";
import { LOCATION_HOURS } from "./delivery.js";
import { sweepMatches } from "./duo.js";
import { sweepTrialReminders } from "./plus.js";
import { sendNative } from "../push/apns.js";

const { days, drawers, locations, plannedPushes, spaces } = schema;
export const SWEEP_MS = 3_600_000;
/** How long a person's day bundle and drawer open are kept (days), and a push once it's done with. */
export const DAY_KEEP_DAYS = 7;
/** A planned push in one of these is done with: the sweep may take it after its 7 days. */
export const PUSH_DONE = ["sent", "failed", "skipped"];

const isoDay = (date) => date.toISOString().slice(0, 10);

/** One space's sweep at `now` (`db` is the space's handle): what went, as counts. */
export async function sweepSpace(db, now = new Date(), { send } = {}) {
  const stale = new Date(now.getTime() - LOCATION_HOURS * 3_600_000);
  const located = await db.delete(locations).where(lt(locations.updatedAt, stale)).returning({ deviceId: locations.deviceId });
  // A day is its person's own (their zone, up to 14 hours either side of UTC): one more than 7 UTC
  // days back is past every zone's 7 days.
  const oldest = isoDay(new Date(now.getTime() - DAY_KEEP_DAYS * 86_400_000));
  const dayRows = await db.delete(days).where(lt(days.day, oldest)).returning({ day: days.day });
  const drawerRows = await db.delete(drawers).where(lt(drawers.day, oldest)).returning({ day: drawers.day });
  const pushRows = await db
    .delete(plannedPushes)
    .where(and(lt(plannedPushes.day, oldest), inArray(plannedPushes.status, PUSH_DONE)))
    .returning({ day: plannedPushes.day });
  const matches = await sweepMatches(db, now, send ? { send } : {});
  return { locations: located.length, days: dayRows.length, drawers: drawerRows.length, pushes: pushRows.length, expired: matches.expired, reminded: matches.reminded };
}

/** Every space's sweep (closed ones too, until they're deleted). */
export async function sweepAll(now = new Date()) {
  const raw = await getDb();
  const rows = await raw.select({ id: spaces.id }).from(spaces);
  const total = { spaces: rows.length, locations: 0, days: 0, drawers: 0, pushes: 0, expired: 0, reminded: 0 };
  for (const row of rows) {
    const out = await sweepSpace(forSpace(raw, row.id), now);
    total.locations += out.locations;
    total.days += out.days;
    total.drawers += out.drawers;
    total.pushes += out.pushes;
    total.expired += out.expired;
    total.reminded += out.reminded;
  }
  // lists/83: a trial's reminder, 2 days before it ends, to the payer only.
  total.trials = await sweepTrialReminders(raw, now, { send: sendNative }).catch(() => 0);
  return total;
}

/** The real clock: the time now, and a job every `ms` (unref'd: it never keeps the process up). */
export const realClock = Object.freeze({
  now: () => new Date(),
  every(run, ms) {
    const timer = setInterval(run, ms);
    timer.unref?.();
    return () => clearInterval(timer);
  },
});

let cancel = null;
let running = null;

/**
 * Starts the sweep: once now, then every `intervalMs` (an hour), on `clock` (the real one; a test
 * passes a fake). Returns { first, stop }. A sweep still running is never started twice.
 */
export function startHourlySweep({ intervalMs = SWEEP_MS, clock = realClock, onError = (error) => console.error("[sweep]", errorLabel(error)) } = {}) {
  const tick = () => {
    if (running) return running;
    running = sweepAll(clock.now())
      .catch(onError)
      .finally(() => {
        running = null;
      });
    return running;
  };
  stopHourlySweep();
  const first = tick();
  cancel = clock.every(tick, intervalMs);
  return { first, stop: stopHourlySweep };
}

/** The sweep in flight, if any (tests wait on it after moving the clock). */
export const sweepInFlight = () => running ?? Promise.resolve();

export function stopHourlySweep() {
  cancel?.();
  cancel = null;
}
