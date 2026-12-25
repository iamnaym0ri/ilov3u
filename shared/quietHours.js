// Quiet hours (ACCOUNTS.md section 5, decision 7): a start and an end in a person's own time zone
// ("HH:MM"; both null means off; 22:00 to 08:00 by default). Shared by the server and the phones.
//
// - Pushes still arrive during them, passive and silent (server/push/apns.js `hush`).
// - Since phase 5a (the owner's call, A7) the server never moves an item's time. The phone that
//   writes a scheduled note or a surprise moves it past the partner's quiet hours itself
//   (`sendAtFor`); a dated letter keeps its midnight and arrives silently; a jar note's morning is
//   worked out by the server's jar (server/lib/jars.js), which may move it.
import { dateFormat } from "./dateFormat.js";
import { zoneOf } from "./time.js";

const minutes = (hhmm) => {
  const [h, m] = String(hhmm).split(":").map(Number);
  return h * 60 + m;
};

/** The local wall clock (minutes since midnight, and the second) of `date` in `tz`. */
function localClock(date, tz) {
  const parts = Object.fromEntries(
    dateFormat("en-GB", { timeZone: zoneOf(tz), hourCycle: "h23", hour: "2-digit", minute: "2-digit", second: "2-digit" })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return { minute: Number(parts.hour) * 60 + Number(parts.minute), second: Number(parts.second) };
}

/**
 * Whether `date` falls in this person's quiet hours ({ tz, quietStart, quietEnd }). Nobody's zone is
 * guessed (request 498): until the phone has said it (src/lib/ownZone.js), 22:00 to 08:00 could be
 * the middle of their day, so there are no quiet hours.
 */
export function inQuietHours(person, date = new Date()) {
  if (!person?.tz || !person.quietStart || !person.quietEnd) return false;
  const start = minutes(person.quietStart);
  const end = minutes(person.quietEnd);
  const now = localClock(date, person.tz).minute;
  return start < end ? now >= start && now < end : now >= start || now < end;
}

/**
 * `date`, or the end of the quiet hours it falls in (to the minute). Works across midnight and
 * daylight-saving changes by stepping to the end in local minutes.
 */
export function afterQuietHours(person, date) {
  if (!date || !inQuietHours(person, date)) return date;
  const end = minutes(person.quietEnd);
  const { minute, second } = localClock(date, person.tz);
  const ahead = (end - minute + 24 * 60) % (24 * 60) || 24 * 60;
  let at = new Date(date.getTime() + ahead * 60_000 - second * 1000);
  // A daylight-saving jump can land an hour off: settle on the first minute outside them.
  for (let i = 0; i < 120 && inQuietHours(person, at); i += 1) at = new Date(at.getTime() + 60_000);
  for (let i = 0; i < 120 && !inQuietHours(person, new Date(at.getTime() - 60_000)) && at > date; i += 1) at = new Date(at.getTime() - 60_000);
  return at;
}

/**
 * When a scheduled note or a surprise reaches the partner (the phone's own pick, phase 5a): `at`,
 * moved past their quiet hours (`clock`: `{ tz, quiet: { start, end } | null }`, from GET
 * /session's partner). A dated letter doesn't come through here: it opens at their midnight.
 */
export function sendAtFor(at, clock) {
  if (!at) return at;
  const quiet = clock?.quiet;
  return afterQuietHours(quiet ? { tz: clock.tz, quietStart: quiet.start, quietEnd: quiet.end } : null, at);
}
