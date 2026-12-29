// src/lib/chatItems.js (phase 5a): the chat's items and the messages the chat screen draws, both
// ways, for every kind (messages, media, voice notes, replies, spoilers, reactions, stickers, song
// cards, signals and named signals, read receipts, memories).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import {
  CHAT_KINDS,
  CHAT_SCREEN_KINDS,
  chatPage,
  itemOfMessage,
  memoriesByParent,
  messageOf,
  namedSignals,
  ownReaction,
  reactionsByParent,
  readsOf,
  signalChoices,
  signalKindBody,
  theirNewestOf, waitingIn,
  unreadIn,
  withQuotes,
} from "../src/lib/chatItems.js";
import { OLD_WISH } from "../src/lib/screenWish.js";
import { lonelySongLink } from "../shared/songLinks.js";
import { namedTap, tapLine, tapWords } from "../shared/taps.js";

const people = { me: "user-me", partner: "user-them" };
let place = 0;
/** The core's opened item, as `core.items()` hands it to the page. */
const item = (kind, body, extra = {}) => ({ id: `i-${++place}`, kind, body, state: "open", mine: true, version: 1, createdAt: 1_800_000_000, updatedAt: 1_800_000_000, place, viewOnce: false, ...extra });
/** Sends a composer message and reads it back as the chat does. */
const roundTrip = (message, { uploads = [], ...extra } = {}) => {
  const sent = itemOfMessage(message, { uploads });
  const opened = item(sent.kind, JSON.parse(JSON.stringify(sent.body)), { viewOnce: sent.viewOnce, ...extra });
  return { sent, opened, back: messageOf(opened, people) };
};

test("the chat reads its own kinds, and the screen its side kinds", () => {
  assert.deepEqual([...CHAT_KINDS], ["chat", "signal"]);
  assert.deepEqual([...CHAT_SCREEN_KINDS], ["chat", "signal", "reaction", "memory", "read", "signal_kind"]);
});

test("words, a reply and a spoiler go as one chat item and come back as the same message", () => {
  const { sent, back } = roundTrip({ clientId: "c-1", kind: "text", body: "hi you", replyTo: { id: "i-0", kind: "text" }, spoiler: true });
  assert.deepEqual(sent, { kind: "chat", body: { type: "text", clientId: "c-1", text: "hi you", replyTo: "i-0", spoiler: true }, uploads: [], viewOnce: false });
  assert.equal(back.kind, "text");
  assert.equal(back.body, "hi you");
  assert.equal(back.clientId, "c-1", "the optimistic copy finds its item");
  assert.equal(back.sender, people.me);
  assert.deepEqual(back.replyTo, { id: "i-0" });
  assert.equal(back.spoiler, true);
  assert.equal(back.editedAt, null);
  assert.equal(back.createdAt, new Date(1_800_000_000_000).toISOString());
  const theirs = messageOf({ ...item("chat", { type: "text", text: "edited" }), mine: false, version: 2, updatedAt: 1_800_000_060 }, people);
  assert.equal(theirs.sender, people.partner);
  assert.equal(theirs.editedAt, new Date(1_800_000_060_000).toISOString());
});

test("photos and videos: an album of parts, the item's own files, view-once as the item's flag", () => {
  const message = {
    clientId: "c-2",
    kind: "image",
    body: "look",
    once: true,
    spoilerCaption: true,
    media: { items: [{ type: "image", width: 1200.4, height: 900, mime: "image/webp", alt: "a cat" }, { type: "video", width: 1080, height: 1920, duration: 3.14159, mime: "video/mp4" }] },
  };
  const { sent, back, opened } = roundTrip(message, { uploads: ["u-1", "u-2"] });
  assert.equal(sent.viewOnce, true);
  assert.deepEqual(sent.uploads, ["u-1", "u-2"]);
  assert.equal(sent.body.spoilerCaption, undefined, "a view-once has no spoiler caption");
  assert.deepEqual(sent.body.album, [
    { type: "image", part: 0, width: 1200, height: 900, alt: "a cat", mime: "image/webp" },
    { type: "video", part: 1, width: 1080, height: 1920, duration: 3.1, mime: "video/mp4" },
  ]);
  assert.equal(JSON.stringify(sent.body).includes("url"), false, "no address inside the item: its files are its own");
  assert.equal(back.once, true);
  assert.equal(back.media.items[0].url, `ilov3u-media://item/${opened.id}/full/0`);
  assert.equal(back.media.items[0].thumb, `ilov3u-media://item/${opened.id}/thumb/0`);
  assert.equal(back.media.items[1].url, `ilov3u-media://item/${opened.id}/full/1`);
  assert.equal(back.media.items[1].poster.url, `ilov3u-media://item/${opened.id}/thumb/1`);
  assert.equal(back.media.items[1].duration, 3.1);
  // Opened (anywhere): it's gone for both of them, and says so.
  const viewed = messageOf({ ...opened, state: "viewed", updatedAt: 1_800_000_100 }, people);
  assert.equal(viewed.media, null);
  assert.equal(viewed.openedAt, new Date(1_800_000_100_000).toISOString());
});

