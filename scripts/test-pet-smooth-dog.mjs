// The dogs move without a jump: every breed, from every pose into every other, every small movement, turning round, setting off and
// coming to a stop, sixty times a second. No bone, paw or tip goes further in one step than a body could, nothing pops (one step far
// longer than the ones before and after it), no standing foot slides, and nothing is ever not a number.
//   node scripts/test-pet-smooth-dog.mjs [breed]      all of it in under a minute
import assert from "node:assert/strict";
import test from "node:test";
import { BREEDS } from "../src/world/pet/body/dog/breeds.js";
import { headEnds } from "../src/world/pet/body/dog/head.js";
import { MOVES } from "../src/world/pet/body/dog/moves.js";
import { homeOf } from "../src/world/pet/body/dog/poses.js";
import { GROUND, LEGS, POSES, Rig } from "../src/world/pet/body/dog/rig.js";

const only = process.argv[2];
const breeds = Object.entries(BREEDS).filter(([name]) => !only || name === only);
const DT = 1 / 60;
// So far a part may go in one step, in units of the sheet (100 wide): what's loose is quicker than what's heavy.
const MOST = { hip: 3.4, chest: 4, head: 6, nose: 9, chin: 9, eye: 8, ear: 16, ear2: 16, tail1: 5, tail4: 11, knee: 7, paw: 11 };
// A pop: a step this long that's this much longer than both its neighbours.
const [LEAST, TIMES] = [1.7, 3.2];
// (An ear that flaps this fast already, in a shake, turns round between two long steps: no pop unless it's longer than those.)
const LATELY = 8;

// The same chances every time: a failure can be looked at again.
let seed = 20261230;
Math.random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;

const all = (o) => Object.values(o).flat(3);
/** Where everything is now. */
function places(rig) {
  const b = rig.bones();
  const out = { hip: b.line[0], chest: b.line[2], head: b.line[3], tail1: b.tail[1], tail4: b.tail[4], ...headEnds(rig.b, b, b.line[3]) };
  for (const k of LEGS) (out[`knee ${k}`] = b.legs[k].joint), (out[`paw ${k}`] = b.legs[k].foot);
  const bad = [...all(out), b.head.tilt, b.head.lids, b.head.jaw, b.head.yaw, b.head.pitch, b.tag].some((v) => !Number.isFinite(v));
  assert.ok(!bad, "something isn't a number");
  return out;
}
/** (A long back swings its chest further.) */
const most = (key, breed) => MOST[key.split(" ")[0]] * Math.max(1, (breed.long[0] + breed.long[1]) / 30);

/** Watches a rig: `see()` after every step, `what` it's doing. */
function watch(rig, found) {
  let [was, before] = [places(rig), {}];
  const lately = {};
  let feet = null;
  return (what, carried = 0) => {
    const now = places(rig);
    for (const key in now) {
      const [x, y] = now[key], [a, c] = was[key];
      const by = Math.hypot(x - a, y - c);
      if (by > most(key, rig.b)) found.push(`${what}: ${key} goes ${by.toFixed(1)} in one step`);
      // (The step before this one was the pop, when it was alone.)
      const [one, mid] = before[key] ?? [by, by];
      if (mid > LEAST * (key.startsWith("ear") ? 1.6 : 1) && mid > one * TIMES + 0.4 && mid > by * TIMES + 0.4 && !(key.startsWith("ear") && mid <= Math.max(...(lately[key] ?? [0]).slice(0, -1)))) found.push(`${what}: ${key} pops by ${mid.toFixed(1)}`);
      before[key] = [mid, by];
      (lately[key] ??= []).push(by);
      if (lately[key].length > LATELY) lately[key].shift();
    }
    // Feet that stand: they stay where they are while the body moves over them.
    const stand = Object.fromEntries(LEGS.map((k) => [k, rig.feet[k]]).filter(([, f]) => !f.up && !f.step && !f.swing && !f.free).map(([k, f]) => [k, f.x]));
    if (feet) for (const k in stand) if (k in feet && Math.abs(stand[k] - feet[k] + carried) > 0.34) found.push(`${what}: ${k} slides by ${(stand[k] - feet[k] + carried).toFixed(2)}`);
    feet = stand;
    for (const k of LEGS) if (!rig.air && !(rig.deep > 0) && now[`paw ${k}`][1] > GROUND + 0.6) found.push(`${what}: ${k} is in the ground`);
    was = now;
  };
}
const calm = (rig) => ((rig.blinkAt = 1e9), rig);
const steps = (rig, see, what, seconds, each) => {
  for (let i = 0; i < seconds * 60; i++) {
    const by = each?.(i) ?? 0;
    rig.step(DT);
    see(what, by);
  }
};
const say = (found) => assert.equal(found.length, 0, `${found.length}:\n  ${[...new Set(found.map((one) => one.replace(/[\d.-]+( in one step)?$/, "")))].slice(0, 24).map((key) => found.filter((one) => one.startsWith(key)).sort((a, b) => parseFloat(b.match(/([\d.]+)( in one step)?$/)?.[1]) - parseFloat(a.match(/([\d.]+)( in one step)?$/)?.[1]))[0]).join("\n  ")}`);

