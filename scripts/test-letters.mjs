// Letters, notes and the jar beyond the source app (2l): shared/letters.js and the letter gates in
// shared/limits.js. Pure: no server, no core.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  LETTER_FONTS,
  LETTER_STICKERS,
  NOTE_COLOURS,
  NOTE_FONTS,
  NOTE_PAPERS,
  NOTE_STICKERS,
  PAPERS,
  SEALS,
  STICKERS_MAX,
  cleanStickers,
  noteBody,
  notePaperOf,
  fontFamily,
  fontOf,
  OPEN_WHEN,
  anniversaries,
  anniversaryLine,
  boardOrder,
  cleanAddins,
  countdown,
  NUDGE_LINES,
  editable,
  fold,
  letterBody,
  letterLines,
  letterbox,
  moveTo,
  nudgeLine,
  openWhenFor,
  openWhenShelf,
  openWhenWords,
  openedLine,
  ritual,
  ritualStart,
  searchLetters,
  sealable,
  stampOf,
  ticketStub,
  tiltOf,
} from "../shared/letters.js";
import { FREE_LIMITS, LIMITS_ON, countLimits, gateLetter } from "../shared/limits.js";
import { mailOf } from "../src/world/mail/mailItems.js";
import { readFile } from "node:fs/promises";
import { resetPhoneUnits, setPhoneUnits } from "../shared/phoneUnits.js";

const TZ = "Europe/London";
const letter = (over = {}) => ({ id: "l1", kind: "note", from: "partner", locked: false, openedAt: null, createdAt: "2026-12-01T10:00:00.000Z", title: "hi", body: "words", whenKey: null, openWhen: null, ...over });

test("open when: a topic's words, or the writer's own; the shelf lists the partner's unopened ones", () => {
  assert.equal(openWhenWords({ whenKey: "sad" }), "you’re sad");
  assert.equal(openWhenWords({ whenKey: "sad", openWhen: "the rain won’t stop" }), "the rain won’t stop");
  assert.equal(openWhenWords({ whenKey: "nope" }), "");
  const letters = [
    letter({ id: "a", kind: "open_when", whenKey: "sleep", createdAt: "2026-11-01T00:00:00Z" }),
    letter({ id: "b", kind: "open_when", whenKey: "sad", createdAt: "2026-11-05T00:00:00Z" }),
    letter({ id: "c", kind: "open_when", whenKey: "sad", openedAt: "2026-12-01T00:00:00Z" }),
    letter({ id: "d", kind: "open_when", whenKey: "sad", from: "me" }),
    letter({ id: "e", kind: "note" }),
  ];
  // Manual: every unopened one of theirs, oldest first; nothing surfaced without a feeling.
  assert.deepEqual(openWhenShelf(letters).map((l) => [l.id, l.surfaced]), [["a", false], ["b", false]]);
  // Feeling-triggered: "sad" brings the sad one to the front.
  assert.deepEqual(openWhenShelf(letters, "sad").map((l) => [l.id, l.surfaced]), [["b", true], ["a", false]]);
});

test("open when, surfaced by a feeling: the old eight and the Us profile's sixteen both map in", () => {
  const letters = [
    letter({ id: "sad", kind: "open_when", whenKey: "sad" }),
    letter({ id: "miss", kind: "open_when", whenKey: "miss" }),
    letter({ id: "stress", kind: "open_when", whenKey: "stressed" }),
    letter({ id: "sleep", kind: "open_when", whenKey: "sleep" }),
    letter({ id: "own", kind: "open_when", whenKey: null, openWhen: "it’s raining" }),
  ];
  assert.deepEqual(openWhenFor("sad", letters).map((l) => l.id), ["sad"]);
  assert.deepEqual(openWhenFor("missing_you", letters).map((l) => l.id), ["miss"]);
  assert.deepEqual(openWhenFor("lonely", letters).map((l) => l.id), ["miss"]);
  assert.deepEqual(openWhenFor("overwhelmed", letters).map((l) => l.id), ["stress"]);
  assert.deepEqual(openWhenFor("stressed", letters).map((l) => l.id), ["stress"]);
  // No feeling, an unmapped one, a manual-only topic or the writer's own words: nothing surfaces.
  assert.deepEqual(openWhenFor(null, letters), []);
  assert.deepEqual(openWhenFor("sleepy", letters), []);
  assert.deepEqual(openWhenFor("playful", letters), []);
  // Opened, still sealed by a date, or my own: never surfaced.
  assert.deepEqual(openWhenFor("sad", [letter({ kind: "open_when", whenKey: "sad", openedAt: "x" }), letter({ kind: "open_when", whenKey: "sad", locked: true }), letter({ kind: "open_when", whenKey: "sad", from: "me" })]), []);
  // Every topic's feelings are known feeling keys.
  const known = new Set(["happy", "content", "excited", "sad", "angry", "anxious", "overwhelmed", "playful", "loved", "silly", "cosy", "peaceful", "sleepy", "busy", "meh", "missing_you", "lonely", "stressed", "grumpy", "sick"]);
  for (const topic of OPEN_WHEN) for (const f of topic.feelings) assert.ok(known.has(f), `${topic.key}: ${f}`);
});

