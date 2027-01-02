// The days of the two of them, and what's worth stopping for (round 2). Pure: no React, no core.
// Day 1 is the first day. Every small one is a dear little thing by the road, every big one a building of its own
// (landmarks.jsx). The days everybody has (valentine's, their birthdays ...) are occasions.js.
// Nothing is ever lost or broken here: the thread only grows (no streaks, no guilt).
import { moodOf, occasionsBetween } from "./occasions.js";

const DAY = 86_400_000;
const noon = (day) => Date.parse(`${day}T12:00:00Z`);
const dayText = (ms) => new Date(ms).toISOString().slice(0, 10);

/** The date (YYYY-MM-DD) that is day `n` of a couple together since `since`. */
export const dateOfDay = (since, n) => dayText(noon(since) + (n - 1) * DAY);
/** Which day `date` is. */
export const dayOfDate = (since, date) => Math.round((noon(date) - noon(since)) / DAY) + 1;

/** `n` years after `since`, on the calendar (29 Feb becomes 28 Feb in other years). */
function yearsOn(since, n) {
  const [y, m, d] = since.split("-").map(Number);
  const last = new Date(Date.UTC(y + n, m, 0)).getUTCDate();
  return `${y + n}-${String(m).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}
function monthsOn(since, n) {
  const [y, m, d] = since.split("-").map(Number);
  const at = y * 12 + (m - 1) + n;
  const last = new Date(Date.UTC(Math.floor(at / 12), (at % 12) + 1, 0)).getUTCDate();
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, "0")}-${String(Math.min(d, last)).padStart(2, "0")}`;
}

// The big ones hang as charms, each its own; a year has the year's.
const YEAR_CHARMS = Object.freeze(["cake", "ring", "tree", "crown", "swans", "mountain", "comet", "teapot", "balloon", "diamond"]);
const HUNDREDS = Object.freeze({ 100: "moon", 200: "umbrella", 300: "record", 400: "lantern", 500: "key", 600: "camera", 700: "shell", 800: "rocket", 900: "guitar", 1000: "boat", 1100: "star", 1200: "house", 1300: "sprout", 1400: "book", 1500: "comet" });
const MORE = Object.freeze(["camera", "umbrella", "record", "shell", "rocket", "guitar", "house", "book", "lantern", "balloon"]);
const YEARS = ["one year", "two years", "three years", "four years", "five years", "six years", "seven years", "eight years", "nine years", "ten years"];
// The small ones are beads: [day, words, bead].
const FIRST_SMALL = [[7, "one week", "pearl"], [14, "two weeks", "stripe"], [21, "three weeks", "dot"], [50, "fifty days", "heart"], [77, "lucky 77", "clover"], [111, "111, make a wish", "star"], [150, "150 days", "stripe"], [222, "222, two by two by two", "pair"], [250, "250 days", "pearl"], [333, "day 333", "star"], [444, "day 444", "clover"], [555, "day 555", "heart"], [666, "666, a bit naughty", "flame"], [777, "777, lucky us", "clover"], [888, "day 888", "pair"], [999, "one before a thousand", "pearl"]];

/** Every milestone from day 1 up to and including `until` days, in order: { day, date, label, short, big, charm or bead }. */
export function milestones(since, until) {
  const found = new Map();
  const add = (day, label, big, look, short = null) => {
    if (day < 1 || day > until) return;
    const there = found.get(day);
    if (there && (there.big || !big)) return;
    found.set(day, { day, date: dateOfDay(since, day), label, big, short: short ?? day.toLocaleString("en-GB"), ...(big ? { charm: look } : { bead: look }) });
  };
  add(1, "day one", true, "heart", "day 1");
  for (const [day, label, bead] of FIRST_SMALL) add(day, label, false, bead);
  add(dayOfDate(since, monthsOn(since, 1)), "one month", false, "pair", "1 month");
  add(dayOfDate(since, monthsOn(since, 2)), "two months", false, "dot", "2 months");
  add(dayOfDate(since, monthsOn(since, 3)), "three months", false, "star", "3 months");
  add(dayOfDate(since, monthsOn(since, 6)), "half a year", true, "sprout", "6 months");
  for (let n = 1; dayOfDate(since, yearsOn(since, n)) <= until; n += 1) {
    add(dayOfDate(since, yearsOn(since, n)), YEARS[n - 1] ?? `${n} years`, true, YEAR_CHARMS[(n - 1) % YEAR_CHARMS.length], n === 1 ? "1 year" : `${n} years`);
    add(dayOfDate(since, monthsOn(since, n * 12 + 6)), n === 1 ? "a year and a half" : `${n} and a half years`, true, "moon", `${n * 12 + 6} months`);
  }
  for (let day = 100; day <= until; day += 100) add(day, day === 100 ? "a hundred days" : `${day.toLocaleString("en-GB")} days`, true, HUNDREDS[day] ?? MORE[(day / 100) % MORE.length]);
  return [...found.values()].sort((a, b) => a.day - b.day);
}

