// The cats move without a jump: every breed, from every pose into every pose, in every small movement, turning round, setting off
// and stopping, at 60 steps a second. No bone, paw, tip of an ear or of the tail goes further in one step than something alive
// does, no foot slides on the ground, and nothing is ever not a number. `node --test scripts/test-pet-smooth-cat.mjs`
import assert from "node:assert/strict";
import test from "node:test";
import { BREEDS } from "../src/world/pet/body/cat/breeds.js";
import { MOVES } from "../src/world/pet/body/cat/moves.js";
import { POSES } from "../src/world/pet/body/cat/poses.js";
import { GROUND, LEGS, Rig } from "../src/world/pet/body/cat/rig.js";

const DT = 1 / 60;
const RAD = Math.PI / 180;
// Units of the sheet (100 wide) in one step; a turn of the head in degrees. GENTLE: what it does all day. LIMITS: whatever can come
// up in the middle of something else (a wriggle on its back that's cut short, a run at full speed).
const GENTLE = { body: 2.8, head: 3.4, tilt: 7, ear: 5.6, paw: 6.4, knee: 7.6, tail: 8.4, lids: 0.35, jaw: 0.2, turn: 0.15 };
const LIMITS = { body: 5.8, head: 5.8, tilt: 11.6, ear: 9.2, paw: 12.8, knee: 7.6, tail: 9.6, lids: 0.45, jaw: 0.3, turn: 0.15 };
/** Swinging round, as it's seen on the page, and by the paw, not by its name (halfway the near one becomes the far one). A body that
 * comes round in a third of a second goes further in one step than one that shifts; what counts is that it has no corner: `jerk`. */
const ROUND = { body: 9.4, head: 9.8, tilt: 7, ear: 10.8, paw: 15.5, tail: 13, lids: 0.35, jaw: 0.2, turn: 0.32, jerk: { body: 3.4, head: 3.4, tail: 4.4 } };
const worst = new Map([[GENTLE, {}], [LIMITS, {}], [ROUND, {}]]);

