// lib/moments.js: what a page shows of the clock is read again when that moment comes, not every minute (round 12).
import assert from "node:assert/strict";
import test from "node:test";
import { midnight, nextOf, opening, soonest, watchMoments } from "../src/lib/moments.js";

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
const queryOf = (next, data = [], more = {}) => ({ meta: { next }, state: { data, dataUpdatedAt: 1000, isInvalidated: false, ...more } });
const clientOf = (...queries) => ({ getQueryCache: () => ({ getAll: () => queries }) });

test("the next moment: the soonest that's still to come, or none", () => {
  assert.equal(soonest([5, 30, 20], 10), 20);
  assert.equal(soonest([5], 10), Infinity);
  assert.equal(opening([{ state: "held", visibleAt: 9 }, { state: "held", visibleAt: 7 }, { state: "open", visibleAt: 5 }], 6000), 7000, "seconds in the core, ms here; an open letter waits for nothing");
  assert.equal(opening(undefined, 0), Infinity);
  const night = new Date(midnight(null, new Date(2026, 11, 31, 22, 15).getTime()));
  assert.deepEqual([night.getFullYear(), night.getMonth(), night.getDate(), night.getHours()], [2027, 0, 1, 0]);
});

test("a query without a clock, without data or already asked again never comes due", () => {
  assert.equal(nextOf({ meta: {}, state: { data: 1 } }), Infinity);
  assert.equal(nextOf(queryOf(() => 1, undefined, { data: undefined })), Infinity);
  assert.equal(nextOf(queryOf(() => 1, [], { isInvalidated: true })), Infinity);
});

test("only what came due is said, at its moment", async () => {
  const at = Date.now();
  const soon = queryOf(() => at - 420);
  const late = queryOf(() => at + 3_600_000);
  const due = [];
  const clock = watchMoments(clientOf(soon, late, { state: {} }), (queries) => {
    due.push(...queries);
    for (const query of queries) query.state.isInvalidated = true;
  }, { doc: null });
  assert.deepEqual(due, [], "not before");
  await wait(160);
  clock.stop();
  assert.deepEqual(due, [soon]);
});

test("asleep, it waits; back on the screen it looks at once", () => {
  const doc = Object.assign(new EventTarget(), { visibilityState: "hidden" });
  const past = queryOf(() => 1);
  let said = 0;
  const clock = watchMoments(clientOf(past), () => (said += 1), { doc });
  assert.equal(said, 0);
  doc.visibilityState = "visible";
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(said, 1);
  clock.stop();
  doc.dispatchEvent(new Event("visibilitychange"));
  assert.equal(said, 1);
});
