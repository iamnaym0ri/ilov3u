// The hold menu's quick reactions (src/world/chat/reactions.js): 💔 😭 🤭 🥺 ✨ 😍 💀
// by default, learning what each of them reacts with most; and the first emoji out of whatever the
// emoji keyboard typed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_REACTIONS, firstEmoji, quickReactions } from "../src/world/chat/reactions.js";

const reacted = (me, emojis) => emojis.map((emoji, i) => ({ id: String(i), reactions: { [me]: emoji, other: "😭" } }));

test("The defaults: heartbreak, crying, giggle, pleading, sparkles, heart eyes, skull", () => {
  assert.deepEqual(DEFAULT_REACTIONS, ["💔", "😭", "🤭", "🥺", "✨", "😍", "💀"]);
  assert.deepEqual(quickReactions([], "partnerA"), DEFAULT_REACTIONS);
});

test("The row learns: favourites (used twice or more) come first, most used first, still seven", () => {
  const row = quickReactions(reacted("partnerA", ["🫶", "🫶", "🫶", "😤", "😤", "🐱", "✨", "✨"]), "partnerA");
  assert.deepEqual(row, ["🫶", "✨", "😤", "💔", "😭", "🤭", "🥺"]);
  assert.equal(row.length, 7);
  assert(!row.includes("🐱"), "used once isn't a favourite yet");
  // Only partner A's own reactions count, and the red heart (a double-tap) never takes a place.
  assert.deepEqual(quickReactions(reacted("partnerA", ["♥", "♥", "❤️", "❤️"]), "partnerA"), DEFAULT_REACTIONS);
  assert.deepEqual(quickReactions(reacted("partnerB", ["🫶", "🫶"]), "partnerA"), DEFAULT_REACTIONS);
});

test("Partner A's current reaction on the held message is always in the row, so partner A can take it back", () => {
  const row = quickReactions([], "partnerA", "🦋");
  assert.equal(row.length, 7);
  assert(row.includes("🦋"));
  assert.equal(quickReactions([], "partnerA", "😭").filter((e) => e === "😭").length, 1);
});

test("The first whole emoji from the keyboard: skin tones, families and flags stay whole", () => {
  assert.equal(firstEmoji("🫶🏽"), "🫶🏽");
  assert.equal(firstEmoji("ok 👩‍❤️‍👨 yes"), "👩‍❤️‍👨");
  assert.equal(firstEmoji("🇸🇬"), "🇸🇬");
  assert.equal(firstEmoji("❤️"), "❤️");
  assert.equal(firstEmoji("hello"), null);
  assert.equal(firstEmoji(""), null);
});
