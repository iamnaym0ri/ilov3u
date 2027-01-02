// "moving in" and the tour (src/world/first): which steps there are, when each is done and by whom, when the card shows, and when it goes.
import test from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

// node knows no JSX: the pictures are let in first (test-support/jsx-hooks.mjs).
register("./test-support/jsx-hooks.mjs", import.meta.url);
const { ASK_AGAIN, GROUPS, NEW_FOR, PARTY_FOR, RESTS, STEPS, STILL_FOR, TOUR_FOR, listOf, look, needOf, nextOf, notNow, sawThem, stepsFor, toldThem, tourDue } = await import("../src/world/first/steps.js");
const { factsFrom } = await import("../src/world/first/found.js");
const { THINGS } = await import("../src/world/first/things.jsx");
const { APP_TABS, tabRoot } = await import("../src/lib/appLinks.js");
const { HINT_KEYS } = await import("../shared/checkin.js");

const DAY = 86_400_000;
const now = Date.parse("2027-01-10T12:00:00Z");
const ALL = ["pet", "day-answer", "ask"];
const none = { words: {}, kiss: {}, note: {}, drawn: {} };
const every = {
  named: true, myName: "juno", spareKey: true, felt: "happy", words: { mine: true, theirs: true }, kiss: { mine: false, theirs: true }, note: { mine: true, theirs: false },
  began: { day: "2025-11-15", words: "15 nov 2025", by: "them" }, photo: true, song: { title: "paper moon" }, pet: { name: "biscuit", breed: "corgi", by: "them" }, answered: true,
  drawn: { mine: false, theirs: true }, asked: true,
};
const list = (facts, more = {}) => listOf({ ...none, ...facts }, { knows: ALL, name: "mochi", ...more });
const keys = (steps) => steps.map((step) => step.key);

