// Paper plane (src/world/play/games/dexterity/paper-plane): there is always a way through and a hand can fly
// it; what a bump, a stamp, a heart and a delivered letter do; a round that's kept; its entry in the
// catalogue. Pure: no server, no canvas.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import * as rules from "../src/world/play/games/dexterity/paper-plane/logic.js";
import { seeded } from "../src/world/play/games/dexterity/_kit/random.js";
import { packState, unpackState } from "../src/world/play/games/dexterity/_kit/round.js";
import STICKERS from "../src/world/play/games/dexterity/paper-plane/stickers.js";
import { checkResult, countFinished } from "../shared/games/catalogue.js";

const DT = 1 / 60;
const PHONES = [[414, 640], [375, 500], [430, 700]];
const start = (seed, options = {}) => {
  const state = rules.createFlight({ random: seeded(seed), ...options });
  rules.throwPlane(state);
  return state;
};
/** A hand that follows the way, `late` seconds behind and `off` px out. */
function fly(state, { late = 0.05, off = 0, until, most = 400, seen = () => {}, seed = 1 }) {
  const lag = Math.round(late / DT), wants = [], random = seeded(seed + 500);
  let out = 0, at = 0;
  for (let t = 0; t < most && !until?.(state) && state.mode !== "done"; t += DT) {
    if (t > at) (at = t + 0.5), (out = (random() + random() - 1) * off);
    wants.push(state.y + state.vy * 0.16 > rules.wayAt(state, state.x + 60) + out);
    rules.holdPlane(state, wants.length > lag ? wants[wants.length - 1 - lag] : false);
    rules.stepFlight(state, DT);
    for (let i = 0; i < state.eventCount; i++) seen(state.events[i], state);
  }
  return state;
}
const middle = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];

test("Every gate leaves its gap, on every phone, for 12 letters and more: a house below the way, lanterns above it", () => {
  for (const [width, height] of PHONES)
    for (const calm of [false, true]) {
      let gates = 0;
      for (let seed = 1; seed <= 12; seed++) {
        const known = new Set();
        fly(start(seed, { width, height, calm }), {
          until: (state) => {
            const { gap } = rules.pace(state.leg, calm);
            for (const gate of state.gates) {
              if (!gate.active || known.has(gate.x) || gate.x < state.homeX) continue;
              known.add(gate.x);
              gates += 1;
              assert.ok(gate.low || gate.high, "a gate has something in it");
              if (gate.low) assert.ok(gate.low - gate.y >= gap / 2 - 0.01, "room above the roof");
              if (gate.low) assert.ok(gate.low <= rules.floorOf(state) - 40, "a house stands out over the low roofs");
              if (gate.high) assert.ok(gate.y - gate.high >= gap / 2 - 0.01, "room under the lanterns");
              if (gate.high) assert.ok(gate.high >= 60, "at least one lantern hangs there");
              if (gate.low && gate.high) assert.ok(gate.low - gate.high >= gap - 0.01);
              if (gate.cat) assert.ok(gate.low && !gate.high && gate.low - 78 - gate.y > 30, "the way goes over the cat's paw");
              assert.ok(gate.x < state.goalX - 200, "nothing stands right before the window");
            }
            return state.letters >= 12;
          },
        });
      }
      assert.ok(gates > 900, `${gates}`);
    }
});

test("A quick, steady hand flies on and on; nobody is ever cornered", () => {
  for (const [width, height] of PHONES)
    for (let seed = 1; seed <= 12; seed++) {
      const state = fly(start(seed, { width, height }), { until: (s) => s.letters >= 10 });
      assert.equal(state.letters, 10, `seed ${seed} at ${width} x ${height}`);
      assert.equal(state.bumps, 0, `seed ${seed} at ${width} x ${height}`);
    }
});

test("An ordinary hand gets a letter or more there, a slow one gets a fair go, and it ends some time", () => {
  const rounds = (options) => Array.from({ length: 30 }, (_, i) => fly(start(i + 1, options.calm ? { calm: true } : {}), { ...options, seed: i }));
  const fair = rounds({ late: 0.2, off: 110 });
  assert.ok(middle(fair.map((s) => s.letters)) >= 2, "letters");
  assert.ok(middle(fair.map((s) => s.time)) > 35 && middle(fair.map((s) => s.time)) < 180, `${middle(fair.map((s) => s.time))} s`);
  const slow = rounds({ late: 0.28, off: 170 });
  assert.ok(middle(slow.map((s) => s.time)) > 20, `${middle(slow.map((s) => s.time))} s`);
  const calm = rounds({ late: 0.28, off: 170, calm: true });
  assert.ok(middle(calm.map((s) => s.time)) > middle(slow.map((s) => s.time)), "calm is easier");
  // No hand at all: down it comes.
  const none = start(3);
  for (let i = 0; i < 60 * 40 && none.mode !== "done"; i++) rules.stepFlight(none, DT);
  assert.equal(none.mode, "done");
});

test("The first letter teaches it: a house alone, then lanterns alone, then both, and no cats or pigeons yet", () => {
  for (let seed = 1; seed <= 20; seed++) {
    const met = [];
    fly(start(seed), {
      until: (state) => {
        for (const gate of state.gates) if (gate.active && !met.some((one) => one.x === gate.x)) met.push({ ...gate });
        if (state.leg === 0) assert.ok(!state.birds.some((bird) => bird.active) && !state.gates.some((gate) => gate.cat));
        return state.letters >= 1;
      },
    });
    assert.deepEqual(met.slice(0, 3).map((gate) => [Boolean(gate.low), Boolean(gate.high)]), [[true, false], [false, true], [true, true]]);
  }
});

