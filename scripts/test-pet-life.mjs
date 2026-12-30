// A long random life of every pet, without a page: its paws stay on the ground, planted feet don't slide, nothing jumps from one
// frame to the next, and it's never idle twice the same way. node --test scripts/test-pet-life.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { BREEDS, breedOf } from "../src/world/pet/body/breeds.js";
import { GROUND } from "../src/world/pet/body/rig.js";
import { IDLES } from "../src/world/pet/live/idle.js";
import { Life } from "../src/world/pet/live/life.js";
import { BREED_NAMES } from "../src/lib/pet.js";

const FRAME = 1 / 60;
const LEGS = ["fn", "ff", "bn", "bf"];
const HOW = {
  well: { body: "well", mood: "fine" }, peckish: { body: "peckish", mood: "fine" }, hungry: { body: "hungry", mood: "fine" }, weak: { body: "weak", mood: "fine" },
  curled: { body: "curled", mood: "fine" }, seeks: { body: "well", mood: "seeks" }, huddled: { body: "well", mood: "huddled" }, hiding: { body: "well", mood: "hiding" }, bored: { body: "well", mood: "bored" },
};
const how = (key) => ({ ...HOW[key], hours: { food: 20, water: 10, company: 3, play: 3 }, needs: {}, settled: false });

/** The same life every time. */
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
function begin(breed, hour = 14) {
  const life = new Life(breedOf(breed), { hour: () => hour, x: 200 });
  life.room = { width: 390, height: 844, floor: 760, base: 760, busy: [[196, 716, 214, 738]], ledges: [], shut: false, ledge: null };
  return life;
}
/** Somebody comes by now and then: everything a finger can ask for. */
function visit(life, n) {
  const now = [
    () => life.tapped(), () => life.feed(false), () => life.water(true), () => life.sit(), () => life.come(120), () => life.stroke(life.x + 8, life.y - 34),
    () => life.startPlay(life.cat ? "laser" : "ball"), () => life.endPlay(), () => life.setHow(how("hungry")), () => life.setHow(how("hiding")), () => life.setHow(how("curled")),
    () => life.setHow(how("weak")), () => life.setHow(how("huddled")), () => life.setHow(how("well")), () => life.pickUp(life.x, life.y - 60), () => life.next(),
    () => ((life.x = -60), life.run("come", Life.back(life, true))),
  ][n % 17];
  if (life.held) life.putDown(life.room.floor);
  else now();
}

for (const breed of Object.keys(BREEDS))
  test(`${breed}: ten minutes, always on its feet`, () =>
    lucky(11, () => {
      const life = begin(breed);
      life.setHow(how("well"));
      let last = null;
      let ran = -99;
      for (let i = 0; i < 60 * 600; i++) {
        if (i % 660 === 659) visit(life, Math.floor(i / 660) * 7);
        if (life.toys.dot) Object.assign(life.toys.dot, { on: i % 400 < 300, x: 200 + 130 * Math.sin(i / 170), y: 754 });
        if (life.toys.ball?.want && life.job === "play" && i % 300 === 0) Object.assign(life.toys.ball, { vx: (i % 600 ? 1 : -1) * 320, vy: -380, thrown: 1 });
        life.tick(FRAME);
        const bones = life.rig.bones();
        const u = life.scale;
        // (A run is a row of small jumps, and the last one comes down a sixth of a second after it has stopped.)
        if (life.rig.gait === "run" && life.rig.going > 0) ran = i;
        const free = life.held || life.air || i - ran < 11;
        // --- the lowest paw, or what it lies on
        const feet = LEGS.map((k) => bones.legs[k]).filter((l) => l.size > 0.12).map((l) => l.foot[1]);
        const low = Math.max(...(bones.roll > 0.2 ? [] : feet), ...bones.line.slice(0, 3).map(([, y, r]) => y + r - 0.4));
        const off = (low - GROUND) * u + (life.y - (life.room.floor - life.lift));
        if (process.env.SHOW && Math.abs(i / 60 - process.env.SHOW) < 0.4) console.log((i / 60).toFixed(2), life.job, life.rig.pose, off.toFixed(2), "v", life.v.toFixed(0), "going", life.rig.going.toFixed(2), life.rig.gait, feet.map((y) => (y - GROUND).toFixed(1)).join(" "), "seat", bones.line.slice(0, 3).map(([, y, r]) => (y + r - 0.4 - GROUND).toFixed(1)).join(" "));
        if (!free) assert.ok(Math.abs(off) <= 1, `${off.toFixed(2)} px off its ground at ${(i / 60).toFixed(2)} s: ${life.job}, ${life.rig.pose} > ${life.rig.end}, ${life.rig.move?.name ?? "no move"}`);
        // --- planted feet and the whole of it
        const now = { x: life.x, y: life.y, dir: life.dir, free, gait: life.rig.walking, head: bones.head.at, turn: bones.turn, feet: Object.fromEntries(LEGS.map((k) => [k, { x: life.x + bones.legs[k].foot[0] * u * life.dir, down: life.rig.walking && !life.rig.feet[k].swing && !life.rig.feet[k].step && !life.rig.feet[k].up }])) };
        if (last && Math.abs(now.x - last.x) > 40) last = null; // (put there by this test)
        if (last && !free && !last.free) {
          if (Math.abs(bones.turn) > 0.97 && last.dir === life.dir)
            for (const k of LEGS) if (now.feet[k].down && last.feet[k].down) assert.ok(Math.abs(now.feet[k].x - last.feet[k].x) < 0.35, `${k} slides ${(now.feet[k].x - last.feet[k].x).toFixed(2)} px at ${(i / 60).toFixed(2)} s (${life.rig.gait})`);
          assert.ok(Math.hypot(now.x - last.x, now.y - last.y) < 9, `it jumps at ${(i / 60).toFixed(2)} s`);
        }
        if (last) assert.ok(Math.hypot(bones.head.at[0] - last.head[0], bones.head.at[1] - last.head[1]) < 7, `its head jumps ${Math.hypot(bones.head.at[0] - last.head[0], bones.head.at[1] - last.head[1]).toFixed(1)} at ${(i / 60).toFixed(2)} s: ${life.rig.pose}`);
        last = now;
      }
    }));