test("a letter's sealed body: kinds, topics, papers, seals, fonts and add-ins cleaned", () => {
  const body = letterBody({ kind: "open_when", whenKey: "sad", title: "  for you ", body: " hello ", paper: "grid", seal: "moon", font: "script", addins: { flower: "daisy", photo: "media:0b0f6c2e-1111-4222-8333-944455556666", song: { url: "http://x" }, voice: { media: "media:0b0f6c2e-1111-4222-8333-944455556667", seconds: 999 }, sticker: "x" } });
  assert.deepEqual(body, {
    kind: "open_when",
    title: "for you",
    text: "hello",
    whenKey: "sad",
    openWhen: "you’re sad",
    paper: "grid",
    seal: "moon",
    font: "flourish",
    addins: { flower: "daisy", photo: "media:0b0f6c2e-1111-4222-8333-944455556666", voice: { media: "media:0b0f6c2e-1111-4222-8333-944455556667", seconds: 120 } },
  });
  const plain = letterBody({ kind: "weird", title: "t", body: "b", paper: "glitter", seal: "skull", font: "comic" });
  assert.deepEqual([plain.kind, plain.paper, plain.seal, plain.font, plain.whenKey, plain.addins], ["note", "cream", "heart", "hand", undefined, undefined]);
  assert.deepEqual(cleanAddins({ song: { url: "https://music.example/x", title: "sunday tea", cover: "javascript:1" } }), { song: { url: "https://music.example/x", title: "sunday tea", artist: null, cover: null } });
  // A topic-less open-when with words of its own keeps them; with neither it can't be sealed.
  assert.equal(letterBody({ kind: "open_when", openWhen: "it rains", title: "t", body: "b" }).openWhen, "it rains");
  assert.equal(sealable({ kind: "open_when", title: "t", body: "b" }), false);
  assert.equal(sealable({ kind: "open_when", whenKey: "miss", title: "t", body: "b" }), true);
});