const RESTS = Object.keys(POSES);
for (const [name, breed] of breeds) {
  test(`${name}: from every pose into every other`, () => {
    const found = [];
    for (const from of RESTS)
      for (const to of RESTS) {
        if (from === to) continue;
        const rig = calm(new Rig(breed, from));
        const see = watch(rig, found);
        // (Taken up, let go, or in the middle of a chase there's no time for a way.)
        rig.go(to, { quick: ["leap", "drop", "land", "held"].includes(to) || (["brake", "pin"].includes(to) && homeOf(from) === "stand") });
        steps(rig, see, `${from} > ${to}`, 0.85);
      }
    say(found);
  });
  test(`${name}: every small movement, and in the middle of it something else`, () => {
    const found = [];
    for (const key of Object.keys(MOVES)) {
      for (const from of MOVES[key].pose ? ["stand", "sit", "lie"] : ["stand", "sit", "side"]) {
        const rig = calm(new Rig(breed, from));
        const see = watch(rig, found);
        rig.doMove(key);
        steps(rig, see, `${key} from ${from}`, MOVES[key].ms / 1000 + 0.5);
        for (let i = 0; i < 6 && rig.move; i++) steps(rig, see, `${key} from ${from}`, 0.5);
        steps(rig, see, `after ${key}`, 0.6);
        assert.equal(rig.move, null, `${key} comes to an end`);
        rig.doMove(key);
        steps(rig, see, `${key} cut short`, (MOVES[key].ms / 1000) * 0.55);
        rig.doMove("tilt");
        rig.go("stand");
        steps(rig, see, `${key} cut short`, 0.5);
      }
    }
    say(found);
  });
  test(`${name}: sets off, walks, trots, runs, turns round, stops`, () => {
    const found = [];
    for (const pose of ["stand", "sit", "lie"]) {
      const rig = calm(new Rig(breed, pose));
      const see = watch(rig, found);
      rig.turnTo(-1);
      steps(rig, see, `turns round (${pose})`, 1.1);
      rig.turnTo(1);
      steps(rig, see, `and back (${pose})`, 0.3);
      rig.turnTo(-1);
      steps(rig, see, `and changes its mind (${pose})`, 0.8);
    }
    for (const top of [1.05, 2.5, 7.6]) {
      const rig = calm(new Rig(breed, "stand"));
      const see = watch(rig, found);
      const speed = top * breed.stride;
      let v = 0;
      const go = (to) => () => {
        v += Math.max(-speed / 14, Math.min(speed / 14, to - v));
        const by = v * DT;
        rig.carry(by, v);
        return by;
      };
      rig.s.lean.to = 0.8;
      steps(rig, see, `sets off to ${top}`, 0.5, go(speed));
      rig.s.lean.to = 0;
      steps(rig, see, `goes at ${top}`, 1.6, go(speed));
      steps(rig, see, `slows down from ${top}`, 0.3, go(speed * 0.12));
      rig.halt();
      steps(rig, see, `stops from ${top}`, 0.9);
      rig.go("sit");
      steps(rig, see, `sits after ${top}`, 1);
    }
    say(found);
  });
}
