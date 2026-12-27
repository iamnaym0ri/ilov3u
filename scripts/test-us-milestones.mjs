// The thread of days (round 2): what's on it, on which date, and what comes next.
import test from "node:test";
import assert from "node:assert/strict";
import { aheadOf, behindOf, builtOf, dateOfDay, dayOfDate, howLong, milestones, nextUp, withOwn } from "../src/world/me/us/milestones.js";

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
