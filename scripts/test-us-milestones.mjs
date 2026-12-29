// The thread of days (round 2): what's on it, on which date, and what comes next.
import test from "node:test";
import assert from "node:assert/strict";
import { aheadOf, behindOf, builtOf, dateOfDay, dayOfDate, howLong, milestones, nearestWin, newWins, nextUp, ourDays, victories, withOwn } from "../src/world/me/us/milestones.js";
import { PLAIN_PAGE, changed, pageOf, titleBody } from "../src/lib/pageLook.js";
import { MOODS, OCCASIONS, USUAL, keptOf, moodOf, occasionsBetween, partyOf, roadFor, wordsFor } from "../src/world/me/us/occasions.js";

test("day 1 is the first day; a day and its date are each other's", () => {
  assert.equal(dateOfDay("2026-01-01", 1), "2026-01-01");
  assert.equal(dateOfDay("2026-01-01", 100), "2026-04-10");
  assert.equal(dayOfDate("2026-01-01", "2026-04-10"), 100);
});

test("since 29 February: the year's day is 28 February, and 29 February again in a leap year", () => {
  const years = milestones("2024-02-29", 1500).filter((m) => /^\d+ years?$/.test(m.short));
  assert.deepEqual(years.map((m) => m.date), ["2025-02-28", "2026-02-28", "2027-02-28", "2028-02-29"]);
  assert.equal(howLong("2024-02-29", "2024-02-29"), "the very first day");
});

test("one thing a day, in order; the next small one and the next big one", () => {
  const list = milestones("2026-01-01", 400);
  assert.equal(new Set(list.map((m) => m.day)).size, list.length);
  assert.ok(list.every((m, i) => !i || m.day > list[i - 1].day));
  const { today, small, big } = nextUp(list, 77);
  assert.deepEqual([today[0].label, small.day, big.day], ["lucky 77", 90 + 1, 100]);
});

test("the road ahead: the next three, the next big one, the next year and days of their own, each as built as it's near", () => {
  const list = withOwn(milestones("2025-11-09", 413 + 1100), "2025-11-09", [{ id: "a", title: "the big concert", date: "2027-01-14", charm: "guitar" }]);
  const ahead = aheadOf(list, 413);
  assert.deepEqual(ahead.map((m) => m.label), ["the big concert", "day 444", "500 days", "two years"]);
  assert.ok(ahead.every((m) => m.day > 413));
  assert.equal(builtOf(list, list.find((m) => m.day === 500), 450).toFixed(2), "0.50");
  assert.equal(builtOf(list, list.find((m) => m.day === 100), 413), 1);
});

test("the road behind: short stories are shown whole, long ones fold up between the years, and unfold", () => {
  const short = withOwn(milestones("2025-11-09", 1500), "2025-11-09", []);
  assert.ok(behindOf(short, 413).every((m) => !m.fold));
  assert.equal(behindOf(short, 413).at(-1).day, 1);
  const own = [{ id: "a", title: "our first trip", date: "2020-05-01" }];
  const long = withOwn(milestones("2017-12-15", 4400), "2017-12-15", own);
  const rows = behindOf(long, 3300);
  const folds = rows.filter((m) => m.fold);
  assert.ok(rows.length < 34 && folds.length > 3, `${rows.length} rows, ${folds.length} folds`);
  assert.ok(rows.some((m) => m.label === "our first trip") && rows.filter((m) => /year/.test(m.short ?? "")).length >= 9);
  const open = behindOf(long, 3300, new Set([folds[0].fold]));
  assert.equal(open.length, rows.length - 1 + folds[0].items.length);
  assert.equal(behindOf(long, 3300, new Set(folds.map((f) => f.fold))).length, long.filter((m) => m.day <= 3300).length, "nothing is lost");
});

test("a day of their own hangs among them, before the calendar's on the same day; one before day 1 doesn't", () => {
  const own = [{ id: "a", title: "our first home", date: "2026-04-10", charm: "house" }, { id: "b", title: "before us", date: "2025-12-31" }];
  const list = withOwn(milestones("2026-01-01", 200), "2026-01-01", own);
  assert.deepEqual(list.filter((m) => m.day === 100).map((m) => m.label), ["our first home", "a hundred days"]);
  assert.ok(!list.some((m) => m.id === "b"));
});

