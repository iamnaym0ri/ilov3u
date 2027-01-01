// Everything moves, all the time (src/shared/turns.js): only a page that can't keep up, again and again, lets its dear ornaments
// take turns, and they stop where they rest anyway.
import assert from "node:assert/strict";
import { atOnce, movesOf, tooMuch, untilRest } from "../src/shared/turns.js";
const many = (n, value) => Array.from({ length: n }, () => value);

// A phone that keeps up, at 60 and at 120 pictures a second: never.
assert.equal(tooMuch(many(90, 16.7), many(90, 6)), false);
assert.equal(tooMuch(many(180, 8.3), many(180, 7)), false);
// Thirty a second because iOS saves the battery, with time to spare: nothing is wrong.
assert.equal(tooMuch(many(45, 33.3), many(45, 5)), false);
// One long stall, or a few late ones: no reason.
assert.equal(tooMuch([...many(80, 16.7), 400, 60, 60], many(83, 12)), false);
// Late most of the time, and the page itself is why.
assert.equal(tooMuch(many(45, 34), many(45, 22)), true);
assert.equal(tooMuch([], []), false);
// All of them, then half, then two; never none.
assert.deepEqual([0, 1, 2].map((level) => atOnce(level, 9)), [9, 5, 2]);
assert.equal(atOnce(1, 1), 1);

const blink = [{ computedOffset: 0, scale: "1" }, { computedOffset: 0.9, scale: "1" }, { computedOffset: 0.93, scale: "1 .1" }, { computedOffset: 0.96, scale: "1" }, { computedOffset: 1, scale: "1" }];
assert.deepEqual(movesOf(blink), [[0.9, 0.96]]); // shut and open again is one movement: it never rests with its eyes closed
assert.deepEqual(movesOf([{ computedOffset: 0, x: 0 }, { computedOffset: 1, x: 9 }]), [[0, 1]]);
assert.deepEqual(movesOf([{ computedOffset: 0, x: 0 }, { computedOffset: 1, x: 0 }]), [[0, 1]]); // (nothing to see: never cut)
assert.deepEqual(movesOf([{ computedOffset: 0, x: 0 }, { computedOffset: 0.2, x: 1 }, { computedOffset: 0.6, x: 1 }, { computedOffset: 1, x: 0 }]), [[0, 0.2], [0.6, 1]]);
assert.equal(untilRest([[0.9, 0.96]], 0.5, 1000), 0);
assert.ok(Math.abs(untilRest([[0.9, 0.96]], 0.92, 1000) - 40) < 1e-6);
assert.equal(untilRest([[0, 1]], 0, 1000), 0); // at its very start it may stand
console.log("turns: ok");
