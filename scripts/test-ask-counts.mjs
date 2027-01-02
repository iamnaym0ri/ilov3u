// How much the question game is played: what the phone says after a sitting, and that there's nothing else in it (src/lib/askCounts.js).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { SETS, bookOf, keyAt } from "../src/lib/ask.js";
import { playedBody } from "../src/lib/askCounts.js";

const said = (key, n) => ({ id: `i${n}`, kind: "ask", state: "open", mine: true, createdAt: n, place: n, body: { question: key, pick: "i", setAt: n } });

test("how many of which deck, and how far these two are through it, in tenths", () => {
  const size = SETS.ml.words.length, half = Math.ceil(size / 2);
  const book = bookOf(Array.from({ length: half }, (_, i) => said(keyAt("ml", i), i + 1)));
  assert.deepEqual(playedBody(["ml-0001", "ml-0002", "ml-0002", "dp-0004"], book), { decks: { ml: { n: 2, far: 5 }, dp: { n: 1, far: 0 } } });
  assert.equal(playedBody([], book), null);
  assert.equal(playedBody(["zz-0001"], book), null);
});

test("the server's part writes no space, no person and no question", async () => {
  const text = await readFile(new URL("../server/lib/games.js", import.meta.url), "utf8");
  const part = text.slice(text.indexOf("export async function countCards"), text.indexOf("/** Puts the stickers"));
  assert.match(part, /gameStats/);
  assert.doesNotMatch(part, /spaceId|userId|question/i);
});
