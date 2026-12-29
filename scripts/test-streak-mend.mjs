// Mending a streak (round 7): the rules (src/world/streak/mends.js) and the bought one (shop.js) against a pretend store.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { register } from "node:module";
import { test } from "node:test";

register("./test-support/asset-hooks.mjs", import.meta.url);
const kept = new Map();
globalThis.localStorage = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => void kept.set(k, String(v)), removeItem: (k) => void kept.delete(k) };
const { FIX, brokenOf, freeLeft, knowsMending, mendBody, mendFor, mendsOf, theirMend, MEND } = await import("../src/world/streak/mends.js");
const { buyMend, finishMend, mendAsked } = await import("../src/world/streak/shop.js");
const { BUY } = await import("../src/lib/purchases.js");

let n = 0;
const fix = (days, { mine = true, paid, at = 1000, state = "open" } = {}) => ({ id: `i${(n += 1)}`, kind: FIX, state, mine, body: { days, ...(paid ? { paid: true } : {}), setAt: at } });

test("only what the core calls broken is broken; an older core says nothing and isn't asked", () => {
  assert.deepEqual(brokenOf({ streakBroken: { days: ["2026-12-27"], before: 128, whole: 130 } }), { days: ["2026-12-27"], before: 128, whole: 130 });
  for (const stats of [undefined, {}, { streakBroken: null }, { streakBroken: { days: [], before: 5 } }, { streakBroken: { days: ["1", "2"], before: 5 } }, { streakBroken: { days: ["2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04"], before: 9 } }]) assert.equal(brokenOf(stats), null);
  assert.ok(knowsMending({ streakBroken: null }) && !knowsMending({ streak: 4 }) && !knowsMending(undefined));
  assert.equal(MEND.broken({ before: 128, days: ["2026-12-27"] }), "128 days, and one was missed");
});

test("two free ones for the two of them together, whoever used them", () => {
  assert.equal(freeLeft([]), 2);
  assert.equal(freeLeft([fix(["2026-10-01"])]), 1);
  assert.equal(freeLeft([fix(["2026-10-01"]), fix(["2026-11-01"], { mine: false })]), 0);
  assert.equal(freeLeft([fix(["2026-10-01"]), fix(["2026-11-01"], { mine: false }), fix(["2026-12-01"])]), 0);
  assert.equal(freeLeft([fix(["2026-10-01"], { paid: true }), fix(["2026-11-01"], { state: "deleted" }), { kind: FIX, state: "open", body: {} }]), 2);
});

test("both mending at the same moment use one, also when their calendars are a day apart", () => {
  const both = [fix(["2026-12-27"], { at: 20 }), fix(["2026-12-27"], { mine: false, at: 10 })];
  assert.equal(freeLeft(both), 1);
  assert.equal(mendFor(both, ["2026-12-27"]).mine, false); // the first of the two is the one
  assert.equal(mendsOf(both).twice.length, 1);
  assert.equal(freeLeft([fix(["2026-12-27"]), fix(["2026-12-28"], { mine: false })]), 1);
  assert.equal(freeLeft([fix(["2026-12-25"]), fix(["2026-12-27"], { mine: false })]), 0);
});

test("one that was paid for while the other one mended the same break is one more free one", () => {
  const used = [fix(["2026-10-01"], { at: 1 }), fix(["2026-11-01"], { at: 2, mine: false })];
  assert.equal(freeLeft([...used, fix(["2026-12-27"], { at: 3, paid: true }), fix(["2026-12-27"], { at: 4, paid: true, mine: false })]), 1);
});

test("“mochi mended our streak” is about the newest one, theirs, of this week", () => {
  const now = 1_800_000_000_000;
  const at = now / 1000 - 3600;
  assert.ok(theirMend([fix(["2027-01-13"], { mine: false, at })], now));
  assert.equal(theirMend([fix(["2027-01-13"], { at })], now), null);
  assert.equal(theirMend([fix(["2026-12-13"], { mine: false, at: at - 8 * 86_400 })], now), null);
  assert.deepEqual(mendBody(["2027-01-13"], { now }), { days: ["2027-01-13"], setAt: 1_800_000_000 });
  assert.deepEqual(mendBody(["2027-01-13"], { now, paid: true }), { days: ["2027-01-13"], paid: true, setAt: 1_800_000_000 });
});

