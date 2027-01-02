// The floating button (src/world/first/spot.js): where it rests, where a throw takes it, when it meets the x, how it makes room for the pet.
import test from "node:test";
import assert from "node:assert/strict";
import { FIRST, SIZE, clearOf, fieldOf, hits, landing, placeOf, spotAt, springing } from "../src/world/first/spot.js";

const field = fieldOf({ width: 375, top: 64, bottom: 590 });

test("it rests at a side, between the bars, also with a spot nobody can read", () => {
  for (const spot of [null, undefined, {}, { side: "left", at: 0 }, { side: "right", at: 1 }, { side: "up", at: "x" }, { side: "left", at: 7 }]) {
    const { x, y } = placeOf(spot, field);
    assert.ok(x === field.x0 || x === field.x1);
    assert.ok(y >= 64 && y + SIZE <= 590, JSON.stringify(spot));
  }
  assert.equal(placeOf(null, field).x, field.x1, FIRST.side);
});

test("what's kept is the same place again, on another phone's screen too", () => {
  const at = placeOf({ side: "left", at: 0.25 }, field);
  assert.deepEqual(spotAt(at, field), { side: "left", at: 0.25 });
  const other = fieldOf({ width: 414, top: 100, bottom: 760 });
  assert.equal(spotAt(placeOf(spotAt(at, field), other), other).at, 0.25);
});

test("no room between the bars (a small phone on its side): it still has one place", () => {
  const none = fieldOf({ width: 375, top: 300, bottom: 320 });
  assert.equal(none.y0, none.y1);
  assert.equal(placeOf({ side: "left", at: 0.9 }, none).y, none.y0);
  assert.equal(spotAt({ x: 0, y: 0 }, none).at, 0);
});

test("let go it goes to the nearest side; a throw counts more than the place", () => {
  assert.equal(landing({ x: 60, y: 300 }, field).x, field.x0);
  assert.equal(landing({ x: 250, y: 300 }, field).x, field.x1);
  assert.equal(landing({ x: 60, y: 300, vx: 1.4 }, field).x, field.x1);
  assert.equal(landing({ x: 60, y: 300, vy: 9 }, field).y, field.y1);
  assert.equal(landing({ x: 60, y: 300, vy: -9 }, field).y, field.y0);
});

test("thrown onto the x, also through it, but not past it", () => {
  const x = { x: 187, y: 620 };
  assert.equal(hits({ x: 187, y: 400, vy: 1.3 }, x, 34), true);
  assert.equal(hits({ x: 187, y: 400, vy: 4 }, x, 34), true);
  assert.equal(hits({ x: 187, y: 400, vy: 0.4 }, x, 34), false);
  assert.equal(hits({ x: 320, y: 400, vy: 1.3 }, x, 34), false);
  assert.equal(hits({ x: 190, y: 610 }, x, 34), true, "simply put there");
});

test("it makes room for the pet, as little as it can, and never leaves its field", () => {
  const home = placeOf({ side: "right", at: 0.9 }, field);
  const pet = [home.x + 4, home.y + 30, 375, home.y + 95];
  const to = clearOf(home, [pet], field);
  assert.ok(to.y + SIZE <= pet[1] && home.y - to.y < SIZE);
  assert.deepEqual(clearOf(home, [[10, home.y, 90, home.y + 60]], field), home, "over on the other side nobody is in the way");
  assert.deepEqual(clearOf(home, [[0, 0, 375, 700]], field), home, "no room at all: it stays");
});

test("the spring ends exactly where it should, and soon", () => {
  for (const v of [0, 3, -3]) {
    const way = springing(300, 7, v);
    assert.equal(way[0], 300);
    assert.equal(way.at(-1), 7);
    assert.ok(way.length < 60);
    assert.ok(way.every((at) => at > -140 && at < 460));
  }
});
