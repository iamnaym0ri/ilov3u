// Round 7: signals of one's own (any emoji, any colour), and the recorder's lines.
import { test } from "node:test";
import assert from "node:assert/strict";
import { itemOfMessage, namedSignals, signalKindBody } from "../src/lib/chatItems.js";
import { namedTap } from "../shared/taps.js";
import { oneEmoji } from "../src/world/chat/oneEmoji.js";
import { loudness } from "../src/world/chat/loudness.js";
import { placesOf, putIn } from "../src/lib/widgetPlaces.js";

test("whatever the keyboard gives, one emoji is taken, whole; letters aren't", () => {
  for (const each of ["🦦", "❤️", "👩‍❤️‍👩", "🇸🇰", "👍🏽", "☕️", "1️⃣", "🏴‍☠️"]) assert.equal(oneEmoji(` ${each} `), each);
  assert.equal(oneEmoji("🫶🦦"), "🦦", "the one typed last");
  assert.equal(oneEmoji("hi 🌸!"), "🌸");
  for (const none of ["", "  ", "a", "7", "#", null, undefined]) assert.equal(oneEmoji(none), "");
});

test("a signal's own colour travels with it; without one nothing is said", () => {
  assert.deepEqual(signalKindBody({ name: " otters ", emoji: "🦦", sound: "hug", colour: "#5EEEA9" }), { name: "otters", emoji: "🦦", sound: "hug", colour: "#5eeea9" });
  for (const colour of [undefined, null, "", "red", "#fff", "#12345g", "url(x)"]) assert.equal("colour" in signalKindBody({ name: "a", emoji: "🌸", sound: "hug", colour }), false);
  const kind = { id: "k1", kind: "signal_kind", state: "open", mine: true, body: { name: "otters", emoji: "🦦", sound: "hug", colour: "#5eeea9" } };
  const [named] = namedSignals([kind, { ...kind, id: "k2", body: { name: "old", emoji: "🌸", sound: "hug" } }]);
  assert.equal(named.colour, "#5eeea9");
  assert.equal("colour" in namedSignals([{ ...kind, body: { ...kind.body, colour: "javascript:1" } }])[0], false);
  const sent = itemOfMessage({ kind: "tap", body: "k1", clientId: "c", signal: named });
  assert.deepEqual([sent.body.name, sent.body.colour], ["otters", "#5eeea9"]);
  assert.equal(namedTap("k1", named).colour, "#5eeea9");
  assert.equal("colour" in namedTap("k1", { name: "old", emoji: "🌸" }), false);
});

test("the lines: nothing in silence, a whisper is seen, a shout never leaves the field", () => {
  const wave = (loud) => Uint8Array.from({ length: 1024 }, (_, i) => Math.round(128 + Math.sin(i / 7) * 127 * loud));
  assert.equal(loudness(new Uint8Array(1024).fill(128)), 0);
  assert.ok(loudness(wave(0.03)) > 0.1 && loudness(wave(0.03)) < 0.4);
  assert.ok(loudness(wave(0.2)) > 0.5);
  assert.ok(loudness(wave(1)) <= 1);
});

test("the widget's places: always full, no signal twice, and a place changes hands", () => {
  assert.deepEqual(placesOf([], 4), ["thinking", "love", "hug", "kiss"]);
  assert.deepEqual(placesOf(undefined, 6), ["thinking", "love", "hug", "kiss", "miss", "night"]);
  assert.deepEqual(placesOf(["night", "own1", "hug", "gone"], 4, ["own1"]), ["night", "own1", "hug", "thinking"], "one that's gone gives its place away");
  assert.deepEqual(placesOf(["hug", "hug", "eat"], 4), ["hug", "eat", "thinking", "love"]);
  const four = placesOf([], 4);
  assert.deepEqual(putIn(four, 1, "night"), ["thinking", "night", "hug", "kiss"]);
  assert.deepEqual(putIn(four, 0, "kiss"), ["kiss", "love", "hug", "thinking"], "the two change places");
  assert.deepEqual(putIn(four, 2, "hug"), four);
  for (let i = 0; i < 6; i++) for (const s of ["thinking", "love", "hug", "kiss", "miss", "night", "eat"]) assert.equal(new Set(putIn(placesOf([], 6), i, s)).size, 6);
});
