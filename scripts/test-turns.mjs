// Ornaments take turns: the arithmetic of it (src/shared/turns.js).
import assert from "node:assert/strict";
import { movesOf, toNext, untilRest } from "../src/shared/turns.js";
const blink = [{ computedOffset: 0, scale: "1" }, { computedOffset: 0.9, scale: "1" }, { computedOffset: 0.93, scale: "1 .1" }, { computedOffset: 0.96, scale: "1" }, { computedOffset: 1, scale: "1" }];
assert.deepEqual(movesOf(blink), [[0.9, 0.96]]); // shut and open again is one movement: it never rests with its eyes closed
assert.deepEqual(movesOf([{ computedOffset: 0, x: 0 }, { computedOffset: 1, x: 9 }]), [[0, 1]]);
assert.deepEqual(movesOf([{ computedOffset: 0, x: 0 }, { computedOffset: 1, x: 0 }]), [[0, 1]]); // (nothing to see: never cut)
assert.deepEqual(movesOf([{ computedOffset: 0, x: 0 }, { computedOffset: 0.2, x: 1 }, { computedOffset: 0.6, x: 1 }, { computedOffset: 1, x: 0 }]), [[0, 0.2], [0.6, 1]]);
assert.equal(untilRest([[0.9, 0.96]], 0.5, 1000), 0);
assert.ok(Math.abs(untilRest([[0.9, 0.96]], 0.92, 1000) - 40) < 1e-6);
assert.equal(untilRest([[0, 1]], 0, 1000), 0); // at its very start it may stand
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} is not ${b}`);
near(toNext([{ parts: [[0.9, 0.96]], at: 0.5 }], 10_000), 3940);
assert.equal(toNext([{ parts: [[0.9, 0.96]], at: 0.93 }], 10_000), 0);
near(toNext([{ parts: [[0.1, 0.2]], at: 0.5 }, { parts: [[0.7, 0.8]], at: 0.5 }], 10_000), 1940);
console.log("turns: ok");
