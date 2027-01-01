// lists/68: the chat ported from the source app, item by item. These cover what its own chat tests
// checked on its server and ilov3u now does on the phone (a sealed message's rules can only live
// there): spoilers, view once, the signal hearts and their 30-an-hour cap, the GIF box, and the
// free and paid looks (one config, shared/limits.js LOOK_LIMITS).
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const read = (rel) => readFileSync(new URL(`../${rel}`, import.meta.url), "utf8");
const { COVER_AFTER_MS, spoilerParts, stillShown } = await import("../src/world/chat/spoilerRules.js");
const { snippetOf, tapOf } = await import("../src/world/chat/snippet.js");
const { itemOfMessage, messageOf, withQuotes } = await import("../src/lib/chatItems.js");
const { SIGNALS, SIGNALS_PER_HOUR, SIGNAL_CAP_WORDS, canSignal, signalsThisHour } = await import("../shared/taps.js");
const { IDEAS, SEARCH_DELAY_MS, columns, nearEnd, uniqueGifs } = await import("../src/world/chat/gifBox.js");
const { LOOK_LIMITS, countLook, freeLook } = await import("../shared/limits.js");
const { BACKGROUNDS, BUBBLES, CHAT_FONTS, SOUNDS, THEMES, TYPING } = await import("../src/world/chat/theme/list.js");

const photo = (extra = {}) => ({ kind: "image", body: "", media: { items: [{ type: "image", url: "media:x" }] }, ...extra });

test("Spoilers: words, photos and videos can be one; a view-once photo never is; its caption only with spoilerCaption", () => {
  assert.deepEqual(spoilerParts({ kind: "text", body: "psst", spoiler: true }), { media: false, words: true });
  assert.deepEqual(spoilerParts(photo({ spoiler: true, body: "look" })), { media: true, words: false }, "a spoiler photo hides just the photo");
  assert.deepEqual(spoilerParts(photo({ spoilerCaption: true, body: "look" })), { media: false, words: true }, "caption-only");
  assert.deepEqual(spoilerParts(photo({ spoilerCaption: true })), { media: false, words: false }, "no caption, nothing to hide");
  assert.deepEqual(spoilerParts(photo({ spoiler: true, once: true })), { media: false, words: false }, "spoiler or view once, never both");
  for (const message of [{ kind: "deleted", spoiler: true }, { kind: "text", spoiler: true, locked: true }, { kind: "gif", spoiler: true }, null])
    assert.deepEqual(spoilerParts(message), { media: false, words: false });
  // Sent as an item: the flags travel inside it, and view once drops a caption spoiler.
  assert.equal(itemOfMessage({ kind: "image", body: "hi", once: true, spoilerCaption: true, clientId: "c" }).body.spoilerCaption, undefined);
  assert.equal(itemOfMessage({ kind: "image", body: "hi", once: true, clientId: "c" }).viewOnce, true);
  assert.equal(itemOfMessage({ kind: "text", body: "hi", once: true, clientId: "c" }).viewOnce, false, "view once is only for photos and videos");
});

test("A shown spoiler covers itself again after a minute without a touch", () => {
  assert.equal(COVER_AFTER_MS, 60_000);
  const at = 1_000_000;
  assert.equal(stillShown(at, at + 59_999), true);
  assert.equal(stillShown(at, at + 60_000), false);
  assert.equal(stillShown(undefined, at), false);
});

test("The dust takes the shape of each line of words (one area per line, as wide as its words)", async () => {
  const rects = [
    { top: 110, left: 60, width: 80, height: 20 },
    { top: 111, left: 140, width: 40, height: 19 }, // the same line, a second inline piece
    { top: 0, left: 0, width: 0, height: 0 }, // an empty one is skipped
    { top: 132, left: 60, width: 50, height: 20 },
  ];
  globalThis.document = { addEventListener() {}, removeEventListener() {}, createRange: () => ({ selectNodeContents() {}, getClientRects: () => rects }) };
  try {
    const { lineAreas } = await import("../src/world/chat/dust.js");
    const canvas = { getBoundingClientRect: () => ({ top: 100, left: 50, width: 200 }), clientWidth: 200 };
    const areas = lineAreas({}, canvas);
    assert.equal(areas.length, 2);
    assert.deepEqual(areas[0], { x: 8, y: 10, w: 124, h: 20 });
    assert.deepEqual(areas[1], { x: 8, y: 32, w: 54, h: 20 });
    // A canvas mid pop-in (drawn at 1.25×) is measured unscaled.
    const grown = { getBoundingClientRect: () => ({ top: 100, left: 50, width: 250 }), clientWidth: 200 };
    assert.equal(lineAreas({}, grown)[0].w, 80 * 1.5 / 1.25 + 4);
    assert.equal(lineAreas(null, canvas), null);
  } finally {
    delete globalThis.document;
  }
});

