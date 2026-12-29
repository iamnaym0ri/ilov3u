// Where it stays: never on a word, in the order it likes, and it doesn't fidget. node --test scripts/test-pet-places.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { BREEDS, breedOf } from "../src/world/pet/body/breeds.js";
import { REACH } from "../src/world/pet/body/reach.js";
import { Life } from "../src/world/pet/live/life.js";
import { boxesAt, covers, fitsAt, shapeOf, spotFor } from "../src/world/pet/live/places.js";

const FRAME = 1 / 60;
const U = 0.72;
const how = (body = "well", mood = "fine") => ({ body, mood, hours: { food: 20, water: 10, company: 3, play: 3 }, needs: {}, settled: false });
const room = (busy = [], ledges = []) => ({ width: 390, height: 844, top: 50, base: 754, floor: 754, ledge: null, busy, ledges, shut: false });
/** A whole row of words over the ground. */
const FULL = [[0, 690, 390, 720]];
const EDGE = { el: { name: "a card" }, y: 560, x0: 42, x1: 348 };
function begin(breed, page, state = how()) {
  const life = new Life(breedOf(breed), { hour: () => 14, x: 200 });
  life.room = page;
  life.y = page.floor;
  life.setHow(state);
  return life;
}
const live = (life, seconds, each) => {
  for (let i = 0; i < seconds * 60; i++) life.tick(FRAME), each?.(i);
};
const TAKES = { sit: "neat", lie: "lie", chin: "lie", loaf: "small", curl: "small", side: "big", back: "big" };
/** It rests: nothing moves it from one place to another. */
const resting = (life) => !life.goal && !life.air && !life.target && !life.rig.walking && !life.rig.way.length && TAKES[life.rig.end];

test("every breed is measured", () => assert.deepEqual(Object.keys(REACH).sort(), Object.keys(BREEDS).sort()));

test("a shape turns with it, and its bowl has to be in the picture", () => {
  const shape = shapeOf(breedOf("corgi"), "weak");
  const [right, left] = [boxesAt(shape, 100, 700, 1, 1), boxesAt(shape, 100, 700, -1, 1)];
  assert.equal(right[0][2] - 100, 100 - left[0][0]);
  assert.ok(fitsAt(shape, { x: 200, y: 700, dir: 1, u: U, busy: [], wide: 390 }));
  assert.ok(!fitsAt(shape, { x: 360, y: 700, dir: 1, u: U, busy: [], wide: 390 }));
  assert.ok(fitsAt(shape, { x: 360, y: 700, dir: -1, u: U, busy: [], wide: 390 }));
});

test("the nearest free place, with a little air, looking the way it fits", () => {
  const shapes = [shapeOf(breedOf("tabby"), "neat")];
  const words = [[150, 700, 260, 730]];
  const at = spotFor(shapes, { y: 754, x0: 30, x1: 360, busy: words, near: 200, u: U });
  assert.ok(at && !covers(boxesAt(shapes[0], at.x, 754, at.dir, U), words, 3));
  assert.equal(spotFor(shapes, { y: 754, x0: 30, x1: 360, busy: FULL, near: 200, u: U }), null);
  // (Words higher than its ears are in nobody's way.)
  assert.equal(spotFor(shapes, { y: 754, x0: 30, x1: 360, busy: [[0, 600, 390, 640]], near: 200, u: U }).x, 200);
});

test("the ground first, then an edge, then the side", () => {
  assert.equal(begin("corgi", room([], [EDGE])).find().on.el, null);
  assert.equal(begin("corgi", room(FULL, [EDGE])).find().on.el, EDGE.el);
  assert.equal(begin("corgi", room(FULL, [])).find(), null);
  // Weak it doesn't jump any more.
  assert.equal(begin("corgi", room(FULL, [EDGE]), how("weak")).find(), null);
});

