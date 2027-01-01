// The room for photos and films (round 7): 1 GB for the two of them, 20 with plus, held only while LIMITS_ON is on.
// What the server refuses, what it never does, the words for sizes, and what "make some room" lists. Pure.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LIMITS_ON, SMALL_FILE, STORAGE_LIMITS, UNDER_WAY_ROOM, countStorage, mayStore, sizeWords } from "../shared/limits.js";
import { everyItem, heaviest } from "../src/world/plus/heaviest.js";
import { trialReminderWords } from "../shared/plus.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const MB = 1024 ** 2, GB = 1024 ** 3, FILM = 40 * MB;
const free = STORAGE_LIMITS.free;

test("off, every file goes up, however much is there", () => {
  assert.equal(LIMITS_ON, false);
  assert.ok(mayStore(200 * MB, { settled: 50 * GB }));
  assert.equal(countStorage(50 * GB).blocked, false);
});

test("on: a film waits once they're over, not before, and plus makes room at once", () => {
  assert.ok(mayStore(FILM, { settled: free - 1, on: true }), "the one that crosses the line still goes");
  assert.ok(mayStore(FILM, { settled: free, on: true }));
  assert.ok(!mayStore(FILM, { settled: free + 1, on: true }));
  assert.ok(mayStore(FILM, { settled: free + 1, paid: true, on: true }));
  assert.ok(!mayStore(FILM, { settled: STORAGE_LIMITS.paid + 1, paid: true, on: true }));
  // Plus ended with 6 GB there: new films wait. (Nothing in this rule reads, hides or deletes anything.)
  assert.ok(!mayStore(FILM, { settled: 6 * GB, on: true }));
});

test("small things are never the thing that's refused: a thumbnail, two minutes of voice, a drawing", () => {
  for (const size of [40_000, 700_000, 2 * MB, SMALL_FILE]) assert.ok(mayStore(size, { settled: 100 * GB, on: true }));
  assert.ok(!mayStore(SMALL_FILE + 1, { settled: 100 * GB, on: true }));
  // Two minutes at 192 kbit a second, the most a phone records: still small.
  assert.ok((120 * 192_000) / 8 < SMALL_FILE);
});

test("what is under way may finish: the last ten minutes don't count, up to a point", () => {
  assert.ok(mayStore(FILM, { settled: free - MB, all: free + 500 * MB, on: true }), "the rest of an album");
  assert.ok(!mayStore(FILM, { settled: free - MB, all: free + UNDER_WAY_ROOM + 1, on: true }), "not without end");
});

test("sizes in words, never rounded up to full", () => {
  assert.deepEqual([0, 900_000, 8.27 * MB, 860.9 * MB, 1023.9 * MB, GB, 1.49 * GB, 20 * GB].map(sizeWords), ["0 MB", "0.8 MB", "8.2 MB", "860 MB", "1023 MB", "1 GB", "1.4 GB", "20 GB"]);
});

const sent = (id, sizes, more = {}) => ({ id, kind: "chat", mine: true, state: "open", viewOnce: false, place: 1, body: { type: "image", album: sizes.map((_, part) => ({ type: "image", part })) }, files: sizes.flatMap((size, part) => [{ role: "full", part, size }, { role: "thumb", part, size: 1000 }]), ...more });

test("make some room: only one's own photos and films, the biggest first, a bundle as one", () => {
  const film = sent("film", [50 * MB]);
  film.body.album[0] = { type: "video", part: 0, duration: 21.6 };
  const list = heaviest(
    [
      sent("small", [MB]),
      film,
      sent("bundle", [2 * MB, 3 * MB]),
      sent("theirs", [90 * MB], { mine: false }),
      sent("once", [9 * MB], { viewOnce: true }),
      sent("gone", [9 * MB], { state: "deleted" }),
      sent("words", [], { body: { type: "text", text: "hi" }, files: [] }),
      sent("voice", [2 * MB], { body: { type: "voice", voice: { part: 0 } } }),
    ],
    new Set(["bundle"]),
  );
  assert.deepEqual(list.map((one) => one.id), ["film", "bundle", "small"]);
  assert.deepEqual([list[0].seconds, list[0].parts, list[0].kept], [22, 1, false]);
  assert.deepEqual([list[1].size, list[1].parts, list[1].kept], [5 * MB + 2000, 2, true]);
});

test("a long chat is read a page at a time, to its start, and never round in circles", async () => {
  const all = Array.from({ length: 1000 }, (_, i) => ({ ...sent(`m${i}`, [MB]), place: i + 1 }));
  const asked = [];
  const core = async ({ before = Infinity, limit }) => (asked.push(before), all.filter((item) => item.place < before).slice(-limit));
  assert.equal((await everyItem(core)).length, 1000);
  assert.deepEqual(asked, [Infinity, 601, 201]);
  let calls = 0;
  await everyItem(async () => (calls++, all.slice(0, 400).map((item) => ({ ...item, place: undefined }))));
  assert.ok(calls <= 2, "an app that can't page is asked twice at most");
});

test("the app asks before, the server holds it, and off nothing is fetched", () => {
  const composer = read("src/world/chat/Composer.jsx");
  assert.match(composer, /photoRoom\.may\(\{ kept: choose, say: setHint \}\) && choose\(\)/, "before one is picked, in iOS's picker or the browser's");
  assert.match(composer, /hasPhotos && !sure && !photoRoom\.may/, "and as it's sent (a pasted one)");
  assert.match(read("src/world/plus/room.jsx"), /if \(!LIMITS_ON \|\| !PLUS_ON\) return ROOMY;/);
  assert.match(read("src/lib/room.js"), /if \(!LIMITS_ON\) return;/);
  assert.match(read("src/world/me/MeSection.jsx"), /LIMITS_ON && PLUS_ON \? lazy\(\(\) => import\("\.\.\/plus\/RoomPage\.jsx"\)\) : null/);
});

test("deleting the account says that Apple goes on charging, first and with the way there, only while plus is offered", () => {
  assert.match(read("src/world/me/AccountScreens.jsx"), /<Screen title="delete account">\s*<StillPaying \/>/);
  const words = read("src/world/plus/StillPaying.jsx");
  assert.match(words, /if \(!PLUS_ON \|\| !stillPaying\(plus\)\) return null;/);
  assert.match(words, /plus\.by === "me" && \(plus\.willRenew \|\| plus\.billingIssue\)/, "to the one who pays, unless it's cancelled already");
  assert.match(words, /<Row href=\{MANAGE\} external/);
});

test("the free week's reminder on a locked phone: what it's about, and nothing of the app or the two of them", () => {
  const row = { expiresAt: new Date("2027-01-03T12:00:00Z") };
  const { title, body } = trialReminderWords(row, "UTC", { quiet: true });
  assert.equal(title, "ilov3u");
  assert.equal(body, "your free week ends sunday, then it renews. tap to change that.");
  assert.doesNotMatch(body, /plus|partner|both|love|♡|[$€£]/i);
  assert.match(trialReminderWords(row, "UTC").body, /^your free week of plus ends sunday\./, "the open words stay as they were");
});
