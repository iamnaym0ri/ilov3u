// How a cat feels under a finger, and how it goes, measured on the page as it's drawn: it answers within three frames, it's on its
// feet in a third of a second when somebody wants something, no paw that carries slides, nothing has a corner in its way, and
// turning round it's never thinner than a cat can be. node --test scripts/test-pet-feel-cat.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { BREEDS } from "../src/world/pet/body/breeds.js";
import { Rig } from "../src/world/pet/body/cat/rig.js";
import { catIdles } from "../src/world/pet/live/catIdles.js";
import { dogIdles } from "../src/world/pet/live/dogIdles.js";
import { feather, laser } from "../src/world/pet/live/catPlay.js";
import { Life } from "../src/world/pet/live/life.js";

const DT = 1 / 60;
const RAD = Math.PI / 180;
const MIDDLE = 47;
const CATS = Object.entries(BREEDS).filter(([, one]) => one.species === "cat");
const PAWS = ["bn", "bf", "fn", "ff"];
const DAILY = ["sit", "lie", "loaf", "chin", "curl", "side", "back"];

/** The same luck every time. */
function lucky(run, seed = 5) {
  const was = Math.random;
  let s = seed;
  Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  try {
    return run();
  } finally {
    Math.random = was;
  }
}
/** Nothing by itself: no blink, no ear, no tail. */
const quiet = (rig) => ((rig.blinkAt = rig.tailAt = rig.earAt = 1e9), rig);
const still = (breed, pose) => {
  const rig = quiet(new Rig(breed, pose));
  for (let i = 0; i < 30; i++) rig.step(DT);
  return rig;
};