/** "1 year, 1 month and 17 days": how long that is on the calendar, up to `today`. */
export function howLong(since, today) {
  let months = 0;
  while (monthsOn(since, months + 1) <= today) months += 1;
  const days = dayOfDate(monthsOn(since, months), today) - 1;
  const parts = [[Math.floor(months / 12), "year"], [months % 12, "month"], [days, "day"]].filter(([n]) => n).map(([n, word]) => `${n} ${word}${n === 1 ? "" : "s"}`);
  return parts.length ? `${parts.slice(0, -1).join(", ")}${parts.length > 1 ? " and " : ""}${parts.at(-1)}` : "the very first day";
}

const counted = (n) => YEARS[n - 1] ?? `${n} years`;
/**
 * Their own days (a first trip, a first home) among them: `own` is [{ id, title, date, charm, yearly }]. One that comes back
 * every year is there every year up to `until` days ("our first kiss, two years on"); `of`: the kept day itself.
 */
export function withOwn(list, since, own = [], until = null) {
  const mine = [];
  for (const m of own) {
    if (!m?.date) continue;
    const add = (date, label, more = {}) => {
      const day = dayOfDate(since, date);
      if (day >= 1) mine.push({ day, date, label, short: label, big: true, charm: m.charm ?? "star", own: true, id: m.id, of: m, ...more });
    };
    add(m.date, m.title);
    if (!m.yearly || until == null) continue;
    for (let n = 1; dayOfDate(since, yearsOn(m.date, n)) <= until; n += 1) add(yearsOn(m.date, n), `${m.title}, ${counted(n)} on`, { id: `${m.id}+${n}`, again: n });
  }
  return [...list, ...mine].sort((a, b) => a.day - b.day || Number(Boolean(b.own)) - Number(Boolean(a.own)));
}

// ---------- two on one day share one hill ----------
/** How much a day weighs: the heaviest of those on one day stands there, the others are in its name. */
const weightOf = (m) => {
  if (m.day === 1) return 100;
  const mood = moodOf(m);
  if (mood === "hundred" && m.day % 1000 === 0) return 95;
  return { year: 90, hundred: 80, half: 75, own: 70, birthday: 65, valentine: 60, christmas: 58, newyear: 56, halloween: 54, sweetheart: 52 }[mood] ?? 10;
};
const beside = (m) => m.at ?? (moodOf(m) === "small" ? (/month|week/.test(m.label) ? `at ${m.label}` : null) : `and ${m.label}`); // (a small number isn't said)
/** One place for each day, in order. */
export function shared(list) {
  const days = new Map();
  for (const m of list) days.set(m.day, [...(days.get(m.day) ?? []), m]);
  return [...days.values()].map((all) => {
    if (all.length === 1) return all[0];
    const [first, ...rest] = [...all].sort((a, b) => weightOf(b) - weightOf(a));
    const kept = all.find((m) => m.own); // (a day of their own can still be opened and changed)
    const more = rest.map((m) => (m.occasion === "birthday" && first.occasion === "birthday" ? `and ${m.label}` : beside(m))).filter(Boolean).slice(0, 2);
    return { ...first, mood: moodOf(first), label: [first.label, more.join(" ")].filter(Boolean).join(", "), name: first.label, with: rest, ...(kept ? { own: true, id: kept.id, of: kept.of } : {}) };
  });
}

