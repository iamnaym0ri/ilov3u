// Our memories as a story by day (src/world/chat/memories/shelf.js): one kept thing is one row, and what the filter leaves.
import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_FILTER, dayWords, daysOf, filterOn, inOrder, mondayOf, monthsOf, pageOf, rowsOf, settled } from "../src/world/chat/memories/shelf.js";

const pic = (part, type = "image") => ({ part, type, url: `/m/${part}` });
const said = (parent, at, sender, snapshot, more = {}) => ({ parent, kind: "message", savedBy: "a", createdAt: "2026-12-28T12:00:00.000Z", snapshot: { at, sender, ...snapshot }, ...more });
const bundle = (parent, at, sender, items, more) => said(parent, at, sender, { kind: "image", media: { items } }, { of: items.length, ...more });
const list = [
  bundle("two", "2026-12-28T10:00:00.000Z", "a", [pic(0), pic(1)]),
  bundle("one", "2026-12-28T11:00:00.000Z", "a", [pic(0)]),
  bundle("mixed", "2026-12-27T11:00:00.000Z", "b", [pic(0), pic(1, "video"), pic(2)], { keptBy: ["b"] }),
  said("voice", "2026-12-27T12:00:00.000Z", "b", { kind: "voice", media: { url: "/m/v" } }),
  said("words", "2026-11-02T12:00:00.000Z", "a", { kind: "text", body: "hello" }, { keptBy: ["a", "b"] }),
];
const who = { me: "a", today: "2026-12-28" };
const keys = (tab, filter = {}) => rowsOf(list, tab, { ...NO_FILTER, ...filter }, who).map((row) => row.key);

test("two bundles of one day are two rows, the newest first", () => {
  const days = daysOf(rowsOf(list, "all", NO_FILTER, who));
  assert.deepEqual(days.map((day) => [day.day, day.rows.map((row) => row.key)]), [["2026-12-28", ["one", "two"]], ["2026-12-27", ["voice", "mixed"]], ["2026-11-02", ["words"]]]);
  assert.deepEqual(days[0].rows.map((row) => row.photos.length), [1, 2]);
});
test("a bundle with photos and films is one row; each of their tabs shows its own kind of it", () => {
  const of = (tab) => rowsOf(list, tab, NO_FILTER, who).filter((row) => row.key === "mixed").map((row) => [row.photos.length, row.films.length]);
  assert.deepEqual([of("all"), of("photo"), of("video"), of("voice")], [[[2, 1]], [[2, 0]], [[0, 1]], []]);
  assert.deepEqual([keys("voice"), keys("words"), keys("video")], [["voice"], ["words"], ["mixed"]]);
});
test("the filter: order, from, kept by, when, only bundles", () => {
  assert.deepEqual(keys("all", { order: "old" }), ["words", "mixed", "voice", "two", "one"]);
  assert.deepEqual(keys("all", { from: "them" }), ["voice", "mixed"]);
  assert.deepEqual(keys("all", { by: "them" }), ["mixed", "words"]);
  assert.deepEqual(keys("all", { by: "me" }), ["one", "two", "voice", "words"]);
  assert.deepEqual(keys("all", { when: "week" }), ["one", "two"]);
  assert.deepEqual(keys("all", { when: "month" }), ["one", "two", "voice", "mixed"]);
  assert.deepEqual(keys("all", { when: "2026-11" }), ["words"]);
  assert.deepEqual(keys("all", { bundles: true }), ["two", "mixed"]);
  assert.deepEqual(filterOn({ ...NO_FILTER, from: "me", bundles: true }), ["from", "bundles"]);
  assert.deepEqual(monthsOf(list), ["2026-12", "2026-11"]);
});
test("a day's words, and weeks start on Monday", () => {
  const named = (day) => dayWords(day, "2026-12-28");
  assert.deepEqual([named("2026-12-28"), named("2026-12-27"), named("2026-12-25"), named("2026-12-20"), named("2025-12-28")], [["today", "28 december"], ["yesterday", "27 december"], ["friday", "25 december"], ["20 december", "sunday"], ["28 december 2025", "sunday"]]);
  assert.deepEqual([mondayOf("2026-12-28"), mondayOf("2026-12-27")], ["2026-12-28", "2026-12-21"]);
});

// ---------- in pages (round 12) ----------

const keptAt = (parent, createdAt, place = createdAt) => [parent, { newest: { createdAt, place } }];
/** Reads all pages the way useMemories does: { parents, untils }. `was`: the marks they ended at before. */
function pages(kept, size, was = []) {
  const order = inOrder(new Map(kept));
  const out = [];
  let after = null;
  for (let i = 0; i < 50; i += 1) {
    const page = pageOf(order, { after, through: was[i], size });
    out.push(page);
    if (!page.left) break;
    after = page.through;
  }
  return { out, parents: out.map((page) => page.records.map(([parent]) => parent)), marks: out.map((page) => page.through) };
}
const some = ["a", "b", "c", "d", "e", "f", "g"].map((parent, i) => keptAt(parent, 100 - i * 10));

test("in pages: every kept thing once, the last kept first, and how many are still to come", () => {
  const { parents, out } = pages(some, 3);
  assert.deepEqual(parents, [["a", "b", "c"], ["d", "e", "f"], ["g"]]);
  assert.deepEqual(out.map((page) => [page.left, page.until]), [[4, 70], [1, 40], [0, null]]);
  assert.deepEqual(pages([], 3).parents, [[]]);
});
test("read again after one more was kept, or one was let go: the pages end where they ended, nothing twice and nothing lost", () => {
  const { marks } = pages(some, 3);
  assert.deepEqual(pages([keptAt("new", 200), ...some], 3, marks).parents, [["new", "a", "b", "c"], ["d", "e", "f"], ["g"]]);
  assert.deepEqual(pages(some.filter(([parent]) => parent !== "c"), 3, marks).parents, [["a", "b"], ["d", "e", "f"], ["g"]], "the one a page ended with is gone");
});
test("a row is shown once nothing that's still unread can come above it", () => {
  const rows = [{ at: "2026-12-28T10:00:00.000Z" }, { at: "2026-12-20T10:00:00.000Z" }];
  assert.equal(settled(rows, "2026-12-24T00:00:00.000Z").length, 1);
  assert.equal(settled(rows, null).length, 2, "all here");
  assert.equal(settled(rows, "2026-12-24T00:00:00.000Z", true).length, 0, "the oldest first: only once all are here");
});