test("a voice note, a sticker (a keyboard one uploaded, a built-in one a link), a GIF and a song card", () => {
  const voice = roundTrip({ clientId: "c-3", kind: "voice", media: { duration: 4.44, peaks: [0.1, 0.9], mime: "audio/mp4" } }, { uploads: ["u-3"] });
  assert.deepEqual(voice.sent.body.voice, { part: 0, duration: 4.4, peaks: [0.1, 0.9], mime: "audio/mp4" });
  assert.equal(voice.back.kind, "voice");
  assert.equal(voice.back.media.url, `ilov3u-media://item/${voice.opened.id}/full/0`);
  assert.equal(voice.back.media.duration, 4.4);

  const sticker = roundTrip({ clientId: "c-4", kind: "sticker", media: { width: 300, height: 280, mime: "image/png", alt: "genmoji" } }, { uploads: ["u-4"] });
  assert.deepEqual(sticker.sent.body.sticker, { part: 0, width: 300, height: 280, alt: "genmoji", mime: "image/png" });
  assert.equal(sticker.back.media.url, `ilov3u-media://item/${sticker.opened.id}/full/0`);
  // One of the app's own (shared/stickers.js); any other address can't be sent (QC6 F3, test-sealed-urls.mjs).
  const builtin = roundTrip({ clientId: "c-5", kind: "sticker", media: { url: "/stickers/fluent/sparkling-heart.webp", width: 160, height: 160 } });
  assert.deepEqual(builtin.sent.body.sticker, { builtin: "/stickers/fluent/sparkling-heart.webp", width: 160, height: 160 });
  assert.equal(builtin.back.media.url, "/stickers/fluent/sparkling-heart.webp");

  // A GIF (phase 6c, lib/gifs.js): in KLIPY's direct mode the body holds its slug and KLIPY address,
  // which the partner's phone loads; in private mode, its own sealed file and no address.
  const klipy = "https://static.klipy.com/ii/a1/b2/c3/wave.mp4";
  const direct = roundTrip({ clientId: "c-6", kind: "gif", media: { slug: "wave-1", url: klipy, width: 480, height: 270, mime: "video/mp4", alt: "a wave", extra: "dropped" } });
  assert.deepEqual(direct.sent.body.gif, { slug: "wave-1", url: klipy, mime: "video/mp4", width: 480, height: 270, alt: "a wave" });
  assert.equal(direct.back.media.mp4, klipy);
  const gif = roundTrip({ clientId: "c-6", kind: "gif", media: { url: klipy, slug: "wave-1", width: 480, height: 270, mime: "video/mp4", alt: "a wave", extra: "dropped" } }, { uploads: ["u-6"] });
  assert.deepEqual(gif.sent.body.gif, { part: 0, mime: "video/mp4", width: 480, height: 270, alt: "a wave" });
  assert.doesNotMatch(JSON.stringify(gif.sent), /klipy|https?:/);
  assert.equal(gif.back.media.mp4, `ilov3u-media://item/${gif.opened.id}/full/0`);

  // A song card holds the link only: the title, the cover and the preview are fetched by the phone.
  const link = lonelySongLink("  https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC?si=x  ");
  assert.deepEqual(link, { provider: "spotify", embedId: "track/4uLU6hMCjMI75M1A2tKUQC", url: "https://open.spotify.com/track/4uLU6hMCjMI75M1A2tKUQC" });
  const song = roundTrip({ clientId: "c-7", kind: "song", body: "", media: { url: link.url } });
  assert.deepEqual(song.sent.body, { type: "song", clientId: "c-7", song: { url: link.url } });
  assert.equal(song.back.kind, "song");
  assert.deepEqual(song.back.media, { url: link.url });
  assert.equal(lonelySongLink("listen https://youtu.be/dQw4w9WgXcQ"), null, "words around a link stay words");
  assert.equal(lonelySongLink("https://example.com/song"), null);
  assert.equal(lonelySongLink("https://music.apple.com/us/album/a-song/1440833098?i=1440833102").provider, "apple");
});

