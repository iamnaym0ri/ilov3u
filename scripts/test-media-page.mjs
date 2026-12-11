// The page's side of sealed files (src/lib/media.js, phase 4b): references in every response become
// the address the app opens them at and go back to references in every request; the website (no
// core yet) shows a stand-in that maps back the same way; a file goes to the app in pieces and comes
// back as its item's reference, and a failed hand-over leaves nothing staged.
import assert from "node:assert/strict";
import { test } from "node:test";

const media = await import("../src/lib/media.js");
const ITEM = "0e7e0000-0000-4000-8000-0000000000a1";
const OTHER = "0e7e0000-0000-4000-8000-0000000000b2";

test("References go out as the page's addresses and come back as references", () => {
  // Node has no app: the website's stand-in, which names its item.
  const page = media.toPage({ photos: [{ src: `media:${ITEM}` }], text: `look media:${OTHER} ♡`, n: 3, none: null });
  assert.ok(page.photos[0].src.startsWith("data:image/svg+xml"));
  assert.ok(media.isPageMediaUrl(page.photos[0].src));
  assert.equal(page.text, `look media:${OTHER} ♡`, "words stay words");
  assert.deepEqual(media.toServer(page), { photos: [{ src: `media:${ITEM}` }], text: `look media:${OTHER} ♡`, n: 3, none: null });
  // The app's own addresses map back too, full or thumbnail.
  assert.deepEqual(media.toServer({ a: `ilov3u-media://item/${ITEM}/full`, b: `ilov3u-media://item/${ITEM}/thumb` }), { a: `media:${ITEM}`, b: `media:${ITEM}` });
  assert.equal(media.mediaRefOf(`ilov3u-media://item/${ITEM}/full`), `media:${ITEM}`);
  assert.equal(media.itemOf(`ilov3u-media://item/${ITEM}/thumb`), ITEM);
  // Anything else passes untouched.
  for (const value of ["https://example.com/a.png", "/images/display/x.webp", `media:${ITEM}x`, "media:spaces/x", `ilov3u-media://elsewhere/${ITEM}`])
    assert.equal(media.toServer(media.toPage(value)), value, value);
  assert.equal(media.isMediaRef(`media:${ITEM.toUpperCase()}`), false);
});

test("A file goes to the app in pieces and comes back as its item's reference", async () => {
  const calls = [];
  const core = {
    __test: true,
    mediaStage: async () => (calls.push(["stage"]), "s-1"),
    mediaAppend: async (stage, data) => calls.push(["append", stage, Buffer.from(data, "base64").length]),
    sendMedia: async (stage, options) => (calls.push(["send", stage, options]), ITEM),
    mediaDiscard: async (stage) => calls.push(["discard", stage]),
  };
  const bytes = new Uint8Array(1_000_000).map((_, i) => i % 251);
  const progress = [];
  const ref = await media.sendFile(new Blob([bytes], { type: "image/jpeg" }), { core, width: 1200.4, height: 900, onProgress: (p) => progress.push(p) });
  assert.equal(ref, `media:${ITEM}`);
  const appended = calls.filter((c) => c[0] === "append");
  assert.equal(appended.reduce((n, c) => n + c[2], 0), bytes.length, "every byte, once");
  assert.ok(appended.every((c) => c[2] <= 384 * 1024), "in pieces");
  assert.deepEqual(calls.at(-1), ["send", "s-1", { kind: "media", body: {}, mime: "image/jpeg", width: 1200, height: 900, viewOnce: false }]);
  assert.equal(progress.at(-1), 100);

  // A refusal: the staged file is discarded and the error comes through.
  calls.length = 0;
  core.sendMedia = async () => {
    throw Object.assign(new Error("too big"), { code: "too_big" });
  };
  await assert.rejects(media.sendFile(new Blob([bytes]), { core }), /too big/);
  assert.deepEqual(calls.at(-1), ["discard", "s-1"]);
});

test("The website can't add files yet, and says so", async () => {
  assert.equal(media.canSendFiles(), false);
  await assert.rejects(media.sendFile(new Blob([new Uint8Array(10)])), (error) => error.code === "media_unavailable" && /from the ilov3u app/.test(error.message));
});