/**
 * Everything on their road from day one up to day `until`, one place for each day. `kept`: the kinds of days they keep;
 * `birthdays`: { mine, theirs }; `them`: the other one's name.
 */
export function ourDays({ since, until, own = [], kept, birthdays, them }) {
  // (Day one is day one, whatever else that day is.)
  const feasts = occasionsBetween(since, dateOfDay(since, until), { kept, birthdays, them }).map((m) => ({ ...m, day: dayOfDate(since, m.date) })).filter((m) => m.day > 1);
  return shared(withOwn([...milestones(since, until), ...feasts].sort((a, b) => a.day - b.day), since, own, until));
}

/** The next small one, the next big one, and today's (a milestone reached today). */
export function nextUp(list, day) {
  const ahead = list.filter((m) => m.day > day);
  return { today: list.filter((m) => m.day === day), small: ahead[0] ?? null, big: ahead.find((m) => m.big) ?? null };
}

const isYear = (m) => moodOf(m) === "year";
const isHundred = (m) => moodOf(m) === "hundred";
/** One of each kind of the days that come back: "birthday mine", "valentine", their own by its id. */
const kindOf = (m) => (m.occasion ? `${m.occasion} ${m.whose ?? ""}` : m.of ? `own ${m.of.id}` : null);
const kindsOf = (m) => [m, ...(m.with ?? [])].map(kindOf).filter(Boolean);
/** Those of `list` that are the first of some kind. */
function firstsOf(list) {
  const seen = new Set();
  return list.filter((m) => {
    const fresh = kindsOf(m).filter((kind) => !seen.has(kind));
    fresh.forEach((kind) => seen.add(kind));
    return fresh.length > 0;
  });
}
/**
 * What lies ahead on the road, the nearest first: the next three, the next hundred and the next year, days of their own,
 * and the next of every kind within the year.
 */
export function aheadOf(list, day, most = 8) {
  const next = list.filter((m) => m.day > day);
  const firsts = firstsOf(next);
  const wanted = [next.find(isYear), next.find(isHundred), ...next.slice(0, 3), next.find((m) => m.big), ...firsts.filter((m) => m.own), ...firsts.filter((m) => m.day - day <= 366)];
  const picks = new Set(wanted.filter(Boolean));
  return [...picks].slice(0, most).sort((a, b) => a.day - b.day);
}
/** How much of the way to `m` is behind them (0 to 1): from the last one of its kind. (Their own days are none of the calendar's.) */
export function builtOf(list, m, day) {
  if (m.day <= day) return 1;
  const calendar = (one) => !one.own && !one.occasion;
  const from = m.occasion || m.again ? Math.max(1, m.day - 366) : (list.filter((one) => one.day <= day && (m.own || (calendar(one) && (!m.big || one.big)))).at(-1)?.day ?? 1);
  return Math.min(1, Math.max(0, (day - from) / (m.day - from)));
}
const SHOWN = 34; // so many places are all shown; a longer road folds up its far stretches
const HUNDREDS_SHOWN = 1100; // up to here every hundred stands there; on a longer road the first and the thousands
/**
 * What lies behind them, the newest first. In a long story the far stretches fold up: the last six, the years, days of
 * their own, the hundreds, and of the days that come back the first one and the last year's stay; what's between them is one
 * `{ fold: its first day, items }` until it's in `opened` (a set of those days).
 */
export function behindOf(list, day, opened = new Set()) {
  const past = list.filter((m) => m.day <= day);
  if (past.length <= SHOWN) return past.reverse();
  const last = new Set(past.slice(-6));
  const firsts = new Set(firstsOf(past));
  const stays = (m) => m.day === 1 || last.has(m) || firsts.has(m) || (m.own && !m.again) || isYear(m) || (isHundred(m) && (day <= HUNDREDS_SHOWN || m.day === 100 || m.day % 1000 === 0)) || (kindsOf(m).length > 0 && day - m.day <= 366);
  const rows = [];
  let run = [];
  const end = () => {
    if (run.length > 1 && !opened.has(run[0].day)) rows.push({ fold: run[0].day, items: run });
    else rows.push(...run);
    run = [];
  };
  for (const m of past) stays(m) ? (end(), rows.push(m)) : run.push(m);
  end();
  return rows.reverse();
}

