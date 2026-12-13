// Feeling notes (the Us v2 SPEC section 7): what a settled change tells, the 60 s settle window,
// both switches, the comfort signal, and the copies of the words the core and the iPhone carry
// (scripts/feeling-words-rs.mjs) staying the same as shared/feelings.js.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COMFORT, US_FEELINGS, comfortFor, comfortSignal } from "../shared/feelings.js";
import { patchStatus, resolvePrefs } from "../shared/checkin.js";
import { FEELING_NOTE, SETTLE_MS, createFeelingNotes, mayTell, noteFor, todayState } from "../src/lib/feelingNotes.js";
import { GOLDEN_FILE, RUST_FILE, currentSwiftTable, goldenJson, rustTable, swiftTable } from "./feeling-words-rs.mjs";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

/** Timers the test moves by hand. */
function fakeTimers() {
  let next = 1;
  const waiting = new Map();
  return {
    setTimeout: (fn, ms) => {
      const id = next++;
      waiting.set(id, { fn, ms });
      return id;
    },
    clearTimeout: (id) => waiting.delete(id),
    get count() {
      return waiting.size;
    },
    /** Runs what's waiting (as if its time came), and lets the send finish. */
    async run() {
      const due = [...waiting.values()];
      waiting.clear();
      for (const { fn } of due) fn();
      await new Promise((resolve) => setImmediate(resolve));
    },
    get lastMs() {
      return [...waiting.values()].at(-1)?.ms;
    },
  };
}

function window({ allowed = async () => true } = {}) {
  const sent = [];
  const timers = fakeTimers();
  const notes = createFeelingNotes({ send: async (kind, body) => sent.push({ kind, body }), allowed, now: () => 1_800_000_000_000, timers });
  return { notes, sent, timers };
}

const day = (feeling, battery) => ({ feeling, battery });

test("a settled change tells the feeling first, else the battery, else nothing", () => {
  assert.deepEqual(noteFor(day("happy", 6), day("sad", 2), { setAt: 9 }), { feeling: "sad", battery: 2, changed: "feeling", setAt: 9 });
  // The feeling changed with the battery: still a feeling note (its line takes the battery's band).
  assert.equal(noteFor(day("happy", 6), day("sad", 6)).changed, "feeling");
  assert.deepEqual(noteFor(day("sad", 6), day("sad", 1)), { feeling: "sad", battery: 1, changed: "battery" });
  assert.deepEqual(noteFor(day(null, null), day(null, 4)), { feeling: null, battery: 4, changed: "battery" });
  assert.equal(noteFor(day("sad", 2), day("sad", 2)), null);
  // Only cleared: nothing to tell.
  assert.equal(noteFor(day("sad", 2), day(null, 2)), null);
  assert.equal(noteFor(day("sad", 2), day("sad", null)), null);
  // The first of the day.
  assert.equal(noteFor(undefined, day("cosy", null)).changed, "feeling");
});

test("the day's mood body reads as one of the 16 and a battery", () => {
  assert.deepEqual(todayState(null), { feeling: null, battery: null });
  assert.deepEqual(todayState({ feeling: "grumpy", battery: 3, energy: 2 }), { feeling: "grumpy", battery: 3 });
  // An older corner key maps to its feeling; a body without the Us battery has none to tell.
  assert.deepEqual(todayState({ feeling: "content", energy: 4 }), { feeling: "peaceful", battery: null });
  assert.deepEqual(todayState({ feeling: "nope", battery: 12 }), { feeling: null, battery: null });
});

test("the phone waits 60 s and sends one note for the final state", async () => {
  const { notes, sent, timers } = window();
  notes.changed(day("happy", 6), day("sad", 6));
  assert.equal(timers.lastMs, SETTLE_MS);
  notes.changed(day("sad", 6), day("sad", 2));
  notes.changed(day("sad", 2), day("lonely", 2));
  // Each change starts the wait again: one timer, never three.
  assert.equal(timers.count, 1);
  assert.equal(sent.length, 0);
  await timers.run();
  assert.deepEqual(sent, [{ kind: FEELING_NOTE, body: { feeling: "lonely", battery: 2, changed: "feeling", setAt: 1_800_000_000 } }]);
  assert.equal(notes.waiting, false);
  // The next change compares with what was told, not with the morning.
  notes.changed(day("lonely", 2), day("lonely", 5));
  await timers.run();
  assert.deepEqual(sent[1].body, { feeling: "lonely", battery: 5, changed: "battery", setAt: 1_800_000_000 });
});

test("setting things back to how they were sends nothing", async () => {
  const { notes, sent, timers } = window();
  notes.changed(day("cosy", 4), day("sad", 4));
  notes.changed(day("sad", 4), day("sad", 1));
  notes.changed(day("sad", 1), day("cosy", 4));
  await timers.run();
  assert.equal(sent.length, 0);
});

test("going to the background sends what's waiting now", async () => {
  const { notes, sent, timers } = window();
  assert.equal(await notes.flush(), null);
  notes.changed(day(null, null), day("busy", 3));
  const note = await notes.flush();
  assert.equal(note.feeling, "busy");
  assert.equal(sent.length, 1);
  assert.equal(timers.count, 0);
});

test("either switch off sends nothing: this person's own and the partner's", async () => {
  assert.equal(mayTell({ card: { name: "bun" }, partnerStatus: {} }), true);
  assert.equal(mayTell({ card: null, partnerStatus: null }), true);
  assert.equal(mayTell({ card: { name: "bun", notify: false }, partnerStatus: {} }), false);
  assert.equal(mayTell({ card: { name: "bun" }, partnerStatus: { feelingNotes: false } }), false);

  const { notes, sent, timers } = window({ allowed: async () => false });
  notes.changed(day("happy", 6), day("sad", 2));
  await timers.run();
  assert.equal(sent.length, 0);
});

