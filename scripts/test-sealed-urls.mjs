// QC6 F3 (phase 6d): sealed content can't make the partner's phone load an address of its choosing
// (its IP address, a read receipt). A built-in sticker is one of the app's own, by catalogue id or
// bundled path, on both ends; anything else isn't sent and, received, shows the empty box. A song
// card holds only a music service's link. A picture reference that isn't a sealed file's shows
// nothing. And the page's Content-Security-Policy keeps pictures, video and sound to the page, the
// app's media scheme, the API, KLIPY and the music services' cover hosts.
import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const { itemOfMessage, messageOf } = await import("../src/lib/chatItems.js");
const { builtinSticker, STICKER_PACKS } = await import("../shared/stickers.js");
const { mediaUrl, pageSafeSrc } = await import("../src/lib/media.js");
const { appContentPolicy, MUSIC_COVER_HOSTS, WEATHER_MARK_HOST } = await import("../shared/contentPolicy.js");

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const people = { me: "u-me", partner: "u-them" };
const fileUrl = (id, role, part) => `ilov3u-media://item/${id}/${role}/${part}`;
const received = (id, body) => messageOf({ id, kind: "chat", mine: false, state: "open", createdAt: 1, body }, people, { fileUrl });
const HOSTILE = ["https://tracker.example/p.png", "http://tracker.example/p.png", "//tracker.example/p.png", "/stickers/fluent/../../x", "javascript:alert(1)", "ilov3u-media://item/x", "data:image/svg+xml,<svg/>", "sparkling-heart ", "", 7, null];

test("A built-in sticker is sent only as one of the app's own", () => {
  const heart = STICKER_PACKS[0].stickers[0];
  for (const value of [heart.id, heart.url]) {
    const { body } = itemOfMessage({ kind: "sticker", media: { builtin: value, width: 120, height: 120 } }, { uploads: [] });
    assert.deepEqual(body.sticker, { builtin: heart.url, width: 120, height: 120 });
  }
  // An address passed as the sticker's url without an upload is refused the same way.
  assert.equal(itemOfMessage({ kind: "sticker", media: { url: heart.url } }, { uploads: [] }).body.sticker.builtin, heart.url);
  for (const value of HOSTILE.filter((v) => typeof v === "string" && v)) {
    assert.throws(() => itemOfMessage({ kind: "sticker", media: { builtin: value } }, { uploads: [] }), /can’t be sent/, value);
    assert.throws(() => itemOfMessage({ kind: "sticker", media: { url: value } }, { uploads: [] }), /can’t be sent/, value);
  }
  // An uploaded sticker (a Genmoji, the iPhone's own) is a sealed file: no address at all.
  const uploaded = itemOfMessage({ kind: "sticker", media: { width: 300, height: 300, mime: "image/png" } }, { uploads: [{ role: "full" }] });
  assert.deepEqual(uploaded.body.sticker, { part: 0, width: 300, height: 300, mime: "image/png" });
});

test("Received, a sticker that isn't one of the app's own loads nothing: the empty box", () => {
  const heart = STICKER_PACKS[0].stickers[1];
  assert.deepEqual(received("s1", { type: "sticker", sticker: { builtin: heart.id } }).media, { url: heart.url, width: 160, height: 160 });
  assert.deepEqual(received("s2", { type: "sticker", sticker: { builtin: heart.url, width: 96, height: 96 } }).media, { url: heart.url, width: 96, height: 96 });
  for (const builtin of HOSTILE) assert.deepEqual(received("s3", { type: "sticker", sticker: { builtin } }).media, { missing: true, alt: "a sticker" }, String(builtin));
  assert.equal(builtinSticker("__proto__"), null);
  assert.equal(builtinSticker("constructor"), null);
  // A sealed sticker file shows from the app's own scheme.
  assert.equal(received("s4", { type: "sticker", sticker: { part: 0, width: 10, height: 10 } }).media.url, fileUrl("s4", "full", 0));
});