test("a ground that moves is followed softly, never in one frame and never past it", () => {
  const life = begin("tabby");
  life.setHow(how("well"));
  life.sit();
  for (let i = 0; i < 200; i++) life.tick(FRAME);
  life.room = { ...life.room, floor: 800 };
  let last = life.y;
  for (let i = 0; i < 40; i++) {
    life.tick(FRAME);
    assert.ok(life.y >= last && life.y <= 800 && life.y - last < 16);
    last = life.y;
  }
  assert.equal(life.y, 800);
});

test("fourteen things to do when nothing happens, never the same twice running, mostly nothing", () => {
  for (const kind of ["cat", "dog"]) assert.ok(Object.values(IDLES).filter((one) => !one[kind === "cat" ? "dog" : "cat"]).length >= 14);
  for (const breed of ["tabby", "corgi"])
    lucky(5, () => {
      const life = begin(breed);
      life.setHow(how("well"));
      const did = [];
      let calm = 0;
      const N = 60 * 900;
      for (let i = 0; i < N; i++) {
        life.tick(FRAME);
        if (life.done[0] && life.done !== did.last) did.push(life.done[0]), (did.last = life.done);
        if (!life.rig.walking && !life.rig.move && !life.rig.way.length) calm++;
      }
      for (let i = 1; i < did.length; i++) assert.notEqual(did[i], did[i - 1]);
      assert.ok(new Set(did).size >= 10, `${new Set(did).size} different ones`);
      assert.ok(calm / N > 0.55, `quiet ${Math.round((calm / N) * 100)}% of the time`);
    });
});

test("asleep at night, whatever it would do by day", () =>
  lucky(3, () => {
    const life = begin("tabby", 2);
    life.setHow(how("well"));
    let slept = 0;
    for (let i = 0; i < 60 * 600; i++) life.tick(FRAME), life.rig.sleeps && slept++;
    assert.ok(slept / (60 * 600) > 0.5);
  }));

test("an answer in the very next frame to a tap, a stroke, a bowl", () => {
  for (const breed of ["tabby", "corgi"])
    for (const ask of ["tapped", "feed", "sit", "stroke"]) {
      const life = begin(breed);
      for (let i = 0; i < 120; i++) life.tick(FRAME);
      const before = JSON.stringify(life.rig.bones().head);
      life[ask](ask === "stroke" ? life.x : false, life.y - 40);
      for (let i = 0; i < 5; i++) life.tick(FRAME);
      assert.notEqual(JSON.stringify(life.rig.bones().head), before);
    }
});

test("every breed on offer has a body of its own kind", () => {
  for (const [species, names] of Object.entries(BREED_NAMES))
    for (const key of Object.keys(names)) assert.equal(BREEDS[key]?.species, species, key);
  assert.equal(Object.keys(BREEDS).length, 14);
});
