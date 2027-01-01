// The check-ins that are read (src/lib/recentMoods.js): the newest ones, and all of them only when somebody's is further back.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createItemMemory } from "../src/lib/itemMemory.js";
import { RECENT_MOODS, recentCheckins } from "../src/lib/recentMoods.js";
import { checkinFrom, latestMood, moodOfDay } from "../shared/checkin.js";

const mood = (n, mine) => ({ id: `m${n}`, kind: "mood", state: "open", mine, place: n, createdAt: n, body: { day: `d${n}`, mood: "pink", energy: 2, setAt: n } });
const status = { id: "s", kind: "status", state: "open", mine: true, place: 0, createdAt: 1, body: { setAt: 1 } };
/** A core over `items`, through the same memory as the app's own (lib/core.js). */
function coreOf(items) {
  const asked = [];
  const read = async ({ kinds, limit }) => {
    asked.push(limit ?? "all");
    const found = items.filter((item) => kinds.includes(item.kind));
    return limit ? found.slice(-limit) : found;
  };
  const memory = createItemMemory({ read, open: async (id) => items.find((item) => item.id === id) ?? null });
  return { asked, memory, items: ({ kinds, limit }) => (limit ? memory.last(kinds, limit) : memory.get(kinds)) };
}

test("of hundreds of moods only the newest are opened, and say the same", async () => {
  const items = [status, ...Array.from({ length: 600 }, (_, i) => mood(i + 1, i % 2 === 0))];
  const core = coreOf(items);
  const some = await recentCheckins(core);
  assert.equal(some.filter((item) => item.kind === "mood").length, RECENT_MOODS);
  for (const whose of ["mine", "theirs"]) {
    assert.equal(latestMood(some, whose), latestMood(items, whose));
    assert.deepEqual(checkinFrom(some, "d600", whose), checkinFrom(items, "d600", whose));
  }
  assert.equal(moodOfDay(some, "d599").id, "m599");
  await recentCheckins(core);
  assert.deepEqual(core.asked.sort(), [RECENT_MOODS, "all"].sort(), "both once: what was read stays (the statuses are read whole)");
});

test("somebody hasn't checked in for long: theirs is found all the same", async () => {
  const items = [status, mood(1, false), ...Array.from({ length: 90 }, (_, i) => mood(i + 2, true))];
  assert.equal(latestMood(await recentCheckins(coreOf(items)), "theirs").id, "m1");
});

test("a new mood shows at once", async () => {
  const items = [status, ...Array.from({ length: 200 }, (_, i) => mood(i + 1, i % 2 === 0))];
  const core = coreOf(items);
  await recentCheckins(core);
  items.push(mood(201, true));
  core.memory.wrote("m201", ["mood"]);
  assert.equal(latestMood(await recentCheckins(core), "mine").id, "m201");
});

test("nobody ever checked in", async () => {
  assert.deepEqual(await recentCheckins(coreOf([status])), [status]);
});
