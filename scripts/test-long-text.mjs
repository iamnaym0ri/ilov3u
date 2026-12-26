// A long message goes as several, and nothing they wrote is lost (round 2). Plus a song's short parts.
import test from "node:test";
import assert from "node:assert/strict";
import { partsOf } from "../src/world/chat/longText.js";
import { clipOf, clipToKeep } from "../shared/shrine.js";

const words = (text) => text.replace(/\s+/g, " ").trim();

test("4,000 is one message; more is cut where a paragraph, a sentence or a word ends", () => {
  assert.equal(partsOf("a".repeat(4000), 4000).length, 1);
  const letter = Array.from({ length: 120 }, (_, i) => `Sentence ${i} is about you, and it goes on for a while so there is enough of it.${i % 5 === 4 ? "\n\n" : " "}`).join("").trim();
  const parts = partsOf(letter, 4000);
  assert.ok(parts.length >= 3 && parts.every((part) => part.length <= 4000 && part));
  assert.ok(parts.every((part) => /[.]$/.test(part)), "each ends with a sentence");
  assert.equal(words(parts.join(" ")), words(letter));
});

test("without a space it's cut at the limit, never through an emoji", () => {
  const text = "a" + "\u{1F497}".repeat(4000);
  const parts = partsOf(text, 4000);
  assert.equal(parts.join(""), text);
  assert.ok(parts.every((part) => part.length <= 4000 && part.isWellFormed()));
});

test("a song's 5, 10 or 20 seconds are kept in a shape the app before this one reads as 15", () => {
  for (const length of [5, 10, 20]) {
    const kept = clipToKeep({ start: 12, length });
    assert.deepEqual(kept, { start: 12, length: 15, seconds: length });
    assert.equal(clipOf(kept).length, length);
  }
  assert.equal(clipToKeep({ start: 0, length: 30 }).seconds, undefined);
});