const steps = (rig) => ((rig.blinkAt = 1e9), (rig.tailAt = 1e9), (rig.earAt = 1e9), rig);
/** Everything there is to see of it as numbers: points, and a few turns. */
function seen(rig) {
  const b = rig.bones(), h = b.head, E = rig.b.ears;
  const ear = (side, lay) => {
    // (Where the tip of an ear is: on the skull, leaning out, laid back by `lay`.)
    const out = (side * (E.lean + lay * 0.5)) * RAD, t = h.tilt * RAD;
    const [x, y] = [side * E.x * Math.cos(h.yaw * 0.36) + Math.sin(out) * 15, E.y - 10.6 - Math.cos(out) * 15 * (1 - 0.24 * Math.min(1, Math.max(0, lay) / 60))];
    return [h.at[0] + x * Math.cos(t) - y * Math.sin(t), h.at[1] + x * Math.sin(t) + y * Math.cos(t)];
  };
  return {
    body: b.line.map(([x, y]) => [x, y]),
    head: [h.at],
    ear: [ear(-1, h.ear), ear(1, h.ear2)],
    paw: LEGS.map((k) => b.legs[k].foot),
    knee: LEGS.map((k) => b.legs[k].joint),
    tail: b.tail,
    tilt: [[h.tilt, 0]], lids: [[h.lids * (1 - h.smile), 0]], jaw: [[h.jaw, 0]], turn: [[b.turn, 0]],
    fat: b.line.map(([, , f, g]) => [f, g]),
  };
}
/** The same on the page while it's turned some way. */
function onPage(rig) {
  const b = rig.bones(), T = b.turned, map = T ? (p) => T.bow.put(p) : ([x, y]) => [47 + (x - 47) * b.turn, y];
  const paws = {};
  for (const k of LEGS) paws[(rig.feet[k].id ??= k)] = b.legs[k].on?.[3] ?? map(b.legs[k].foot);
  const flat = seen(rig), top = map(b.line[3]);
  return { ...flat, body: b.line.map(map), head: [[top[0] + 2.6 * b.turnHead, top[1]]], ear: [], knee: [], paw: LEGS.map((k) => paws[k]), tail: T?.tail ?? b.tail.map(map) };
}
/** One step on: compares with the step before. */
function watch(rig, where, limits = LIMITS, see = seen) {
  let last = see(rig), before = null;
  const far1 = worst.get(limits);
  return () => {
    const now = see(rig);
    for (const key in now)
      for (let i = 0; i < now[key].length; i++) {
        const p = now[key][i], q = last[key][i];
        const far = Math.sqrt((p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2);
        // (The words are only put together when something is wrong: there are millions of these.)
        if (!Number.isFinite(far)) assert.fail(`${where()}: ${key} ${i} is not a number`);
        if (limits.jerk?.[key] && before) {
          const o = before[key][i], jerk = Math.hypot(p[0] - 2 * q[0] + o[0], p[1] - 2 * q[1] + o[1]);
          if (jerk > (far1[`${key} corner`]?.far ?? 0)) far1[`${key} corner`] = { far: jerk, where: `${where()} ${i}` };
          if (jerk > limits.jerk[key] && !process.env.LOOK) assert.fail(`${where()}: ${key} ${i} has a corner in its way, ${jerk.toFixed(2)}`);
        }
        if (!limits[key]) continue;
        if (far > (far1[key]?.far ?? 0)) far1[key] = { far, where: `${where()} ${i}` };
        if (far > limits[key] && !process.env.LOOK) assert.fail(`${where()}: ${key} ${i} goes ${far.toFixed(2)} in one step`);
      }
    before = last;
    last = now;
  };
}
const NAMES = Object.keys(POSES);
const DAILY = new Set(["stand", "sit", "lie", "loaf", "chin", "curl"]);

for (const [key, breed] of Object.entries(BREEDS)) {
  if (process.env.ONLY && process.env.ONLY !== key) continue;
  test(`${key}: from every pose into every pose`, () => {
    // (All of them for the longest and the roundest; the others from where they rest.)
    const all = key === "siamese" || key === "british";
    for (const from of all ? NAMES : ["stand", "sit", "lie", "loaf", "curl", "back", "held"])
      for (const to of NAMES) {
        if (from === to) continue;
        const rig = steps(new Rig(breed, from));
        let t = 0;
        const look = watch(rig, () => `${key}, ${from} to ${to}, ${Math.round(t * 1000)} ms`, DAILY.has(from) && DAILY.has(to) ? GENTLE : LIMITS);
        rig.go(to);
        // (Once it's there and hardly moves any more there's nothing left to see.)
        while (rig.way.length || rig.wait > 0 || (t < 1.5 && !(t > 0.5 && rig.calm))) rig.step(DT), look(), (t += DT);
        assert.equal(rig.pose, to);
      }
  });

  test(`${key}: every small movement, on its own and cut short`, () => {
    for (const name of Object.keys(MOVES))
      for (const cut of [0, 0.35, 0.62]) {
        const start = MOVES[name].pose ? "sit" : { knead: "lie", air: "back", dream: "curl", chew: "lie", liftHead: "chin", wagLying: "lie", dig: "stand", eat: "eat", drink: "eat" }[name] ?? "sit";
        const rig = steps(new Rig(breed, start));
        let t = 0;
        const look = watch(rig, () => `${key}, ${name}${cut ? ` cut at ${cut}` : ""}, ${Math.round(t * 1000)} ms`, cut || start === "back" || MOVES[name].pose === "back" ? LIMITS : GENTLE);
        rig.doMove(name);
        const long = MOVES[name].ms / 1000 + 0.9;
        for (; t < long; t += DT) {
          if (cut && t >= long * cut && t < long * cut + DT) rig.move ? rig.dropMove() : 0, rig.go("stand");
          rig.step(DT);
          look();
        }
      }
  });

  test(`${key}: turning round, sitting, standing and lying`, () => {
    for (const pose of ["stand", "sit", "lie", "loaf", "stalk", "chin"]) {
      const rig = steps(new Rig(breed, pose));
      let t = 0;
      const look = watch(rig, () => `${key}, ${pose}, turning, ${Math.round(t * 1000)} ms`, ROUND, onPage);
      for (; t < 3; t += DT) {
        if (Math.abs(t - 0.1) < DT / 2) rig.turnTo(-1);
        if (Math.abs(t - 1.4) < DT / 2) rig.turnTo(1);
        if (Math.abs(t - 1.6) < DT / 2) rig.turnTo(-1); // (and it thinks better of it)
        rig.step(DT);
        look();
      }
    }
  });

  test(`${key}: setting off, going and stopping: no foot slides`, () => {
    for (const [how, fast] of [["walk", 1.1], ["trot", 2.4], ["run", 5.4]])
      for (const stop of [0.35, 0.8, 1.13, 1.9]) {
        const rig = steps(new Rig(breed, "stand"));
        if (how === "trot") rig.trotToo = 1;
        let t = 0, x = 0, v = 0;
        const where = () => `${key}, ${how}, stops at ${stop} s, ${Math.round(t * 1000)} ms`;
        const look = watch(rig, where, how === "walk" ? GENTLE : LIMITS);
        let last = null;
        for (; t < stop + 1.4; t += DT) {
          const want = t < stop ? fast * breed.stride : 0;
          v += Math.max(-14 * breed.stride * DT, Math.min(9 * breed.stride * DT, want - v));
          if (v > 0.5) rig.carry(v * DT, v), (x += v * DT);
          else rig.halt(), (v = 0);
          rig.step(DT);
          look();
          const b = rig.bones();
          const feet = LEGS.map((k) => ({ x: x + b.legs[k].foot[0], y: b.legs[k].foot[1], down: !rig.feet[k].swing && !rig.feet[k].step }));
          feet.forEach((one, i) => {
            if (one.y > GROUND + 0.01) assert.fail(`${where()}: ${LEGS[i]} is in the ground`);
            if (last && one.down && last[i].down && Math.abs(one.x - last[i].x) >= 0.35) assert.fail(`${where()}: ${LEGS[i]} slides ${(one.x - last[i].x).toFixed(2)}`);
          });
          last = feet;
        }
      }
  });
}

// Drawing it, on paper that only listens: every number is one, every colour is one, cheerful or left alone for a week.
const listens = (told) => new Proxy({}, {
  get: (kept, name) => (name in kept ? kept[name] : name === "measureText" ? () => ({ width: 9 }) : name === "createLinearGradient" ? () => ({ addColorStop() {} }) : (...args) => told(name, args)),
  set: (kept, name, value) => (told(name, [value]), (kept[name] = value), true),
});
test("every cat can be drawn at any moment, also one nobody looked after", async () => {
  let where = "";
  const told = (name, args) => {
    for (const one of args) if (one === null || one === undefined || (typeof one === "number" && !Number.isFinite(one))) assert.fail(`${where}: ${String(name)}(${args.map(String).join(", ")})`);
  };
  globalThis.Path2D = function Path2D(...from) {
    told("Path2D", from);
    return listens(told);
  };
  const { drawPet } = await import("../src/world/pet/body/cat/draw.js");
  const ctx = listens(told);
  for (const [key, breed] of Object.entries(BREEDS)) for (const dull of [0, 0.5, 1]) for (const turn of [1, 0, -1]) for (const pose of Object.keys(POSES)) {
    where = `${key}, ${pose}, dull ${dull}, turn ${turn}`;
    const rig = new Rig(breed, pose);
    rig.turnTo(turn, { now: true });
    rig.s.sad.at = rig.s.sad.to = dull;
    for (const move of [null, "yawn"]) {
      if (move) rig.doMove(move);
      for (let i = 0; i < 24; i++) rig.step(DT);
      drawPet(ctx, breed, rig.bones(), { collar: { band: "#e0475b", light: "#ff9aa5" }, tag: "miso", dull, fine: turn > 0 });
    }
  }
});

test("the furthest anything went", () => {
  for (const [limits, all] of worst) for (const [key, one] of Object.entries(all)) console.log(`  ${limits === GENTLE ? "all day" : limits === ROUND ? "turning" : "at most"} ${key.padEnd(5)} ${one.far.toFixed(2)} of ${limits[key] ?? limits.jerk[key.split(" ")[0]]}: ${one.where}`);
});