// ---------- little victories: things they did, not days that passed ----------
const some = (n, one, many) => `${n.toLocaleString("en-GB")} more ${n === 1 ? one : many}`;
const STEPS = [
  { key: "messages", icon: "talk", steps: [100, 1000, 5000, 20000], words: (n) => `${n.toLocaleString("en-GB")} messages`, more: (n) => some(n, "message", "messages") },
  { key: "letters", icon: "letter", steps: [1, 10, 50, 100], words: (n) => (n === 1 ? "the first letter" : `${n} letters`), more: (n) => some(n, "letter", "letters") },
  { key: "notes", icon: "note", steps: [1, 25, 100, 365], words: (n) => (n === 1 ? "the first little note" : `${n} little notes`), more: (n) => some(n, "little note", "little notes") },
  { key: "signals", icon: "hug", steps: [10, 100, 500, 1000], words: (n) => `${n.toLocaleString("en-GB")} hugs, kisses and hearts`, more: (n) => some(n, "hug, kiss or heart", "hugs, kisses and hearts") },
  { key: "games", icon: "play", steps: [1, 10, 50, 100], words: (n) => (n === 1 ? "the first game together" : `${n} games together`), more: (n) => some(n, "game", "games") },
  { key: "streak", icon: "flame", steps: [3, 7, 30, 100, 365], words: (n) => `${n} days in a row`, more: (n) => some(n, "day in a row", "days in a row") },
  // (Round 15. Never change the steps above: what a phone has seen won is kept as how many of them.)
  { key: "answers", icon: "answer", steps: [7, 30, 100, 365], words: (n) => (n === 7 ? "a whole week of answers" : `${n} days you both answered`), more: (n) => some(n, "day you both answer", "days you both answer") },
  { key: "questions", icon: "cards", steps: [10, 50, 200, 500], words: (n) => `${n} questions you both answered`, more: (n) => some(n, "card for both of you", "cards for both of you") },
  { key: "pet", icon: "paw", steps: [30, 100, 365], words: (n, { pet } = {}) => (n === 30 ? `${pet || "your pet"}’s first month` : n === 365 ? `a year with ${pet || "your pet"}` : `${n} days with ${pet || "your pet"}`), more: (n, { pet } = {}) => `${some(n, "day", "days")} with ${pet || "your pet"}` },
];
/**
 * `numbers`: { messages, letters, notes, signals, games, streak, answers, questions, pet; names: { pet } }: the newest reached and the next of each. `had`: how many
 * of each were won already ({ key: level }): what has been won once is never taken away, also when a streak begins anew.
 */
export function victories(numbers = {}, had = {}) {
  return STEPS.map(({ key, icon, steps, words, more }) => {
    const now = Number(numbers[key]) || 0;
    const level = Math.max(steps.filter((n) => now >= n).length, Math.min(steps.length, Number(had?.[key]) || 0));
    const won = steps.slice(0, level);
    const next = steps[level] ?? null;
    const say = (n) => words(n, numbers.names);
    return { key, icon, now, steps, won: won.map(say), level, of: steps.length, at: won.at(-1) ?? 0, next: next ? { at: next, words: say(next), left: next - now, more: more(next - now, numbers.names), share: now / next } : null };
  });
}
/** The one they're nearest to: the most of its way is done. */
export const nearestWin = (wins) => wins.filter((win) => win.next && win.now > 0).sort((a, b) => b.next.share - a.next.share)[0] ?? null;
/** What was won since `had` was kept ({ key: level }, null: this phone has never looked): [key]. */
export const newWins = (wins, had) => (had ? wins.filter((win) => win.level > (had[win.key] ?? 0)).map((win) => win.key) : []);