test("signals: the seven by key; a named one carries its words inside, and the catalogue is the space's", () => {
  const hug = roundTrip({ clientId: "c-8", kind: "tap", body: "hug", answers: "kiss", answering: "i-1" });
  assert.deepEqual(hug.sent, { kind: "signal", body: { signal: "hug", answers: "kiss", answering: "i-1", clientId: "c-8" }, uploads: [], viewOnce: false });
  assert.equal(hug.back.kind, "tap");
  assert.equal(hug.back.body, "hug");
  assert.equal(hug.back.signal, undefined);
  assert.equal(hug.back.answers, "kiss", "what it answers: the key of theirs");
  assert.equal(hug.back.answering, "i-1", "which signal exactly");

  const kind = item("signal_kind", signalKindBody({ name: "  boba run ", emoji: "🧋", sound: "water" }), { mine: false });
  assert.deepEqual(kind.body, { name: "boba run", emoji: "🧋", sound: "water" });
  assert.throws(() => signalKindBody({ name: "  " }), { code: "bad_input" });
  assert.equal(signalKindBody({ name: "x", sound: "rocket" }).sound, "thinking", "only the signal sounds");
  const catalogue = namedSignals([kind, item("signal_kind", { name: "gone" }, { state: "deleted" })]);
  assert.deepEqual(catalogue, [{ id: kind.id, name: "boba run", emoji: "🧋", sound: "water", mine: false }]);
  const choices = signalChoices(catalogue);
  assert.equal(choices.length, 8, "the seven, then theirs");
  assert.equal(choices.at(-1).key, kind.id);

  const boba = roundTrip({ clientId: "c-9", kind: "tap", body: kind.id, signal: { name: "boba run", emoji: "🧋", sound: "water" } });
  assert.deepEqual(boba.sent.body, { signal: kind.id, name: "boba run", emoji: "🧋", sound: "water", clientId: "c-9" });
  assert.deepEqual(boba.back.signal, { name: "boba run", emoji: "🧋", sound: "water" });
  // Its words: "your partner sent you boba run 🧋" (the notification extension says the same).
  const tap = namedTap(boba.back.body, boba.back.signal);
  assert.equal(tapWords(tap, "your partner").title, "your partner sent you boba run 🧋");
  assert.equal(tapLine(tap, { mine: true, to: "them" }), "You sent them boba run");
  // Even with the catalogue item gone, a sent one still reads (its words are inside it).
  assert.equal(messageOf(boba.opened, people, { catalogue: new Map() }).signal.name, "boba run");
});

test("reactions, memories and read receipts are small items beside the messages", () => {
  const a = item("chat", { type: "text", text: "one", clientId: "a" }, { mine: false });
  const b = item("chat", { type: "text", text: "two", clientId: "b" }, { mine: false, createdAt: 1_800_000_010 });
  const heart = item("reaction", { parent: a.id, reaction: "heart" });
  const laugh = item("reaction", { parent: a.id, reaction: "😂" }, { mine: false });
  const goneReaction = item("reaction", { parent: b.id, reaction: "💀" }, { state: "deleted" });
  const memory = item("memory", { parent: b.id });
  const read = item("read", { through: b.id, at: 1_800_000_020 });
  const side = [heart, laugh, goneReaction, memory, read];
  assert.deepEqual(reactionsByParent(side, people).get(a.id), { [people.me]: "❤️", [people.partner]: "😂" });
  assert.equal(reactionsByParent(side, people).has(b.id), false);
  assert.equal(ownReaction(side, a.id).id, heart.id);
  assert.equal(memoriesByParent(side).get(b.id).id, memory.id);
  const messages = chatPage([a, b], side, people);
  assert.deepEqual(messages[0].reactions, { [people.me]: "❤️", [people.partner]: "😂" });
  assert.deepEqual(readsOf(side, people, messages), { [people.me]: messages[1].createdAt });
  // Unread: the partner's messages after this person's read receipt.
  assert.equal(unreadIn(messages, people.me, null), 2);
  assert.equal(unreadIn(messages, people.me, messages[0].createdAt), 1);
  assert.equal(unreadIn(messages, people.me, messages[1].createdAt), 0);
  const many = Array.from({ length: 150 }, (_, i) => ({ sender: people.partner, createdAt: `2026-12-09T00:00:${String(i % 60).padStart(2, "0")}Z`, kind: "text" }));
  assert.equal(unreadIn(many, people.me, null), 99, "99 at most");
});

test("states: deleted folds away, hidden never shows, waiting is still opening", () => {
  const base = item("chat", { type: "text", text: "x" });
  assert.equal(messageOf({ ...base, state: "deleted" }, people).kind, "deleted");
  assert.equal(messageOf({ ...base, state: "hidden" }, people), null, "hidden for me: on this person's phones only");
  assert.equal(messageOf({ ...base, state: "waiting", body: null }, people).locked, true);
  assert.equal(chatPage([{ ...base, state: "hidden" }, base], [], people).length, 1);
});

