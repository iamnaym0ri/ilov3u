import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

// A GIF message (phase 6c, src/lib/chatItems.js). Direct mode: the sealed item holds the KLIPY item's
// slug and its address on KLIPY's media host, and the partner's phone loads it from there and from
// nowhere else. Private mode (GIF_PRIVATE_MODE, off until KLIPY's written OK): the sender's phone
// fetches the GIF and seals it into the item as its own file (the 4b path), so the item names no
// address. (The core's e2e sends one of those between two phones:
// a_gif_arrives_as_sealed_media_both_ways_and_names_no_address.)
const { itemOfMessage, messageOf } = await import("../src/lib/chatItems.js");
const { gifBlob, gifFile, gifSource, isGifSource } = await import("../src/lib/gifs.js");

const people = { me: "u-me", partner: "u-them" };
const KLIPY = "https://static.klipy.com/ii/4e7a/1d/2c/cat-waves.mp4";
const STILL = "https://static.klipy.com/ii/4e7a/1d/2c/cat-waves.jpg";
const picked = { slug: "cat-waves-Xb2", url: KLIPY, mime: "video/mp4", still: STILL, width: 480, height: 270, alt: "a cat waves" };
const fileUrl = (id, role, part) => `ilov3u-media://item/${id}/${role}/${part}`;
const received = (id, gif) => messageOf({ id, kind: "chat", mine: false, state: "open", createdAt: 1, body: { type: "gif", gif } }, people, { fileUrl });

test("Direct mode: the item holds the GIF's slug and its KLIPY address, and nothing from anywhere else", () => {
  const { kind, body } = itemOfMessage({ clientId: "c1", kind: "gif", body: "", media: picked }, { uploads: [] });
  assert.equal(kind, "chat");
  assert.deepEqual(body.gif, picked);
  // Anything else that rides along is dropped; an address off KLIPY's media host can't be sent.
  assert.deepEqual(itemOfMessage({ kind: "gif", media: { ...picked, giphyId: "x", extra: 1, still: "https://evil.example/s.jpg" } }, { uploads: [] }).body.gif, { slug: picked.slug, url: KLIPY, mime: "video/mp4", width: 480, height: 270, alt: "a cat waves" });
  for (const url of ["https://media.giphy.com/media/abc/giphy.mp4", "https://static3.klipy.com/x.mp4", "https://static.klipy.com.evil.example/x.mp4", "http://static.klipy.com/x.mp4", "https://evil.example/static.klipy.com/x.mp4"])
    assert.throws(() => itemOfMessage({ kind: "gif", media: { ...picked, url } }, { uploads: [] }), /can’t be sent/, url);
  assert.throws(() => itemOfMessage({ kind: "gif", media: { ...picked, slug: "" } }, { uploads: [] }), /can’t be sent/);
});

test("On the partner's phone a direct GIF loads from KLIPY's media host only; any other address shows an empty box", () => {
  const direct = received("i1", picked);
  assert.deepEqual(direct.media, { mp4: KLIPY, still: STILL, width: 480, height: 270, alt: "a cat waves", mime: "video/mp4", slug: "cat-waves-Xb2" });
  const image = received("i2", { slug: "hug-1", url: "https://static.klipy.com/ii/a/b/c/hug.gif", mime: "image/gif" });
  assert.deepEqual(image.media, { url: "https://static.klipy.com/ii/a/b/c/hug.gif", mime: "image/gif", slug: "hug-1" });
  // A still from elsewhere is dropped; a GIF from elsewhere (GIPHY's, before phase 5d) loads nothing.
  assert.equal(received("i3", { ...picked, still: "https://evil.example/s.jpg" }).media.still, undefined);
  for (const gif of [{ ...picked, url: "https://media.giphy.com/media/abc/giphy.mp4" }, { url: KLIPY, alt: "no slug" }, { ...picked, url: "javascript:alert(1)" }]) {
    const media = received("i4", gif).media;
    assert.equal(media.missing, true, JSON.stringify(gif));
    assert.doesNotMatch(JSON.stringify(media), /https?:|javascript/);
  }
});

