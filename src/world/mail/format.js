// Dates in the notes & letters section, always in local time.
import { phoneZone } from "../../../shared/timeZone.js";
import { clockFormat } from "../../../shared/phoneUnits.js";
const TZ = phoneZone();
const dayKey = (date) => isoDay.format(new Date(date));
// The clock as the phone has it (12 or 24 hours; shared/phoneUnits.js), asked each time.
const time = { format: (date) => clockFormat({ timeZone: TZ }).format(date) };
const isoDay = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" });
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: TZ });
const longDay = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: TZ });
const fullDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });
const monthYear = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: TZ });

const lower = (text) => text.replace(/\b(AM|PM)\b/g, (m) => m.toLowerCase()).replace(/\s(am|pm)$/, " $1");

/** "10:55 am", "yesterday", "3 Dec": for list rows. */
export function when(date, now = new Date()) {
  if (!date) return "";
  const key = dayKey(date);
  if (key === dayKey(now)) return lower(time.format(new Date(date)));
  if (key === dayKey(new Date(now.getTime() - 86_400_000))) return "yesterday";
  return dayMonth.format(new Date(date));
}

/** "today, 10:55 am" / "3 December 2026": on the paper itself. */
export function writtenOn(date, now = new Date()) {
  if (!date) return "";
  const key = dayKey(date);
  if (key === dayKey(now)) return `today, ${lower(time.format(new Date(date)))}`;
  if (key === dayKey(new Date(now.getTime() - 86_400_000))) return `yesterday, ${lower(time.format(new Date(date)))}`;
  return fullDate.format(new Date(date));
}

const dayName = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: TZ });
const yearOf = (date) => dayKey(date).slice(0, 4);
/** The hour alone, as the phone writes it: "10:55 am". */
export const clock = (date) => (date ? lower(time.format(new Date(date))) : "");
/** The day something was sent, for a list by days: "today", "yesterday", "12 december", "3 may 2025". */
export function dayTitle(date, now = new Date()) {
  const key = dayKey(date);
  if (key === dayKey(now)) return "today";
  if (key === dayKey(new Date(now.getTime() - 86_400_000))) return "yesterday";
  return (yearOf(date) === yearOf(now) ? dayName : fullDate).format(new Date(date)).toLowerCase();
}
/** Things in the order they are, a group for every day (in this phone's time zone): `[{ key, title, things }]`. */
export function byDay(things, dateOf, now = new Date()) {
  const groups = [];
  for (const thing of things) {
    const date = dateOf(thing);
    const key = date ? dayKey(date) : "always";
    if (groups.at(-1)?.key !== key) groups.push({ key, title: date ? dayTitle(date, now) : "from the very start", things: [] });
    groups.at(-1).things.push(thing);
  }
  return groups;
}

export const longDate = (date) => longDay.format(new Date(date)).toLowerCase();
export const monthOf = (date) => monthYear.format(new Date(date)).toLowerCase();

/** Whole days until a moment, counted in local calendar days. */
export function daysUntil(date, now = new Date()) {
  const a = Date.parse(`${dayKey(now)}T00:00:00Z`);
  const b = Date.parse(`${dayKey(date)}T00:00:00Z`);
  return Math.round((b - a) / 86_400_000);
}

export function opensIn(date, now = new Date()) {
  const days = daysUntil(date, now);
  if (days <= 0) return `opens at ${lower(time.format(new Date(date)))}`;
  if (days === 1) return "opens tomorrow";
  if (days < 7) return `opens in ${days} days`;
  return `opens ${dayMonth.format(new Date(date))}`;
}

/** For notes still on their way (the writer's side): "tonight, 8:00 pm", "tomorrow, 8:00 am", "5 Dec, 9:00 am". */
export function onItsWay(date, now = new Date()) {
  const days = daysUntil(date, now);
  const at = lower(time.format(new Date(date)));
  if (days <= 0) return `today, ${at}`;
  if (days === 1) return `tomorrow, ${at}`;
  return `${dayMonth.format(new Date(date))}, ${at}`;
}

/** "2026-11-27T20:00" in `zone` (this phone's), for a datetime-local field. */
export function localInput(date, zone = phoneZone()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
      .formatToParts(date)
      .map((part) => [part.type, part.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}
/** Back to the moment itself (the field speaks this phone's own time). */
export const fromLocalInput = (value) => new Date(value);