test("it jumps up onto the card, and stays there", () => {
  const life = begin("tabby", room(FULL, [EDGE]));
  live(life, 12);
  assert.equal(life.room.el, EDGE.el);
  assert.equal(life.y, 560);
  assert.ok(life.x >= 42 && life.x <= 348);
});

test("nowhere at all: only its face looks in", () => {
  for (const state of [how(), how("hungry"), how("weak"), how("curled"), how("well", "huddled"), how("well", "hiding")]) {
    const life = begin("golden", room(FULL), state);
    live(life, 25);
    assert.ok(life.aside, `${state.body} ${state.mood}`);
    assert.ok(life.x < 4 || life.x > 386, `${state.body} ${state.mood}: ${life.x}`);
  }
});

for (const breed of ["dachshund", "corgi", "golden", "longhair", "british"])
  test(`${breed}: a quarter of an hour among words, never resting on one`, () => {
    const words = [[20, 700, 96, 726], [240, 716, 300, 744], [0, 640, 390, 662]];
    for (const state of [how(), how("peckish"), how("hungry"), how("weak"), how("curled"), how("well", "huddled"), how("well", "hiding"), how("well", "seeks"), how("well", "bored")]) {
      const life = begin(breed, room(words, [EDGE]), state);
      live(life, 100, (i) => {
        if (i < 60 * 15 || !resting(life) || life.aside || life.rig.move) return;
        const kind = life.takes ?? TAKES[life.rig.end];
        assert.ok(life.fits(kind), `${state.body} ${state.mood}: ${kind} at ${life.x.toFixed()} looking ${life.dir}, ${(i / 60).toFixed(1)} s`);
      });
    }
  });

test("a number that's a little wider every other second doesn't move it", () => {
  const life = begin("shiba", room([[150, 700, 260, 730]]));
  live(life, 12);
  life.sit();
  live(life, 6);
  const { x } = life;
  for (let i = 0; i < 20; i++) {
    life.room = room([[150 - (i % 2) * 3, 700, 260 + (i % 2) * 3, 730]]);
    assert.ok(!life.misplaced);
    live(life, 1);
  }
  assert.equal(life.x, x);
});

test("words come to lie under it: it gets up, walks, and sits again where it was told to stay", () => {
  const life = begin("corgi", room());
  life.sit();
  live(life, 4);
  life.room = room([[life.x - 40, 700, life.x + 40, 730]]);
  assert.ok(life.misplaced);
  life.next();
  let most = 0;
  let last = life.x;
  live(life, 8, () => ((most = Math.max(most, Math.abs(life.x - last))), (last = life.x)));
  assert.ok(!life.misplaced && life.stays && life.rig.end === "sit");
  assert.ok(most * 60 < 90, `unhurried: ${(most * 60).toFixed()} px a second`);
});

test("a card that's still sliding in when it sets off: it lands where the card is, never beside it", () => {
  const life = begin("tabby", room(FULL, [{ ...EDGE, y: 582 }]));
  live(life, 1);
  assert.ok(life.target);
  life.room = room(FULL, [EDGE]);
  live(life, 12);
  assert.equal(life.room.el, EDGE.el);
  assert.equal(life.y, 560);
  // And one that has gone in the meantime: it looks in from the side instead of sitting down on the words.
  const other = begin("tabby", room(FULL, [EDGE]));
  live(other, 1);
  other.room = room(FULL);
  live(other, 14);
  assert.ok(other.aside);
});

test("Reduce Motion: it's simply there, on the card or looking in, without a step", () => {
  for (const [ledges, aside] of [[[EDGE], false], [[], true]]) {
    const life = new Life(breedOf("poodle"), { hour: () => 14, x: 200, calmly: true });
    life.room = room(FULL, ledges);
    life.y = 754;
    life.setHow(how());
    live(life, 3, () => assert.ok(!life.goal && !life.air));
    assert.equal(life.aside, aside);
    assert.equal(life.y, aside ? 754 : 560);
  }
});