/** Where on the page its points are, whichever way it's turned. Legs go by where they stand, not by their names. */
function seen(rig) {
  const b = rig.bones(), { turned: T, turn: k, head: h, turnHead: way } = b, E = rig.b.ears;
  const map = T ? (p) => T.bow.put(p) : ([x, y]) => [MIDDLE + (x - MIDDLE) * k, y];
  const top = map(b.line[3]);
  const ear = (side, lay) => {
    const out = (side * (E.lean + lay * 0.5)) * RAD, t = h.tilt * RAD * way;
    const [x, y] = [side * E.x * Math.cos(h.yaw * 0.36) + Math.sin(out) * 15, E.y - 10.6 - Math.cos(out) * 15 * (1 - 0.24 * Math.min(1, Math.max(0, lay) / 60))];
    return [top[0] + x * Math.cos(t) - y * Math.sin(t), top[1] + x * Math.sin(t) + y * Math.cos(t)];
  };
  const mine = (1 + way) / 2;
  return {
    bones: b,
    hips: map(b.line[0]), back: map(b.line[1]), chest: map(b.line[2]), head: [top[0] + 2.6 * way, top[1] - 10],
    earA: ear(-1, h.ear * mine + h.ear2 * (1 - mine)), earB: ear(1, h.ear2 * mine + h.ear * (1 - mine)),
    tail: (T?.tail ?? b.tail.map(map)).at(-1),
    feet: Object.fromEntries(PAWS.map((key) => [key, b.legs[key].on?.[3] ?? map(b.legs[key].foot)])),
  };
}
const well = { body: "well", mood: "fine", hours: { food: 20, water: 10, company: 3, play: 3 }, needs: {}, settled: false };
const HOW = { well, hungry: { ...well, body: "hungry" }, lonely: { ...well, mood: "huddled" }, weak: { ...well, body: "weak" } };
function begin(breed, x, how, pose = "sit") {
  const life = new Life(breed, { hour: () => 14, x });
  life.room = { width: 390, height: 700, floor: 600, base: 600, tall: 460, busy: [], ledges: [], shut: false, ledge: null };
  life.y = 600;
  life.setHow(how);
  life.run("still", (function* () { yield* life.pose(pose); yield 1e9; })());
  for (let i = 0; i < 90; i++) life.tick(DT);
  return life;
}
/** How much what it does may change from one frame to the next (units a frame, each frame): that's what the eye sees as a corner. */
const CORNER = { hips: 1.8, back: 1.8, chest: 1.8, head: 2.6, tail: 5.8 };
/** Hunting, it may go harder: it brakes on a few px, swings round, and drops into its crouch. */
const HUNTS = { hips: 3, back: 3, chest: 3, head: 3.2, tail: 8.6 };
const sharpest = {};
function corners(life, seconds, what, CORNER_ = CORNER) {
  let a = null, b = null, push = 0;
  for (let i = 0; i < seconds * 60; i++) {
    const air = Boolean(life.air);
    life.tick(DT);
    // (Leaving the ground and coming down on it are a push, not a corner: those have a limit of their own.)
    push = air !== Boolean(life.air) ? 2 : push - 1;
    const s = seen(life.rig), now = {};
    // (On the page: where it is and how high, and everything of it.)
    for (const key of Object.keys(CORNER)) now[key] = [life.x / life.scale + s[key][0], (life.y - 600) / life.scale + s[key][1]];
    for (const key in now) {
      assert.ok(Number.isFinite(now[key][0] + now[key][1]), `${what}: ${key} is not a number at ${(i * DT).toFixed(2)} s`);
      if (!a) continue;
      const far = Math.hypot(now[key][0] - 2 * b[key][0] + a[key][0], now[key][1] - 2 * b[key][1] + a[key][1]);
      if (process.env.WHERE && far > CORNER_[key]) console.log(`   ${what} ${(i * DT).toFixed(2)} ${key} ${far.toFixed(2)} ${life.rig.pose} ${life.rig.move?.name ?? ""} bent ${life.rig.bent} turning ${life.rig.turning.toFixed(2)} v ${life.v.toFixed(0)}`);
      if (push > 0) {
        assert.ok(far < 16, `${what}: ${key} is thrown ${far.toFixed(2)} units as it leaves the ground or lands`);
        continue;
      }
      if (far > (sharpest[key]?.far ?? 0)) sharpest[key] = { far, where: `${life.breed.name ?? ""} ${what}, ${(i * DT).toFixed(2)} s, ${life.rig.pose}, ${life.rig.gait}${life.air ? ", in the air" : ""}` };
      assert.ok(far < CORNER_[key] || process.env.LOOK, `${what}: ${key} has a corner of ${far.toFixed(2)} units at ${(i * DT).toFixed(2)} s (${life.rig.pose}, ${life.rig.gait})`);
    }
    (a = b), (b = now);
  }
}
const off = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

