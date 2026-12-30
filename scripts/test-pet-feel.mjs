// How soon a pet answers, and how it gets going and comes to rest: measured in frames, without a page.
//   node --test scripts/test-pet-feel.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { BREEDS, breedOf } from "../src/world/pet/body/breeds.js";
import { G, landsOn } from "../src/world/pet/live/going.js";
import { Life } from "../src/world/pet/live/life.js";

const FRAME = 1 / 60;
const DOGS = Object.keys(BREEDS).filter((key) => BREEDS[key].species === "dog");
const ALL = process.env.CATS ? Object.keys(BREEDS) : DOGS; // (the cats' own body has its own file: test-pet-feel-cat.mjs)
const well = { body: "well", mood: "fine", hours: { food: 20, water: 10, company: 3, play: 3 }, needs: {}, settled: false };

function lucky(seed, run) {
  const was = Math.random;
  let s = seed;
  Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  try {
    return run();
  } finally {
    Math.random = was;
  }
}
function begin(breed, x = 200, pose = "sit") {
  const life = new Life(breedOf(breed), { hour: () => 14, x });
  life.room = { width: 390, height: 844, floor: 760, base: 760, tall: 600, busy: [], ledges: [], shut: false, ledge: null };
  life.y = 760;
  life.setHow(well);
  life.run("still", (function* () { yield* life.pose(pose); yield 1e9; })());
  life.rig.blinkAt = life.rig.hears.at = 1e9;
  for (let i = 0; i < 150; i++) life.tick(FRAME), (life.rig.blinkAt = life.rig.hears.at = 1e9);
  return life;
}
const run = (life, seconds, each) => { for (let i = 0; i < seconds * 60; i++) life.tick(FRAME), each?.(i); };
/** Where everything of it is on the screen, flat or long as it is: ears, eyes, body, paws, tail (px). */
function seen(life) {
  const b = life.rig.bones();
  const u = life.scale;
  const at = ([x, y]) => [life.x + (x - 47) * life.dir * u * (1 + life.give * 0.7), life.y - (86 - y) * u * (1 - life.give)];
  return { points: [...b.line, ...(life.cat ? [] : b.tail), // (a cat's tail never rests)
     ...Object.values(b.legs).map((l) => l.foot)].map(at), ear: b.head.ear, lids: b.head.lids, tilt: b.head.tilt, gx: b.head.gx };
}
const far = (a, b) => Math.max(...a.points.map(([x, y], i) => Math.hypot(x - b.points[i][0], y - b.points[i][1])), Math.abs(a.ear - b.ear) * 0.12, Math.abs(a.tilt - b.tilt) * 0.3, Math.abs(a.lids - b.lids) * 6);

for (const breed of ALL)
  test(`${breed}: a finger comes down on it, and in three frames there's something to see; and it's quick to stand`, () =>
    lucky(4, () => {
      for (const pose of ["sit", "stand", "lie"]) {
        const life = begin(breed, 200, pose);
        const before = seen(life);
        life.touch(206, 720);
        run(life, 0.05);
        assert.ok(far(seen(life), before) > 1, `${pose}: ${far(seen(life), before).toFixed(2)} px after 50 ms`);
        // It's let go: it comes back, and it's at rest again.
        life.untouch();
        run(life, 1.6);
        assert.ok(far(seen(life), before) < 1.6, `${pose}: back to within ${far(seen(life), before).toFixed(2)} px`);
      }
      for (const pose of ["sit", "lie", "stand"]) {
        const life = begin(breed, 80, pose);
        life.come(320);
        let set = null;
        run(life, 1.2, (i) => (set ??= life.x > 84 ? i / 60 : null));
        assert.ok(set != null && set < (pose === "lie" ? 0.85 : 0.5) + (life.cat ? 0.2 : 0), `${pose}: on its way after ${set} s`);
      }
    }));

test("it gathers its speed and runs it out: no step in it, and it stops where it wanted to", () => {
  for (const breed of ALL)
    for (const how of ["walk", "trot", "run"]) {
      const life = begin(breed, 60, "stand");
      let arrived = null;
      life.run("go", (function* () { yield* life.walk(320, { how }); arrived = life.time; yield 1e9; })());
      const v = [0];
      let x = life.x;
      run(life, how === "walk" ? 16 : 7, () => (v.push((life.x - x) / FRAME), (x = life.x)));
      assert.ok(arrived && Math.abs(life.x - 320) < 1, `${breed} ${how}: at ${life.x.toFixed(1)}`);
      const most = Math.max(...v);
      for (let i = 2; i < v.length - 1; i++) assert.ok(Math.abs(v[i] - v[i - 1]) < Math.max(17, most * 0.2), `${breed} ${how}: ${v[i - 1].toFixed(0)} to ${v[i].toFixed(0)} px/s in one frame at ${(i / 60).toFixed(2)} s`);
    }
});

