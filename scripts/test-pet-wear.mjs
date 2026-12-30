// What the pet wears (src/lib/petWear.js): saved so that an older app still shows a collar of about the right colour.
import assert from "node:assert/strict";
import { test } from "node:test";
import { BANDS, CHARMS, COLOURS, LOOKS, METALS, TAGS, collarOf, oldKeyOf, wearOf, wearText, wearWords } from "../src/lib/petWear.js";
import { careBody, caresOf, collarKeyOf, thePet } from "../src/lib/pet.js";

const T = 1_800_000_000, OLD = ["ruby", "sky", "leaf", "plum", "honey", "ink"];
const pet = (body = {}) => ({ id: "p1", kind: "pet", state: "open", mine: true, createdAt: T, body: { species: "cat", breed: "tabby", name: "miso", collar: "sky", setAt: T, ...body } });
const care = (mine, collar) => ({ id: mine ? "c1" : "c2", kind: "pet_care", state: "open", mine, createdAt: T, body: { pet: "p1", fed: T, setAt: T, collar } });
const worn = (...items) => { const it = thePet(items); return collarKeyOf(it, caresOf(items, it, T * 1000 + 1e6)); };

test("any text makes a collar, an older one's and a stranger's too", () => {
  assert.equal(wearText(wearOf("sky")), "sky.plain.plate.gold.none");
  assert.equal(wearText(wearOf("sky.feathers.heart.gold.constructor")), "sky.plain.heart.gold.none");
  for (const odd of [null, undefined, 7, "", "...", "toString.x"]) assert.equal(wearText(wearOf(odd)), "ruby.plain.plate.gold.none");
  for (const [text, words] of LOOKS) assert.equal(wearText(wearOf(text)), text, words);
  assert.equal(new Set(LOOKS.map(([text]) => text)).size, LOOKS.length);
});
test("every colour has its nearest among the six older ones, and everything has words", () => {
  for (const key of Object.keys(COLOURS)) assert.ok(OLD.includes(oldKeyOf(key)), key);
  for (const key of OLD) assert.equal(oldKeyOf(key), key);
  for (const all of [BANDS, TAGS, CHARMS]) for (const words of Object.values(all)) assert.match(words, /^[a-z ]+$/);
  for (const one of Object.values(METALS)) assert.ok(one.face && one.light && one.deep && one.text && one.name);
  assert.equal(wearWords("ruby.braid.heart.gold.bell"), "red, a braid of two cords, a heart in gold, a bell");
  assert.equal(collarOf("sky").style, "plain");
});
test("on both phones the newest counts, from an older app as well as from this one", () => {
  assert.equal(worn(pet()), "sky.plain.plate.gold.none");
  assert.equal(worn(pet({ collar: "ruby", wear: "rose.bow.heart.rosy.none" })), "rose.bow.heart.rosy.none");
  assert.equal(worn(pet(), care(true, { key: "ruby", wear: "rose.bow.heart.rosy.none", at: T + 5 }), care(false, { key: "plum", at: T + 9 })), "plum.plain.plate.gold.none");
  // A newer app's colour we don't know: about the right one.
  assert.equal(worn(pet(), care(true, { key: "leaf", wear: "moss.braid.heart", at: T + 5 })), "leaf.plain.plate.gold.none");
  assert.equal(worn(pet(), care(true, { key: "nothing", at: T + 5 })), "sky.plain.plate.gold.none");
});
test("what's saved has the older app's key beside it, and nothing is saved twice", () => {
  const items = [pet()], it = thePet(items);
  const body = careBody(it, caresOf(items, it, T * 1000), "collar", T * 1000, "mint.knit.fish.silver.bell");
  assert.deepEqual(body.collar, { key: "leaf", wear: "mint.knit.fish.silver.bell", at: T });
  assert.match(body.collar.key, /^[a-z0-9-]{1,40}$/);
  assert.equal(careBody(it, caresOf(items, it, T * 1000), "collar", T * 1000, "sky"), null);
  assert.equal(careBody(it, caresOf(items, it, T * 1000), "collar", T * 1000, "nothing"), null);
});