for (const [name, breed] of CATS) {
  test(`${name}: a finger is felt within three frames, in every pose, asleep too`, () => {
    for (const pose of ["stand", ...DAILY])
      for (const sleeps of [false, true])
        for (const zone of ["head", "chin", "back", "tail"]) {
          const rig = still(breed, pose);
          rig.sleeps = sleeps;
          for (let i = 0; i < 40; i++) rig.step(DT);
          const a = seen(rig);
          rig.notice("touch", { x: 0.2, y: 0, hard: 1, zone });
          let most = 0;
          for (let i = 0; i < 3; i++) {
            rig.step(DT);
            const b = seen(rig);
            for (const key of ["hips", "back", "chest", "head", "earA", "earB", "tail"]) most = Math.max(most, off(a[key], b[key]));
          }
          assert.ok(most > 0.5, `${pose}${sleeps ? ", asleep" : ""}, ${zone}: only ${most.toFixed(2)} units`);
        }
  });

  test(`${name}: on its feet in under 400 ms when somebody wants something`, () => {
    const up = seen(still(breed, "stand"));
    for (const pose of DAILY) {
      const rig = still(breed, pose);
      rig.notice("call");
      rig.go("stand");
      let ms = 0;
      for (let i = 1; i < 90; i++) {
        rig.step(DT);
        const now = seen(rig);
        if (["hips", "back", "chest"].some((key) => off(now[key], up[key]) > 2)) ms = i * DT * 1000;
      }
      assert.ok(ms < 400, `from ${pose} it takes ${ms.toFixed(0)} ms`);
    }
  });

  test(`${name}: turned round in under 420 ms, bent and never flat`, () => {
    for (const pose of ["stand", "sit", "lie", "loaf", "stalk"]) {
      const rig = still(breed, pose);
      rig.turnTo(-1);
      let ms = 0, least = 99, bow = 0;
      for (let i = 1; i < 60; i++) {
        rig.step(DT);
        const { bones } = seen(rig);
        const { bow: way, hips, chest } = bones.turned ?? {};
        if (way) bow = Math.max(bow, Math.abs(way.a - way.b));
        // How wide its body is on the page: the balls it's made of, from the first to the last.
        const at = bones.line.slice(0, 3).map(([x, , f, g]) => [way ? way.put([x, 0])[0] : MIDDLE + (x - MIDDLE) * bones.turn, (f + g) / 2]);
        least = Math.min(least, Math.max(...at.map(([x, r]) => x + r)) - Math.min(...at.map(([x, r]) => x - r)));
        if (!way || Math.max(hips, chest) > -0.985) ms = way ? i * DT * 1000 : ms;
      }
      assert.ok(ms < 420, `${pose}: ${ms.toFixed(0)} ms`);
      assert.ok(least > breed.round[2][0] * 1.7, `${pose}: only ${least.toFixed(1)} wide`);
      assert.ok(bow > 0.35, `${pose}: its back doesn't bend (${bow.toFixed(2)})`);
    }
  });

  test(`${name}: a turn while its paws are still landing loses none of them`, () => {
    for (let wait = 1; wait < 12; wait += 2)
      for (let gap = 1; gap < 14; gap++) {
        const rig = quiet(new Rig(breed, "stand"));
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
  test(`${name}: no paw that carries slides: every pace, setting off, stopping, turning on the way`, () =>
    lucky(() => {
      for (const how of ["creep", "walk", "trot", "run"])
        for (const turns of [false, true]) {
          const life = new Life(breed, { hour: () => 14, x: turns ? 90 : 40 });
          life.room = { width: 390, height: 700, floor: 600, base: 600, busy: [], ledges: [], shut: false, ledge: null };
          life.run("go", (function* () {
            yield* life.walk(350, how === "creep" ? { how: "walk", stop: "stalk" } : { how });
            yield 5000;
          })());
          let last = null, goes = null, seenDown = 0;
          for (let i = 0; i < 60 * (how === "creep" || how === "walk" ? 18 : 7); i++) {
            if (turns && life.goal && life.x > 200) life.goal.x = 60;
            life.tick(DT);
            const { bones, feet } = seen(life.rig), now = {};
            assert.ok(Number.isFinite(life.x) && Object.values(feet).every(([x, y]) => Number.isFinite(x + y)), `${how}: not a number at ${(i * DT).toFixed(2)} s`);
            for (const key of PAWS) {
              const f = life.rig.feet[key];
              // (A paw has two names while it turns: by the foot, not by the name.)
              now[f.id ??= key] = { x: life.x / life.scale + feet[key][0], down: !f.swing && !f.step && !f.hop && !f.up && bones.legs[key].foot[1] > 85.6 };
            }
            // (Where it was going it's put exactly, up to half a px, in its last frame: going.js.)
            const there = goes && !life.goal;
            goes = life.goal;
            if (last && !there && Math.abs(life.v) > 4) for (const id in now) seenDown += now[id].down && last[id].down;
            if (last && !there) for (const id in now) if (now[id].down && last[id].down) assert.ok(Math.abs(now[id].x - last[id].x) <= 0.2, `${how}${turns ? ", turning" : ""}: ${id} slides ${(now[id].x - last[id].x).toFixed(2)} units at ${(i * DT).toFixed(2)} s (${life.rig.gait}, v ${life.v.toFixed(0)}, bent ${life.rig.bent})`);
            last = now;
          }
          assert.ok(life.x > (turns ? 0 : 330) && seenDown > 60, `${how}${turns ? ", turning" : ""}: it got to ${life.x.toFixed(0)}, ${seenDown} steps looked at`);
        }
    }));

  test(`${name}: no corner in the way of anything, whatever it does, well or hungry, lonely, weak`, () =>
    lucky(() => {
      for (const [state, how] of Object.entries(HOW)) {
        const life = begin(breed, 90, how);
        life.run("go", (function* () {
          yield* life.pose("sit");
          yield 300;
          yield* life.walk(300, { how: "run" });
          yield 200;
          yield* life.walk(120, { how: "walk" });
          yield* life.pose("lie");
          yield 300;
          if (!life.low) yield* life.loads(40), life.jump(190, 40), yield () => !life.air;
          yield* life.pose("curl");
          yield 1e9;
        })());
        corners(life, 26, state);
        assert.equal(life.rig.pose, "curl", `${state}: it hasn't got through it all`);
      }
    }));

  test(`${name}: a leap: loaded, back feet off last, front feet down first, and it gives as it lands`, () =>
    lucky(() => {
      const life = begin(breed, 100, HOW.well), up = life.rig.bones().line[2][1];
      let low = 0, off1 = null, first = null, sinks = 0, t = 0;
      life.run("hop", (function* () { yield* life.pose("stand"); yield 300; yield* life.loads(70); life.jump(200, 70); yield 1e9; })());
      for (let i = 0; i < 240; i++) {
        const air = Boolean(life.air);
        life.tick(DT);
        const b = life.rig.bones(), high = (k) => 86 - b.legs[k].foot[1] + (600 - life.y) / life.scale;
        if (!off1 && !life.air) low = Math.max(low, b.line[2][1] - up);
        if (!air && life.air) off1 = { t };
        if (air && !life.air) first ??= { front: Math.min(high("fn"), high("ff")), back: Math.min(high("bn"), high("bf")), t };
        if (first && t - first.t < 0.3) sinks = Math.max(sinks, b.line[2][1] - up);
        t += DT;
      }
      assert.ok(low > 4, `it only crouches ${low.toFixed(1)} units before it goes`);
      assert.ok(first && first.front < 1 && first.back > first.front + 2, `front ${first?.front.toFixed(1)}, back ${first?.back.toFixed(1)} over the ground as it lands`);
      assert.ok(sinks > 2, `its shoulders only give ${sinks.toFixed(1)} units`);
      assert.ok(Math.abs(life.x - 200) < 1);
    }));

  test(`${name}: touched and let go, it's soon as if nobody had touched it`, () => {
    for (const pose of ["stand", "sit", "lie"]) {
      const [one, two] = [true, false].map((touched) => lucky(() => {
        const life = begin(breed, 200, HOW.well, pose);
        const hush = (n) => { for (let i = 0; i < n; i++) life.tick(DT), quiet(life.rig); };
        hush(60);
        if (touched) life.touch(206, 560);
        hush(4);
        const at = seen(life.rig);
        if (touched) life.untouch();
        hush(110);
        return { at, after: seen(life.rig) };
      }));
      const far = (a, b) => Math.max(...["hips", "back", "chest", "head", "earA", "earB", "tail"].map((key) => off(a[key], b[key])));
      assert.ok(far(one.at, two.at) > 0.4, `${pose}: it hasn't felt it (${far(one.at, two.at).toFixed(2)})`);
      assert.ok(far(one.after, two.after) < 0.6, `${pose}: ${far(one.after, two.after).toFixed(2)} units off afterwards`);
    }
  });

  test(`${name}: tapped again and again: never the same twice running, and never lost`, () =>
    lucky(() => {
      const life = begin(breed, 200, HOW.well);
      const did = [];
      for (let n = 0; n < 9; n++) {
        const moves = new Set();
        life.touch(life.x + 6 * life.dir, 560), life.untouch(), life.tapped(); // (as the page does it: PetLayer.jsx)
        for (let i = 0; i < 84; i++) {
          life.tick(DT);
          assert.ok(Number.isFinite(life.x) && life.x > 0 && life.x < 390, `tap ${n + 1}: it's at ${life.x}`);
          if (life.rig.move) moves.add(life.rig.move.name);
          if (life.goal) moves.add("goes");
        }
        did.push([...moves].join(" ") || life.rig.end);
      }
      if (process.env.LOOK) console.log(`  ${name}: ${did.join(" | ")}`);
      assert.ok(new Set(did).size >= 5, `it only does ${[...new Set(did)].join(", ")}`);
      assert.ok(did.every((one, i) => i < 2 || one !== did[i - 1] || one !== did[i - 2]), did.join(" | "));
    }));
}

for (const [name, breed] of CATS) test(`${name}: the dot and the feather: it's after them at once, catches some, misses some, and nothing jerks`, () => {
  let [caught, leaps, far, slow] = [0, 0, 0, 0];
  for (const seed of [3, 8, 21, 40]) lucky(() => {
    const life = begin(breed, 80, HOW.well);
    const say = life.say.bind(life);
    life.say = (what, more) => ((caught += what === "caught"), say(what, more));
    life.toys.dot = { x: 80, y: 590, on: true, fast: false };
    life.run("laser", laser(life));
    const tick = life.tick.bind(life);
    let i = 0, set = null;
    life.tick = (dt) => {
      // To and fro over the ground, then it stops for a while, then it's off again.
      const t = i++ * DT, k = t % 7, d = life.toys.dot;
      const x = k < 3.2 ? 195 + 145 * Math.sin((k / 3.2) * Math.PI * 1.5) : 195 - 145 + (k > 6.4 ? (k - 6.4) * 230 : 0);
      d.fast = Math.abs(x - d.x) / dt > 330;
      d.x = x;
      const air = Boolean(life.air);
      tick(dt);
      leaps += !air && Boolean(life.air);
      set ??= Math.abs(life.x - 80) > 4 ? t : null;
      if (k > 4.4 && k < 6.2) far = Math.max(far, Math.abs(life.x - d.x));
    };
    corners(life, 28, `${name}, the dot, seed ${seed}`, HUNTS);
    slow = Math.max(slow, set ?? 9);
  }, seed);
  if (process.env.LOOK) console.log(`  ${name}: ${caught} caught in ${leaps} leaps; ${far.toFixed(0)} px away where it stops; on its way after ${slow.toFixed(2)} s`);
  assert.ok(slow < 0.75, `on its way after ${slow.toFixed(2)} s`);
  assert.ok(leaps >= 8 && caught >= 3 && caught < leaps * 1.5, `${caught} caught in ${leaps} leaps`);
  assert.ok(far < 110, `${far.toFixed(0)} px away from a dot that has stopped`);

  let got = 0;
  lucky(() => {
    const life = begin(breed, 120, HOW.well);
    const say = life.say.bind(life);
    life.say = (what, more) => ((got += what === "caught" || what === "tick"), say(what, more));
    const f = (life.toys.feather = { x: 200, y: 440, px: 200, py: 480, long: 62, vx: 0, vy: 0, spin: 0 });
    life.run("feather", feather(life));
    const tick = life.tick.bind(life);
    let i = 0;
    life.tick = (dt) => { const t = i++ * DT; if (life.toys.feather === f) (f.x = 195 + 90 * Math.sin(t * 0.7)), (f.y = 450 + 55 * Math.sin(t * 0.43)); tick(dt); };
    corners(life, 28, `${name}, the feather`, HUNTS);
  }, 6);
  assert.ok(got >= 5, `it touched the feather ${got} times`);
});

test("what cats do and what dogs do have no name in common: idle.js knows each name once, and the second one would win", () => {
  const cats = Object.keys(catIdles({})), dogs = new Set(Object.keys(dogIdles({})));
  assert.deepEqual(cats.filter((name) => dogs.has(name)), []);
  assert.ok(cats.length > 12);
});

if (process.env.LOOK) test("the sharpest there was", () => { for (const [key, one] of Object.entries(sharpest)) console.log(`  ${key.padEnd(6)} ${one.far.toFixed(2)} of ${CORNER[key] ?? "-"}: ${one.where}`); });
