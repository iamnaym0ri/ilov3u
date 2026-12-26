// The thread of days (round 2): what's on it, on which date, and what comes next.
import test from "node:test";
import assert from "node:assert/strict";
import { dateOfDay, dayOfDate, howLong, milestones, nextUp, withOwn } from "../src/world/me/us/milestones.js";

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

test("a day of their own hangs among them, before the calendar's on the same day; one before day 1 doesn't", () => {
  const own = [{ id: "a", title: "our first home", date: "2026-04-10", charm: "house" }, { id: "b", title: "before us", date: "2025-12-31" }];
  const list = withOwn(milestones("2026-01-01", 200), "2026-01-01", own);
  assert.deepEqual(list.filter((m) => m.day === 100).map((m) => m.label), ["our first home", "a hundred days"]);
  assert.ok(!list.some((m) => m.id === "b"));
});
