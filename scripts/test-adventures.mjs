// "little adventures" (src/world/first/more.js) and what "moving in" learned in round 15: times, what the other one did, a list taken up again.
import test from "node:test";
import assert from "node:assert/strict";
import { MORE, MORE_STILL, PET_DAYS, petDays } from "../src/world/first/more.js";
import { EXTRAS } from "../src/world/first/extras.js";
import { adventuresFrom, factsFrom } from "../src/world/first/found.js";
import { STEPS, again, hereOf, listOf, look, theirsOf } from "../src/world/first/steps.js";
import { sentence } from "../src/world/first/useJoy.js";

const DAY = 86_400_000;
const now = Date.parse("2027-01-10T12:00:00Z");
const s = Math.floor(now / 1000);
const item = (kind, body, mine, more = {}) => ({ id: `${kind}${Math.random()}`, kind, body, mine, state: "open", createdAt: s, visibleAt: null, place: 1, ...more });
const all = { signal: { mine: true }, dated: true, jar: true, emoji: { theirs: true }, voice: { mine: true, theirs: true }, meet: { by: "them" }, day: { mine: true }, keep: { theirs: true }, wins: { mine: true, theirs: true }, pet: { name: "biscuit" }, petDays: PET_DAYS };
const list = (facts, knows = ["pet"]) => listOf(facts, { knows, name: "mochi", steps: MORE });
const clean = /[–—']|undefined|null|NaN/;

test("ten of them, each drawn, with short plain words, done and not done", () => {
  assert.equal(MORE.length, 10);
  for (const facts of [all, adventuresFrom([])]) {
    for (const step of list(facts)) {
      assert.ok(EXTRAS[step.key], step.key);
      assert.match(step.go, /^\/world/);
      assert.equal(step.done, facts === all, step.key);
      for (const words of [step.label, step.why, step.act, step.takes, ...(step.done ? [step.told, step.win] : [])]) {
        assert.ok(words.length <= 54, words);
        assert.doesNotMatch(words, clean, words);
      }
    }
  }
});

test("each of the first ones says how long it takes, what to tap, and its one line when it's done", () => {
  const every = { named: true, myName: "juno", spareKey: true, felt: "happy", words: { mine: true }, kiss: { theirs: true }, note: { mine: true }, began: { day: "2025-11-15", words: "15 nov 2025", by: "me" }, photo: true, song: { title: "paper moon" }, pet: { name: "biscuit", breed: "corgi", by: "me" }, answered: true, drawn: { mine: true }, asked: true };
  for (const step of listOf(every, { knows: ["pet", "day-answer", "ask"], name: "mochi" })) for (const words of [step.takes, step.act, step.win]) assert.ok(words && words.length <= 48 && !clean.test(words), `${step.key}: ${words}`);
});

test("without a pet in the app there are nine", () => assert.equal(list(all, []).length, 9));

test("what happened is read from the things themselves", () => {
  const facts = adventuresFrom([
    item("signal_kind", { name: "tea" }, false),
    item("letter", { text: "x" }, true, { visibleAt: s + 9 * 86_400 }),
    item("milestone", { title: "the first letter", date: "2027-01-02", won: "letters.1" }, true),
    item("memory", { parent: "x" }, true),
  ]);
  assert.deepEqual([facts.signal, facts.dated, facts.day, facts.keep], [{ mine: false, theirs: true }, true, { mine: false, theirs: false }, { mine: true, theirs: false }]);
  assert.equal(adventuresFrom([item("letter", { text: "x" }, true)]).dated, false, "a letter for now isn't one for later");
});

test("the pet's seven days are counted once each, and only so many are kept", () => {
  const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
  const one = petDays([], { mine: { fed: s, water: s + 60 }, theirs: { played: s - 86_400 } }, dayOf);
  assert.deepEqual(one, ["2027-01-09", "2027-01-10"]);
  assert.equal(petDays(one, { mine: { fed: s } }, dayOf), one, "nothing new: the very same");
  const many = Array.from({ length: 9 }, (_, i) => `2026-12-0${i + 1}`);
  assert.equal(petDays(many, { mine: { fed: s } }, dayOf).length, PET_DAYS);
});

test("they take their time: the second box steps aside much later", () => {
  const kept = { at: now, told: [], seen: [], last: now, them: true };
  assert.equal(look(list(adventuresFrom([])), kept, { now: now + MORE_STILL - DAY, still: MORE_STILL }).show, "list");
  assert.equal(look(list(adventuresFrom([])), kept, { now: now + MORE_STILL + DAY, still: MORE_STILL }).kept.over, "still");
});

test("what the other one did for this person's shrine is told once; a phone that had the list before isn't told of old things", () => {
  const facts = { ...factsFrom([], {}), theirPhoto: true };
  const theirs = theirsOf(facts, { name: "mochi" });
  assert.deepEqual(theirs.map((one) => one.key), ["them:photo"]);
  assert.match(theirs[0].win, /^mochi /);
  const steps = listOf(facts, { name: "mochi" });
  const old = { at: now - DAY, told: [], seen: [], last: now - DAY };
  const first = look(steps, old, { now, theirs });
  assert.deepEqual([first.news, first.kept.them], [[], true]);
  assert.deepEqual(look(steps, { ...old, them: true }, { now, theirs }).news, ["them:photo"]);
});

test("the one that's easy right here, and a list taken up again", () => {
  const steps = listOf(factsFrom([], {}), { knows: ["pet"], name: "mochi" });
  for (const tab of ["home", "mail", "chat", "play", "me"]) assert.ok([null, tab].includes(hereOf(steps, tab)?.tab ?? null));
  assert.equal(STEPS.length, 13);
  const back = again({ at: now - 40 * DAY, told: ["name"], seen: ["name"], last: now - 40 * DAY, over: "away", rest: { until: now + DAY, times: 1 } }, now);
  assert.equal(look(steps, back, { now: now + DAY }).show, "list");
  assert.deepEqual(back.told, ["name"]);
});

test("the one line says how much is left", () => {
  assert.equal(sentence(1, 4), "one more thing unpacked");
  assert.equal(sentence(3, 4), "3 more things unpacked");
  assert.equal(sentence(1, 1), "only one thing left now");
  assert.equal(sentence(1, 0), "that was the last one. come and see");
  assert.equal(sentence(1, 3, true), "one more little adventure");
});
