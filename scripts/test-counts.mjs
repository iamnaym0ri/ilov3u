// Round 6: how the countdown to their next meeting looks is one more word in the page's look (`us_title`), for both of them.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PLAIN_PAGE, PLAIN_TITLE, changed, pageOf, titleBody, titleOf } from "../src/lib/pageLook.js";
import { COUNTS, countOf } from "../src/world/me/us/counts/list.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("a design is kept with the page's look, and the red thread is nothing at all", () => {
  assert.deepEqual(titleBody({ ...PLAIN_PAGE, count: "train" }, 5000), { ...PLAIN_TITLE, count: "train", setAt: 5 });
  assert.deepEqual(titleBody({ ...PLAIN_PAGE, count: "strip" }, 5000), { cleared: true, setAt: 5 });
  assert.equal(pageOf({ ...PLAIN_TITLE, count: "hourglass" }).count, null, "one this phone doesn't know: the red thread");
  assert.deepEqual(titleOf({ text: "us two", count: "cat" }), { ...PLAIN_TITLE, text: "us two" }, "1.0 (28) reads the title and leaves it");
});

test("changing one part of the look keeps the others", () => {
  const page = pageOf(titleBody({ ...PLAIN_PAGE, scene: "snow", count: "moon", wear: { mine: null, theirs: { ring: "cat", nameLook: null } } }, 5000));
  assert.equal(changed(page, { ...titleOf({ text: "home" }), scene: "petals" }).count, "moon", "another title and scene");
  const next = pageOf(titleBody(changed(page, { count: "jar" }), 6000));
  assert.deepEqual([next.scene, next.count, next.wear.theirs.ring], ["snow", "jar", "cat"]);
});

test("every design is drawn, has a style and a name, and rests when it should", () => {
  const jsx = read("src/world/me/us/counts/Count.jsx"), css = read("src/world/me/us/counts/counts.css");
  const table = /const DESIGNS = \{([^}]*)\}/.exec(jsx)[1];
  assert.equal(new Set(COUNTS.map((one) => one.key)).size, COUNTS.length);
  for (const { key, label } of COUNTS.filter((one) => countOf(one.key))) {
    assert.match(table, new RegExp(`\\b${key}: `), key);
    assert.ok(css.includes(`.mc--${key} {`), `${key} has a style`);
    assert.equal(label, label.toLowerCase());
  }
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /data-little-motion="off"/);
  // Only transform and opacity move.
  for (const [, body] of css.matchAll(/@keyframes [\w-]+ \{((?:[^{}]*\{[^{}]*\})*)/g))
    for (const [, rule] of body.matchAll(/\{([^}]*)\}/g))
      for (const part of rule.split(";").map((one) => one.split(":")[0].trim()).filter(Boolean)) assert.ok(["transform", "opacity", "translate", "animation-timing-function"].includes(part), part);
});