test("round 3: papers, seals, hands and stickers; what's older reads as it did, and an older phone reads what's newer", () => {
  assert.ok(PAPERS.length >= 14 && SEALS.length >= 14 && LETTER_FONTS.length >= 10);
  assert.ok(NOTE_PAPERS.length >= 14 && NOTE_FONTS.length >= 10);
  for (const [groups, name] of [[LETTER_STICKERS, "letter"], [NOTE_STICKERS, "note"]]) {
    const keys = groups.flatMap((group) => group.items);
    assert.ok(keys.length >= 24, name);
    assert.equal(new Set(keys).size, keys.length, name);
  }
  // Every note paper names one of the four an older phone knows.
  for (const paper of NOTE_PAPERS) assert.ok(NOTE_COLOURS.includes(paper.colour), paper.key);
  assert.deepEqual(noteBody({ kind: "note", title: "a", body: "b", paper: "cat", font: "marker", look: 2, stickers: [{ key: "duck", x: 0.5, y: 0.4, size: 0.2, turn: 370 }] }), {
    kind: "note", title: "a", text: "b", colour: "cream", paper: "cat", font: "marker", look: 2, stickers: [{ key: "duck", x: 0.5, y: 0.4, size: 0.2, turn: 10 }],
  });
  assert.deepEqual(noteBody({ title: "a", body: "b", colour: "kraft" }), { kind: "note", title: "a", text: "b", colour: "kraft" }, "a note as 1.0 (20) wrote it");
  assert.equal(notePaperOf(undefined, "kraft"), "kraft");
  assert.equal(notePaperOf("glitter", "nope"), "butter");
  assert.equal(letterBody({ title: "t", body: "b" }).look, undefined, "only the writing desk says how it's laid out");
  // Stickers from anywhere are safe to draw: broken ones go, wild ones come back onto the paper, twelve at most.
  assert.deepEqual(cleanStickers("x"), []);
  assert.deepEqual(cleanStickers([null, { key: "<svg>" }, { key: "bow", x: "no", y: 1 }, { key: "bow", x: 9, y: -3, size: 7, turn: -190 }]), [{ key: "bow", x: 1, y: 0, size: 0.52, turn: 170 }]);
  assert.equal(cleanStickers(Array.from({ length: 40 }, () => ({ key: "bow", x: 0.5, y: 0.5 }))).length, STICKERS_MAX);
  // A key only a newer phone draws stays with the letter.
  assert.equal(letterBody({ title: "t", body: "b", stickers: [{ key: "from-the-future", x: 0.1, y: 0.1 }] }).stickers[0].key, "from-the-future");
});

test("the sealing ritual: paper, seal, words, add-ins, then fold, press, fly; nothing lost on a failed send", () => {
  let s = ritualStart();
  assert.equal(s.step, "paper");
  s = ritual(s, { type: "set", patch: { paper: "airmail" } });
  s = ritual(s, { type: "next" });
  assert.equal(s.step, "seal");
  s = ritual(s, { type: "set", patch: { seal: "star" } });
  s = ritual(s, { type: "next" });
  assert.equal(s.step, "write");
  // No words yet: it stays to write.
  s = ritual(s, { type: "next" });
  assert.deepEqual([s.step, s.error], ["write", "words first ♡"]);
  assert.equal(ritual(s, { type: "seal" }).step, "write");
  s = ritual(s, { type: "set", patch: { title: "hello", body: "you" } });
  s = ritual(s, { type: "next" });
  assert.equal(s.step, "addins");
  s = ritual(s, { type: "addin", key: "flower", value: "rose" });
  assert.deepEqual(s.draft.addins, { flower: "rose" });
  s = ritual(s, { type: "addin", key: "flower", value: null });
  assert.deepEqual(s.draft.addins, {});
  s = ritual(s, { type: "addin", key: "flower", value: "forget" });
  s = ritual(s, { type: "seal" });
  assert.equal(s.step, "fold");
  // Mid-animation, choices are closed and out-of-order events change nothing.
  assert.equal(ritual(s, { type: "set", patch: { paper: "cream" } }).draft.paper, "airmail");
  assert.equal(ritual(s, { type: "pressed" }).step, "fold");
  s = ritual(ritual(s, { type: "folded" }), { type: "pressed" });
  assert.equal(s.step, "fly");
  const failed = ritual(s, { type: "failed" });
  assert.deepEqual([failed.step, failed.draft.title, failed.draft.addins.flower], ["addins", "hello", "forget"]);
  s = ritual(s, { type: "flown", id: "x" });
  assert.deepEqual([s.step, s.id, s.draft.paper, s.draft.seal], ["sent", "x", "airmail", "star"]);
});

test("opened receipts: “opened sat 9:02 ♡”, today, or the date after a week, on the phone's clock (lists/125)", () => {
  const now = new Date("2026-12-12T12:00:00Z"); // a saturday
  setPhoneUnits({ miles: false, hour24: true });
  assert.equal(openedLine(null, { now, tz: TZ }), null);
  assert.equal(openedLine("2026-12-12T09:02:00Z", { now, tz: TZ }), "opened today 09:02 ♡");
  assert.equal(openedLine("2026-12-05T21:30:00Z", { now: new Date("2026-12-07T12:00:00Z"), tz: TZ }), "opened sat 21:30 ♡");
  assert.equal(openedLine("2026-11-02T08:00:00Z", { now, tz: TZ }), "opened 2 nov 08:00 ♡");
  assert.equal(openedLine("not a date", { now, tz: TZ }), null);
  setPhoneUnits({ miles: true, hour24: false });
  assert.equal(openedLine("2026-12-12T09:02:00Z", { now, tz: TZ }), "opened today 9:02 am ♡");
  assert.equal(openedLine("2026-12-05T21:30:00Z", { now: new Date("2026-12-07T12:00:00Z"), tz: TZ }), "opened sat 9:30 pm ♡");
  resetPhoneUnits();
});

