// The daily surprise pushes' lines (phase 6d, server/content/pushLines.js): about thirty, short,
// English, neutral. No wellness advice, nothing suggestive, nothing personal; each one opens one of
// the app's own screens and passes the planner's approval. A day carries three different ones, the
// same for everyone that day.
import "./test-support/test-env.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";

const { PUSH_LINES, PUSH_TITLE } = await import("../server/content/pushLines.js");
const { DAY_PUSHES, DAY_VERSION, composeDay, dayPushes } = await import("../server/engine/day.js");
const { isApprovedPush } = await import("../server/push/approved.js");

const WELLNESS = /\b(breath\w*|hydrat\w*|water|sleep\w*|rest|meditat\w*|mindful\w*|stress\w*|anxi\w*|therap\w*|health\w*|self-care|wellness|wellbeing|well-being|exercise|workout|calm|relax\w*|mental|mood|heal\w*|diet|vitamin\w*)\b/i;
const SUGGESTIVE = /\b(bed|tonight|naughty|sexy|hot|spicy|steamy|kiss\w*|cuddl\w*|naked|undress\w*|flirt\w*|tease|desire|lust|body|touch\w*|wink|😉|😏|🍑|🍆)\b/i;

test("About thirty lines, each short, English and different", () => {
  assert.ok(PUSH_LINES.length >= 28 && PUSH_LINES.length <= 35, String(PUSH_LINES.length));
  assert.equal(new Set(PUSH_LINES.map((l) => l.body)).size, PUSH_LINES.length, "no repeats");
  assert.ok(PUSH_TITLE.length <= 60);
  for (const { body } of PUSH_LINES) {
    assert.ok(body.length >= 10 && body.length <= 60, `${body.length}: ${body}`);
    assert.match(body, /^[A-Za-z0-9 ,.'’?!:-]+$/, `plain English: ${body}`);
    assert.match(body, /^[A-Z]/, body);
  }
});

test("No wellness advice, nothing suggestive, no names", () => {
  for (const { body } of PUSH_LINES) {
    assert.doesNotMatch(body, WELLNESS, body);
    assert.doesNotMatch(body, SUGGESTIVE, body);
    // The same line goes to everyone, so it never claims something happened: nothing "waiting",
    // "new" or "for you" (content pushes carry no words: test-jars.mjs), and no "quiet" space.
    assert.doesNotMatch(body, /\b(waiting|new|arrived|sent you|for you|quiet|missed)\b/i, body);
    // Only "your partner" or "them": never a name, a pet name or "babe".
    assert.doesNotMatch(body, /\b(babe|baby|honey|darling|sweetheart|love you|my love)\b/i, body);
  }
});

test("Each opens one of the app's screens and passes the planner's approval", () => {
  for (const line of PUSH_LINES) {
    assert.ok(["/world", "/world/letters", "/world/play", "/world/art"].includes(line.navigate), line.body);
    assert.ok(isApprovedPush({ ...line, version: DAY_VERSION, title: PUSH_TITLE }), line.body);
  }
  // A payload from before the lines (version 1) isn't approved any more.
  assert.equal(isApprovedPush({ ...PUSH_LINES[0], version: 1, title: PUSH_TITLE }), false);
});

test("A day carries three different lines, the same for everyone that day, and the days vary", () => {
  assert.equal(DAY_PUSHES, 3);
  const seen = new Set();
  for (let d = 1; d <= 60; d++) {
    const day = `2027-02-${String(((d - 1) % 28) + 1).padStart(2, "0")}`.replace("2027-02", d > 28 ? "2027-03" : "2027-02");
    const pushes = dayPushes(day);
    assert.equal(pushes.length, 3);
    assert.equal(new Set(pushes.map((p) => p.body)).size, 3, day);
    assert.deepEqual(dayPushes(day), pushes, "the same for everyone that day");
    assert.deepEqual(composeDay(day).pushes, pushes);
    for (const p of pushes) {
      assert.ok(isApprovedPush(p));
      assert.equal(p.title, PUSH_TITLE);
      seen.add(p.body);
    }
  }
  assert.ok(seen.size >= 25, `the days vary: ${seen.size} lines in 60 days`);
});
