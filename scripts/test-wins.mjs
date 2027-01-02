// The little victories along the road (src/world/me/us/wins.js): which day each was won, where its flag stands, what's told, what's sent.
import test from "node:test";
import assert from "node:assert/strict";
import { milestoneBody } from "../src/lib/milestones.js";
import { milestones, victories } from "../src/world/me/us/milestones.js";
import { rowsOf, steady } from "../src/world/me/us/roadRows.js";
import { cheerOf, flagsOf, freshCheers, freshWins, levelsOf, standsOfWins, winFacts } from "../src/world/me/us/wins.js";
import { layKept } from "../src/world/me/us/roadKept.js";

const now = Date.parse("2027-01-10T12:00:00Z");
const DAY = 86_400_000;
const sec = (ago) => Math.floor((now - ago * DAY) / 1000);
const dayOf = (ms) => new Date(ms).toISOString().slice(0, 10);
let id = 0;
const item = (kind, body, mine, ago, more = {}) => ({ id: `i${(id += 1)}`, kind, body: { setAt: sec(ago), ...body }, mine, state: "open", createdAt: sec(ago), visibleAt: null, ...more });
const both = (kind, body, ago) => [item(kind, body, true, ago), item(kind, body, false, ago - 0.01)];

const items = [
  ...Array.from({ length: 11 }, (_, i) => item("letter", { text: "x" }, i % 2 === 0, 60 - i * 5)),
  item("letter", { text: "later" }, true, 3, { visibleAt: sec(-9) }),
  ...Array.from({ length: 8 }, (_, i) => both("day_answer", { day: dayOf(now - (20 - i) * DAY), text: "a" }, 20 - i)).flat(),
  item("day_answer", { day: "2027-01-09", text: "only me" }, true, 1),
  ...Array.from({ length: 10 }, (_, i) => both("ask", { question: `ml-${i}`, pick: "i" }, 15 - i)).flat(),
  ...both("ask", { question: "ml-77", pick: "skip" }, 2),
  item("pet", { species: "dog", name: "biscuit" }, false, 41),
];
const facts = winFacts(items, { now, dayOf });
const wins = victories({ ...facts.counts, signals: 12, names: { pet: "biscuit" } });

test("counted from the things themselves: what's still sealed, covered or put aside doesn't count", () => {
  assert.deepEqual(facts.counts, { letters: 11, notes: 0, answers: 8, questions: 10, pet: 41 });
});

test("each flag has the day it was won, and one nobody knows the day of has no flag", () => {
  const flags = flagsOf(wins, { times: facts.times, dayOf });
  const on = Object.fromEntries(flags.map((flag) => [flag.name, flag.on]));
  assert.deepEqual(on, { "letters.1": dayOf(now - 60 * DAY), "letters.2": dayOf(now - 15 * DAY), "answers.1": dayOf(now - 14 * DAY), "questions.1": dayOf(now - 6 * DAY + DAY * 0.01), "pet.1": dayOf(now - 11 * DAY) });
  assert.deepEqual([...flags].map((flag) => flag.on), flags.map((flag) => flag.on).sort());
  assert.equal(flags.find((flag) => flag.name === "pet.1").words, "biscuit’s first month");
  assert.equal(flagsOf(wins, { times: facts.times, days: { "signals.1": "2027-01-03" }, dayOf }).find((flag) => flag.name === "signals.1").on, "2027-01-03");
});

test("one the other one celebrated stands there too, also when this phone hasn't counted that far", () => {
  const cheers = [{ id: "c", won: "streak.2", date: "2027-01-05", title: "7 days in a row", mine: false, at: sec(1) }, { id: "d", won: "gone.1", date: "2027-01-05", title: "x", mine: false, at: sec(1) }];
  const flag = flagsOf(wins, { times: facts.times, cheers, dayOf }).find((one) => one.name === "streak.2");
  assert.deepEqual([flag.on, flag.words, flag.cheer.id], ["2027-01-05", "7 days in a row", "c"]);
});

test("new ones are told once, old ones never, and a cheer only while it's fresh", () => {
  assert.deepEqual(freshWins(wins, null), []);
  assert.deepEqual(freshWins(wins, levelsOf(wins)), []);
  assert.deepEqual(freshWins(wins, { ...levelsOf(wins), letters: 0, signals: 0 }), ["letters.2", "signals.1"], "two steps at once: the higher one");
  const { games: _, ...known } = levelsOf(wins);
  const played = victories({ ...facts.counts, signals: 12, games: 60, names: { pet: "biscuit" } });
  assert.deepEqual(freshWins(played, known), [], "no number for the games until now: what was played before is simply there");
  assert.equal("games" in levelsOf(wins, ["games"]), false);
  const cheer = (more) => ({ id: "c", won: "letters.1", mine: false, at: sec(1), ...more });
  assert.equal(freshCheers([cheer()], [], now).length, 1);
  assert.equal(freshCheers([cheer()], ["c"], now).length, 0);
  assert.equal(freshCheers([cheer({ mine: true })], [], now).length, 0);
  assert.equal(freshCheers([cheer({ at: sec(30) })], [], now).length, 0);
});

test("what's sent is a day by the road any phone can show, and no more", () => {
  for (const win of victories({ messages: 9e9, letters: 9e9, notes: 9e9, signals: 9e9, games: 9e9, streak: 9e9, answers: 9e9, questions: 9e9, pet: 9e9, names: { pet: "twelve chars" } }))
    for (const [i, words] of win.won.entries()) {
      const body = milestoneBody(cheerOf({ name: `${win.key}.${i + 1}`, icon: win.icon, words, on: null }, "2027-01-10"), now);
      assert.equal(body.title, words, `"${words}" fits`);
      assert.equal(body.won, `${win.key}.${i + 1}`);
      assert.doesNotMatch(words, /[–—']|undefined/);
    }
  assert.equal("won" in milestoneBody({ title: "a day", date: "2027-01-10", charm: "star", won: "<b>" }, now), false);
});

test("they stand between the places of their days, two poles at most, and the road stays as it was without them", () => {
  const since = "2026-10-01";
  const day = 102;
  const list = milestones(since, day);
  const place = { lat: 52, lon: 13 };
  const flags = flagsOf(wins, { times: facts.times, dayOf });
  const given = { list, day, opened: new Set(), place };
  const plain = rowsOf(given);
  const rows = rowsOf({ ...given, flags });
  assert.deepEqual(rowsOf({ ...given, flags: [] }), plain);
  assert.deepEqual(rows.filter((row) => !row.won).map((row) => row.day), plain.map((row) => row.day));
  const on = rows.filter((row) => row.won).flatMap((row) => row.along.flatMap((stand) => stand.won));
  assert.equal(on.length, flags.length, "each of them once");
  for (const row of rows.filter((one) => one.won)) {
    assert.ok(row.along.length <= 2 && row.h > 130);
    for (const stand of row.along) for (const one of stand.won) assert.ok(one.on >= row.since && one.on <= row.until);
    for (const spot of layKept(row, 195, { x: 195, h: 200, low: 30 }, { x: 195, h: 200, low: 30 })) assert.ok(Number.isFinite(spot.x) && Number.isFinite(spot.y));
  }
  const again = steady(rowsOf({ ...given, flags: flagsOf(wins, { times: facts.times, dayOf }) }), rows);
  assert.ok(again.every((row, i) => row.won || row === rows[i]));
  assert.equal(standsOfWins([]).length, 0);
});
