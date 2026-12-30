// The dogs move without a jump: every breed, from every pose into every other, every small movement, turning round, setting off and
// coming to a stop, sixty times a second. No bone, paw or tip goes further in one step than a body could, nothing pops (one step far
// longer than the ones before and after it), no standing foot slides, and nothing is ever not a number. Turning round it's watched as
// it's seen on the page (onPage): its back a bow, never flat, round in under 420 ms, and not one corner in the way of anything.
//   node scripts/test-pet-smooth-dog.mjs [breed]      all of it in under a minute
import assert from "node:assert/strict";
import test from "node:test";
import { BREEDS } from "../src/world/pet/body/dog/breeds.js";
import { headEnds } from "../src/world/pet/body/dog/head.js";
import { MOVES } from "../src/world/pet/body/dog/moves.js";
import { homeOf } from "../src/world/pet/body/dog/poses.js";
import { GROUND, LEGS, POSES, Rig } from "../src/world/pet/body/dog/rig.js";
import { Life } from "../src/world/pet/live/life.js";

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

/** Swinging round on the page. A body that comes round in a third of a second goes further in one step than one that shifts; what
 * counts is that it has no corner in its way (`jerk`: how much a step differs from the one before it). (A golden's tail is long.) */
const ROUND = { body: 6.5, head: 6.5, paw: 15.5, tail: 16, jerk: { body: 2, head: 2, tail: 4.4 } };
const worst = {};
/** Where its bones are on the page, whichever way it's turned, and its paws by the paw: halfway the near one becomes the far one. */
function onPage(rig) {
  const b = rig.bones(), T = b.turned, map = T ? (p) => T.bow.put(p) : ([x, y]) => [47 + (x - 47) * b.turn, y];
  const paws = {};
  for (const k of LEGS) paws[(rig.feet[k].id ??= k)] = b.legs[k].on?.[3] ?? map(b.legs[k].foot);
  const [x, y] = map(b.line[3]);
  return { bones: b, map, body: b.line.map(map), head: [[x + rig.b.head.at[0] * b.turnHead, y]], paw: LEGS.map((k) => paws[k]), tail: T?.tail ?? b.tail.map(map) };
}
function watchRound(rig, where) {
  let last = onPage(rig), before = null;
  return () => {
    const now = onPage(rig);
    for (const key of ["body", "head", "paw", "tail"])
      now[key].forEach((p, i) => {
        const q = last[key][i], o = before?.[key][i], far = Math.hypot(p[0] - q[0], p[1] - q[1]), jerk = o ? Math.hypot(p[0] - 2 * q[0] + o[0], p[1] - 2 * q[1] + o[1]) : 0;
        if (!Number.isFinite(far)) assert.fail(`${where()}: ${key} ${i} isn't a number`);
        // (A long back swings further.)
        const more = key === "paw" ? 1 : Math.max(1, (rig.b.long[0] + rig.b.long[1]) / 30);
        for (const [name, much, most] of [[key, far, ROUND[key]], [`${key} corner`, jerk, ROUND.jerk[key] ?? 99]]) {
          if (much / more > (worst[name]?.[0] ?? 0)) worst[name] = [much / more, most, `${where()} ${i}`];
          if (much > most * more && !process.env.LOOK) assert.fail(`${where()}: ${name} ${i}: ${much.toFixed(2)} in one step`);
        }
      });
    before = last;
    last = now;
  };
}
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
      let what = "";
      const see = watchRound(rig, () => `${name}, ${pose}, ${what}`);
      rig.turnTo(-1);
      steps(rig, see, (what = "turns round"), 1.1);
      rig.turnTo(1);
      steps(rig, see, (what = "and back"), 0.3);
      rig.turnTo(-1);
      steps(rig, see, (what = "and changes its mind"), 0.8);
      assert.equal(rig.bent, false, `${pose}: it stands straight again`);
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
  test(`${name}: turned round in under 420 ms, bent and never flat`, () => {
    for (const pose of ["stand", "sit", "lie"]) {
      const rig = calm(new Rig(breed, pose));
      for (let i = 0; i < 30; i++) rig.step(DT);
      rig.turnTo(-1);
      const first = {};
      let ms = 0, least = 99, bow = 0;
      for (let i = 1; i < 60; i++) {
        rig.step(DT);
        const { bones, map } = onPage(rig), { turned } = bones;
        if (turned) bow = Math.max(bow, Math.abs(turned.bow.a - turned.bow.b));
        // How wide its body is on the page: the balls it's made of, from the first to the last.
        const balls = bones.line.slice(0, 3).map(([x, y, r]) => [map([x, y])[0], r]);
        least = Math.min(least, Math.max(...balls.map(([x, r]) => x + r)) - Math.min(...balls.map(([x, r]) => x - r)));
        if (turned && Math.max(turned.hips, turned.chest) > -0.985) ms = i * DT * 1000;
        // Its head first, then its chest, its hips, its tail.
        const half = { head: bones.turnHead, chest: turned?.chest ?? -1, hips: turned?.hips ?? -1, tail: turned?.tailK ?? -1 };
        for (const part in half) if (half[part] < 0) first[part] ??= i;
      }
      assert.ok(ms < 420, `${pose}: ${ms.toFixed(0)} ms`);
      assert.ok(least > breed.round[2] * 1.7, `${pose}: only ${least.toFixed(1)} wide`);
      assert.ok(bow > 0.35, `${pose}: its back doesn't bend (${bow.toFixed(2)})`);
      assert.ok(first.head < first.chest && first.chest < first.hips && first.hips <= first.tail, `${pose}: one after the other, not ${JSON.stringify(first)}`);
    }
  });
  test(`${name}: a turn while its paws are still landing loses none of them`, () => {
    for (let wait = 1; wait < 12; wait += 2)
      for (let gap = 1; gap < 14; gap++) {
        const rig = calm(new Rig(breed, "stand"));
        rig.go("leap", { quick: true });
        for (let i = 0; i < 20; i++) rig.step(DT);
        rig.turnTo(-1);
        for (let i = 0; i < wait; i++) rig.step(DT);
        rig.go("land", { quick: true });
        for (let i = 0; i < gap; i++) rig.step(DT);
        rig.turnTo(1);
        for (let i = 0; i < 60; i++) rig.step(DT);
        const { legs } = rig.bones();
        for (const k in legs) assert.ok(legs[k].foot.every(Number.isFinite), `${k}, landing ${wait} steps into a turn, back again after ${gap}`);
        assert.equal(rig.bent, false, "and it stands straight again");
      }
  });
  test(`${name}: no paw that carries slides when it turns on its way`, () => {
    for (const how of ["walk", "trot", "run"]) {
      const life = new Life(breed, { hour: () => 14, x: 90 });
      life.room = { width: 390, height: 700, floor: 600, base: 600, busy: [], ledges: [], shut: false, ledge: null };
      life.run("go", (function* () {
        yield* life.walk(350, { how });
        yield 5000;
      })());
      let last = null, goes = null, seenDown = 0, turned = 0;
      for (let i = 0; i < 60 * (how === "walk" ? 16 : 7); i++) {
        if (life.goal && life.x > 200) life.goal.x = 60;
        life.tick(DT);
        const { bones, map } = onPage(life.rig), now = {};
        turned += Boolean(bones.turned);
        for (const k of LEGS) {
          const f = life.rig.feet[k], [x, y] = bones.legs[k].on?.[3] ?? map(bones.legs[k].foot);
          assert.ok(Number.isFinite(x + y + life.x), `${how}: not a number at ${(i * DT).toFixed(2)} s`);
          now[f.id] = { x: life.x / life.scale + x, down: !f.swing && !f.step && !f.hop && !f.up && bones.legs[k].foot[1] > GROUND - 0.4 };
        }
        // (Where it was going it's put exactly, up to half a px, in its last frame: going.js.)
        const there = goes && !life.goal;
        goes = life.goal;
        if (last && !there) for (const id in now) if (now[id].down && last[id].down) {
          seenDown += Math.abs(life.v) > 4;
          const by = now[id].x - last[id].x;
          assert.ok(Math.abs(by) <= 0.2, `${how}: ${id} slides ${by.toFixed(2)} units at ${(i * DT).toFixed(2)} s (${life.rig.gait}, v ${life.v.toFixed(0)}, bent ${life.rig.bent})`);
        }
        last = now;
      }
      assert.ok(seenDown > 60 && turned > 8 && life.x < 200, `${how}: it got to ${life.x.toFixed(0)}, turned for ${turned} steps, ${seenDown} steps looked at`);
    }
  });
}

