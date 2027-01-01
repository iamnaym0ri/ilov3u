// The bar over the whole road (round 13): its colour is always the one of what lies under it, and one can always read it.
import test from "node:test";
import assert from "node:assert/strict";
import { inkFor, reads, tintAt, tintsOf } from "../src/world/me/us/roadBar.js";

const land = [
  { top: 700, high: 200, body: "#fbd0d8", foot: "#f3d9d2" }, { top: 900, high: 240, body: "#e9d0ee", foot: "#f0c79c" }, { top: 1140, high: 150, body: "#ffc080", foot: "#d9d08a" },
  { top: 1290, high: 300, body: "#3a2468", foot: "#241a50" }, { top: 1590, high: 400, body: "#f4efe6", foot: "#f4efe6" },
];
const list = tintsOf({ sky: [[0, "#ffeadf"], [300, "#ffe6dc"], [420, "#8fc7ee"], [640, "#fbd0d8"]], hills: land, shelf: { top: 1990, colour: "rgb(255, 251, 248)" } });
const far = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));

test("it goes down the page in order and says the colour of the hill it lies over", () => {
  assert.ok(list.every(([y], i) => !i || y > list[i - 1][0]));
  for (const { top, high, body } of land) assert.deepEqual(tintAt(list, top + high * 0.5).c, [1, 3, 5].map((i) => parseInt(body.slice(i, i + 2), 16)));
  assert.deepEqual(tintAt(list, 9000).c, [255, 251, 248]);
  assert.deepEqual(tintAt(list, -50).c, [255, 234, 223]);
});

test("no jump: one step of the finger is a small step of the colour, wherever it starts to look", () => {
  let near = 0;
  for (let y = 0; y < 2100; y += 1) {
    const [a, b] = [tintAt(list, y, near), tintAt(list, y + 1, near)];
    near = a.at;
    assert.ok(far(a.c, b.c) <= 9, `${y}: ${a.c} and ${b.c}`);
    assert.deepEqual(a.c, tintAt(list, y, 0).c);
    assert.deepEqual(a.c, tintAt(list, y, list.length - 1).c);
  }
});

test("one can read it everywhere, and the ink doesn't flicker where both would do", () => {
  let [ink, turns] = [null, 0];
  for (let y = 0; y < 2100; y += 3) {
    const { c } = tintAt(list, y);
    const next = inkFor(c, ink);
    if (ink && next !== ink) turns += 1;
    ink = next;
    assert.ok(reads(c, ink) >= 3.5, `${y}: ${c} with ${ink}`); // (between bright day and dark night, for a moment)
  }
  for (const { top, high } of land) assert.ok(reads(tintAt(list, top + high / 2).c, inkFor(tintAt(list, top + high / 2).c)) >= 7);
  assert.equal(turns, 2, "into the night and out of it");
});