test("a reply's quote is filled from what's loaded: found, deleted, or further back", () => {
  const messages = [
    { id: "m1", sender: people.partner, kind: "image", body: "", media: { items: [{ url: "x" }] }, createdAt: "1", spoiler: true },
    { id: "m2", sender: people.me, kind: "deleted", body: "", media: null, createdAt: "2" },
    { id: "m3", sender: people.me, kind: "text", body: "yes", replyTo: { id: "m1" }, createdAt: "3" },
    { id: "m4", sender: people.me, kind: "text", body: "and", replyTo: { id: "m2" }, createdAt: "4" },
    { id: "m5", sender: people.me, kind: "text", body: "old", replyTo: { id: "m0" }, createdAt: "5" },
    { id: "m6", sender: people.me, kind: "text", body: "plain", replyTo: null, createdAt: "6" },
  ];
  const out = withQuotes(messages);
  assert.equal(out[2].replyTo.sender, people.partner);
  assert.equal(out[2].replyTo.kind, "image");
  assert.equal(out[2].replyTo.spoiler, true, "a spoiler's quote stays a spoiler");
  assert.equal(out[3].replyTo.kind, "deleted");
  assert.deepEqual(out[4].replyTo, { id: "m0", kind: "text", body: "an earlier message", sender: null, far: true });
  assert.equal(out[5], messages[5]);
});

test("old wishes aren't drawn, but the read receipt goes through them (request 571)", () => {
  const said = (text, at, extra = {}) => item("chat", { type: "text", text }, { mine: false, createdAt: 1_800_000_000 + at, ...extra });
  const wishes = (extra) => [1, 2, 3, 4].map((n) => said(OLD_WISH, 100 + n, extra));

  // A chat that ends in four of them: read through the last, though the newest drawn is "hi".
  const hi = said("hi", 0);
  const ends = [hi, ...wishes()];
  assert.deepEqual(chatPage(ends, [], people).map((m) => m.id), [hi.id]);
  assert.equal(theirNewestOf(ends), ends.at(-1).id);
  // A page of nothing else.
  const only = wishes();
  assert.deepEqual(chatPage(only, [], people), []);
  assert.equal(theirNewestOf(only), only.at(-1).id);
  // An ordinary chat: the partner's newest message, whatever came after it from me.
  const chat = [said("one", 0), said("two", 1), said("mine", 2, { mine: true })];
  assert.equal(theirNewestOf(chat), chat[1].id);
  assert.equal(theirNewestOf([chat[2]]), null);

  // On the sender's phone: read through a wish is read under their last drawn message, by the wish's own time.
  const mine = [said("hi", 0, { mine: true }), ...wishes({ mine: true })];
  const read = item("read", { through: mine.at(-1).id, at: 1_700_000_000_000 }, { mine: false });
  const drawn = chatPage(mine, [read], people);
  const reads = readsOf([read], people, drawn, mine);
  assert.equal(reads[people.partner], new Date(1_800_000_104_000).toISOString());
  assert.ok(drawn.at(-1).createdAt <= reads[people.partner]);
});

test("the open chat marks through the page's newest from them, and the summary looks past the wishes (request 571)", async () => {
  const chat = await readFile(new URL("../src/lib/chat.js", import.meta.url), "utf8");
  assert.match(chat, /theirNewest: theirNewestOf\(page\)/);
  assert.match(chat, /const newestFromThem = data\?\.pages\?\.find\(\(page\) => page\.theirNewest\)\?\.theirNewest \?\? null;/);
  assert.match(chat, /kinds: \[\.\.\.CHAT_KINDS\], limit: waiting \+ 24 \}/);
});

test("a drawing for their lock screen never shows in the chat, and counts for nothing there (the owner, 28 Dec)", () => {
  let n = 0;
  const at = (body, extra = {}) => item("chat", { type: "text", ...body }, { mine: false, createdAt: 1_800_000_000 + ++n, place: n, state: "open", ...extra });
  const card = () => at({ text: "", drawing: { v: 1, w: 1000, h: 2174, on: "lock", strokes: [] } });
  const note = at({ text: "", drawing: { v: 1, w: 1000, h: 1250, strokes: [] } });
  const hi = at({ text: "hi" });
  const one = card();
  const answer = at({ text: "so cute", replyTo: one.id });
  const last = card();
  const page = [note, hi, one, answer, last];
  assert.deepEqual(chatPage(page, [], people).map((m) => m.id), [note.id, hi.id, answer.id], "a love note stays, both cards are gone");
  assert.equal(chatPage(page, [], people).at(-1).replyTo ?? null, null, "an answer to one stands by itself");
  assert.equal(theirNewestOf(page), last.id, "but the read receipt goes through it");
  // Waiting: what one sees in the chat, not the cards.
  assert.equal(waitingIn(page, []), 3);
  const mark = (through) => item("read", { through }, { mine: true, state: "open" });
  assert.equal(waitingIn(page, [mark(hi.id)]), 1);
  assert.equal(waitingIn(page, [mark(answer.id)]), 0, "only a card is left");
  assert.equal(waitingIn([...page, at({ text: "mine" }, { mine: true })], []), 0);
});