// ---------- the days everybody has (round 6) ----------
const EVERY = OCCASIONS.map((one) => one.key);
const born = { mine: "09-02", theirs: "03-14" };
const words = (list) => list.map((m) => `${m.date} ${m.label}`);

test("valentine's, girlfriend and boyfriend day, the new year and both birthdays, every year; the others when they're wanted", () => {
  assert.deepEqual(words(occasionsBetween("2025-11-09", "2027-02-20", { birthdays: born, them: "mochi" })), [
    "2026-01-01 your first new year", "2026-02-14 your first valentine’s", "2026-03-14 mochi’s birthday", "2026-08-01 girlfriend day",
    "2026-09-02 your birthday", "2026-10-03 boyfriend day", "2027-01-01 hello, 2027", "2027-02-14 your second valentine’s",
  ]);
  assert.deepEqual(words(occasionsBetween("2025-06-01", "2025-12-31", { kept: ["halloween", "christmas", "kissing"] })), ["2025-07-06 kissing day", "2025-10-31 your first halloween", "2025-12-25 your first christmas"]);
  assert.deepEqual(occasionsBetween("2025-01-01", "2026-12-31", { kept: [] }), []);
  // (No birthday known, or no name yet.)
  assert.deepEqual(words(occasionsBetween("2025-03-01", "2025-03-31", { birthdays: { mine: null, theirs: "03-14" } })), ["2025-03-14 their birthday"]);
  assert.deepEqual(occasionsBetween("2025-01-01", "2025-12-31", { kept: ["birthday"], birthdays: { mine: "13-40", theirs: undefined } }), []);
});

test("a birthday on 29 February is on the 28th in other years", () => {
  const days = occasionsBetween("2025-01-05", "2028-12-31", { kept: ["birthday"], birthdays: { theirs: "02-29" }, them: "mochi" });
  assert.deepEqual(days.map((m) => m.date), ["2025-02-28", "2026-02-28", "2027-02-28", "2028-02-29"]);
});

test("what the two of them keep: only what differs from the usual is saved, and nonsense changes nothing", () => {
  assert.deepEqual(USUAL, ["birthday", "valentine", "newyear", "girlfriend", "boyfriend"]);
  const body = roadFor(["birthday", "valentine", "newyear", "boyfriend", "halloween"]);
  assert.deepEqual(body, { on: ["halloween"], off: ["girlfriend"] });
  assert.deepEqual(keptOf(body), ["birthday", "valentine", "newyear", "boyfriend", "halloween"]);
  assert.deepEqual(keptOf(roadFor([])), []);
  assert.deepEqual(keptOf(roadFor(EVERY)), EVERY);
  for (const none of [null, undefined, {}, { on: "valentine", off: 7 }, { on: ["easter"], off: [null] }]) assert.deepEqual(keptOf(none), USUAL);
  // It travels in the page's look, which asks for no notification, and nothing is saved while it's all as usual.
  assert.equal(roadFor(USUAL), null);
  assert.deepEqual(pageOf(titleBody(changed(PLAIN_PAGE, { road: body }))).road, body);
  assert.equal(pageOf(titleBody(changed(PLAIN_PAGE, { road: { on: ["easter"] } }))).road, null);
});

test("switched off, a kind of day is gone from the whole road, behind and ahead", () => {
  const road = (kept) => ourDays({ since: "2024-05-20", until: 1500, kept, birthdays: born });
  assert.ok(road(USUAL).some((m) => m.occasion === "valentine"));
  assert.ok(!road(["birthday"]).some((m) => ["valentine", "newyear", "girlfriend", "boyfriend"].includes(m.occasion)));
  assert.ok(!road(USUAL).some((m) => ["halloween", "christmas", "kissing"].includes(m.occasion)));
});

test("a road that begins on a holiday: day one is day one, and the first of that day is a year on", () => {
  const list = ourDays({ since: "2025-02-14", until: 800, kept: EVERY, birthdays: { mine: "02-14" } });
  assert.deepEqual([list[0].label, moodOf(list[0]), list[0].occasion], ["day one", "year", undefined]);
  const year = list.find((m) => m.date === "2026-02-14");
  assert.equal(moodOf(year), "year");
  assert.match(year.label, /^one year, on (valentine’s day|your birthday)/);
  assert.equal(list.filter((m) => m.date === "2026-02-14").length, 1);
});