// Drawing it, on paper that only listens: every number is one, and nothing gets lost while it turns.
const listens = (told) => new Proxy({}, {
  get: (kept, key) => (key in kept ? kept[key] : key === "measureText" ? () => ({ width: 9 }) : /^create/.test(String(key)) ? () => ({ addColorStop() {} }) : (...args) => told(key, args)),
  set: (kept, key, value) => (told(key, [value]), (kept[key] = value), true),
});
test("every dog can be drawn at any moment of a turn", async () => {
  let where = "";
  const told = (key, args) => {
    for (const one of args) if (one === null || one === undefined || (typeof one === "number" && !Number.isFinite(one))) assert.fail(`${where}: ${String(key)}(${args.map(String).join(", ")})`);
  };
  globalThis.Path2D = function Path2D(...from) {
    told("Path2D", from);
    return listens(told);
  };
  const { drawPet } = await import("../src/world/pet/body/dog/draw.js");
  const ctx = listens(told), look = { collar: { band: "#e0475b", light: "#ff9aa5" }, tag: "miso" };
  let drawn = 0;
  for (const [name, breed] of breeds)
    for (const pose of RESTS) {
      const rig = calm(new Rig(breed, pose));
      for (const turn of [0.4, 0, -0.7, 1]) {
        where = `${name}, ${pose}, simply shown at ${turn}`;
        rig.turnTo(turn, { now: true });
        drawPet(ctx, breed, rig.bones(), { ...look, fine: turn > 0 });
      }
      rig.turnTo(-1);
      for (let i = 0; i < 40; i++) {
        where = `${name}, ${pose}, ${i} steps into a turn`;
        if (i === 14) rig.doMove("yawn");
        rig.step(DT);
        if (i % 2) drawPet(ctx, breed, rig.bones(), { ...look, dull: i % 3 ? 0 : 0.6 }), drawn++;
      }
    }
  assert.ok(drawn > 100);
  for (const [key, [much, most, at]] of Object.entries(worst)) console.log(`  turning, ${key.padEnd(11)} ${much.toFixed(2)} of ${most}: ${at}`);
});
