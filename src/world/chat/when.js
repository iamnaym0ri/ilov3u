// When things were said in the chat: the day above each day's messages, and the
// time beside each message when the chat is slid to the left, in this phone's own time zone
// (phase 5b): each of them reads the chat in their own clock.
//
//   Today · Yesterday · the weekday for the rest of the last week ("Saturday") · then the date,
//   "Nov 26 Saturday" (with the year when it isn't this one: "Nov 26 Saturday, 2025").
import { phoneZone } from "../../../shared/timeZone.js";
import { dateFormat } from "../../../shared/dateFormat.js";
import { clockText } from "../../../shared/phoneUnits.js";

/** The phone's zone, read each time (it changes when the phone travels). */
export const chatZone = () => phoneZone();
const DAY_MS = 86_400_000;

/** The calendar day (YYYY-MM-DD) a moment falls on, in the chat's time zone. */
export function dayKey(iso, timeZone) {
  const date = new Date(iso);
  if (timeZone) return dateFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
  // The phone's own day straight from its clock: the list asks for every message each time it's drawn.
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}
const two = (n) => String(n).padStart(2, "0");

/** The label above a day's messages. */
export function dayLabel(iso, now = Date.now()) {
  const day = dayKey(iso);
  const today = dayKey(new Date(now).toISOString());
  const daysAgo = Math.round((Date.parse(today) - Date.parse(day)) / DAY_MS);
  if (daysAgo <= 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  const date = new Date(iso);
  const weekday = dateFormat("en-US", { weekday: "long", timeZone: chatZone() }).format(date);
  if (daysAgo < 7) return weekday;
  const monthDay = dateFormat("en-US", { month: "short", day: "numeric", timeZone: chatZone() }).format(date);
  const year = day.slice(0, 4) !== today.slice(0, 4) ? `, ${day.slice(0, 4)}` : "";
  return `${monthDay} ${weekday}${year}`;
}

/** "3:42 pm": the time a message was sent. */
// The clock as the phone has it (12 or 24 hours; shared/phoneUnits.js).
export const timeOf = (iso) => clockText(new Date(iso), { timeZone: chatZone() });