test("two on one day share one hill, by the weightier one; a day of their own there can still be opened", () => {
  const own = [{ id: "a", title: "our first trip", date: "2026-02-14", charm: "boat" }, { id: "b", title: "moved in", date: "2026-02-16", charm: "house" }];
  const list = ourDays({ since: "2025-11-09", until: 420, own, birthdays: born });
  assert.equal(new Set(list.map((m) => m.day)).size, list.length, "one place for each day");
  const valentine = list.find((m) => m.date === "2026-02-14");
  assert.deepEqual([valentine.label, valentine.id, valentine.of.title, moodOf(valentine)], ["our first trip, on valentine’s day", "a", "our first trip", "own"]);
  const hundred = list.find((m) => m.day === 100);
  assert.deepEqual([hundred.label, moodOf(hundred), hundred.own, hundred.id], ["a hundred days, and moved in", "hundred", true, "b"]);
});

test("a day that comes back every year, also from 29 February; without it, only once", () => {
  const own = [{ id: "k", title: "our first kiss", date: "2024-02-29", charm: "heart", yearly: true }, { id: "o", title: "the cat", date: "2024-03-05", charm: "house" }];
  const list = withOwn([], "2024-01-10", own, 1200);
  assert.deepEqual(words(list.filter((m) => m.of.id === "k")), ["2024-02-29 our first kiss", "2025-02-28 our first kiss, one year on", "2026-02-28 our first kiss, two years on", "2027-02-28 our first kiss, three years on"]);
  assert.equal(new Set(list.map((m) => m.id)).size, list.length);
  assert.equal(list.filter((m) => m.of.id === "o").length, 1);
});

test("everything together: the road ahead has the next of every kind, never too many, and a long road behind still folds", () => {
  const own = [{ id: "k", title: "our first kiss", date: "2017-12-20", charm: "heart", yearly: true }];
  const list = ourDays({ since: "2017-12-15", until: 4400, own, kept: EVERY, birthdays: born, them: "mochi" });
  const day = 3300;
  const ahead = aheadOf(list, day);
  assert.ok(ahead.length >= 6 && ahead.length <= 8, `${ahead.length} ahead`);
  assert.ok(ahead.every((m, i) => m.day > day && (!i || m.day > ahead[i - 1].day)));
  assert.ok(ahead.some((m) => moodOf(m) === "year"));
  const rows = behindOf(list, day);
  assert.ok(rows.length < 60, `${rows.length} rows`);
  for (const key of EVERY.filter((one) => one !== "birthday")) assert.ok(rows.some((m) => m.occasion === key && m.nth === 1), `the first ${key} stays`);
  const folds = rows.filter((m) => m.fold);
  assert.equal(behindOf(list, day, new Set(folds.map((m) => m.fold))).length, list.filter((m) => m.day <= day).length, "nothing is lost");
  // A couple of a year and more sees every place of it.
  const young = ourDays({ since: "2025-11-09", until: 1500, birthdays: born });
  assert.ok(behindOf(young, 413).every((m) => !m.fold));
});

test("every place has a mood, a party and a line, whatever it is", () => {
  const list = ourDays({ since: "2020-02-29", until: 2600, own: [{ id: "a", title: "moved in", date: "2021-05-01", charm: "key" }], kept: EVERY, birthdays: born, them: "mochi" });
  for (const m of list) {
    assert.ok(MOODS.includes(moodOf(m)), m.label);
    assert.ok([1, 2, 3].includes(partyOf(m)), m.label);
    assert.ok(wordsFor(m, "mochi").length > 8 && !/undefined|null/.test(wordsFor(m)), m.label);
  }
  assert.equal(moodOf(list.find((m) => m.label === "half a year")), "half");
  assert.equal(partyOf(list.find((m) => m.label === "one year")), 3);
  assert.equal(partyOf(list.find((m) => m.label === "one week")), 1);
});

test("little victories: what's won is never taken away, the nearest one invites, the new ones are known once", () => {
  const wins = victories({ messages: 940, letters: 1, streak: 2 }, { streak: 2 });
  const of = (key) => wins.find((win) => win.key === key);
  assert.deepEqual([of("streak").level, of("streak").won.at(-1), of("streak").next.at], [2, "7 days in a row", 30]);
  assert.deepEqual([nearestWin(wins).key, nearestWin(wins).next.more], ["messages", "60 more messages"]);
  assert.deepEqual(newWins(wins, { messages: 1, streak: 2 }), ["letters"]);
  assert.deepEqual(newWins(wins, null), []);
  assert.equal(nearestWin(victories({})), null);
});