test("every step has its box, its picture in the room, its words and a place to go", () => {
  const groups = GROUPS.map((group) => group.key);
  assert.deepEqual([...new Set(STEPS.map((step) => step.group))], groups, "in the order of the boxes");
  for (const step of list(every)) {
    assert.ok(THINGS[step.key], `${step.key} is drawn`);
    assert.match(step.go, /^\/world/);
    assert.ok(step.done && step.told, `${step.key} says what happened`);
    for (const words of [step.label, step.why, step.told]) {
      assert.ok(words.length <= 48, `"${words}" is short`);
      assert.doesNotMatch(words, /[–—']|undefined|null/, `"${words}" reads well`);
    }
  }
  assert.equal(STEPS.length, Object.keys(THINGS).length);
});

test("a step whose feature this phone's app lacks isn't there", () => {
  assert.equal(stepsFor([]).some((step) => ["pet", "question", "ask"].includes(step.key)), false);
  assert.deepEqual(keys(stepsFor(ALL)), keys(STEPS));
  assert.equal(listOf(none, { knows: ["pet"] }).some((step) => step.key === "pet"), true);
});

test("the shared ones count whoever did them, and say who; one's own are one's own", () => {
  const all = Object.fromEntries(list(every).map((step) => [step.key, step]));
  assert.equal(all.pet.told, "mochi brought biscuit home");
  assert.equal(all.kiss.told, "mochi kissed you first");
  assert.equal(all.began.told, "mochi wrote it down: 15 nov 2025");
  assert.equal(all.words.who, "both");
  assert.deepEqual(keys(list(none).filter((step) => step.done)), []);
  // (Nothing names somebody for what isn't done yet.)
  assert.equal(list(none).every((step) => step.told === null && step.who === null), true);
  assert.deepEqual(keys(STEPS.filter((step) => step.own)), ["name", "feel", "key", "photo", "song", "question", "ask"]);
});

test("what happened is read from the things themselves", () => {
  const at = Math.floor(now / 1000);
  const item = (kind, body, mine, more = {}) => ({ id: `${kind}-${mine}-${Math.random()}`, kind, body, mine, state: "open", createdAt: at, place: 1, ...more });
  const empty = factsFrom([], { stats: null, day: "2027-01-10" });
  assert.deepEqual([empty.cameAt, empty.felt, empty.began, empty.photo, empty.song, empty.pet, empty.answered, empty.asked], [null, null, null, false, null, null, false, false]);
  const facts = factsFrom(
    [
      item("profile", { name: "juno" }, true, { createdAt: at - 600 }),
      item("profile", { name: "mochi" }, false, { createdAt: at - 86400 }),
      item("together", { since: "2025-11-15" }, false),
      item("shrine_hero", { photo: "media:1" }, true),
      item("pin", { type: "drawing", photo: "media:2" }, false),
      item("day_answer", { day: "2027-01-10", question: "x", text: "y" }, false),
      item("ask", { question: "ml-0001", pick: "skip" }, true),
      item("ask", { tell: { n: 2 } }, true),
      item("ask", { question: "ml-0002", pick: "i" }, false),
    ],
    { stats: { allTime: { mine: { messages: 3, bySignal: {} }, theirs: { messages: 0, notes: 1, bySignal: { kiss: 2 } } } }, day: "2027-01-10" },
  );
  assert.equal(facts.cameAt, (at - 86400) * 1000, "the older of the two cards: a name given a year later makes nobody new");
  assert.deepEqual(facts.began, { day: "2025-11-15", words: "15 nov 2025", by: "them" });
  assert.deepEqual([facts.words, facts.kiss, facts.note], [{ mine: true, theirs: false }, { mine: false, theirs: true }, { mine: false, theirs: true }]);
  assert.equal(facts.photo, true);
  assert.deepEqual(facts.drawn, { mine: false, theirs: true });
  assert.equal(facts.answered, false, "the other one's answer isn't this person's");
  assert.equal(facts.asked, false, "neither a skipped question, a bell nor the other one's answer is this person's first card");
  assert.equal(factsFrom([item("ask", { question: "dp-0001", text: "the sea" }, true)], {}).asked, true);
});

test("two who just came together get the list, without a show for what's done already", () => {
  const first = look(list({ named: true }), null, { now, cameAt: now - DAY });
  assert.equal(first.show, "list");
  assert.deepEqual([first.news, first.land], [[], []]);
  assert.deepEqual(first.kept.told, ["name"]);
});

test("nobody at home in the app is greeted as a beginner", () => {
  assert.equal(look(list({}), null, { now, cameAt: now - NEW_FOR - DAY }).show, null, "here for long");
  assert.equal(look(list({}), null, { now, cameAt: now - NEW_FOR - DAY }).kept.over, "known");
  assert.equal(look(list({ ...every, asked: false }), null, { now, cameAt: now - DAY }).show, null, "nearly everything is done");
  assert.equal(look(list({}), null, { now, cameAt: null }).show, null, "not known yet: nothing flashes");
  assert.equal(look(list({}), null, { now, cameAt: null }).kept, null);
  assert.equal(look(list({}), null, { now, cameAt: now, gone: true }).show, null, "put away on their other phone");
});

test("what's new is told once, and comes into the room once", () => {
  const start = look(list({ named: true }), null, { now, cameAt: now }).kept;
  const more = list({ named: true, words: { mine: true }, kiss: { theirs: true } });
  const next = look(more, start, { now: now + DAY, cameAt: now });
  assert.deepEqual([next.news, next.land], [["words", "kiss"], ["words", "kiss"]]);
  const told = toldThem(next.kept, ["words"]);
  assert.deepEqual(look(more, told, { now: now + DAY, cameAt: now }).news, ["kiss"]);
  assert.deepEqual(look(more, told, { now: now + DAY, cameAt: now }).land, ["words", "kiss"], "the card's word isn't the room's");
  const seen = sawThem(next.kept, ["words", "kiss"]);
  assert.deepEqual([look(more, seen, { now: now + DAY }).news, look(more, seen, { now: now + DAY }).land], [[], []]);
  assert.equal(toldThem(told, ["words"]), told, "nothing new to remember: the same object");
});

test("not now lets it rest, each time longer, and then it's put away; the last one done comes all the same", () => {
  const start = look(list({}), null, { now, cameAt: now }).kept;
  const once = notNow(start, now);
  assert.equal(look(list({}), once, { now: now + RESTS[0] - 1 }).show, null);
  assert.equal(look(list({}), once, { now: now + RESTS[0] + 1 }).show, "list");
  assert.deepEqual(look(list({ named: true }), once, { now: now + DAY }).news, ["name"], "what happens meanwhile isn't lost");
  const twice = notNow(once, now);
  assert.equal(twice.rest.until, now + RESTS[1]);
  assert.equal(notNow(twice, now).over, "away");
  assert.equal(look(list(every), once, { now: now + DAY }).show, "party");
});

test("it steps aside when nothing happens for long, and a new first starts that clock again", () => {
  const start = look(list({}), null, { now, cameAt: now }).kept;
  assert.equal(look(list({}), start, { now: now + STILL_FOR - DAY }).show, "list");
  assert.equal(look(list({}), start, { now: now + STILL_FOR + DAY }).kept.over, "still");
  const more = look(list({ named: true }), start, { now: now + STILL_FOR - DAY }).kept;
  assert.equal(look(list({ named: true }), more, { now: now + STILL_FOR + DAY }).show, "list");
  assert.equal(look(list({ named: true }), more, { now: now + 2 * STILL_FOR }).show, null);
});

test("the last one is a party, waits for them a few days, and then it's gone for good", () => {
  const start = look(list({}), null, { now, cameAt: now }).kept;
  const all = look(list(every), start, { now: now + DAY });
  assert.equal(all.show, "party");
  assert.equal(look(list(every), all.kept, { now: now + DAY + PARTY_FOR + 1 }).kept.over, "done");
  assert.equal(look(list({}), { ...all.kept, over: "done" }, { now: now + DAY }).show, null, "even if something is taken away again");
});

test("the next one is the first left; the spare key may still ask later, never right after it was put away", () => {
  assert.equal(nextOf(list({ named: true })).key, "words");
  assert.equal(nextOf(list(every)), null);
  assert.equal(needOf(list({ named: true }), { now }).key, "key");
  assert.equal(needOf(list({ spareKey: true }), { now }).key, "name");
  assert.equal(needOf(list({ named: true, spareKey: true }), { now }), null, "nothing else ever asks");
  assert.equal(needOf(list({ named: true }), { now, asked: now - DAY }), null);
  assert.equal(needOf(list({ named: true }), { now, asked: now - ASK_AGAIN - 1 }).key, "key");
});

test("the tour begins by itself once, and only for somebody who just came in", () => {
  assert.equal(tourDue({ now, cameAt: now - 60_000 }), true);
  assert.equal(tourDue({ now, cameAt: now - TOUR_FOR - 1 }), false);
  assert.equal(tourDue({ now, cameAt: null }), false);
  assert.equal(tourDue({ now, cameAt: now, seen: true }), false);
  assert.equal(tourDue({ now, cameAt: now, gone: true }), false);
});

test("what's put away is told to their other phones with the quiet hints", () => {
  assert.ok(HINT_KEYS.includes("firsts") && HINT_KEYS.includes("tour"));
});