test("Quotes, the composer's reply and every preview never give a spoiler or a view-once away", () => {
  assert.equal(snippetOf({ kind: "text", body: "the ending", spoiler: true }), "✦ a spoiler");
  assert.equal(snippetOf(photo({ body: "guess", spoilerCaption: true })), "✦ a spoiler");
  assert.equal(snippetOf(photo({ once: true })), "① view once photo");
  assert.equal(snippetOf(photo({ once: true, media: { items: [{ type: "video" }] } })), "① view once video");
  assert.equal(snippetOf(photo({ once: true, media: { items: [{ type: "image" }, { type: "image" }] } })), "① view once photos");
  assert.equal(snippetOf({ kind: "deleted", once: true }), "original message was deleted");
  assert.equal(snippetOf({ kind: "text", body: "…", locked: true }), "…");
  // A reply's quote carries the flags, so the quote row hides it the same way.
  const list = withQuotes([
    { id: "a", kind: "text", body: "the ending", spoiler: true, sender: "u1" },
    { id: "b", kind: "text", body: "no way", replyTo: { id: "a" }, sender: "u2" },
  ]);
  assert.equal(list[1].replyTo.spoiler, true);
  assert.equal(snippetOf(list[1].replyTo), "✦ a spoiler");
  // The words a notification uses are the core's (notify.rs chat_words, tested there); the screen's
  // own copy of a spoiler only ever reads it from the opened item.
  assert.equal(messageOf({ id: "i", kind: "chat", mine: false, state: "open", body: { type: "text", text: "x", spoiler: true, clientId: "c" }, createdAt: "2026-12-12T00:00:00Z" }, { me: "u1", partner: "u2" })?.spoiler, true);
});

test("Signal hearts: each of the seven has its own colour and motion, and a named one shows as itself", () => {
  const look = read("src/world/chat/signalArt.jsx");
  for (const { key } of SIGNALS) assert.match(look, new RegExp(`\\b${key}: \\{[^}]*color: "#`), `${key} has a colour`);
  // Each has its own picture, its own idle and arrival (round 5).
  const moves = read("src/world/chat/signalArt.css");
  for (const { key } of SIGNALS) {
    assert.ok(moves.includes(`.sigp[data-signal="${key}"]`), `${key} has its own motion`);
  }
  assert.equal(tapOf({ body: SIGNALS[0].key }).key, SIGNALS[0].key);
  const named = tapOf({ body: "s1", signal: { name: "boba run", emoji: "🧋", sound: "thinking" } });
  assert.deepEqual([named.label, named.emoji, named.named], ["boba run", "🧋", true]);
  assert.equal(snippetOf({ kind: "tap", body: "s1", signal: { name: "boba run", emoji: "🧋" } }), "🧋 boba run");
});

test("Signals are capped at 30 an hour, counted on the sending phone (the source app's cap)", () => {
  assert.equal(SIGNALS_PER_HOUR, 30);
  const now = Date.parse("2026-12-12T12:00:00Z");
  const at = (minutesAgo) => new Date(now - minutesAgo * 60_000).toISOString();
  const mine = Array.from({ length: 29 }, (_, i) => ({ kind: "tap", sender: "me", createdAt: at(i + 1) }));
  const others = [
    { kind: "tap", sender: "me", createdAt: at(61) }, // over an hour ago
    { kind: "tap", sender: "me", createdAt: at(2), failed: true }, // never went
    { kind: "tap", sender: "them", createdAt: at(2) }, // theirs
    { kind: "text", sender: "me", createdAt: at(2) },
  ];
  assert.equal(signalsThisHour([...mine, ...others], "me", now), 29);
  assert.equal(canSignal([...mine, ...others], "me", now), true);
  const full = [...mine, { kind: "tap", sender: "me", createdAt: at(30) }];
  assert.equal(canSignal(full, "me", now), false);
  assert.equal(canSignal(full, "me", now + 60 * 60_000), true, "an hour later there's room again");
  assert.match(SIGNAL_CAP_WORDS, /^that’s a lot of love for one hour ♡/);
  const page = read("src/world/chat/ChatPage.jsx");
  assert.equal((page.match(/canSignal\(latest\.current\.list, latest\.current\.me\)/g) ?? []).length, 2, "the composer's signals and answering one are both counted");
});

