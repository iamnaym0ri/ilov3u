// Birthdays (phase 5d; QC phase 5, F2): a birthday is a field of its person's sealed `profile` item,
// as their name and picture are (ACCOUNTS.md decision 1): "MM-DD", no year. The server holds none
// and greets nobody; the phones work out "today" and "in N days" in their own day, and word it.
// Pure functions: the app (src/lib/birthday.js) and the tests use them as they are.
import { daysBetween } from "./time.js";

const MONTH_DAY = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const pad = (n) => String(n).padStart(2, "0");
const leap = (year) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;

/** A birthday as "MM-DD" (a real day of the year; 02-29 allowed), or null. */
export function cleanBirthday(value) {
  if (typeof value !== "string" || !MONTH_DAY.test(value)) return null;
  const [month, day] = value.split("-").map(Number);
  return day <= DAYS_IN[month - 1] ? value : null;
}

/** "MM-DD" from a month (1-12) and a day, or null. */
export const birthdayOf = (month, day) => cleanBirthday(`${pad(Number(month))}-${pad(Number(day))}`);

/** The next day (today counts) a birthday falls on, from `fromDay` (YYYY-MM-DD). 02-29 is 02-28 in other years. */
export function nextBirthday(birthday, fromDay) {
  const clean = cleanBirthday(birthday);
  if (!clean || !/^\d{4}-\d{2}-\d{2}$/.test(fromDay ?? "")) return null;
  const [month, day] = clean.split("-").map(Number);
  const on = (year) => `${year}-${pad(month)}-${pad(month === 2 && day === 29 && !leap(year) ? 28 : day)}`;
  const year = Number(fromDay.slice(0, 4));
  return on(year) >= fromDay ? on(year) : on(year + 1);
}

/** Where `day` (YYYY-MM-DD, the phone's own) stands against a birthday: { isBirthday, daysUntil } (nulls for none). */
export function birthdayInfo(day, birthday) {
  const next = nextBirthday(birthday, day);
  if (!next) return { isBirthday: false, daysUntil: null };
  const daysUntil = daysBetween(day, next);
  return { isBirthday: daysUntil === 0, daysUntil };
}

/** How soon counts as "coming up" on the Me tab (days). */
export const SOON_DAYS = 30;

/**
 * The Me tab's birthday words, from both profile items' birthdays (`mine`, `theirs`: "MM-DD" or
 * null) on the phone's `day`: { greeting, line }. `greeting` replaces the card's hello on this
 * person's own birthday; `line` is the ribbon's note: theirs or their partner's, today or soon.
 */
export function birthdayWords(day, { mine = null, theirs = null } = {}) {
  const own = birthdayInfo(day, mine);
  const partner = birthdayInfo(day, theirs);
  const soon = (info) => info.daysUntil !== null && info.daysUntil > 0 && info.daysUntil <= SOON_DAYS;
  let line = null;
  if (own.isBirthday) line = "it’s your birthday today ♡";
  else if (partner.isBirthday) line = "it’s their birthday today ♡";
  else if (soon(own)) line = own.daysUntil === 1 ? "your birthday is tomorrow ♡" : `${own.daysUntil} days till your birthday ♡`;
  else if (soon(partner)) line = partner.daysUntil === 1 ? "their birthday is tomorrow ♡" : `${partner.daysUntil} days till their birthday ♡`;
  return { greeting: own.isBirthday ? "happy birthday, lovely ♡" : null, line, mine: own, theirs: partner };
}

/**
 * Both people's birthdays from the core's `profile` items (the latest open one each, by
 * `updatedAt`): { mine, theirs }, "MM-DD" or null. This is where the Me tab's greeting comes from.
 */
export function birthdaysFromItems(items = []) {
  const latest = (mine) =>
    items
      .filter((item) => item?.kind === "profile" && Boolean(item.mine) === mine && item.state === "open")
      .sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))[0] ?? null;
  return { mine: cleanBirthday(latest(true)?.body?.birthday), theirs: cleanBirthday(latest(false)?.body?.birthday) };
}
