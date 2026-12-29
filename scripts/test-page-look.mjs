// Round 5: the Us page's whole look is one small sealed item (`us_title`), which either of them may change: the title, the
// scene behind them, and how one of them dressed the other's picture and name.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PLAIN_PAGE, PLAIN_TITLE, dressed, pageOf, titleBody, titleOf } from "../src/lib/pageLook.js";
import { SCENES, isFreeScene, sceneOf } from "../src/world/me/us/scenes/list.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("a scene is kept with the title, and nothing plain is kept at all", () => {
  assert.deepEqual(titleBody(PLAIN_PAGE, 5000), { cleared: true, setAt: 5 });
  assert.deepEqual(titleBody({ ...PLAIN_PAGE, scene: "snow" }, 5000), { ...PLAIN_TITLE, scene: "snow", setAt: 5 });
  assert.deepEqual(titleBody({ ...PLAIN_PAGE, scene: "plain" }, 5000), { cleared: true, setAt: 5 });
  assert.equal(pageOf({ ...PLAIN_TITLE, scene: "lava" }).scene, null, "one this phone doesn't know: the quiet page");
  // 1.0 (27) reads the title out of the same body and leaves the rest.
  assert.deepEqual(titleOf({ text: "us two", scene: "snow", wear: { me: { ring: "cat" } } }), { ...PLAIN_TITLE, text: "us two" });
});

test("what one put on the other is seen the right way round on both phones", () => {
  const body = titleBody({ ...PLAIN_PAGE, wear: { mine: null, theirs: { ring: "cat", nameLook: null } } }, 5000);
  assert.deepEqual(body.wear, { you: { ring: "cat", nameLook: null } });
  assert.equal(pageOf(body, true).wear.theirs.ring, "cat");
  assert.equal(pageOf(body, false).wear.mine.ring, "cat");
  // Written on by the other one, it says the same.
  const again = titleBody({ ...pageOf(body, false), scene: "petals" }, 6000);
  assert.deepEqual(again.wear, { me: { ring: "cat", nameLook: null } });
  assert.equal(pageOf(again, false).wear.theirs.ring, "cat", "back on the first phone, whose picture is it? the other one's");
  assert.equal(pageOf(again, false).scene, "petals");
});

test("the card shows what it was dressed in; the photo and the name stay its owner's", () => {
  const card = { name: "juno", picture: "data:x", ring: "fox", nameLook: { font: "script" }, line: "hi" };
  const page = { wear: { mine: { ring: null, nameLook: null }, theirs: null } };
  assert.deepEqual(dressed(card, page, "mine"), { name: "juno", picture: "data:x", line: "hi" });
  assert.equal(dressed(card, page, "theirs"), card);
  assert.equal(dressed(null, page, "mine"), null);
  const body = titleBody({ ...PLAIN_PAGE, wear: { mine: null, theirs: { ring: "no-such-ring", picture: "data:evil", name: "x" } } }, 5000);
  assert.deepEqual(body.wear, { you: { ring: null, nameLook: null } }, "never a photo or a name, never a ring nobody knows");
});

test("every scene is drawn, light and dark, and a few are free", () => {
  const css = read("src/world/me/us/scenes/scenes.css"), art = read("src/world/me/us/scenes/Scene.jsx");
  for (const { key } of SCENES.filter((scene) => sceneOf(scene.key))) {
    assert.match(css, new RegExp(`\\n\\[data-sc="${key}"\\] \\{ --sky`), key);
    assert.match(css, new RegExp(`dark"\\] \\[data-sc="${key}"\\]`), `${key}, dark`);
    assert.match(art, new RegExp(`\\n  ${key}: `), `${key} is in the picture`);
  }
  assert.deepEqual(SCENES.filter((scene) => isFreeScene(scene.key)).map((scene) => scene.key), ["plain", "snow", "hearts"]);
  assert.match(css, /prefers-reduced-motion: reduce/);
});