test("The GIF box: trending at once, a search that waits 300 ms, three even columns, more near the end, each GIF once", () => {
  assert.equal(SEARCH_DELAY_MS, 300);
  assert.ok(IDEAS.length >= 6);
  const gif = (id, w, h) => ({ id, preview: w ? { width: w, height: h } : null });
  const cols = columns([gif("tall", 100, 200), gif("a", 100, 50), gif("b", 100, 50), gif("c", 100, 50), gif("plain")]);
  assert.equal(cols.length, 3);
  assert.deepEqual(cols.map((c) => c.items.map((i) => i.gif.id)), [["tall"], ["a", "c"], ["b", "plain"]]);
  assert.equal(cols[2].items[1].ratio, 0.75, "an unknown shape is drawn 4:3");
  assert.deepEqual(uniqueGifs([gif("x"), gif("y"), gif("x")]).map((g) => g.id), ["x", "y"]);
  assert.equal(nearEnd({ scrollHeight: 2000, scrollTop: 1300, clientHeight: 400 }), true);
  assert.equal(nearEnd({ scrollHeight: 2000, scrollTop: 1000, clientHeight: 400 }), false);
  const sheet = read("src/world/chat/GifPicker.jsx");
  assert.ok(sheet.includes("{KLIPY_NOTICE}") && sheet.includes("Powered by KLIPY"), "the provider's notice and credit stay");
  assert.ok(sheet.includes("SEARCH_DELAY_MS") && sheet.includes("nearEnd(") && sheet.includes("uniqueGifs("));
});

test("Free and paid looks: one config, a few good free ones, everything else plus, and the handmade ones are new", () => {
  const free = (list) => list.filter((item) => item.free).map((item) => item.key);
  assert.deepEqual(free(THEMES), [...LOOK_LIMITS.themes]);
  assert.equal(free(THEMES).length, 4);
  assert.deepEqual(free(BUBBLES), [...LOOK_LIMITS.bubbles]);
  assert.equal(free(BUBBLES).length, 3);
  assert.deepEqual(free(TYPING), [...LOOK_LIMITS.typing]);
  assert.equal(free(TYPING).length, 2);
  assert.deepEqual(free(BACKGROUNDS).filter((key) => key !== "plain"), [...LOOK_LIMITS.backgrounds]);
  assert.equal(LOOK_LIMITS.backgrounds.length, 3);
  assert.deepEqual(free(CHAT_FONTS), [...LOOK_LIMITS.font]);
  assert.equal(LOOK_LIMITS.font.length, 3);
  assert.deepEqual(free(SOUNDS), ["default", "none"]);
  for (const kind of ["themes", "bubbles", "typing", "backgrounds"]) for (const key of LOOK_LIMITS[kind]) assert.equal(freeLook(kind, key), true, `${kind} ${key}`);
  assert.deepEqual(countLook({ theme: "quilt", bubble: "lace", typing: "yarn" }).blocked, [], "nothing is stopped while the limits are off");
  assert.deepEqual(countLook({ theme: "quilt", bubble: "lace", typing: "yarn" }, { on: true }).blocked, ["theme", "bubble", "typing"]);

  // At least six new themes and six new bubble designs, and a few typing styles, each really drawn.
  const fresh = (list) => list.filter((item) => item.fresh).map((item) => item.key);
  assert.ok(fresh(THEMES).length >= 6 && fresh(BUBBLES).length >= 6 && fresh(TYPING).length >= 3);
  // (round 6: the twelve worlds are drawn in worlds/)
  const worlds = read("src/world/chat/theme/worlds/a.css") + read("src/world/chat/theme/worlds/b.css");
  const themes = read("src/world/chat/theme/themes.css") + worlds;
  for (const key of fresh(THEMES)) assert.ok(themes.includes(`.chat[data-theme="${key}"]`), `theme ${key}`);
  const bubbles = read("src/world/chat/theme/bubbles.css") + worlds;
  for (const key of fresh(BUBBLES)) assert.ok(bubbles.includes(`.msg[data-design="${key}"] .bubble`), `bubble ${key}`);
  const typing = read("src/world/chat/theme/Typing.jsx");
  for (const key of fresh(TYPING)) assert.match(typing, new RegExp(`\\b${key}: [A-Z]\\w+`), `typing ${key}`);
  for (const item of [...THEMES, ...BUBBLES, ...TYPING]) assert.ok(!item.free || !item.fresh, `${item.key}: the handmade ones are plus`);

  // Exactly these: the phase-0 drops (the character-tied themes and typing style) stay dropped.
  assert.deepEqual(THEMES.map((t) => t.key), ["lilac", "white", "cream", "dark", "love", "sky", "gingham", "letter", "crochet", "linen", "pressed", "denim", "quilt", "space", "cats", "arcade", "ocean", "dino", "cassette", "magic", "forest", "ghosts", "bakery", "berries", "aurora"]);
  assert.deepEqual(TYPING.map((t) => t.key), ["hearts", "pencil", "dots", "bunny", "paws", "notes", "stars", "boba", "yarn", "envelope", "stitch"]);
});

