// Phase 4a on the page: src/world/mail/mailItems.js turns the core's items into what the notes &
// letters screens draw (the source app's shapes, only the data path changed), and shared/limits.js
// counts the free limits in one place. Pure modules, no core, no server.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { DELETE_LINE, jarNoteOf, mailOf, marksOf, withReaction } from "../src/world/mail/mailItems.js";
import { FREE_LIMITS, LIMITS_ON, SIGNAL_LIMITS, countLimits } from "../shared/limits.js";
import { cleanFeelings, jarLabel } from "../shared/jar.js";

const NOW = Date.parse("2026-12-09T12:00:00Z");
const s = (iso) => Date.parse(iso) / 1000;
let n = 0;
const item = (kind, body, { mine = false, state = "open", visibleAt = null, createdAt = s("2026-12-01T10:00:00Z") + n++ } = {}) => ({
  id: `${kind}-${n}`,
  version: 1,
  kind,
  body,
  mine,
  state,
  visibleAt,
  createdAt,
  updatedAt: createdAt,
  viewOnce: false,
});

test("letters, notes and the jar from the core's items, each with the reader's marks", () => {
  const theirLetter = item("letter", { title: "for you", text: "dear you", kind: "open_when", openWhen: "you miss me" });
  // On the partner's phone a dated letter is held with no kind and no body, only its teaser (4b).
  const sealed = { ...item(null, null, { state: "held" }), teaser: { kind: "letter", opensAt: s("2026-12-24T00:00:00Z") } };
  // A scheduled note and a jar note held for their time: nothing to show at all.
  const hiddenNote = item(null, null, { state: "held" });
  const hiddenJar = { ...item(null, null, { state: "held" }), teaser: null };
  const myLetter = item("letter", { title: "back at you", text: "hi", kind: "note" }, { mine: true, visibleAt: s("2026-12-20T00:00:00Z") });
  const theirNote = item("note", { title: "hey", text: "a little note", kind: "surprise" });
  const mySent = item("note", { title: "read me", text: "sent", kind: "note" }, { mine: true });
  const myLater = item("note", { title: "later", text: "on its way", kind: "note" }, { mine: true, visibleAt: s("2026-12-09T20:00:00Z") });
  const myJar = item("jar", { jar: "partner-id", text: "for the heavy days", feelings: ["sad", "nope"] }, { mine: true, visibleAt: s("2026-12-10T08:00:00Z") });
  const readJar = item("jar", { jar: "partner-id", text: "drawn", feelings: [] }, { mine: true });
  const items = [
    theirLetter,
    sealed,
    hiddenNote,
    hiddenJar,
    myLetter,
    theirNote,
    mySent,
    myLater,
    myJar,
    readJar,
    // My reaction and opened mark on their letter; theirs on my sent note and my drawn jar note.
    item("reaction", { parent: theirLetter.id, reaction: "🥹" }, { mine: true }),
    item("opened", { parent: theirLetter.id }, { mine: true }),
    item("reaction", { parent: mySent.id, reaction: "heart" }),
    item("opened", { parent: mySent.id }),
    item("opened", { parent: readJar.id }),
    // A deleted child counts for nothing; a deleted parent isn't shown.
    item("reaction", { parent: theirNote.id, reaction: "heart" }, { mine: true, state: "deleted" }),
    item("note", { title: "gone", text: "x" }, { state: "deleted" }),
  ];
  const mail = mailOf(items, { now: NOW });
  assert.deepEqual(mail.letters.map((l) => [l.id, l.from, l.title, l.locked, l.body, l.reaction, Boolean(l.openedAt)]), [
    [sealed.id, "partner", "a sealed letter", true, null, null, false],
    [theirLetter.id, "partner", "for you", false, "dear you", "🥹", true],
  ]);
  assert.equal(mail.letters[1].openWhen, "you miss me");
  assert.equal(mail.letters[0].unlockAt, "2026-12-24T00:00:00.000Z", "only its date shows before then");
  assert.deepEqual(mail.written.map((l) => [l.id, l.title, l.locked, l.body]), [[myLetter.id, "back at you", true, "hi"]], "the writer always reads their own");
  assert.deepEqual(mail.notes.map((x) => [x.id, x.kind, x.title, x.body, x.reaction, x.openedAt]), [[theirNote.id, "surprise", "hey", "a little note", null, null]]);
  assert.deepEqual(mail.sent.map((x) => [x.id, x.reaction, Boolean(x.openedAt)]), [[mySent.id, "heart", true]]);
  assert.deepEqual(mail.upcoming.map((x) => [x.id, x.at]), [[myLater.id, "2026-12-09T20:00:00.000Z"]]);
  assert.deepEqual(mail.jarWritten.map((x) => [x.id, x.status, x.feelings, x.label]), [
    [readJar.id, "read", [], "a little note, just for u"],
    [myJar.id, "waiting", ["sad"], "for the heavy days"],
  ]);
  assert.equal(mail.unread, 1, "their note; the letter is opened and the sealed one can't be yet");
});