test("what it runs after is suddenly behind it: it brakes, turns and goes, within a second", () => {
  for (const breed of ALL) {
    const life = begin(breed, 60, "stand");
    life.run("go", (function* () { yield* life.walk(330, { how: "run" }); yield 1e9; })());
    run(life, 0.9);
    assert.ok(life.v > 60);
    const at = life.x;
    life.goal.x = 40;
    let [most, back] = [0, null];
    run(life, 1.6, (i) => ((most = Math.max(most, life.x - at)), (back ??= life.x < at ? i / 60 : null)));
    assert.ok(most < 46, `${breed}: slides on for ${most.toFixed(0)} px`);
    assert.ok(back && back < 1.15, `${breed}: back where it was after ${back} s`);
  }
});

test("a leap: where it wanted to, nose up and then nose down, level again after it", () => {
  for (const breed of ALL) {
    const life = begin(breed, 100, "stand");
    life.jump(190, 90);
    let [up, down] = [0, 0];
    run(life, 1.6, () => ((up = Math.min(up, life.tip)), (down = Math.max(down, life.tip))));
    assert.equal(Math.round(life.x), 190);
    assert.ok(up < -12 && down > 9 && !life.tip && !life.air, `${breed}: ${up.toFixed(0)} to ${down.toFixed(0)}, ${life.tip}`);
  }
});

test("in the hand it comes after the finger and swings; let go, it flies on, stays on the screen and lands on its feet", () => {
  for (const [vx, vy] of [[900, -500], [-1400, -900], [0, 0], [2200, 300], [-300, 700]]) {
    const life = begin("corgi", 200, "sit");
    life.touch(200, 720);
    run(life, 0.33);
    life.pickUp(210, 715);
    const from = life.y;
    let [x, y] = [210, 715];
    run(life, 0.1);
    assert.ok(Math.abs(life.y - from) < 60);
    let swung = 0;
    run(life, 0.2, () => ((x += vx * FRAME), (y += vy * FRAME), life.carry(x, y), (swung = Math.max(swung, Math.abs(life.turned)))));
    if (Math.abs(vx) > 800) assert.ok(swung > 6 && swung < 60, `swings ${swung.toFixed(0)}`);
    const { swing } = life;
    const lands = landsOn(life, swing.vx, swing.vy, [], 760);
    assert.equal(lands, null);
    life.putDown(760);
    run(life, 3, () => assert.ok(life.x >= 20 && life.x <= 370 && Number.isFinite(life.y)));
    assert.ok(!life.air && Math.abs(life.y - 760) < 1);
  }
});

test("held down under the ground it stays on it, gives a little, and comes up softly when it's let go", () => {
  const life = begin("corgi", 200, "sit");
  life.touch(200, 720);
  run(life, 0.33);
  life.pickUp(200, 720);
  run(life, 0.5, (i) => (life.carry(200, 720 + i * 6), assert.ok(life.y < 760 + 18, `at ${life.y}`)));
  let y = life.y;
  assert.ok(y > 764 && life.give > 0);
  life.putDown(760);
  run(life, 1, () => (assert.ok(Math.abs(life.y - y) < 5, `jumps ${(life.y - y).toFixed(1)} px`), (y = life.y)));
  assert.ok(Math.abs(life.y - 760) < 1);
});

test("thrown over a card, it lands on that card", () => {
  const life = begin("corgi", 80, "sit");
  life.pickUp(80, 400);
  run(life, 0.3);
  life.y = 420;
  const cards = [{ el: {}, y: 560, x0: 40, x1: 140 }, { el: {}, y: 600, x0: 200, x1: 340 }];
  assert.equal(landsOn(life, 0, 20, cards, 760), cards[0]);
  assert.equal(landsOn(life, 400, -200, cards, 760), cards[1]);
  assert.ok(G > 1000);
});

test("a finger somewhere on the page: it looks there, and not for ever; asleep it only hears it", () =>
  lucky(9, () => {
    const life = begin("corgi", 200, "sit");
    life.job = "idle";
    life.sees(40, 200, true);
    run(life, 0.2);
    assert.ok(life.rig.glance && life.rig.glance.x < 0 && life.rig.glance.y > 0);
    run(life, 2);
    assert.equal(life.rig.glance, null);
    life.rig.sleeps = true;
    life.sees(40, 200, true);
    run(life, 0.1);
    assert.equal(life.rig.glance ?? null, null);
  }));

test("two taps on the ground beside a dog: it comes over; one tap, or somewhere else, and it only looks", () =>
  lucky(5, () => {
    for (const [taps, y, comes] of [[2, 748, true], [1, 748, false], [2, 300, false]]) {
      const life = begin("golden", 90, "sit");
      life.job = "idle";
      for (let i = 0; i < taps; i++) life.sees(260, y, true), run(life, 0.3);
      run(life, 2.2);
      assert.equal(life.x > 180, comes, `${taps} at ${y}: at ${life.x.toFixed(0)}`);
    }
  }));
