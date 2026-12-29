// What's kept in our memories (src/lib/kept.js): all of a bundle, some of it, by one of them or by both.
import assert from "node:assert/strict";
import { test } from "node:test";
import { changedBody, isKept, keptMap, keptOf } from "../src/lib/kept.js";

let place = 0;
const item = (body, mine = true) => ({ id: `m${++place}`, kind: "memory", state: "open", mine, place, body: { parent: "p", ...body } });
const of = [0, 1, 2, 3, 4, 5];
const shelf = (items) => keptOf(keptMap(items).get("p"), of);
/** The items after a change, as the core would have them. */
const after = (items, change) => {
  const body = changedBody(items, "p", { of, ...change });
  return [...items.filter((one) => !one.mine), ...(body ? [item(body)] : [])];
};

test("a memory from before keeps the whole bundle", () => {
  assert.deepEqual(shelf([item({})]), of);
  assert.equal(isKept(keptMap([item({})]).get("p")), true);
});
test("one of six, then another, then all of them", () => {
  let items = after([], { parts: [2] });
  assert.deepEqual(items[0].body, { parent: "p", only: [2] });
  items = after(items, { parts: [0] });
  assert.deepEqual(shelf(items), [0, 2]);
  items = after(items, { parts: of });
  assert.deepEqual(items[0].body, { parent: "p" }, "all of it is said the way every phone knows");
});
test("taking one out of a whole bundle, and the last one", () => {
  let items = after([item({})], { keep: false, parts: [5] });
  assert.deepEqual(shelf(items), [0, 1, 2, 3, 4]);
  items = after(items, { keep: false, parts: [0, 1, 2, 3, 4] });
  assert.deepEqual(items, []);
});
test("what both keep stands there once", () => {
  const items = [item({ only: [1] }), item({ only: [1, 4] }, false)];
  assert.equal(keptMap(items).size, 1);
  assert.deepEqual(shelf(items), [1, 4]);
});
test("something only the other one keeps can be taken off one's own shelf, and put back", () => {
  let items = after([item({}, false)], { keep: false, parts: [3] });
  assert.deepEqual(shelf(items), [0, 1, 2, 4, 5]);
  // The other one's phone still has all of it.
  assert.deepEqual(shelf(items.map((one) => ({ ...one, mine: !one.mine }))), of);
  items = after(items, { parts: [3] });
  assert.deepEqual(shelf(items), of);
});
test("words and voice notes: all or nothing", () => {
  const theirs = [item({}, false)];
  const gone = changedBody(theirs, "p", { keep: false });
  assert.deepEqual(gone, { parent: "p", only: [], out: true });
  assert.equal(keptMap([...theirs, item(gone)]).size, 0);
  assert.deepEqual(changedBody([...theirs, item(gone)], "p", { keep: true }), { parent: "p" });
  assert.equal(changedBody([item({})], "p", { keep: false }), null);
  assert.equal(keptMap([item(gone)]).size, 0, "nothing left once the other one let it go too");
});
test("a whole bundle taken off, then one picture of it back", () => {
  let items = after([item({}, false)], { keep: false });
  assert.equal(keptMap(items).size, 0);
  items = after(items, { parts: [1] });
  assert.deepEqual(shelf(items), [1]);
});
test("odd bodies change nothing", () => {
  assert.equal(keptMap([{ kind: "memory", state: "open", mine: true, body: {} }, { kind: "memory", state: "deleted", mine: true, body: { parent: "p" } }, null]).size, 0);
  assert.deepEqual(shelf([item({ only: ["1", 2, null] })]), [2]);
});