test("marks: one reaction per person per item, the newest wins; a reaction shows at once", () => {
  const parent = "letter-x";
  const items = [item("reaction", { parent, reaction: "heart" }, { mine: true }), item("opened", { parent }, { mine: true })];
  const marks = marksOf(items).get(parent);
  assert.equal(marks.mine.reaction, "heart");
  assert.ok(marks.mine.openedAt);
  assert.equal(marks.theirs.reaction, null);
  const changed = withReaction(items, parent, "💜");
  assert.equal(marksOf(changed).get(parent).mine.reaction, "💜");
  assert.equal(changed.filter((i) => i.kind === "reaction").length, 1, "the same reaction item, changed");
  assert.equal(marksOf(withReaction(items, parent, null)).get(parent).mine.reaction, null, "taken back");
  assert.equal(marksOf(withReaction([], "other", "heart")).get("other").mine.reaction, "heart");
});

test("a jar note on its paper: the label from its feeling, signed by who filled the jar", () => {
  const note = jarNoteOf(item("jar", { jar: "me", text: "drink water ♡", feelings: ["happy"] }), "Sam");
  assert.deepEqual([note.label, note.text, note.byline, note.theme], ["for the cute days", "drink water ♡", "— Sam", "happy"]);
  assert.equal(jarLabel(["happy", "sad"]), "a little note, just for u");
  assert.deepEqual(cleanFeelings(["sad", "sad", "evil", 3]), ["sad"]);
});

test("the free limits are counted in one place behind one switch, which is off (nothing gated)", () => {
  assert.deepEqual(FREE_LIMITS, { lockedLetters: 3, jarNotes: 30, papers: 2, namedSignals: 3, openWhen: 2 });
  assert.deepEqual(SIGNAL_LIMITS, { free: 3, paid: Infinity });
  assert.equal(LIMITS_ON, false);
  const future = s("2026-12-31T00:00:00Z");
  const items = [
    ...[1, 2, 3, 4].map((k) => item("letter", { title: `l${k}`, text: "x", paper: k % 2 ? "rose" : undefined }, { mine: true, visibleAt: future })),
    item("letter", { title: "open now", text: "x", paper: "night" }, { mine: true }),
    item("letter", { title: "theirs", text: "x" }, { visibleAt: future, state: "held" }),
    ...Array.from({ length: 31 }, () => item("jar", { jar: "p", text: "x", feelings: [] }, { mine: true })),
    item("jar", { jar: "p", text: "gone", feelings: [] }, { mine: true, state: "deleted" }),
    // Named signals (phase 5a, M5): this person's own; the partner's and a deleted one don't count.
    ...["boba", "lantern", "rain", "stars"].map((name) => item("signal_kind", { name, emoji: "✨", sound: "hug" }, { mine: true })),
    item("signal_kind", { name: "theirs", emoji: "🌙", sound: "night" }),
    item("signal_kind", { name: "gone", emoji: "🌙", sound: "night" }, { mine: true, state: "deleted" }),
  ];
  const { counts, over } = countLimits(items, { now: NOW });
  assert.deepEqual(counts, { lockedLetters: 4, jarNotes: 31, papers: 3, namedSignals: 4, openWhen: 0 });
  assert.deepEqual(over, { lockedLetters: true, jarNotes: true, papers: true, namedSignals: true, openWhen: false });
  assert.deepEqual(countLimits(items, { now: NOW }).blocked, [], "the switch is off: nothing stops a send");
  assert.deepEqual(countLimits(items, { now: NOW, on: true }).blocked, ["lockedLetters", "jarNotes", "papers", "namedSignals"], "on, the same counts would");
  assert.deepEqual(countLimits([], { now: NOW }).over, { lockedLetters: false, jarNotes: false, papers: false, namedSignals: false, openWhen: false });
});

test("every delete in notes & letters says the plain line: both phones, the server, and screenshots", async () => {
  assert.match(DELETE_LINE, /both phones/);
  assert.match(DELETE_LINE, /server/);
  assert.match(DELETE_LINE, /Screenshots can’t be undone/);
  // 2l: a ticket's cancel and a letter's delete are in Ritual.jsx (the ticket and letter sheets).
  for (const file of ["MailWrite.jsx", "Reveals.jsx", "Ritual.jsx"]) {
    const text = await readFile(new URL(`../src/world/mail/${file}`, import.meta.url), "utf8");
    assert.match(text, /DELETE_LINE/, file);
  }
  // No screen asks the server for the plain notes, letters or jar any more.
  for (const file of ["useMail.js", "useJar.js", "MailWrite.jsx", "Reveals.jsx", "MailSection.jsx", "MailHome.jsx", "MailScreens.jsx", "Ritual.jsx", "OpenWhenNudge.jsx"]) {
    const text = await readFile(new URL(`../src/world/mail/${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(text, /\/me\/letters|\/me\/notes|\/me\/note-jar|\/write\/letters|\/write\/love-notes|\/write\/note-jar|test-announcement/, file);
  }
});
