// The picture cards of the question game (src/lib/ask.js, askItems.js): what each would take, what they think the other takes, and where
// these cards come in the mix. The pictures themselves: test-picture-packs.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { IN_PACK, SETS, askBody, bookOf, isAsk, keyAt, orderOf, questionOf, seedOf, setOf } from "../src/lib/ask.js";

const item = (mine, text, n, more = {}) => ({ id: `i${n}`, kind: "ask", state: "open", mine, createdAt: n, place: n, body: { question: "pc-0001", text, setAt: n, ...more } });

test("an answer is two of the four, in words every core out there takes", () => {
  assert.deepEqual(askBody({ question: "pc-0001", text: "24" }, 5000), { question: "pc-0001", text: "24", setAt: 5 });
  for (const text of ["", "2", "25", "04", "242", "a lamp"]) assert.equal(askBody({ question: "pc-0001", text }), null, text);
  assert.ok(isAsk(item(true, "11", 1)) && !isAsk(item(true, "91", 1)));
  assert.equal(askBody({ question: "pc-0001", pick: "skip" }, 5000).pick, "skip");
});

test("theirs stays covered until mine is in; then it shows who knew whom", () => {
  const waits = bookOf([item(false, "31", 1)]).cards.get("pc-0001");
  assert.deepEqual([waits.theirs, waits.waits, waits.knew], [{ covered: true }, "me", undefined]);
  assert.ok(!JSON.stringify(waits).includes("31"));
  const card = (mine, theirs) => bookOf([item(false, theirs, 1), item(true, mine, 2)]).cards.get("pc-0001");
  const a = card("23", "31");
  assert.deepEqual([a.mine.takes, a.mine.guess, a.theirs.takes, a.theirs.guess], [2, 3, 3, 1]);
  assert.deepEqual([a.same, a.knew, a.mine.text], [false, { me: true, them: false }, ""]);
  assert.deepEqual([card("44", "44").same, card("44", "44").knew], [true, { me: true, them: true }]);
  // The partner's phone sees the same from the other side.
  const b = bookOf([item(true, "31", 1), item(false, "23", 2)]).cards.get("pc-0001");
  assert.deepEqual(b.knew, { me: false, them: true });
});

test("they come after everything that was there before, two in ten, and each once", () => {
  const seed = seedOf("a", "b"), words = (n) => Array.from({ length: n }, (_, i) => `w${i}`);
  const old = { ml: { words: words(60), editions: [60] }, fn: { words: words(40), editions: [40] }, dp: { words: words(20), editions: [20] } };
  const sets = { ...old, pc: { words: words(30), editions: [0, 30] } };
  const [before, now] = [orderOf("mix", seed, old), orderOf("mix", seed, sets)];
  assert.deepEqual(now.slice(0, before.length), before);
  assert.equal(now.filter((key) => setOf(key) === "pc").length, 30);
  assert.equal(new Set(now).size, now.length);
  // With all seven decks: ten cards, and two of them have pictures.
  const all = { ...Object.fromEntries(Object.keys(SETS).map((set) => [set, { words: words(80), editions: [40, 40] }])), pc: { words: words(30), editions: [0, 30] } };
  const first = orderOf("mix", seed, all).slice(280, 290).map(setOf);
  assert.equal(first.filter((set) => set === "pc").length, 2);
  assert.notEqual(first[0], "pc");
  assert.equal(keyAt("pc", 0), "pc-0001");
});

test("cards of one pack of pictures come one after the other, in every couple's own order", () => {
  const sets = { pc: { words: Array.from({ length: 40 }, (_, i) => `w${i}`), editions: [0, 40] } }, packOf = (key) => Math.floor((Number(key.slice(3)) - 1) / IN_PACK);
  const [one, two] = ["a~b", "a~c"].map((seed) => orderOf("pc", seed, sets));
  assert.equal(new Set(one).size, 40);
  assert.notDeepEqual(one, two);
  for (const order of [one, two, orderOf("mix", "a~b", sets)]) assert.equal(order.filter((key, i) => i && packOf(key) !== packOf(order[i - 1])).length, 6);
  assert.notDeepEqual(one.map(packOf), one.map(packOf).toSorted((a, b) => a - b));
});

test("the library: a short question, four different pictures with their names, none of them twice", { skip: !SETS.pc }, () => {
  const { words, editions } = SETS.pc, seen = new Set();
  assert.equal(editions[0], 0);
  assert.equal(editions.reduce((a, b) => a + b, 0), words.length);
  words.forEach((_, i) => {
    const { key, words: asks, pictures, labels } = questionOf(keyAt("pc", i));
    assert.ok(asks.length <= 60 && /^[a-zé ,’…-]+\?$/.test(asks) && !seen.has(asks), `${key} ${asks}`);
    seen.add(asks);
    assert.equal(new Set(pictures).size, 4, key);
    for (const [n, name] of pictures.entries()) {
      assert.match(name, /^\d{3}\.\d{2}$/, key);
      assert.ok(!seen.has(name), `${key} ${name}`);
      seen.add(name);
      assert.ok(labels[n].length >= 3 && labels[n].length <= 32 && /^[a-zé ’-]+$/.test(labels[n]), `${key} ${labels[n]}`);
    }
  });
});
