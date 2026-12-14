// The app's opening (src/shared/opening): which scene an open gets, and what every scene promises: it
// starts on the launch image, ends with the mark at rest, stays short, and moves only what a phone's
// compositor can move.
import assert from "node:assert/strict";
import { test } from "node:test";
import { EVERYDAY, HERO, SCENES, playScene, sceneMarkup } from "../src/shared/opening/scenes.js";
import { heroNextOpen, pickScene } from "../src/shared/opening/pick.js";

const memory = () => {
  const kept = new Map();
  return { get: (key) => kept.get(key) ?? null, set: (key, value) => kept.set(key, value), kept };
};
const at = (hour, day = 13) => new Date(2026, 11, day, hour, 10);

test("the hero plays on the first launch and on the first open after signing in, once each", () => {
  const phone = memory();
  assert.equal(pickScene({ memory: phone, now: at(14) }), HERO);
  assert.notEqual(pickScene({ memory: phone, now: at(14) }), HERO);
  heroNextOpen(phone);
  assert.equal(pickScene({ memory: phone, now: at(14) }), HERO);
  for (let i = 0; i < 50; i++) assert.notEqual(pickScene({ memory: phone, now: at(14) }), HERO);
});

test("everyday scenes: never the same twice running, all of them in turn, the timed ones in their hours", () => {
  const phone = memory();
  pickScene({ memory: phone });
  let last = null;
  const seen = new Set();
  for (let i = 0; i < 400; i++) {
    const scene = pickScene({ memory: phone, now: at(14) });
    assert.notEqual(scene, last);
    assert.equal(scene.when, undefined, "the afternoon has no scene of its own");
    seen.add((last = scene).id);
  }
  assert.equal(seen.size, EVERYDAY.filter((scene) => !scene.when).length);
  // First thing in the morning, then not again that day; the next morning again.
  assert.equal(pickScene({ memory: phone, now: at(7, 14) }).id, "morning");
  for (let i = 0; i < 30; i++) assert.notEqual(pickScene({ memory: phone, now: at(8, 14) }).id, "morning");
  assert.equal(pickScene({ memory: phone, now: at(23, 14) }).id, "night");
  assert.equal(pickScene({ memory: phone, now: at(6, 15) }).id, "morning");
});

test("a phone that can't keep anything still gets a scene", () => {
  const nothing = { get: () => null, set: () => {} };
  assert.equal(pickScene({ memory: nothing }), HERO);
});

/** Plays a scene on stand-in elements; returns every animation it made, by selector. */
function film(scene) {
  const made = [];
  const node = (name) => ({
    name,
    classList: { contains: (c) => name.includes(c) },
    animate: (frames, timing) => made.push({ name, frames, timing }) && {},
    querySelector: (selector) => node(`${name} ${selector}`),
    querySelectorAll: (selector) => (selector === ".duo__arm" ? ["duo__arm--up", "duo__arm--low", "duo__arm--up", "duo__arm--low"] : [0, 1, 2, 3, 4, 5]).map((part) => node(`${name} ${selector} ${part}`)),
  });
  playScene(scene, node("root"), 1);
  return made;
}

for (const scene of SCENES) {
  test(`${scene.id}: starts on the launch image, ends at rest, short, transform and opacity only`, () => {
    assert.ok(scene === HERO ? scene.beat <= 3000 : scene.beat <= 1400, "the beat");
    const made = film(scene);
    for (const { name, frames, timing } of made) {
      for (const frame of frames) assert.deepEqual(Object.keys(frame).filter((key) => !["offset", "transform", "opacity"].includes(key)), [], name);
      assert.ok((timing.delay ?? 0) + timing.duration <= scene.beat + 41, `${name} ends with the scene`);
      if (/opening__spot--(lt|three) \.duo__one$/.test(name)) {
        assert.equal(frames[0].transform, "translate(0px, 0px) rotate(0deg) scale(1, 1)", `${name} starts as the logo`);
        const [x, y, r, sx, sy] = frames.at(-1).transform.match(/-?[\d.]+(?=[,)pd])/g).map(Number);
        assert.ok(scene.idle === "sleep" || (Math.abs(x) < 1 && Math.abs(y) < 1 && Math.abs(r) < 1 && Math.abs(sx - 1) < 0.02 && Math.abs(sy - 1) < 0.02), `${name} ends as the logo`);
      }
      // No face and no word on the first frame: the launch image has neither.
      if (/duo__feature|duo__letter/.test(name) && frames[0].opacity !== undefined) assert.equal(Number(frames[0].opacity), 0, name);
    }
    const html = sceneMarkup(scene, true, { width: 393, height: 852 });
    assert.equal(html.match(/opening__spot--/g).length, 2);
    assert.doesNotMatch(html, /NaN|undefined/);
  });
}