test("A song card holds a music service's link only", () => {
  assert.deepEqual(received("m1", { type: "song", song: { url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC" } }).media, { url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC" });
  for (const url of ["https://tracker.example/song.mp3", "https://tracker.example/", "javascript:alert(1)", "", 5]) assert.equal(received("m2", { type: "song", song: { url } }).media, null, String(url));
});

test("A picture reference that isn't a sealed file's shows nothing", () => {
  for (const value of ["https://tracker.example/p.png", "http://x/p.png", "//x/p.png", "javascript:alert(1)", "data:text/html,x", null]) {
    assert.equal(mediaUrl(value), null, String(value));
    assert.equal(pageSafeSrc(value), null, String(value));
  }
  for (const value of ["/stickers/fluent/ghost.webp", "data:image/png;base64,AAAA", "blob:capacitor://localhost/1234"]) assert.equal(mediaUrl(value), value);
  assert.match(mediaUrl("media:00000000-0000-4000-8000-000000000001"), /^data:image\/svg\+xml|^ilov3u-media:\/\/item\/00000000-0000-4000-8000-000000000001\/full$/);
});

test("The page's Content-Security-Policy keeps pictures, video and sound to known places", () => {
  const policy = appContentPolicy({ apiOrigin: "https://ilov3u.love" });
  const directives = Object.fromEntries(policy.split("; ").map((d) => [d.split(" ")[0], d.split(" ").slice(1)]));
  assert.deepEqual(Object.keys(directives), ["img-src", "media-src"]);
  for (const name of ["img-src", "media-src"]) {
    const sources = directives[name];
    for (const needed of ["'self'", "data:", "blob:", "ilov3u-media:", "https://ilov3u.love", "https://static.klipy.com", "https://static1.klipy.com", "https://static2.klipy.com"]) assert(sources.includes(needed), `${name} ${needed}`);
    assert(!sources.some((s) => s === "*" || s === "https:" || s === "http:" || s.includes("unsafe")), `${name}: ${sources}`);
  }
  for (const host of MUSIC_COVER_HOSTS) assert(directives["img-src"].includes(host));
  assert(directives["img-src"].includes(WEATHER_MARK_HOST) && !directives["media-src"].includes(WEATHER_MARK_HOST), "Apple Weather's mark, as a picture only");
  assert(directives["media-src"].includes("https://audio-ssl.itunes.apple.com"));
  // Phase 7b: no stock photos (the plain quizzes' Openverse picker is gone): no host of theirs.
  assert(!JSON.stringify(directives).includes("openverse"), "no stock photo host");
  // A test build's API (VITE_API_ORIGIN) is its origin only.
  assert.match(appContentPolicy({ apiOrigin: "http://127.0.0.1:5199/x" }), /img-src [^;]* http:\/\/127\.0\.0\.1:5199 /);
  // index.html carries the placeholder the build fills (vite.config.js contentPolicy()).
  const html = readFileSync(`${ROOT}index.html`, "utf8");
  assert.equal((html.match(/<meta http-equiv="Content-Security-Policy" content="ilov3u-content-policy" \/>/g) ?? []).length, 1);
  assert.match(readFileSync(`${ROOT}vite.config.js`, "utf8"), /react\(\),\n\s+contentPolicy\(\),/);
  // A built page has it filled in (after npm run build).
  for (const built of ["dist/index.html", "dist-app/index.html"]) {
    if (!existsSync(`${ROOT}${built}`)) continue;
    const page = readFileSync(`${ROOT}${built}`, "utf8");
    if (!page.includes("Content-Security-Policy")) continue; // a build from before phase 6d
    assert.match(page, /<meta http-equiv="Content-Security-Policy" content="img-src 'self' data: blob: ilov3u-media: [^"]+; media-src [^"]+" \/>/, built);
  }
});
