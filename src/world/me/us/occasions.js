// What a place on the road is, for the land around it and for what stands there (round 6), and the days everybody has:
// valentine's day, their birthdays, the new year ... Pure: no React, no core.
import { cleanBirthday } from "../../../../shared/birthday.js";

// A place's `mood` is one of these keys; ThreadSheet.jsx and roadLand.jsx colour and fill the land by it, landmarks.jsx
// draws what stands on it. A key somebody doesn't know is "plain": the season alone.
export const MOODS = Object.freeze(["plain", "small", "hundred", "half", "year", "valentine", "sweetheart", "birthday", "newyear", "halloween", "christmas", "own", "victory"]);
const known = new Set(MOODS);
/** The mood of a milestone (milestones.js), when it doesn't bring one of its own. */
export function moodOf(m) {
  if (known.has(m?.mood)) return m.mood;
  if (!m || m.fold) return "plain";
  if (m.own) return "own";
  if (!m.big) return "small";
  if (m.day === 1) return "year";
  if (/year/.test(m.short ?? "")) return "year";
  return /month/.test(m.short ?? "") ? "half" : "hundred";
}

// ---------- the days everybody has ----------
const NTH = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth"];
const nth = (n) => NTH[n] ?? `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
/**
 * Every kind of day: `on`, its date; `usual`: on their road unless they say no; `says(n, year)`: what it's called the n-th
 * time; `at`: how it's said beside something else on the same day. Nothing here knows who is whose boyfriend or girlfriend.
 */
export const OCCASIONS = Object.freeze([
  { key: "birthday", name: "your birthdays", when: "both of them", mood: "birthday", charm: "cake", usual: true },
  { key: "valentine", name: "valentine’s day", when: "14 february", on: "02-14", mood: "valentine", charm: "heart", usual: true, says: (n) => (n <= 10 ? `your ${nth(n)} valentine’s` : "valentine’s day"), at: "on valentine’s day" },
  { key: "newyear", name: "new year", when: "1 january", on: "01-01", mood: "newyear", charm: "star", usual: true, says: (n, year) => (n === 1 ? "your first new year" : `hello, ${year}`), at: "on new year’s day" },
  { key: "girlfriend", name: "girlfriend day", when: "1 august", on: "08-01", mood: "sweetheart", charm: "crown", usual: true, says: () => "girlfriend day", at: "on girlfriend day" },
  { key: "boyfriend", name: "boyfriend day", when: "3 october", on: "10-03", mood: "sweetheart", charm: "balloon", usual: true, says: () => "boyfriend day", at: "on boyfriend day" },
  { key: "kissing", name: "kissing day", when: "6 july", on: "07-06", mood: "sweetheart", charm: "heart", usual: false, says: () => "kissing day", at: "on kissing day" },
  { key: "halloween", name: "halloween", when: "31 october", on: "10-31", mood: "halloween", charm: "moon", usual: false, says: (n) => (n <= 10 ? `your ${nth(n)} halloween` : "halloween"), at: "on halloween" },
  { key: "christmas", name: "christmas", when: "25 december", on: "12-25", mood: "christmas", charm: "tree", usual: false, says: (n) => (n <= 10 ? `your ${nth(n)} christmas` : "christmas"), at: "on christmas day" },
]);

/**
 * Which of them the two keep, for both of them: `road` { on: [...], off: [...] } in the page's look (lib/pageLook.js; an item
 * of its own would send the other one a notification for every switch). It holds only what differs from the usual, so a kind
 * of day that comes later has its own usual too. A phone that doesn't know it shows none of these days.
 */
export function roadOf(value) {
  const list = (some, usual) => (Array.isArray(some) ? OCCASIONS.filter((one) => one.usual === usual && some.includes(one.key)).map((one) => one.key) : []);
  const [on, off] = [list(value?.on, false), list(value?.off, true)];
  return on.length || off.length ? { on, off } : null;
}
export function keptOf(value) {
  const road = roadOf(value);
  return OCCASIONS.filter((one) => (one.usual ? !road?.off.includes(one.key) : road?.on.includes(one.key))).map((one) => one.key);
}
export const USUAL = Object.freeze(keptOf(null));
/** What differs from the usual when they keep exactly these; null when nothing does. */
export const roadFor = (kept) => roadOf({ on: kept, off: OCCASIONS.filter((one) => !kept.includes(one.key)).map((one) => one.key) });

const leap = (year) => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
/** That day of the year in `year` (29 February is the 28th in other years). */
export const inYear = (monthDay, year) => `${year}-${monthDay === "02-29" && !leap(year) ? "02-28" : monthDay}`;

/**
 * Every one of those days from `from` to `to` (both included, YYYY-MM-DD), in order: { date, label, at, short, big, charm,
 * mood, occasion, nth, whose? }. `kept`: the kinds they keep; `birthdays`: { mine, theirs } ("MM-DD" or null);
 * `them`: the other one's name.
 */
export function occasionsBetween(from, to, { kept = USUAL, birthdays = {}, them = null } = {}) {
  const has = new Set(kept);
  const found = [];
  const add = (one, monthDay, more, says) => {
    let n = 0;
    for (let year = Number(from.slice(0, 4)); year <= Number(to.slice(0, 4)); year += 1) {
      const date = inYear(monthDay, year);
      if (date < from) continue;
      n += 1;
      if (date > to) break;
      found.push({ date, label: says(n, year), short: one.name, big: true, charm: one.charm, mood: one.mood, occasion: one.key, nth: n, ...more });
    }
  };
  for (const one of OCCASIONS) {
    if (!has.has(one.key)) continue;
    if (one.key !== "birthday") {
      add(one, one.on, { at: one.at }, one.says);
      continue;
    }
    const [mine, theirs] = [cleanBirthday(birthdays.mine), cleanBirthday(birthdays.theirs)];
    const name = them?.trim() ? `${them.trim()}’s birthday` : "their birthday";
    if (theirs) add(one, theirs, { whose: "theirs", at: `on ${name}` }, () => name);
    if (mine) add(one, mine, { whose: "mine", at: "on your birthday" }, () => "your birthday");
  }
  return found.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

/** One warm line for the day itself (the days card, the top of the road). `them`: the other one's name. */
export function wordsFor(m, them = null) {
  const who = them?.trim() || "them";
  const mood = moodOf(m);
  if (m.occasion === "birthday") return m.whose === "mine" ? "today the whole road is yours." : `make a real fuss of ${who} today.`;
  if (m.occasion === "valentine") return "be a little silly about each other today.";
  if (mood === "sweetheart") return m.occasion === "kissing" ? "you know what to do." : "a very good excuse for one more kiss.";
  if (mood === "newyear") return "a whole new stretch of road, and you two on it.";
  if (mood === "halloween") return "boo. stay close, it’s dark out there.";
  if (mood === "christmas") return "the best present walks right beside you.";
  if (mood === "own") return "you marked this one yourselves.";
  if (mood === "half") return "half of them flew by. so did the other half.";
  if (mood === "year") return m.day === 1 ? "it all begins here." : m.short === "1 year" ? "once around the sun, together." : `${m.short.split(" ")[0]} times around the sun, together.`;
  if (mood === "hundred") return m.day >= 1000 ? "a thousand good mornings. look at you two." : m.day === 100 ? "a hundred good mornings. here’s to more." : "look how far you two have come.";
  return "a small one. they all count.";
}
/** How big a party it is: 1 a sparkle, 2 a real little party, 3 fireworks. */
export function partyOf(m) {
  if (!m) return 0;
  const mood = moodOf(m);
  if (mood === "year" || m.day % 1000 === 0 || mood === "newyear") return 3;
  return mood === "small" ? 1 : 2;
}
