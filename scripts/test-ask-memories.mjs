// A question in our memories (round 14): one memory for both, with both answers, from the question game and from the daily question alike; and
// the shelf's other rows and the road along the memories don't trip over it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { bookOf as gameOf, isVote, setOf } from "../src/lib/ask.js";
import { bookOf as daysOf, questionWords } from "../src/lib/question.js";
import { NO_FILTER, atOf, monthsOf, passes, picturesOf, piecesOf, questionSnapshot, rowsOf, shelfOf, sortOf } from "../src/world/chat/memories/shelf.js";
import { piecesAlong } from "../src/world/me/us/roadKept.js";

const T = Date.parse("2027-03-01T10:00:00Z") / 1000;
let n = 0;
const item = (kind, mine, body, at) => ({ id: `i${++n}`, kind, mine, state: "open", createdAt: at, updatedAt: at, place: n, body: { ...body, setAt: at } });
const ask = (mine, question, more, at) => item("ask", mine, { question, ...(isVote(setOf(question)) ? { pick: "i" } : { text: "x" }), ...more }, at);
const memory = (parent, snapshot, more = {}) => ({ id: `m-${parent}`, parent, kind: "question", snapshot, savedBy: "me", keptBy: ["me"], createdAt: "2027-03-03T10:00:00.000Z", caption: "", ...more });

test("the question with both answers, when the second of them came", () => {
  const items = [ask(false, "dp-0002", { text: "the lake" }, T), ask(true, "dp-0002", { text: "rain" }, T + 3600)];
  const card = gameOf(items).cards.get("dp-0002");
  const snapshot = questionSnapshot(card);
  assert.equal(card.parent, items[0].id);
  assert.deepEqual([snapshot.at, snapshot.set, snapshot.question.key, snapshot.mine.text, snapshot.theirs.text, snapshot.same], ["2027-03-01T11:00:00.000Z", "dp", "dp-0002", "rain", "the lake", null]);
  assert.ok(snapshot.question.words);
  const vote = questionSnapshot(gameOf([ask(false, "ml-0002", { pick: "you" }, T), ask(true, "ml-0002", { pick: "i" }, T + 5)]).cards.get("ml-0002"));
  assert.deepEqual([vote.same, vote.mine.who, vote.theirs.who], [true, "me", "me"]);
  const sides = questionSnapshot(gameOf([ask(false, "tt-0002", { pick: "a" }, T), ask(true, "tt-0002", { pick: "b" }, T + 5)]).cards.get("tt-0002"));
  assert.ok(sides.question.a && sides.question.b && sides.same === false);
});
test("a day of the daily question is the same thing, and says its day", () => {
  const answer = (mine, text, at) => item("day_answer", mine, { day: "2027-02-27", question: "q-005", text }, at);
  const items = [answer(true, "soup", T - 90_000), answer(false, "bread", T)];
  const day = daysOf(items).days["2027-02-27"];
  assert.deepEqual([day.parent, day.ids], [items[0].id, [items[0].id, items[1].id]]);
  const snapshot = questionSnapshot(day, questionWords);
  assert.deepEqual([snapshot.set, snapshot.day, snapshot.question, snapshot.mine.text, snapshot.theirs.text], ["day", "2027-02-27", { key: "q-005", set: "day", words: questionWords("q-005") }, "soup", "bread"]);
});
test("nothing of it before both are in, or when this phone doesn't know the question", () => {
  const covered = gameOf([ask(false, "dp-0002", { text: "the lake" }, T)]).cards.get("dp-0002");
  assert.equal(questionSnapshot(covered), null);
  assert.equal(daysOf([item("day_answer", false, { day: "2027-02-27", question: "q-005", text: "x" }, T)]).days["2027-02-27"].parent, undefined);
  assert.equal(questionSnapshot(null), null);
  const newer = gameOf([ask(false, "dp-9000", {}, T), ask(true, "dp-9000", {}, T)]).cards.get("dp-9000");
  assert.equal(questionSnapshot(newer), null);
});
test("on the shelf: a tab of its own, in everything, from both of them; nothing else has to know it", () => {
  const snapshot = questionSnapshot(gameOf([ask(false, "dp-0002", { text: "the lake" }, T), ask(true, "dp-0002", { text: "rain" }, T + 3600)]).cards.get("dp-0002"));
  const one = memory("i1", snapshot);
  const letter = { id: "m2", parent: "l1", kind: "letter", savedBy: "them", keptBy: ["them"], createdAt: "2027-03-02T10:00:00.000Z", snapshot: { sender: "them", at: "2027-02-01T10:00:00.000Z", title: "t", body: "b" } };
  const photo = { id: "m3", parent: "p1", kind: "message", savedBy: "me", keptBy: ["me"], createdAt: "2027-03-02T10:00:00.000Z", parts: [0], of: [0], snapshot: { sender: "me", at: "2027-01-01T10:00:00.000Z", kind: "image", media: { items: [{ part: 0, type: "image", url: "u" }] } } };
  const all = [one, letter, photo];
  assert.deepEqual([shelfOf(one), sortOf(one)], ["questions", "question"]);
  assert.deepEqual(rowsOf(all, "all").map((row) => row.kind), ["question", "words", "pictures"]);
  assert.deepEqual(rowsOf(all, "question").map((row) => row.key), ["i1"]);
  for (const tab of ["photo", "video", "voice", "words"]) assert.ok(!rowsOf(all, tab).some((row) => row.key === "i1"), tab);
  const who = { me: "me", today: "2027-03-03" };
  for (const from of ["me", "them"]) assert.ok(passes(one, { ...NO_FILTER, from }, who), `from ${from}: it's from both`);
  assert.ok(passes(one, { ...NO_FILTER, by: "me" }, who) && !passes(one, { ...NO_FILTER, by: "them" }, who) && !passes(one, { ...NO_FILTER, bundles: true }, who));
  assert.deepEqual([atOf(one), monthsOf(all)[0]], ["2027-03-01T11:00:00.000Z", "2027-03"]);
  assert.deepEqual([picturesOf(one), piecesOf([one])], [[], []]);
  assert.deepEqual(piecesAlong(all, "me").map((piece) => piece.memory.id), ["m3"]);
});
