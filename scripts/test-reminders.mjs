// What the phone says by itself (src/lib/reminderPlan.js): today's question at one's own hour, the pet in the evening; never more than
// one of each a day, and never for long when nobody comes.
import assert from "node:assert/strict";
import { test } from "node:test";
import { QUESTION_DAYS, cleanReminders, planOf, questionReminders } from "../src/lib/reminderPlan.js";
import { beganOf, dayOf, keyFor, otherFor, questionWords } from "../src/lib/question.js";
import { caresOf, thePet } from "../src/lib/pet.js";

const now = new Date(2027, 2, 10, 8, 15).getTime(), today = "2027-03-10", S = now / 1000;
const began = beganOf([{ id: "p", kind: "profile", state: "open", body: {}, createdAt: S - 40 * 86_400 }]);
const book = (days = {}) => ({ began, days });
const items = [{ id: "pet1", kind: "pet", state: "open", createdAt: S - 90 * 3600, mine: true, body: { species: "dog", breed: "corgi", name: "biscuit", collar: "ruby", setAt: S - 90 * 3600 } }];
const fedAt = (hoursAgo) => { const t = S - hoursAgo * 3600; const all = [...items, { id: "c1", kind: "pet_care", state: "open", mine: true, createdAt: t, body: { pet: "pet1", fed: t, water: t, stroked: t, played: t, setAt: t } }]; const pet = thePet(all); return { pet, cares: caresOf(all, pet, now) }; };
const on = cleanReminders(null);
const hourOf = (one) => new Date(one.at * 1000).getHours();

test("today's question, in its own words, at the hour somebody chose; then two more days, then quiet", () => {
  const list = questionReminders(book(), today, { hour: 10, now });
  assert.equal(list.length, QUESTION_DAYS);
  assert.deepEqual(list.map((one) => new Date(one.at * 1000).getDate()), [10, 11, 12]);
  assert.ok(list.every((one) => hourOf(one) === 10 && one.path === "/world/me?question=1"));
  assert.equal(list[0].body, questionWords(keyFor(today, began)));
  assert.equal(new Set(list.map((one) => one.body)).size, QUESTION_DAYS);
  // The hour is over already: from tomorrow on.
  assert.equal(new Date(questionReminders(book(), today, { hour: 8, now })[0].at * 1000).getDate(), 11);
});
test("whoever has answered isn't asked again; an answer that waits is said, not its words", () => {
  const mine = book({ [today]: { day: today, question: keyFor(today, began), open: false, mine: { text: "x" }, theirs: null } });
  assert.equal(new Date(questionReminders(mine, today, { now })[0].at * 1000).getDate(), 11);
  const theirs = book({ [today]: { day: today, question: keyFor(today, began), open: false, mine: null, theirs: { covered: true } } });
  assert.match(questionReminders(theirs, today, { now, name: "mochi" })[0].body, /^mochi has answered\. /);
});
test("the other question is the one that's said, on its own day only", () => {
  const list = questionReminders(book(), today, { now, other: today });
  assert.equal(list[0].body, questionWords(otherFor(today, began)));
  assert.equal(list[1].body, questionWords(dayOf(book(), "2027-03-11").question));
});
test("together: one of each a day at most, an hour apart, and each has its own switch", () => {
  const all = { ...fedAt(30), book: book(), today, now };
  for (const questionAt of [9, 10, 17, 18, 19, 21]) {
    const list = planOf({ ...all, prefs: { ...on, questionAt } });
    const days = Map.groupBy(list, (one) => new Date(one.at * 1000).toDateString());
    for (const [day, some] of days) { assert.ok(some.length <= 2, day); if (some.length === 2) assert.ok(Math.abs(some[0].at - some[1].at) >= 3600, `${questionAt}`); }
    assert.ok(list.every((one, i) => hourOf(one) >= 9 && hourOf(one) <= 21 && (!i || one.at >= list[i - 1].at)));
  }
  assert.ok(planOf({ ...all, prefs: { ...on, pet: false } }).every((one) => one.path));
  assert.ok(planOf({ ...all, prefs: { ...on, question: false } }).every((one) => !one.path));
  assert.equal(planOf({ ...all, prefs: { ...on, pet: false, question: false } }).length, 0);
  assert.equal(planOf({ ...all, pet: null, book: null, prefs: on }).length, 0);
});
test("with locked notifications nothing of theirs is on the lock screen", () => {
  const words = JSON.stringify(planOf({ ...fedAt(30), book: book({ [today]: { day: today, question: keyFor(today, began), open: false, mine: null, theirs: { covered: true } } }), today, now, prefs: on, locked: true, name: "mochi" }));
  assert.doesNotMatch(words, /biscuit|mochi/);
  assert.ok(!words.includes(questionWords(keyFor(today, began))));
});
test("ten days without anyone: seven words in all, and the last ones far apart", () => {
  const list = planOf({ ...fedAt(1), book: book(), today, now, prefs: on });
  assert.ok(list.length <= 7, `${list.length}`);
  assert.ok(list.at(-1).at < S + 7 * 86_400);
});
