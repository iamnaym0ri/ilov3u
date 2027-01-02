// The look around (src/world/first/stops.js): its chapters, how far somebody is, where it goes on, its words, and "what's what".
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// node knows no JSX: the pictures are let in first (test-support/jsx-hooks.mjs).
register("./test-support/jsx-hooks.mjs", import.meta.url);
const { CHAPTERS, IN_ONE_GO, TABS, chapterIn, ending, howFar, nextChapter, pauseWords, sawChapter, standAt, walkAt } = await import("../src/world/first/stops.js");
const { WHATS } = await import("../src/world/first/whats.jsx");
const { SHOWS } = await import("../src/world/show/index.js");
const { FIRST, LAST, MIDDLE, SEASONS, SHORT, STOPS, dayAt, nearest } = await import("../src/world/show/roadDays.js");
const { VIEW } = await import("../src/world/me/us/places.jsx");
const { APP_TABS, tabRoot } = await import("../src/lib/appLinks.js");

const keys = (list) => list.map((one) => one.key);
const ALL = keys(CHAPTERS);

test("seven chapters, in the order of the sections, each with something to try", () => {
  assert.deepEqual([...TABS], keys(APP_TABS));
  assert.equal(CHAPTERS.length, 7);
  const at = CHAPTERS.map((one) => TABS.indexOf(one.tab));
  assert.deepEqual(at, [...at].sort((a, b) => a - b), "it never goes back");
  assert.deepEqual([...new Set(at)], [0, 1, 2, 3, 4], "every section is in it");
  for (const one of CHAPTERS) {
    assert.match(tabRoot(one.tab), /^\/world/);
    assert.ok(one.shows.length >= 1 && one.shows.length <= 2);
    for (const show of one.shows) assert.ok(SHOWS[show], show);
  }
  assert.deepEqual(CHAPTERS.flatMap((one) => one.shows).sort(), Object.keys(SHOWS).sort(), "every show has its place, once");
});

test("few words, and the app's own way of writing", () => {
  for (const one of CHAPTERS) {
    const words = one.words("mochi");
    assert.ok(words.length <= 125, `${one.key}: ${words.length}`);
    assert.doesNotMatch(`${one.title} ${words}`, /[–—'A-Z]/);
  }
  for (const show of Object.values(SHOWS)) for (const words of [show.todo?.("mochi"), show.done?.("mochi")]) if (words) assert.ok(words.length <= 60 && !/[–—']/.test(words), words);
});

test("what they've seen: in its order, each once, and nothing that isn't a chapter", () => {
  assert.deepEqual(sawChapter(undefined, "chat"), ["chat"]);
  assert.deepEqual(sawChapter(["chat", "chat", "gone"], "shrine"), ["shrine", "chat"]);
  assert.deepEqual(sawChapter("rubbish", null), []);
});

test("it goes on where they were, then with what was left out, then it's over", () => {
  assert.equal(nextChapter(undefined), 0);
  assert.equal(nextChapter(["shrine", "mail"]), 2);
  assert.equal(nextChapter(["pet"], ALL.indexOf("pet")), 0);
  assert.equal(nextChapter(ALL), null);
  assert.equal(chapterIn("me", ["far"]), ALL.indexOf("road"));
  assert.equal(chapterIn("me", ALL), ALL.indexOf("far"));
  assert.equal(chapterIn("nowhere", []), 0);
});

test("how far, for the list", () => {
  assert.deepEqual(howFar(undefined), { done: 0, of: 7, over: false, next: "the shrine" });
  assert.deepEqual(howFar(["shrine", "mail", "old"]), { done: 2, of: 7, over: false, next: "your chat" });
  assert.deepEqual(howFar(ALL), { done: 7, of: 7, over: true, next: null });
  assert.equal(IN_ONE_GO, 2);
});

test("stopping is as easy as going on, and plus is nowhere unless it exists", () => {
  assert.match(pauseWords("your chat").words, /your chat/);
  assert.equal(pauseWords("x").later, "another day");
  assert.match(pauseWords("x").words, /little button/);
  assert.match(pauseWords("x", false).words, /in the settings/, "without the list there is no button to wait behind");
  assert.equal(ending(true).later, "later");
  assert.equal(ending(false).later, null);
  for (const more of [true, false]) assert.doesNotMatch(JSON.stringify([ending(more), pauseWords("x"), CHAPTERS.map((one) => one.words("mochi"))]), /plus|free/);
  assert.deepEqual([ending(true, "free").later, ending(true, "free").even], ["stay with free", true]);
  assert.equal(ending(false, "paid").later, null);
});

test("the two walk from dot to dot and never off the card; its tip points at the section", () => {
  for (const wide of [375, 393, 414]) {
    const card = wide - 24;
    const walk = CHAPTERS.map((_, i) => walkAt(i, card));
    walk.slice(1).forEach((x, i) => assert.equal(x - walk[i], 13));
    assert.ok(walk[0] > card / 2 && walk.at(-1) <= card - 40);
    for (const tab of TABS.keys()) assert.ok(standAt(tab, { wide, card }) >= 48 && standAt(tab, { wide, card }) <= card - 48);
    assert.ok(standAt(0, { wide, card }) < standAt(1, { wide, card }) && standAt(3, { wide, card }) < standAt(4, { wide, card }));
  }
});

test("what's what: a line each, in the order of the sections, then what is on every page", () => {
  assert.deepEqual(WHATS("mochi").map(([title]) => title), ["shrine", "notes", "chat", "play", "us", "on every page"]);
  const all = WHATS("mochi").flatMap(([, lines]) => lines);
  for (const [, line] of all) assert.ok(line.length <= 64 && !/[–—']/.test(line), line);
  assert.equal(new Set(all.map(([drawing]) => drawing)).size, all.length);
});

test("the road to try: the days only go up, and each big one is where it stands", () => {
  assert.equal(MIDDLE, VIEW / 2);
  assert.ok(STOPS.length === SEASONS.length && STOPS.length === SHORT.length);
  STOPS.forEach((one, i) => (assert.equal(dayAt(one.x - MIDDLE), one.day), assert.equal(nearest(one.x - MIDDLE), i)));
  for (let far = FIRST - 30, was = 0; far <= LAST + 30; far += 7) assert.ok(dayAt(far) >= was, String(far)), (was = dayAt(far));
});
