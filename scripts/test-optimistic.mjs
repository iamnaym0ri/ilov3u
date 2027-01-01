// #445 A5: everything happens at once (src/lib/optimistic.js). A change shows before any work;
// the work goes behind, in order; the same change twice while it's on its way is one; a failure is
// undone and told with a retry; a read mid-way never takes a change back.
import test from "node:test";
import assert from "node:assert/strict";
import { createOptimistic, isTemp, keyOf, tellTrouble, timings, troubleNow } from "../src/lib/optimistic.js";
import { readFileSync } from "node:fs";

function harness(seed = []) {
  let real = [...seed];
  let shown = [...seed];
  const gates = [];
  const o = createOptimistic({ read: async () => [...real], put: (list) => (shown = list), current: () => shown });
  const add = (thing, { fail = false } = {}) =>
    o.act({
      what: "pin",
      key: keyOf("pin", { thing }),
      apply: (list, temp) => [...list, { id: temp, thing }],
      work: () =>
        new Promise((resolve, reject) => {
          gates.push(() => {
            if (fail) return reject(new Error("offline"));
            const id = `real-${thing}`;
            real.push({ id, thing });
            resolve(id);
          });
        }),
    });
  return { o, add, gates, shown: () => shown, setReal: (next) => (real = next) };
}
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

test("a change shows at once, before any work, and the real item takes its place after", async () => {
  const h = harness([{ id: "a", thing: "old" }]);
  const temp = await h.add("wishlist");
  assert.ok(isTemp(temp));
  assert.deepEqual(h.shown().map((i) => i.thing), ["old", "wishlist"], "in the same frame");
  await tick();
  assert.equal(h.gates.length, 1, "the work has started behind it");
  h.gates.shift()();
  await h.o.settled();
  assert.deepEqual(h.shown().map((i) => i.id), ["a", "real-wishlist"]);
  assert.ok(timings.at(-1).confirmed >= 0);
});

test("the same change again while it's on its way is one: the wishlist can't be pinned seven times", async () => {
  const h = harness();
  const first = await h.add("wishlist");
  for (let i = 0; i < 6; i++) assert.equal(await h.add("wishlist"), first);
  assert.equal(h.shown().length, 1);
  await tick();
  assert.equal(h.gates.length, 1, "one piece of work");
  h.gates.shift()();
  await h.o.settled();
  assert.equal(h.shown().length, 1);
});

test("a read mid-way never takes a change back; a failure is undone and told, with a retry", async () => {
  const h = harness();
  await h.add("note", { fail: true });
  assert.equal(h.shown().length, 1);
  // A fresh read (the screen's interval) while it's on its way: still there.
  const read = await h.o.read();
  assert.deepEqual(read.map((i) => i.thing), ["note"]);
  await tick();
  h.gates.shift()();
  await h.o.settled();
  assert.deepEqual(h.shown(), [], "undone");
  // What the note says (shared/UndoNote.jsx reads it).
  const source = readFileSync(new URL("../src/lib/optimistic.js", import.meta.url), "utf8");
  assert.match(source, /tellTrouble\(\{ words: error\?\.words \?\? failWords, retry: error\?\.isFinal \? null : \(\) => act\(\{ what, key, apply, before, work, failWords \}\) \}\)/);
  tellTrouble(null);
});

test("changes go in order: an edit of something just made waits for it, and names its real id", async () => {
  const h = harness();
  const temp = await h.add("list");
  const edits = [];
  await h.o.act({ what: "edit", apply: (list) => list, work: async (real) => edits.push(real(temp)) });
  await tick();
  assert.deepEqual(edits, [], "not before the pin exists");
  h.gates.shift()();
  await h.o.settled();
  assert.deepEqual(edits, ["real-list"]);
});

test("several saves fail at once: one note, and \"try again\" tries them all (lists/152)", () => {
  const tried = [];
  tellTrouble(null);
  tellTrouble({ words: "that didn’t save", retry: () => tried.push("photo") });
  tellTrouble({ words: "that didn’t save", retry: () => tried.push("name") });
  const note = troubleNow();
  note.retry();
  assert.deepEqual(tried, ["photo", "name"]);
  tellTrouble(null);
  tellTrouble({ words: "that didn’t save", retry: () => tried.push("song") });
  troubleNow().retry();
  assert.deepEqual(tried, ["photo", "name", "song"], "answered or put away, the old ones are gone");
  tellTrouble(null);
});

test("the shrine's changes are made this way, and the app shows what didn't save", () => {
  const shrine = readFileSync(new URL("../src/lib/shrine.js", import.meta.url), "utf8");
  for (const action of ["lightCandle", "leaveOffering", "addPin", "addWish", "react", "setHero", "setLook", "setBio", "addSong", "comment"]) assert.match(shrine, new RegExp(`${action}\\([^)]*\\) \\{[\\s\\S]*?o\\.act\\(`), action);
  assert.doesNotMatch(shrine, /await refresh\(\);\s*return id;/, "no action waits for the shrine to read again");
  assert.match(readFileSync(new URL("../src/world/WorldShell.jsx", import.meta.url), "utf8"), /<UndoNote \/>/);
});