test("the receiver's switch is a status setting, on unless turned off", () => {
  assert.equal(resolvePrefs({}).feelingNotes, true);
  assert.equal(resolvePrefs({ feelingNotes: false }).feelingNotes, false);
  assert.equal(patchStatus({ motion: "quiet" }, { feelingNotes: false }).feelingNotes, false);
  assert.throws(() => patchStatus({}, { feelingNotes: "no" }), /couldn’t be saved/);
  const screen = read("../src/world/me/SettingsScreens.jsx");
  assert.match(screen, /feeling notes from \$\{partner\}/);
  assert.match(screen, /setPrefs\.mutate\(\{ feelingNotes \}\)/);
});

test("a comfort is the free heart carrying its key; bright feelings send the plain heart", () => {
  assert.deepEqual(comfortSignal(comfortFor("sad")), { signal: "thinking", comfort: "love" });
  assert.deepEqual(comfortSignal(comfortFor("missing_you")), { signal: "thinking", comfort: "miss_too" });
  assert.deepEqual(comfortSignal(comfortFor("happy")), { signal: "thinking" });
  for (const f of US_FEELINGS) {
    const comfort = comfortFor(f.key);
    assert.equal(Boolean(comfort), f.group === "care", f.key);
    if (comfort) assert.ok(Object.hasOwn(COMFORT, comfort.key), f.key);
  }
  // The partner sheet sends exactly that; the notification's button does the same (Core.swift).
  assert.match(read("../src/world/me/us/PartnerSheet.jsx"), /send\("signal", comfortSignal\(comfort\)\)/);
  assert.match(read("../ios/App/Shared/Core.swift"), /"signal": "thinking", "comfort": comfort/);
});

test("the core's and the iPhone's copies of the words are the same as shared/feelings.js", async () => {
  assert.equal(readFileSync(RUST_FILE, "utf8"), rustTable(), "run node scripts/feeling-words-rs.mjs --write");
  assert.equal(readFileSync(GOLDEN_FILE, "utf8"), goldenJson(), "run node scripts/feeling-words-rs.mjs --write");
  assert.equal(await currentSwiftTable(), swiftTable(), "run node scripts/feeling-words-rs.mjs --write");
  // Every comfort has its category's button on the iPhone.
  const swift = await currentSwiftTable();
  for (const [key, { button }] of Object.entries(COMFORT)) assert.ok(swift.includes(`("${key}", "${button}")`), key);
});

test("a feeling note goes sealed through the core, so its push stays wordless", () => {
  const lib = read("../src/lib/feelingNotes.js");
  assert.match(lib, /core\(\)\.send\(kind, body\)/);
  assert.doesNotMatch(lib, /\bapi\(/);
  // The server words no push: it never learns an item's kind, let alone this one.
  assert.doesNotMatch(read("../server/push/content.js"), /feeling/);
  // And the save path starts the window.
  assert.match(read("../src/lib/days.js"), /tellPartner\(\)\.changed\(todayState\(today\?\.body\), todayState\(body\)\)/);
});

test("a day on one of the 16 reaches open-when letters, the jar and the ribbon (they read the older 8 before)", async () => {
  const { olderFeeling } = await import("../shared/feelings.js");
  const { openWhenFor } = await import("../shared/letters.js");
  assert.equal(olderFeeling("grumpy"), "angry");
  assert.equal(olderFeeling("stressed"), "overwhelmed");
  assert.equal(olderFeeling("peaceful"), "content");
  assert.equal(olderFeeling("silly"), "playful");
  assert.equal(olderFeeling("sad"), "sad");
  assert.equal(olderFeeling("angry"), "angry");
  assert.equal(olderFeeling("sleepy"), null);
  assert.equal(olderFeeling(null), null);
  const letter = { id: "l1", kind: "open_when", from: "partner", whenKey: "grumpy", locked: false, openedAt: null, createdAt: "2026-12-01" };
  assert.equal(openWhenFor("grumpy", [letter]).length, 1);
  assert.match(read("../src/world/mail/MailSection.jsx"), /daily\.current\?\.usFeeling \?\? daily\.current\?\.feeling\?\.key/);
  assert.match(read("../src/world/mail/useJar.js"), /olderFeeling\(daily\.current\?\.usFeeling/);
  assert.match(read("../src/shared/play/DailyRibbon.jsx"), /olderFeeling\(style\.current\?\.usFeeling/);
  // The Us tab's save says hello to an open-when letter too, as the corner's did.
  const setToday = read("../src/lib/days.js").split("export function useSetToday")[1].split("\nexport ")[0];
  assert.match(setToday, /new CustomEvent\("ilov3u:feeling"/);
});

test("a comfort reads in the chat as the signal it stands for, on both phones", async () => {
  const { messageOf } = await import("../src/lib/chatItems.js");
  const people = { me: { id: "a" }, partner: { id: "b" } };
  const item = (body) => ({ id: "s1", kind: "signal", state: "open", mine: false, version: 1, createdAt: 1, body });
  const comfort = messageOf(item({ signal: "thinking", comfort: "love" }), people);
  assert.deepEqual([comfort.kind, comfort.body, comfort.comfort], ["tap", "love", "love"]);
  assert.equal(messageOf(item({ signal: "thinking", comfort: "miss_too" }), people).body, "miss");
  // The plain heart, and a comfort key nobody knows, stay the heart.
  assert.equal(messageOf(item({ signal: "thinking" }), people).body, "thinking");
  assert.equal(messageOf(item({ signal: "thinking", comfort: "nope" }), people).body, "thinking");
});