/** A pretend store: `outcome` is what buying says; `hears`: whether the purchase really went through. */
const shop = (outcome = BUY.done, hears = outcome === BUY.done) => {
  const it = { bought: ["old"], asked: 0, mendsBought: async () => [...it.bought], buyMend: async () => ((it.asked += 1), hears && it.bought.push(`t${it.bought.length}`), outcome) };
  return it;
};
const days = ["2026-12-27"];
const product = { identifier: "love.ilov3u.streak.mend", priceString: "$0.99" };

test("it's written once the store said yes, and never when it didn't", async () => {
  for (const outcome of [BUY.done, BUY.cancelled, BUY.blocked, BUY.failed, BUY.pending]) {
    kept.clear();
    const wrote = [];
    assert.equal(await buyMend({ store: shop(outcome), product, days, write: async (d) => wrote.push(d) }), outcome);
    assert.deepEqual(wrote, outcome === BUY.done ? [days] : []);
    assert.equal(mendAsked(), outcome === BUY.failed || outcome === BUY.pending); // (those two may still turn out paid)
  }
});

test("the app closed between paying and saving: the next start finishes it, once", async () => {
  kept.clear();
  const store = shop();
  const wrote = [];
  store.buyMend = () => new Promise(() => void store.bought.push("t1")); // paid, and this app never hears of it
  buyMend({ store, product, days, write: async (d) => wrote.push(d) });
  await new Promise((r) => setTimeout(r, 20));
  assert.deepEqual(wrote, []);
  assert.equal(await finishMend({ store, write: async (d) => wrote.push(d) }), true);
  assert.equal(await finishMend({ store, write: async (d) => wrote.push(d) }), false);
  assert.deepEqual(wrote, [days]);
});

test("paid but not saved yet: it stays waiting, and trying again never pays twice", async () => {
  kept.clear();
  const store = shop();
  assert.equal(await buyMend({ store, product, days, write: async () => Promise.reject(new Error("full")) }), BUY.late);
  const wrote = [];
  assert.equal(await buyMend({ store, product, days, write: async (d) => wrote.push(d) }), BUY.done);
  assert.deepEqual([store.asked, wrote], [1, [days]]);
});

test("a parent's yes a day later mends it; a no is forgotten after a week; offline, nothing is bought", async () => {
  kept.clear();
  const store = shop(BUY.pending);
  const wrote = [];
  const write = async (d) => wrote.push(d);
  await buyMend({ store, product, days, write });
  assert.equal(await finishMend({ store, write }), false);
  store.bought.push("t9");
  assert.equal(await finishMend({ store, write }), true);
  await buyMend({ store: shop(BUY.pending), product, days, write });
  assert.equal(await finishMend({ store: shop(), write, now: Date.now() + 8 * 86_400_000 }), false);
  assert.equal(mendAsked(), false);
  const away = { ...shop(), mendsBought: async () => Promise.reject(new Error("offline")) };
  assert.equal(await buyMend({ store: away, product, days, write }), BUY.offline);
  assert.equal(away.asked, 0);
});

test("a third one is for sale only in the simulator's plus run, its price is the store's, and nothing presses", async () => {
  const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
  assert.match(await read("../shared/limits.js"), /export const MENDS_FOR_SALE = PLUS_TEST;/);
  assert.match(await read("../src/world/streak/MendHost.jsx"), /\{MENDS_FOR_SALE && <Finish \/>\}/);
  const [sheet, words] = [await read("../src/world/streak/MendSheet.jsx"), await read("../src/world/streak/mends.js")];
  assert.match(sheet, /wanted: open && MENDS_FOR_SALE && left === 0/);
  for (const text of [sheet, words]) {
    assert.doesNotMatch(text, /[$€£]\d/);
    assert.doesNotMatch(text.replace(/\/\/.*$/gm, ""), /last chance|hurry|\blose\b|only today|\bplus\b/i);
  }
});
