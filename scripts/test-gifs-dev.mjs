// The development GIF fixture (5b Unresolved 8; KLIPY-shaped since phase 6c): a development or test
// server with no KLIPY_APP_KEY tells the phone to use its fixture (GET /api/me/klipy answers
// `{ fixture: true }`), and POST /api/me/klipy/fixture answers from scripts/fixtures/klipy-search.json
// in KLIPY's own shape, so the picker works locally. Its GIFs are drawn by
// scripts/fixtures/make-klipy-fixture.mjs and carried as data: URLs: no third-party media, nothing
// fetched. Through the real API in test mode, PGlite, the network switched off.
import "./test-support/test-env.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";
import { fixture, TITLES } from "./fixtures/make-klipy-fixture.mjs";

process.env.KLIPY_APP_KEY = "";
let fetched = 0;
globalThis.fetch = () => {
  fetched++;
  throw new Error("External network is disabled in these tests");
};

const { client } = await testDb();
const { default: app } = await import("../server/app.js");
const { searchGifs } = await import("../src/lib/gifs.js");
/** Our API as the picker asks it. */
const api = async (route, { method = "GET", body, auth } = {}) => {
  const response = await app.request(`/api${route}`, { method, headers: { "x-ilov3u": "1", authorization: auth, ...(body ? { "content-type": "application/json" } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  const data = await response.json();
  if (!response.ok) throw Object.assign(new Error(data.message), { status: response.status });
  return data;
};

/** A small GIF89a reader: every frame's colour indices (LZW decoded), so the fixture is proven drawable. */
function readGif(buf) {
  assert.equal(buf.subarray(0, 6).toString(), "GIF89a");
  const width = buf.readUInt16LE(6);
  const height = buf.readUInt16LE(8);
  let at = 13 + (buf[10] & 0x80 ? 3 * 2 ** ((buf[10] & 7) + 1) : 0);
  const frames = [];
  let loops = false;
  while (buf[at] !== 0x3b) {
    if (buf[at] === 0x21) {
      if (buf[at + 1] === 0xff && buf.subarray(at + 3, at + 14).toString() === "NETSCAPE2.0") loops = true;
      at += 2;
      while (buf[at]) at += buf[at] + 1;
      at++;
      continue;
    }
    assert.equal(buf[at], 0x2c, "an image descriptor");
    const w = buf.readUInt16LE(at + 5);
    const h = buf.readUInt16LE(at + 7);
    const minSize = buf[at + 10];
    at += 11;
    const data = [];
    while (buf[at]) {
      data.push(...buf.subarray(at + 1, at + 1 + buf[at]));
      at += buf[at] + 1;
    }
    at++;
    const clear = 1 << minSize;
    let size = minSize + 1;
    let dict = [];
    const reset = () => {
      dict = Array.from({ length: clear + 2 }, (_, i) => (i < clear ? [i] : null));
      size = minSize + 1;
    };
    reset();
    const out = [];
    let prev = null;
    for (let bit = 0; bit + size <= data.length * 8; ) {
      let code = 0;
      for (let b = 0; b < size; b++, bit++) code |= ((data[bit >> 3] >> (bit & 7)) & 1) << b;
      if (code === clear) {
        reset();
        prev = null;
        continue;
      }
      if (code === clear + 1) break;
      const entry = code < dict.length ? dict[code] : [...prev, prev[0]];
      out.push(...entry);
      if (prev) dict.push([...prev, entry[0]]);
      if (dict.length === 1 << size && size < 12) size++;
      prev = entry;
    }
    assert.equal(out.length, w * h, "a whole frame");
    frames.push(out);
  }
  return { width, height, frames, loops };
}
const gifOf = (url) => {
  assert.match(url, /^data:image\/gif;base64,/);
  return readGif(Buffer.from(url.slice(url.indexOf(",") + 1), "base64"));
};

try {
  const auth = await bearer("partnerA");
  const ask = (route, options = {}) => api(route, { ...options, auth });
  /** A page as the picker gets it (src/lib/gifs.js searchGifs, fixture mode). */
  const page = async (q = "", n = 1) => searchGifs({ q, page: n }, { config: await ask("/me/klipy"), api: ask, production: false, native: false });

  await test("With no KLIPY key, a test server hands out the fixture: 24 a page, then the rest", async () => {
    assert.deepEqual(await ask("/me/klipy"), { fixture: true, privateMode: false });
    const raw = await ask("/me/klipy/fixture", { method: "POST", body: {} });
    assert.equal(raw.result, true);
    assert.deepEqual([raw.data.current_page, raw.data.per_page, raw.data.has_next, raw.data.data.length], [1, 24, true, 24]);
    const first = await page();
    assert.equal(first.gifs.length, 24);
    assert.equal(first.next, 2);
    const rest = await page("", 2);
    assert.equal(rest.gifs.length, TITLES.length - 24);
    assert.equal(rest.next, null);
    const all = [...first.gifs, ...rest.gifs];
    assert.equal(new Set(all.map((g) => g.slug)).size, TITLES.length);
    for (const gif of all) {
      assert.deepEqual([gif.width, gif.height, gif.preview.width, gif.preview.height, gif.mime], [64, 48, 64, 48, "image/gif"]);
      assert.ok(gif.preview.url && gif.still && gif.slug.startsWith("dev-"));
    }
    assert.equal(fetched, 0, "KLIPY is never asked");
    await assert.rejects(ask("/me/klipy/fixture", { method: "POST", body: { q: "x", where: "here" } }), (e) => e.status === 400);
  });

  await test("A search finds the GIFs whose title has a word of it; one with no match shows them all", async () => {
    const hugs = await page("hug");
    assert.deepEqual(hugs.gifs.map((g) => g.title), ["hug", "big hug"]);
    const two = await page("good night");
    assert.ok(two.gifs.some((g) => g.title === "good night") && two.gifs.every((g) => /good|night/.test(g.title)));
    const none = await page("zzzz");
    assert.equal(none.gifs.length, 24);
  });

  await test("Every fixture GIF decodes: a looping 64x48 animation of four frames and a one-frame still", async () => {
    const all = [...(await page()).gifs, ...(await page("", 2)).gifs];
    for (const gif of all) {
      const moving = gifOf(gif.url);
      assert.deepEqual([moving.width, moving.height, moving.frames.length, moving.loops], [64, 48, 4, true]);
      assert.notDeepEqual(moving.frames[0], moving.frames[2], "it moves");
      assert.ok(moving.frames[0].filter((i) => i === 1).length > 300, "a heart is drawn");
      const still = gifOf(gif.still);
      assert.deepEqual([still.frames.length, still.loops], [1, false]);
      assert.deepEqual(still.frames[0], moving.frames[0]);
      assert.ok(Buffer.byteLength(gif.url) < 2048, "a few hundred bytes each");
    }
  });

  await test("The committed fixture is exactly what the generator draws, with no outside media", () => {
    const committed = readFileSync(new URL("./fixtures/klipy-search.json", import.meta.url), "utf8");
    assert.equal(committed, JSON.stringify(fixture(), null, 1) + "\n");
    assert.doesNotMatch(committed, /https?:/, "no links: every image is drawn here");
  });
} finally {
  await client.close();
}
