// Request 498: the message island's data (src/lib/incomingItems.js).
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { doodleOf, NEUTRAL, lineOf, makeIncoming, navigateOf } from "../src/lib/incomingItems.js";

const NOW = Date.UTC(2026, 11, 25, 20, 0, 0);
const seconds = (ago = 0) => (NOW - ago) / 1000;
const item = (id, more = {}) => ({ id, kind: "chat", state: "open", mine: false, version: 1, visibleAt: null, createdAt: seconds(1000), ...more });
const card = { name: "Robin", picture: "data:image/jpeg;base64,AA" };
const says = { title: "Robin", body: "meet me at six", category: "CHAT", picture: null, locked: false };
function island(items, { words = says, showing = () => true } = {}) {
  const store = new Map(items.map((x) => [x.id, x]));
  const list = makeIncoming({ read: async (id) => store.get(id) ?? null, line: async (x) => lineOf(x, { words, card }), showing, now: () => NOW });
  return { list, store, news: (...ids) => list.news({ ids, kinds: ["chat"] }) };
}

test("A message: the core's words, the partner's name and picture, and where a tap goes", async () => {
  const { list, news } = island([item("m1")]);
  await news("m1");
  assert.deepEqual(list.newest(), { id: "m1", kind: "chat", name: "Robin", picture: card.picture, title: null, text: "meet me at six", thumb: null, navigate: "/world/chat", at: NOW - 1000, count: 1 });
});

test("The newest shows, with how many came; putting it away puts the earlier ones away, and nothing comes twice", async () => {
  const { list, news } = island([item("m1", { createdAt: seconds(3000) }), item("m2", { createdAt: seconds(2000) }), item("m3")]);
  await news("m2");
  await news("m1", "m2");
  assert.deepEqual([list.newest().id, list.newest().count], ["m2", 2]);
  list.dismiss("m2");
  assert.equal(list.newest(), null);
  await news("m1", "m2", "m3");
  assert.deepEqual([list.newest().id, list.newest().count], ["m3", 1]);
});

test("Never one's own, never older than 20 s, never a quiet kind, never on the chat or in the background", async () => {
  const quiet = island([item("mine", { mine: true }), item("old", { createdAt: seconds(21_000) }), item("read", { kind: "read" }), item("gone", { state: "deleted" })]);
  await quiet.news("mine", "old", "read", "gone");
  assert.equal(quiet.list.newest(), null);
  let there = false;
  const chat = island([item("m1"), item("m2")], { showing: () => there });
  await chat.news("m1");
  there = true;
  await chat.news("m1");
  assert.equal(chat.list.newest(), null, "seen in the chat: not told later");
  await chat.news("m2");
  assert.equal(chat.list.newest().id, "m2");
  chat.list.clear();
  assert.equal(chat.list.newest(), null, "the chat was opened");
});

test("The question game: an answer comes quietly, only the bell after a sitting is told, and it opens the game", async () => {
  const words = { title: "questions for you two ♡", body: "Robin answered 3 questions. your turn", category: null, picture: null, locked: false };
  const { list } = island([item("a1", { kind: "ask", body: { question: "dp-0003", text: "the lake" } }), item("b1", { kind: "ask", body: { tell: { n: 3, open: false } } })], { words });
  await list.news({ ids: ["a1"], kinds: ["ask"] });
  assert.equal(list.newest(), null);
  await list.news({ ids: ["b1"], kinds: ["ask"] });
  assert.deepEqual([list.newest().title, list.newest().text, list.newest().navigate, list.newest().count], ["questions for you two ♡", "Robin answered 3 questions. your turn", "/world/play?ask=1", 1]);
});

test("One that isn't opened yet comes when it is; a scheduled note is new when its time comes", async () => {
  const { list, store, news } = island([item("m1", { state: "waiting", kind: null }), item("n1", { kind: "note", createdAt: seconds(86_400_000), visibleAt: seconds(2000) })]);
  await list.news({ ids: ["m1"], kinds: [""] });
  assert.equal(list.newest(), null);
  store.set("m1", item("m1"));
  await news("m1");
  assert.equal(list.newest().id, "m1");
  list.dismiss("m1");
  await list.news({ ids: ["n1"], kinds: ["note"] });
  assert.equal(list.newest().navigate, "/world/mail?item=n1");
});