test("opened receipts from the core's items: the writer sees when the partner opened it", () => {
  const items = [
    { id: "L", kind: "letter", mine: true, state: "open", version: 1, createdAt: 1_765_000_000, visibleAt: null, body: { kind: "note", title: "t", text: "b", seal: "moon" } },
    { id: "o", kind: "opened", mine: false, state: "open", version: 1, createdAt: 1_765_100_000, visibleAt: null, body: { parent: "L", of: "letter" } },
  ];
  const { written } = mailOf(items, { now: 1_765_200_000_000 });
  assert.equal(written[0].openedAt, new Date(1_765_100_000 * 1000).toISOString());
  assert.equal(written[0].seal, "moon");
});

test("the letterbox: by year and month with a stamp each, newest first; sealed ones wait", () => {
  const letters = [
    letter({ id: "1", createdAt: "2025-12-24T10:00:00Z" }),
    letter({ id: "2", createdAt: "2026-12-02T10:00:00Z" }),
    letter({ id: "3", createdAt: "2026-12-01T10:00:00Z", from: "me" }),
    letter({ id: "4", createdAt: "2026-02-14T10:00:00Z" }),
    letter({ id: "5", createdAt: "2026-12-03T10:00:00Z", locked: true }),
  ];
  const box = letterbox(letters, { tz: TZ });
  assert.deepEqual(
    box.map((y) => [y.year, y.months.map((m) => [m.name, m.stamp, m.letters.map((l) => l.id)])]),
    [
      ["2026", [["december", "star", ["2", "3"]], ["february", "heart", ["4"]]]],
      ["2025", [["december", "star", ["1"]]]],
    ],
  );
  assert.equal(stampOf("2026-07-01T12:00:00Z", TZ), "shell");
});

test("letterbox search on the phone: every word, any field, accents and curly quotes folded", () => {
  const letters = [
    letter({ id: "a", title: "Café days", body: "we’ll go back to the little café", createdAt: "2026-05-01T10:00:00Z" }),
    letter({ id: "b", title: "for the rain", body: "open me", kind: "open_when", whenKey: "sad", createdAt: "2026-12-01T10:00:00Z", from: "me" }),
    letter({ id: "c", title: "secret", body: "not yet", locked: true }),
  ];
  const names = { me: "bun", partner: "Mochi" };
  assert.equal(fold("  CAFÉ’s  "), "cafe's");
  assert.deepEqual(searchLetters(letters, "cafe", { names, tz: TZ }).map((l) => l.id), ["a"]);
  assert.deepEqual(searchLetters(letters, "we'll little", { names, tz: TZ }).map((l) => l.id), ["a"]);
  assert.deepEqual(searchLetters(letters, "sad", { names, tz: TZ }).map((l) => l.id), ["b"]);
  assert.deepEqual(searchLetters(letters, "mochi may", { names, tz: TZ }).map((l) => l.id), ["a"]);
  assert.deepEqual(searchLetters(letters, "bun december 2026", { names, tz: TZ }).map((l) => l.id), ["b"]);
  assert.deepEqual(searchLetters(letters, "secret", { names, tz: TZ }), []);
  assert.deepEqual(searchLetters(letters, "   ", { names, tz: TZ }), []);
});

