// A week without anybody, day by day (src/world/pet/live/worn.js). node --test scripts/test-pet-worn.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { BODY_STATES, DAY, LEAVES_AFTER } from "../src/lib/pet.js";
import { breedOf } from "../src/world/pet/body/breeds.js";
import { Life } from "../src/world/pet/live/life.js";
import { longAlone, packsNow, wornBy } from "../src/world/pet/live/worn.js";

const at = (hours) => ({ body: BODY_STATES.findLast(([, from]) => hours >= from)[0], mood: "fine", hours: { food: hours, water: hours * 0.9, company: 3, play: 3 }, needs: {}, where: { last: Date.now() / 1000 - hours * 3600 } });

test("every day a little more of it, never a step back, and never all at once", () => {
  let last = wornBy(0);
  assert.deepEqual(last, { grey: 0, rough: 0, sad: 0, low: 0, rest: 0 });
  for (let h = 1; h <= 170; h++) {
    const now = wornBy(h);
    for (const key of Object.keys(now)) {
      assert.ok(now[key] >= last[key] && now[key] <= 1, `${key} at ${h}`);
      assert.ok(now[key] - last[key] < 0.04, `${key} jumps at ${h}`);
    }
    last = now;
  }
});
test("well looked after nothing shows, and its coat never goes grey", () => {
  assert.ok(wornBy(15).sad < 0.07 && wornBy(15).rough === 0);
  assert.ok(wornBy(200).grey < 0.6);
});
test("as long as its state says, whatever else is known", () => {
  assert.equal(longAlone(at(50)), 50);
  assert.equal(longAlone({ body: "hungry", hours: { food: 2, water: 2 } }), 40);
  assert.equal(longAlone({ body: "peckish", hours: { food: 300, water: 2 } }), 40);
  assert.equal(longAlone(null), 0);
});
test("it packs on its last day, and only then", () => {
  const now = Date.now();
  const since = (days, body = "curled") => ({ body, where: { last: now / 1000 - days * DAY } });
  assert.equal(packsNow(since(5.9), now), false);
  assert.equal(packsNow(since(6.1), now), true);
  assert.equal(packsNow(since(6.1, "weak"), now), false);
  assert.equal(packsNow({ ...since(LEAVES_AFTER / DAY + 1), gone: true }, now), false);
  assert.equal(packsNow(null, now), false);
});
test("on its last day: its bundle stands by its cushion at the edge, and goes again with the first bowl", () => {
  for (const breed of ["corgi", "siamese"]) {
    const life = new Life(breedOf(breed), { hour: () => 14, x: 195 });
    life.room = { width: 390, height: 844, base: 754, floor: 754, ledge: null, busy: [], ledges: [], shut: false };
    life.y = 754;
    life.setHow({ ...at(155), settled: true });
    for (let i = 0; i < 60 * 6; i++) life.tick(1 / 60);
    const { pack, cushion } = life.toys;
    assert.ok(pack?.tied && cushion?.want, breed);
    assert.ok(Math.min(pack.x, 390 - pack.x) < 40, `at the edge: ${pack.x}`);
    assert.equal(Math.sign(pack.x - life.x), life.dir, "it looks out");
    life.setHow(at(3));
    for (let i = 0; i < 60 * 3; i++) life.tick(1 / 60);
    assert.ok(!life.toys.pack);
  }
});