test("Private mode: the item names its sealed file, its size and words, never an address", () => {
  const { body } = itemOfMessage({ clientId: "c1", kind: "gif", body: "", media: { mime: "video/mp4", width: 480, height: 270, alt: "a cat waves" } }, { uploads: ["up-1"] });
  assert.deepEqual(body.gif, { part: 0, mime: "video/mp4", width: 480, height: 270, alt: "a cat waves" });
  assert.doesNotMatch(JSON.stringify(body), /https?:|klipy|giphy/i);
  // Even if a picked GIF's addresses reach it, a sealed one drops them.
  assert.doesNotMatch(JSON.stringify(itemOfMessage({ kind: "gif", media: picked }, { uploads: ["up-1"] }).body), /https?:|klipy/i);
  const sealed = received("i5", { part: 0, mime: "video/mp4", width: 480, height: 270, alt: "a cat waves" });
  assert.deepEqual(sealed.media, { mp4: "ilov3u-media://item/i5/full/0", still: "ilov3u-media://item/i5/thumb/0", width: 480, height: 270, alt: "a cat waves", mime: "video/mp4" });
});

test("Private mode: the sender's phone fetches only KLIPY's media (or the development fixture), and seals what it got", async () => {
  assert.deepEqual(gifSource(picked), { url: KLIPY, mime: "video/mp4" });
  assert.deepEqual(gifSource({ url: "https://static.klipy.com/ii/a/b/c/x.webp" }), { url: "https://static.klipy.com/ii/a/b/c/x.webp", mime: "image/webp" });
  for (const bad of ["http://static.klipy.com/x.mp4", "https://evil.example/klipy.mp4", "https://static.klipy.com.evil.example/x", "https://media.giphy.com/x.mp4", "file:///etc/hosts", "data:text/html;base64,PGI+"]) assert.equal(isGifSource(bad), false, bad);
  assert.equal(gifSource({ url: "https://evil.example/x.mp4" }), null);
  const bytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]);
  const asked = [];
  // Natively (the app): CapacitorHttp, base64 back.
  const http = { get: async ({ url, responseType }) => (asked.push([url, responseType]), { status: 200, data: Buffer.from(bytes).toString("base64") }) };
  const file = await gifFile(picked, { native: true, http });
  assert.deepEqual(asked, [[KLIPY, "blob"]]);
  assert.deepEqual([file.mime, file.width, file.height, file.alt], ["video/mp4", 480, 270, "a cat waves"]);
  assert.deepEqual(new Uint8Array(await file.file.arrayBuffer()), bytes);
  // The development fixture's data: URLs (no network at all).
  const dev = await gifBlob("data:image/gif;base64,R0lGODlhAQABAAAAACw=", "image/gif", { native: true, http: { get: () => assert.fail("no request") } });
  assert.equal(dev.size, 14);
  await assert.rejects(gifBlob("https://evil.example/a.gif", "image/gif", { native: true, http }), /can’t be sent/);
  await assert.rejects(gifFile(picked, { native: true, http: { get: async () => ({ status: 200, data: Buffer.alloc(9 * 1024 * 1024).toString("base64") }) } }), /too big/);
});

test("Only private mode seals; a GIF bubble sends no referrer and builds no address of its own", async () => {
  const chat = await readFile(new URL("../src/lib/chat.js", import.meta.url), "utf8");
  assert.match(chat, /picked\.kind === "gif" && !picked\.gif && picked\.media\?\.sealed \? \{ \.\.\.picked, gif: await gifFile\(/, "a GIF is sealed only in private mode");
  const media = await readFile(new URL("../src/world/chat/media.jsx", import.meta.url), "utf8");
  const gifMedia = media.slice(media.indexOf("export function GifMedia"), media.indexOf("export function StickerMedia"));
  assert.doesNotMatch(gifMedia, /giphy|klipy\.com/i, "no address is built here");
  assert.equal((gifMedia.match(/referrerPolicy="no-referrer"/g) ?? []).length, 2, "the video and the image send no referrer");
});
