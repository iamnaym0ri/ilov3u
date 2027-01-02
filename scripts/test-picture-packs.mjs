// The question cards' pictures: a pack is written and read (shared/picturePack.js), and the phone loads each one once, gets over a lost
// line, and puts away what no card shows (src/lib/pictureShelf.js).
import assert from "node:assert/strict";
import { test } from "node:test";
import { nameIn, packOf, placeIn, readPack, writePack } from "../shared/picturePack.js";
import { createShelf } from "../src/lib/pictureShelf.js";

const some = (n, seed = 1) => Array.from({ length: n }, (_, i) => ({ type: "image/webp", bytes: Uint8Array.from({ length: 20 + i }, (_, j) => (seed * 31 + i * 7 + j) % 256) }));

test("what's written is read again, and half a pack is none", () => {
  const pack = writePack(some(24));
  const read = readPack(pack);
  assert.equal(read.length, 24);
  assert.deepEqual([...read[23].bytes], [...some(24)[23].bytes]);
  assert.equal(readPack(pack.buffer).length, 24);
  for (const broken of [pack.subarray(0, 100), new Uint8Array(3), new TextEncoder().encode("<html>no</html>"), writePack([])]) assert.equal(readPack(broken), null);
  assert.deepEqual([packOf("012.07"), placeIn("012.07"), nameIn("012", 7), packOf("nonsense")], ["012", 7, "012.07", null]);
});

function phone({ fails = 0 } = {}) {
  const asked = [], store = new Map(), gone = [];
  let links = 0;
  const make = () => createShelf({
    ask: async (pack) => { asked.push(pack); if (fails-- > 0) throw new Error("no line"); return pack === "999" ? null : writePack(some(24, Number(pack))).buffer; },
    kept: { get: async (pack) => store.get(pack) ?? null, put: async (pack, bytes) => void store.set(pack, bytes) },
    link: () => `blob:${(links += 1)}`, unlink: (url) => gone.push(url), wait: async () => {},
  });
  return { make, asked, gone, store };
}

test("a pack is asked for once, by all of its pictures, and after that the phone has it", async () => {
  const it = phone(), shelf = it.make();
  assert.equal(shelf.now(["001.01"]), null);
  const [a, b] = await Promise.all([shelf.get(["001.01", "001.02", "002.03"]), shelf.get(["001.04"])]);
  assert.equal(a.length, 3);
  assert.equal(b.length, 1);
  assert.deepEqual(it.asked, ["001", "002"]);
  assert.deepEqual(shelf.now(["001.01", "001.02", "002.03"]), a);
  await it.make().get(["001.01"]); // (the app starts again)
  assert.equal(it.asked.length, 2);
});

test("a lost line is tried again; what isn't there is said", async () => {
  const it = phone({ fails: 2 }), shelf = it.make();
  assert.ok(await shelf.get(["003.01"]));
  assert.equal(it.asked.length, 3);
  assert.equal(await shelf.get(["999.01"]), null);
  assert.equal(await shelf.get(["003.77"]), null, "a place the pack doesn't have");
});

test("what no card shows is put away, what one shows stays", async () => {
  const it = phone(), shelf = it.make();
  const [first] = await shelf.get(["001.01"]);
  const off = shelf.hold(["001.01"]);
  for (let n = 2; n < 40; n += 1) await shelf.get([nameIn(String(n).padStart(3, "0"), 1)]);
  assert.ok(it.gone.length > 24 * 20);
  assert.ok(!it.gone.includes(first));
  off();
  await shelf.get(["050.01"]);
  assert.ok(it.gone.includes(first));
});