test("anniversaries: “a year ago today, mochi wrote…”, the most years first", () => {
  const now = new Date("2026-12-12T09:00:00Z");
  const letters = [
    letter({ id: "1y", createdAt: "2025-12-12T20:00:00Z" }),
    letter({ id: "2y", createdAt: "2024-12-12T08:00:00Z", from: "me" }),
    letter({ id: "today", createdAt: "2026-12-12T07:00:00Z" }),
    letter({ id: "other", createdAt: "2025-12-11T20:00:00Z" }),
  ];
  const found = anniversaries(letters, { now, tz: TZ });
  assert.deepEqual(found.map((f) => [f.letter.id, f.years]), [["2y", 2], ["1y", 1]]);
  assert.equal(anniversaryLine(found[1], { partner: "mochi" }), "a year ago today, mochi wrote…");
  assert.equal(anniversaryLine(found[0], { partner: "mochi" }), "2 years ago today, you wrote…");
});

test("tickets: a countdown in human units, the stub's day and time, editable until it goes", () => {
  const now = new Date("2026-12-12T09:00:00Z");
  assert.equal(countdown("2026-12-12T09:00:30Z", now), "any moment");
  assert.equal(countdown("2026-12-12T09:20:00Z", now), "in 20 min");
  assert.equal(countdown("2026-12-12T12:00:00Z", now), "in 3 h");
  assert.equal(countdown("2026-12-13T10:00:00Z", now), "tomorrow");
  assert.equal(countdown("2026-12-16T09:00:00Z", now), "in 4 days");
  assert.equal(countdown("2026-12-12T08:00:00Z", now), "sent");
  setPhoneUnits({ miles: false, hour24: true });
  assert.deepEqual(ticketStub("2026-12-13T08:00:00Z", { now, tz: TZ }), { day: "tomorrow", time: "08:00" });
  assert.deepEqual(ticketStub("2026-12-12T22:00:00Z", { now, tz: TZ }), { day: "today", time: "22:00" });
  assert.deepEqual(ticketStub("2026-12-14T08:00:00Z", { now, tz: TZ }), { day: "mon", time: "08:00" });
  setPhoneUnits({ miles: true, hour24: false });
  assert.deepEqual(ticketStub("2026-12-12T22:00:00Z", { now, tz: TZ }), { day: "today", time: "10:00 pm" });
  resetPhoneUnits();
  assert.equal(editable({ at: "2026-12-12T09:05:00Z" }, now.getTime()), true);
  assert.equal(editable({ at: "2026-12-12T09:00:30Z" }, now.getTime()), false);
});

test("the sticky board: saved order kept, new notes first, drags move one note", () => {
  const notes = [
    { id: "a", at: "2026-12-01" },
    { id: "b", at: "2026-12-02" },
    { id: "c", at: "2026-12-03" },
  ];
  assert.deepEqual(boardOrder(notes, []), ["c", "b", "a"]);
  assert.deepEqual(boardOrder(notes, ["a", "gone", "b"]), ["c", "a", "b"]);
  assert.deepEqual(moveTo(["a", "b", "c"], "a", 2), ["b", "c", "a"]);
  assert.deepEqual(moveTo(["a", "b", "c"], "c", 0), ["c", "a", "b"]);
  assert.deepEqual(moveTo(["a", "b", "c"], "x", 0), ["a", "b", "c"]);
  for (const id of ["a", "b", "zz", "0b0f6c2e"]) assert.ok(Math.abs(tiltOf(id)) <= 2 && tiltOf(id) === tiltOf(id));
});

test("limits: open-when is two per couple on the free plan, plus papers, seals and fonts are marked", () => {
  assert.equal(LIMITS_ON, false);
  assert.equal(FREE_LIMITS.openWhen, 2);
  const ow = (mine, id) => ({ id, kind: "letter", mine, state: "open", body: { kind: "open_when", whenKey: "sad" } });
  const items = [ow(true, "1"), ow(false, "2")];
  assert.equal(countLimits(items).counts.openWhen, 2);
  // A third (either of them) passes the couple's two: counted, never blocked while the switch is off.
  const third = gateLetter({ kind: "open_when", paper: "cream", seal: "heart", font: "hand" }, items);
  assert.deepEqual([third.over.openWhen, third.blocked, third.plus], [true, [], []]);
  assert.deepEqual(gateLetter({ kind: "open_when" }, items, { on: true }).blocked, ["openWhen"]);
  assert.deepEqual(gateLetter({ kind: "open_when" }, items, { on: true, paid: true }).blocked, []);
  // Editing one already there adds nothing.
  assert.equal(gateLetter({ kind: "open_when" }, items, { isNew: false }).over.openWhen, false);
  // Plus choices: a third paper, any seal but the heart. Every handwriting is free (#413: three faces,
  // the default and two more, lists/71).
  assert.deepEqual(gateLetter({ kind: "note", paper: "gingham", seal: "gold", font: "rounded" }, []).plus, ["paper", "seal"]);
  assert.deepEqual(gateLetter({ kind: "note", paper: "lined", seal: "heart", font: "script" }, []).plus, []);
  // A fourth dated letter passes the free three.
  const later = Date.now() + 86_400_000;
  const dated = [1, 2, 3].map((n) => ({ id: `d${n}`, kind: "letter", mine: true, state: "open", visibleAt: later / 1000, body: { kind: "note" } }));
  assert.equal(gateLetter({ kind: "note", unlockAt: new Date(later).toISOString() }, dated).over.lockedLetters, true);
});

