import { dateFormat } from "./dateFormat.js";
import { DEFAULT_TZ } from "./timeZone.js";

// Every "today" goes through here (the server's, and since phase 4c the phone's for its partner),
// in someone's own time zone: `users.tz` (the phone's IANA zone), else DEFAULT_TZ. Pass the zone
// of the person whose day it is.

const formatters = new Map();
const known = (tz) => {
  if (typeof tz !== "string" || !tz || tz.length > 64) return false;
  if (formatters.has(tz)) return true;
  try {
    dateFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};
/** A usable zone: `tz` when it's a real IANA name, else DEFAULT_TZ. */
export const zoneOf = (tz) => (known(tz) ? tz : DEFAULT_TZ);
/** The zone of a person (anything with a `tz`, like the session or a users row). */
export const zoneOfPerson = (person) => zoneOf(person?.tz);

function partsFormatter(tz) {
  const zone = zoneOf(tz);
  let formatter = formatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: zone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    });
    formatters.set(zone, formatter);
  }
  return formatter;
}

export function zonedParts(date = new Date(), tz = DEFAULT_TZ) {
  const p = Object.fromEntries(partsFormatter(tz).formatToParts(date).map((x) => [x.type, x.value]));
  return {
    year: Number(p.year),
    month: Number(p.month),
    day: Number(p.day),
    hour: Number(p.hour),
    minute: Number(p.minute),
    second: Number(p.second),
  };
}

/** YYYY-MM-DD for the local day containing `date` in `tz`. */
export function localDay(date = new Date(), tz = DEFAULT_TZ) {
  const { year, month, day } = zonedParts(date, tz);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** The UTC offset (ms) of a zone at an instant. */
function offsetAt(date, tz) {
  const p = zonedParts(date, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** The instant when `tz`'s wall clock reads `day` (YYYY-MM-DD) at hour:minute. DST-safe. */
export function zonedInstant(day, hour = 0, minute = 0, tz = DEFAULT_TZ) {
  const [y, m, d] = day.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, hour, minute);
  const first = guess - offsetAt(new Date(guess), tz);
  return new Date(guess - offsetAt(new Date(first), tz));
}

export function addDays(day, n) {
  const [y, m, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

/** Whole days from `fromDay` to `toDay` (both YYYY-MM-DD). */
export function daysBetween(fromDay, toDay) {
  const a = Date.parse(`${fromDay}T00:00:00Z`);
  const b = Date.parse(`${toDay}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

/** The next occurrence (today counts) of month/day, as YYYY-MM-DD. */
export function nextOccurrence(month, dayOfMonth, fromDay = localDay()) {
  const year = Number(fromDay.slice(0, 4));
  const pad = (n) => String(n).padStart(2, "0");
  const candidate = `${year}-${pad(month)}-${pad(dayOfMonth)}`;
  return candidate >= fromDay ? candidate : `${year + 1}-${pad(month)}-${pad(dayOfMonth)}`;
}
