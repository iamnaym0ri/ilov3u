// Round 5: the Us page's whole look is one small sealed item (`us_title`), which either of them may change: the title, the
// scene behind them, and how one of them dressed the other's picture and name.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PLAIN_PAGE, PLAIN_TITLE, dressed, pageOf, titleBody, titleOf } from "../src/lib/pageLook.js";
import { SCENES, SCENE_GROUPS, isFreeScene, sceneOf } from "../src/world/me/us/scenes/list.js";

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
  const css = read("src/world/me/us/scenes/scenes.css") + read("src/world/me/us/scenes/more.css"), art = read("src/world/me/us/scenes/Scene.jsx") + read("src/world/me/us/scenes/more.jsx");
  for (const { key } of SCENES.filter((scene) => sceneOf(scene.key))) {
    assert.match(css, new RegExp(`\\n\\[data-sc="${key}"\\] \\{ --sky`), key);
    assert.match(css, new RegExp(`dark"\\] \\[data-sc="${key}"\\]`), `${key}, dark`);
    assert.match(art, new RegExp(`\\n  ${key}: `), `${key} is in the picture`);
  }
  assert.deepEqual(SCENES.filter((scene) => isFreeScene(scene.key)).map((scene) => scene.key), ["plain", "snow", "hearts"]);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test("the picker has every scene once, in rows of three", () => {
  const shown = SCENE_GROUPS.flatMap((group) => group.items);
  assert.equal(shown.length, SCENES.length);
  assert.deepEqual(new Set(shown), new Set(SCENES));
  assert.equal(new Set(SCENES.map((scene) => scene.label)).size, SCENES.length, "no two have the same name");
  for (const { key, items } of SCENE_GROUPS) assert.ok(key === "none" ? items.length === 1 : items.length % 3 === 0, `${key}: ${items.length}`);
});

test("the scenes move with transform and opacity only, and everything they ask for is there", () => {
  const dir = "src/world/me/us/scenes/";
  const moves = read(`${dir}moreMoves.css`), css = read(`${dir}more.css`), art = read(`${dir}more.jsx`);
  for (const [, body] of moves.matchAll(/%\{([^}]*)\}/g)) for (const part of body.split(";")) assert.match(part, /^(transform|opacity):/, part);
  const made = new Set([...moves.matchAll(/@keyframes us-sc-([\w-]+)/g)].map((found) => found[1]));
  for (const [, name] of css.matchAll(/animation(?:-name)?: us-sc-([\w-]+)/g)) assert.ok(made.has(name), name);
  for (const [, name] of art.matchAll(/run\("([\w-]+)"/g)) assert.ok(made.has(name), name);
});