test("the open-when nudge: three lines in NOTIFICATIONS.md's voice, steady for a letter", () => {
  // The longest name the voice rules count with (10), and the longest topic a feeling can surface.
  const name = "abcdefghij";
  const longest = OPEN_WHEN.filter((t) => t.feelings.length).sort((a, b) => b.words.length - a.words.length)[0];
  assert.equal(NUDGE_LINES.length, 3);
  for (const [title, body] of NUDGE_LINES) {
    for (const line of [title, body]) {
      assert.equal(line, line.toLowerCase(), line);
      assert.doesNotMatch(line, /!/, line);
      assert.ok((line.match(/[♡✉✧✦★☆♥]/gu) ?? []).length <= 1, line);
    }
    assert.ok(title.length <= 24, title);
    const filled = body.replaceAll("{name}", name).replaceAll("{words}", longest.words);
    assert.ok(filled.length <= 90, filled);
  }
  const letter = { id: "1b4e28ba-2fa1-11d2-883f-0016d3cca427", whenKey: "sad" };
  assert.deepEqual(nudgeLine(letter, "mochi"), nudgeLine(letter, "mochi"), "the same letter, the same line");
  const seen = new Set(Array.from({ length: 40 }, (_, i) => nudgeLine({ id: `id-${i}`, whenKey: "sad" }, "mochi").title));
  assert.equal(seen.size, 3, "all three come up");
  for (const title of seen) assert.doesNotMatch(title, /\{|\}/);
  assert.match(nudgeLine({ id: "x", whenKey: "miss" }, "mochi").body, /mochi/);
});

test("the opening's lines: line breaks, then sentences, each keeping its marks", () => {
  assert.deepEqual(letterLines("hi you. how are you?! i miss you…so much\nsecond line"), ["hi you. ", "how are you?! ", "i miss you…", "so much", "second line"]);
  assert.deepEqual(letterLines("no stops here"), ["no stops here"]);
  assert.deepEqual(letterLines("“quoted.” then"), ["“quoted.” ", "then"]);
  assert.deepEqual(letterLines(""), []);
  assert.equal(letterLines("a. b. c").join(""), "a. b. c", "nothing lost");
});

test("the ritual opens again clean, or with a letter to change", () => {
  let state = ritual(ritualStart(), { type: "set", patch: { title: "t", body: "b" } });
  state = ritual(state, { type: "next" });
  state = ritual(state, { type: "reset" });
  assert.deepEqual(state, ritualStart());
  const again = ritual(state, { type: "reset", state: ritualStart({ title: "kept", body: "words", seal: "moon" }) });
  assert.equal(again.step, "paper");
  assert.equal(again.draft.seal, "moon");
  assert.equal(again.draft.title, "kept");
});

test("#413: no Parisienne among a letter's faces; an older letter's script reads as Allura", () => {
  assert.equal(LETTER_FONTS.some((font) => /parisienne/i.test(font.family)), false);
  assert.equal(fontOf("script"), "flourish");
  assert.equal(fontFamily("script"), "Allura");
  assert.equal(fontOf("nope"), "hand");
  assert.deepEqual(LETTER_FONTS.slice(0, 3).map((font) => font.key), ["hand", "flourish", "rounded"], "the first three, free, as they were");
});
