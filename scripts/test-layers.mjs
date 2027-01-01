// Drawings laid out in sheets (src/shared/layers.jsx): the names of the parts that move are all there, and a transform becomes the right matrix.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { matrixOf } from "../src/shared/matrix.js";
import { MOOD_MOVING, MOVING } from "../src/world/me/us/moving.js";

const near = (a, b) => a.forEach((n, i) => assert.ok(Math.abs(n - b[i]) < 1e-9, `${a} is not ${b}`));
test("a drawing's transform as one matrix", () => {
  near(matrixOf("translate(4 5)"), [1, 0, 0, 1, 4, 5]);
  near(matrixOf("translate(4) scale(2)"), [2, 0, 0, 2, 4, 0]);
  near(matrixOf("rotate(90 10 0)"), [0, 1, -1, 0, 10, -10]);
  near(matrixOf("translate(10,20) rotate(180) scale(-1 1)"), [1, 0, 0, -1, 10, 20]);
  assert.equal(matrixOf("perspective(3)"), null);
});

const split = (list) => list.split(/,(?![^(]*\))/);
const last = (one) => one.trim().replace(/\([^)]*\)/g, (m) => m.replace(/[\s>+~]/g, "§")).split(/[\s>+~]+/).at(-1);
function moving(files) {
  const names = new Set();
  for (const file of files) {
    const css = readFileSync(new URL(`../src/world/me/us/${file}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
    for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^{}]*)\}/g))
      if (/--n:|(^|[;\s])(animation(-name)?:(?!\s*none)|transform:|scale:|rotate:|translate:)/.test(body)) for (const one of split(selector)) for (const [, name] of last(one).matchAll(/\.([A-Za-z][\w-]*)/g)) names.add(name);
  }
  return names;
}
// (Not parts of the drawing, or drawings that stay whole: what floats round them, and the paper they lie on.)
const WHOLE = /^(cr|cr__in|cr__zzz|cr__steam|cr__rain|cr2-twinkle|cf-loose|mood|mood__in|lay|walk|walk__.*|us-.*)$/;
test("every part of the little ones and the faces that a stylesheet moves has a sheet of its own", () => {
  const missing = (files, list) => [...moving(files)].filter((name) => !WHOLE.test(name) && !list.has(name));
  assert.deepEqual(missing(["critters.css", "castBeasts.css", "castFolk.css"], MOVING), []);
  assert.deepEqual(missing(["moods.css"], MOOD_MOVING), []);
});