test("A bump costs one heart, then the wind sets it right: no second one while it's still being helped", () => {
  for (let seed = 1; seed <= 25; seed++) {
    let last = -9;
    const state = fly(start(seed), {
      late: 0.25, off: 190, seed,
      seen: (event, s) => {
        if (event.type !== "bump") return;
        assert.ok(s.time - last > 1.4, `seed ${seed}`);
        last = s.time;
      },
    });
    assert.equal(state.mode, "done", `seed ${seed} ended`);
    assert.equal(state.lives, 0);
    assert.ok(state.y <= rules.floorOf(state), "and it lies on something");
  }
});

test("Stamps, a golden one, a heart, a cat that missed and a letter that arrived are worth what they say", () => {
  const counted = { stamp: 0, gold: 0, cat: 0, letters: 0, hearts: 0 };
  for (let seed = 1; seed <= 12; seed++) {
    const here = { score: 0, letters: 0 };
    const state = fly(start(seed), {
      late: 0.15, off: 60, seed, most: 200,
      seen: (event) => {
        if (event.type === "stamp") (here.score += event.value), (counted[event.kind] += 1), assert.equal(event.value, event.kind === "gold" ? 5 : 1);
        if (event.type === "missed") (here.score += 2), (counted.cat += 1);
        if (event.type === "delivered") (here.score += rules.DELIVERED), (here.letters += 1), (counted.letters += 1), assert.equal(event.kind, here.letters % 2 ? "them" : "me");
        if (event.type === "heart") counted.hearts += 1;
      },
    });
    assert.equal(state.score, here.score);
    assert.equal(state.letters, here.letters);
    assert.ok(state.lives <= rules.LIVES);
  }
  for (const [what, n] of Object.entries(counted)) assert.ok(n > 3, `${what}: ${n}`);
});

test("A round that's kept goes on where it was; a smaller screen keeps everything in its place", () => {
  const state = fly(start(8), { until: (s) => s.leg === 1 && s.x > s.homeX + 900 });
  const kept = JSON.parse(JSON.stringify(packState(state)));
  const back = unpackState(rules.createFlight({ random: seeded(8) }), kept);
  for (const key of ["mode", "leg", "score", "letters", "lives", "stamps"]) assert.equal(back[key], state[key], key);
  for (const key of ["x", "y", "goalX", "goalY"]) assert.ok(Math.abs(back[key] - state[key]) < 0.01, key);
  assert.ok(Math.abs(rules.wayAt(back, back.x + 200) - rules.wayAt(state, state.x + 200)) < 0.01);
  const end = fly(back, { until: (s) => s.letters >= 3 });
  assert.equal(end.letters, 3);
  const small = unpackState(rules.createFlight({ random: seeded(8) }), kept);
  rules.resizeFlight(small, 375, 500);
  assert.ok(small.y > 0 && small.y < 500 && small.goalY < 500);
});

test("Nothing is made anew while it flies: the same boxes are used over and over", () => {
  const state = start(4);
  const same = [state.gates, state.stampPool, state.birds, state.drafts, state.events].map((pool) => [pool, [...pool]]);
  fly(state, { until: (s) => s.letters >= 6 });
  for (const [pool, before] of same) {
    assert.equal(pool.length, before.length);
    pool.forEach((one, i) => assert.equal(one, before[i]));
  }
  assert.ok(state.markCount <= state.marksX.length);
});

test("Its entry: the report the game sends is taken, the best is the stamps, and the stickers come when they should", () => {
  const given = (report) => countFinished("paper-plane", checkResult("paper-plane", report), {}).granted.map((reward) => reward.sticker);
  assert.deepEqual(given({ score: 12, letters: 0 }), []);
  assert.deepEqual(given({ score: 24, letters: 1 }), ["st-paper-plane"]);
  assert.deepEqual(given({ score: 60, letters: 3 }), ["st-paper-plane", "st-stamp"]);
  assert.equal(countFinished("paper-plane", checkResult("paper-plane", { score: 33, letters: 1 }), {}).data.best, 33);
  assert.deepEqual(STICKERS.map((sticker) => sticker.id), ["st-paper-plane", "st-stamp"]);
  assert.ok(existsSync(new URL("../public/covers/paper-plane.webp", import.meta.url)));
  for (const file of ["index.js", "Game.jsx", "Scene.jsx", "engine.js", "logic.js", "art.js", "plane.css"]) assert.doesNotMatch(readFileSync(new URL(`../src/world/play/games/dexterity/paper-plane/${file}`, import.meta.url), "utf8"), /fetch\(|https?:\/\/(?!www\.w3\.org)|\$\d/i, file);
});

test("a new engine is always told its size and whether it's night, also when the one before it was", async () => {
  const { readFileSync } = await import("node:fs");
  const shell = readFileSync(new URL("../src/world/play/games/dexterity/_kit/GameShell.jsx", import.meta.url), "utf8");
  assert.match(shell, /engineRef\.current = engine;[\s\S]{0,200}field\.current = \{\};[\s\S]*?const measure =/);
});