test("Double-tap hearts: the pointer pair (two quick taps), or WebKit's own double-tap, once either way", () => {
  const source = readFileSync(new URL("../src/world/chat/Message.jsx", import.meta.url), "utf8");
  // The source app's way: two taps within 300 ms and 32 px on the pointer events.
  assert.match(source, /const DOUBLE_TAP_MS = 300;/);
  assert.match(source, /now - prev\.at < DOUBLE_TAP_MS && Math\.hypot\(event\.clientX - prev\.x, event\.clientY - prev\.y\) < DOUBLE_TAP_PX\) doubleTap\(\);/);
  // And dblclick, for when the pointer pair misses it; a double-tap the pair already took is never taken twice.
  const handler = source.slice(source.indexOf("onDoubleClick(event) {"), source.indexOf("onContextMenu(event) {"));
  assert.match(handler, /if \(!heartable \|\| event\.target\.closest\("button, a, video\[controls\], \.tile__expand"\)\) return;/);
  assert.match(handler, /performance\.now\(\) - doubledAt\.current < DOUBLE_GUARD_MS\) return;/);
  assert.match(source, /function doubleTap\(\) \{\n {4}doubledAt\.current = performance\.now\(\);/);
  // In the app a double-tap never zooms the page (it left the chat stuck at 1.5×); the website keeps its zoom.
  const main = readFileSync(new URL("../src/main.jsx", import.meta.url), "utf8");
  assert.match(main, /if \(NativeApp\) document\.querySelector\('meta\[name="viewport"\]'\)\?\.setAttribute\("content", "[^"]*maximum-scale=1\.0, user-scalable=no"\);/);
  const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
  assert.doesNotMatch(html, /maximum-scale|user-scalable/);
});

test("The photo viewer closes when its page goes away, and an open still loading then never shows", () => {
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  const viewer = read("src/world/chat/viewer.js");
  assert.match(viewer, /export function closeViewer\([^\n]*\) \{\n {2}ticket \+= 1;/);
  // Each open takes a ticket; after its import loads, a newer ticket (closed, or another open) wins (round 13: the app's own viewer too).
  assert.match(viewer, /const mine = \+\+ticket;/);
  assert.match(viewer, /await Promise\.all[^\n]*\n {2}if \(mine !== ticket\) return null;/);
  assert.match(viewer, /wanted: \(\) => mine === ticket/);
  // One viewer at a time: opening another shuts the one before.
  assert.equal(viewer.match(/current = null;\n {2,4}previous\?\.close\(\{ now: true \}\);/g).length, 2);
  for (const page of ["src/world/chat/ChatPage.jsx", "src/world/chat/AlbumLab.jsx"])
    assert.match(read(page), /useEffect\(\(\) => \(\) => closeViewer\(\), \[\]\);/, page);
});
