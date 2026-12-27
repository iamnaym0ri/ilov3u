// The days of the two of them, and what's worth stopping for (round 2). Pure: no React, no core.
// Day 1 is the first day. Every small victory is a bead on their thread, every big one a charm.
// Nothing is ever lost or broken here: the thread only grows (no streaks, no guilt).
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
    add(dayOfDate(since, monthsOn(since, n * 12 + 6)), n === 1 ? "a year and a half" : `${n} and a half years`, false, "pair");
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

/** Their own days (a first trip, a first home) among them: `own` is [{ id, title, date, charm }]. */
export function withOwn(list, since, own = []) {
  const mine = own.filter((m) => m?.date && dayOfDate(since, m.date) >= 1).map((m) => ({ day: dayOfDate(since, m.date), date: m.date, label: m.title, short: m.title, big: true, charm: m.charm ?? "star", own: true, id: m.id }));
  return [...list, ...mine].sort((a, b) => a.day - b.day || Number(Boolean(b.own)) - Number(Boolean(a.own)));
}

/** The next small one, the next big one, and today's (a milestone reached today). */
export function nextUp(list, day) {
  const ahead = list.filter((m) => m.day > day);
  return { today: list.filter((m) => m.day === day), small: ahead[0] ?? null, big: ahead.find((m) => m.big) ?? null };
}

/** What lies ahead on the road, the nearest first: the next three, the next big one, the next year, and days of their own. */
export function aheadOf(list, day, most = 7) {
  const next = list.filter((m) => m.day > day);
  const picks = new Set([...next.slice(0, 3), next.find((m) => m.big), next.find((m) => m.big && /year/.test(m.short) && !m.own), ...next.filter((m) => m.own)]);
  picks.delete(undefined);
  return [...picks].sort((a, b) => a.day - b.day).slice(0, most);
}
/** How much of the way to `m` is behind them (0 to 1): from the last one of its kind. (Their own days are none of the calendar's.) */
export function builtOf(list, m, day) {
  const from = list.filter((one) => one.day <= day && (m.own || (!one.own && (!m.big || one.big)))).at(-1)?.day ?? 1;
  return m.day <= day ? 1 : Math.min(1, Math.max(0, (day - from) / (m.day - from)));
}
const SHOWN = 26; // so many places are all shown; a longer road folds up its far stretches
/**
 * What lies behind them, the newest first. In a long story the far stretches fold up: the last six, the years, days of
 * their own, a hundred and every thousand stay, what's between them is one `{ fold: its first day, items }` until it's in
 * `opened` (a set of those days).
 */
export function behindOf(list, day, opened = new Set()) {
  const past = list.filter((m) => m.day <= day);
  if (past.length <= SHOWN) return past.reverse();
  const last = new Set(past.slice(-6));
  const stays = (m) => m.day === 1 || m.own || last.has(m) || (m.big && (/year/.test(m.short) || m.day === 100 || m.day % 1000 === 0));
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
const STEPS = [
  { key: "messages", icon: "talk", steps: [100, 1000, 5000, 20000], words: (n) => `${n.toLocaleString("en-GB")} messages` },
  { key: "letters", icon: "letter", steps: [1, 10, 50, 100], words: (n) => (n === 1 ? "the first letter" : `${n} letters`) },
  { key: "notes", icon: "note", steps: [1, 25, 100, 365], words: (n) => (n === 1 ? "the first little note" : `${n} little notes`) },
  { key: "signals", icon: "hug", steps: [10, 100, 500, 1000], words: (n) => `${n.toLocaleString("en-GB")} hugs, kisses and hearts` },
  { key: "games", icon: "play", steps: [1, 10, 50, 100], words: (n) => (n === 1 ? "the first game together" : `${n} games together`) },
  { key: "streak", icon: "flame", steps: [3, 7, 30, 100, 365], words: (n) => `${n} days in a row` },
];
/** `numbers`: { messages, letters, notes, signals, games, streak }: the newest reached and the next of each. */
export function victories(numbers = {}) {
  return STEPS.map(({ key, icon, steps, words }) => {
    const now = Number(numbers[key]) || 0;
    const won = steps.filter((n) => now >= n);
    const next = steps.find((n) => now < n) ?? null;
    return { key, icon, now, won: won.map(words), level: won.length, of: steps.length, next: next ? { at: next, words: words(next), left: next - now, share: now / next } : null };
  });
}