test("Locked notifications and the chat lock: neutral words, no name, no picture, no thumb", () => {
  const photo = { ...says, body: "📷 photo", picture: "thumb" };
  const thumbUrl = (id) => `thumb:${id}`;
  assert.equal(lineOf(item("p1"), { words: photo, card, thumbUrl }).thumb, "thumb:p1");
  for (const line of [lineOf(item("p1"), { words: { ...photo, locked: true }, card, thumbUrl }), lineOf(item("p1"), { words: photo, chatLocked: true, card, thumbUrl })]) {
    assert.deepEqual([line.kind, line.name, line.picture, line.title, line.text, line.thumb], ["locked", null, null, null, NEUTRAL, null]);
  }
  assert.equal(lineOf(item("n1", { kind: "note" }), { words: { title: "for later", body: "hi", locked: false }, chatLocked: true, card }).text, "hi", "the chat lock is the chat's");
});

test("Each kind's one line; a love note opens to its replay; an app build without the words says only that something came", () => {
  const signal = lineOf(item("s1", { kind: "signal" }), { words: { title: "Robin sent you a big hug 🤗", body: "(っ´▽`)っ  a long one" }, card });
  assert.equal(signal.text, "Robin sent you a big hug 🤗");
  const shrine = lineOf(item("x1", { kind: "shrine_notice" }), { words: { title: "your shrine 👀", body: "Robin swapped your portrait" }, card });
  assert.deepEqual([shrine.title, shrine.text, shrine.navigate], ["your shrine 👀", "Robin swapped your portrait", "/world?whose=mine"]);
  const coupon = lineOf(item("x2", { kind: "shrine_notice", body: { type: "coupon" } }), { words: { title: "your coupons ♡", body: "Robin used a coupon" }, card });
  assert.deepEqual([coupon.kind, coupon.text, coupon.navigate], ["shrine_notice", "Robin used a coupon", "/world?whose=theirs"]);
  const love = lineOf(item("AB-1"), { words: { title: "Robin", body: "drew you a little love note ♡", category: "CHAT_DRAWING", picture: "thumb" }, card });
  assert.deepEqual([love.kind, love.navigate], ["drawing", "/world/draw?item=ab-1"]);
  assert.deepEqual([lineOf(item("m1"), { words: { title: null, body: null }, card }).text, lineOf(item("m1"), { card: null }).name], [NEUTRAL, "your partner"]);
});

test("A tap goes where the notification's does (NotificationService.swift navigate)", async () => {
  const swift = await readFile(new URL("../ios/App/NotificationService/NotificationService.swift", import.meta.url), "utf8");
  const body = swift.slice(swift.indexOf("static func navigate(kind:"), swift.indexOf("static func present("));
  const cases = [...body.matchAll(/case ((?:"\w+"(?:, )?)+): return (?:itemId\.map \{ )?"([^"]+)"/g)];
  assert.equal(cases.length, 11);
  for (const [, kinds, to] of cases) for (const [, kind] of kinds.matchAll(/"(\w+)"/g)) assert.equal(navigateOf(kind, "ID"), to.replace("\\($0.lowercased(", "id").replace("\\($0)", "ID").replace(/id\)+$/, "id"), kind);
});

test("A pinned drawing opens in the sketchbook, any other notice on the shrine (request 525)", async () => {
  const pins = { d: { kind: "pin", body: { type: "drawing" } }, n: { kind: "pin", body: { type: "note" } } };
  const of = (body) => doodleOf({ kind: "shrine_notice", body }, async (id) => pins[id] ?? Promise.reject(new Error("gone")));
  assert.deepEqual([await of({ type: "drawing", ref: "x" }), await of({ ref: "d" })], ["x", "d"]);
  assert.deepEqual([await of({ ref: "n" }), await of({ ref: "gone" }), await of({ type: "candle", ref: "d" }), await of({})], [null, null, null, null]);
  assert.equal(lineOf({ id: "s", kind: "shrine_notice", body: {} }, { doodle: "d" }).navigate, "/world/play?doodle=d");
});
