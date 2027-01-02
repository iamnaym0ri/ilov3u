// The paywall's table and its picture (src/world/plus): every number out of the lists the choosers themselves show, every free thing in
// the picture free and every plus thing plus, nothing of the owner's table left out, and when it may open by itself.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { test } from "node:test";

// node knows no JSX: the pictures are let in first (test-support/jsx-hooks.mjs).
register("./test-support/jsx-hooks.mjs", import.meta.url);

const at = (path) => import(new URL(`../${path}`, import.meta.url));
const { FOR_GOOD, MENDING, PARTS, PROMISES, PROPOSED, rowsIn } = await at("src/world/plus/table.js");
const { NIGHT_AND_DAY } = await at("src/world/plus/nightAndDay.js");
const limits = await at("shared/limits.js");
const letters = await at("shared/letters.js");
const shrine = await at("shared/shrine.js");
const chat = await at("src/world/chat/theme/list.js");
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const rows = (key) => rowsIn(PARTS.find((part) => part.key === key));
const row = (key, what) => rows(key).find(([name]) => name === what);
const free = (list, key) => Boolean(list.find((one) => one.key === key)?.free);

test("every part has rows, every row says what it is, and plus never gives less than free", () => {
  assert.deepEqual(PARTS.map((part) => part.key), ["signals", "mail", "shrine", "chat", "us", "widgets", "play", "emoji", "room"]);
  for (const part of PARTS) {
    assert.ok(rowsIn(part).length, part.key);
    for (const [what, yours, more] of rowsIn(part)) {
      assert.ok(what.length > 3 && what === what.toLowerCase() && !/[–—-]/.test(what), what);
      assert.ok(more, `${what}: plus has it`);
      if (typeof yours === "number" && typeof more === "number") assert.ok(more >= yours, what);
      if (yours === true) assert.equal(more, true, what);
    }
  }
});

test("the numbers are the app's own", () => {
  assert.deepEqual(row("mail", "letter papers").slice(1), [letters.PAPERS.filter((one) => one.free).length, letters.PAPERS.length]);
  assert.equal(row("mail", "letter papers")[1], limits.FREE_LIMITS.papers);
  assert.equal(row("mail", "notes in your person’s jar")[1], limits.FREE_LIMITS.jarNotes);
  assert.equal(row("mail", "letters waiting for their day")[1], limits.FREE_LIMITS.lockedLetters);
  assert.deepEqual(row("shrine", "things on the board").slice(1), [limits.SHRINE_LIMITS.pins, limits.SHRINE_LIMITS.paidPins]);
  assert.deepEqual(row("shrine", "frames").slice(1), [shrine.FRAMES.filter((one) => one.free).length, shrine.FRAMES.length]);
  assert.deepEqual(row("chat", "themes").slice(1), [limits.LOOK_LIMITS.themes.length, chat.THEMES.length]);
  assert.deepEqual(row("chat", "bubbles").slice(1), [limits.LOOK_LIMITS.bubbles.length, chat.BUBBLES.length]);
  assert.deepEqual(row("emoji", "your own, for the two of you").slice(1), [limits.EMOJI_FREE, limits.EMOJI_PLUS]);
  assert.deepEqual(row("room", "for your photos and videos, together").slice(1), ["1 GB", "20 GB"]);
  assert.match(MENDING.more, new RegExp(`^${limits.FREE_MENDS} free`));
  // The signals: the same four are free as in the app.
  assert.deepEqual(limits.FREE_SIGNALS, ["thinking", "hug", "night", "eat"]);
  assert.deepEqual(row("signals", "thinking of you, hug, night, eat").slice(1), [true, true]);
  assert.deepEqual(row("signals", "signals you design yourselves").slice(1), [false, `${limits.SIGNAL_LIMITS.paid} each`]);
});

test("the question game's rows are a proposal with one switch, and what isn't in the app is never shown", () => {
  const play = PARTS.find((part) => part.key === "play");
  assert.equal(play.rows.filter((one) => one.proposal).length, 3);
  const said = rowsIn(play).map(([what]) => what);
  assert.ok(!said.some((what) => /pictures/.test(what)));
  assert.equal(said.some((what) => /question/.test(what)), PROPOSED.shown);
});

test("free's good sides are all there, and no price is typed anywhere", () => {
  assert.deepEqual(FOR_GOOD.map((one) => one.key), ["talk", "draw", "road", "pet", "ask", "safe"]);
  assert.equal(PROMISES.length, 3);
  for (const file of ["table.js", "Table.jsx", "Paywall.jsx", "First.jsx", "plans.js", "words.js"]) assert.doesNotMatch(read(`src/world/plus/${file}`), /[$€£]\s?\d|\d[.,]99/, file);
});

test("night and day: everything on the free side is free, and everything else on the day's side is plus", () => {
  const { free: night, plus: day } = NIGHT_AND_DAY;
  const lists = (side) => [
    ["place", shrine.BACKGROUNDS, side.place],
    ["frame", shrine.FRAMES, side.frame],
    ["effect", shrine.EFFECTS, side.name.effect],
    ["colour", shrine.COLOURS, side.name.colour],
    ["candle", shrine.CANDLES, side.candle],
    ["paper", letters.PAPERS, side.letter.paper],
    ["seal", letters.SEALS, side.letter.seal],
    ["theme", chat.THEMES, side.chat.theme],
    ["bubble", chat.BUBBLES, side.chat.bubble],
    ["behind it", chat.BACKGROUNDS, side.chat.background],
    ...side.gifts.map(([gift]) => ["gift", shrine.OFFERINGS, gift]),
  ];
  for (const [what, list, key] of lists(night)) assert.ok(list.some((one) => one.key === key) && free(list, key), `${what} ${key} is free`);
  for (const [what, list, key] of lists(day)) assert.ok(list.some((one) => one.key === key) && !free(list, key), `${what} ${key} is plus`);
  for (const side of [night, day]) {
    assert.ok(free(shrine.FONTS, side.name.font));
    assert.ok(free(letters.LETTER_FONTS, side.letter.font));
  }
  assert.equal(night.letter.words, day.letter.words, "the same love on both sides");
});

test("by itself it opens once, for the one who starts, without plus, and only with the store's plans already here", async () => {
  const { mayOffer } = await at("src/world/plus/open.js");
  const good = { on: true, joining: false, space: false, said: false, plus: { on: false }, plans: [{}] };
  assert.ok(mayOffer(good));
  for (const no of [{ on: false }, { joining: true }, { space: true }, { said: true }, { plus: { on: true } }, { plus: null }, { plans: null }, { plans: [] }]) assert.ok(!mayOffer({ ...good, ...no }), JSON.stringify(no));
  assert.ok(!mayOffer({ ...good, on: undefined }), "off in this build");
  const gate = read("src/world/onboarding/AccountGate.jsx");
  assert.match(gate, /const FirstOffer = PLUS_ON \? lazy/, "with plus off it isn't in the build");
});
