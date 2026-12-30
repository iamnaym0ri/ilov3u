// The couple's pet, worked out from the saved times (src/lib/pet.js): node scripts/test-pet.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { afterMeal, careBody, eveningFrom, caresOf, cleanName, collarKeyOf, daysWith, howIsIt, lastCare, nameLength, nameOf, needWords, remindersFor, sinceWords, stateWords, tagText, thePet, whenWords, whereabouts, LEAVES_AFTER } from "../src/lib/pet.js";

const T0 = Date.UTC(2027, 2, 10, 12) / 1000;
const H = 3600, D = 24 * H;
let n = 0;
const petItem = (more = {}, body = {}) => ({ id: `p${++n}`, kind: "pet", state: "open", mine: true, createdAt: T0, body: { species: "dog", breed: "corgi", name: "biscuit", collar: "sky", setAt: T0, ...body }, ...more });
const care = (mine, body, id = `c${++n}`) => ({ id, kind: "pet_care", state: "open", mine, createdAt: T0, body: { setAt: T0, ...body } });
const at = (hours) => (T0 + hours * H) * 1000;
const world = (...cares) => { const p = petItem(); const items = [p, ...cares.map((c) => ({ ...c, body: { pet: p.id, ...c.body } }))]; const pet = thePet(items); return { items, pet, how: (hours, o) => howIsIt(pet, caresOf(items, pet, at(hours)), at(hours), o), cares: (hours) => caresOf(items, pet, at(hours)) }; };
/** Lives through a list of deeds, saved as the phones would save them. */
function live(deeds) {
  const p = petItem(); const pet = thePet([p]);
  const until = (limit) => {
    const mine = { ...care(true, {}), body: null }, theirs = { ...care(false, {}), body: null };
    const seen = (who, h) => caresOf([p, mine, theirs].filter((i) => i.body).map((i) => (i.kind === "pet_care" ? { ...i, mine: who === "a" ? i.id === mine.id : i.id === theirs.id } : i)), pet, at(h));
    const saved = deeds.filter(([h]) => h <= limit).map(([h, who, did, value]) => { const body = careBody(pet, seen(who, h), did, at(h), value); if (body) (who === "a" ? mine : theirs).body = body; return Boolean(body); });
    return { seen, saved };
  };
  return { pet, saved: until(1e9).saved, how: (h, who = "a") => howIsIt(pet, until(h).seen(who, h), at(h)), cares: (h, who = "a") => until(h).seen(who, h) };
}

test("two adoptions at once: the older lives, then the smaller id, on both phones", () => {
  const a = petItem({ id: "b", createdAt: T0 + 5 }), b = petItem({ id: "z", createdAt: T0 }), c = petItem({ id: "a", createdAt: T0 });
  assert.equal(thePet([a, b]).id, "z");
  assert.equal(thePet([b, c]).id, thePet([c, b]).id);
  assert.equal(thePet([b, c]).id, "a");
  assert.equal(thePet([]), null);
  assert.equal(thePet([petItem({ state: "sealed" })]), null);
  assert.equal(thePet([petItem({}, { species: "dragon" })]), null);
});
test("a breed from a newer app is still an animal of its kind", () => {
  assert.equal(thePet([petItem({}, { species: "cat", breed: "sphynx" })]).breed, "tabby");
});
test("names: emoji, long, empty, odd signs", () => {
  assert.equal(cleanName("  mochi  the \n great  "), "mochi the gr");
  assert.equal(nameLength(cleanName("👩‍❤️‍👨👩‍❤️‍👨👩‍❤️‍👨👩‍❤️‍👨👩‍❤️‍👨👩‍❤️‍👨👩‍❤️‍👨👩‍❤️‍👨👩‍❤️‍👨👩‍❤️‍👨👩‍❤️‍👨👩‍❤️‍👨👩‍❤️‍👨")), 12);
  assert.equal(cleanName("\u202eevil\u0000"), "evil");
  assert.equal(cleanName("   "), "");
  assert.equal(cleanName(null), "");
  assert.equal(tagText("bartholomew"), "bartholo…");
  assert.equal(tagText("mochi"), "mochi");
  assert.equal(thePet([petItem({}, { name: "" })]).name, "dog");
});
test("the newest name and collar win, whoever set them", () => {
  const w = world(care(true, { name: { text: "bean", at: T0 + 10 }, collar: { key: "plum", at: T0 + 50 } }), care(false, { name: { text: "beanie", at: T0 + 20 }, collar: { key: "nothing", at: T0 + 90 } }));
  assert.equal(nameOf(w.pet, w.cares(1)), "beanie");
  assert.equal(collarKeyOf(w.pet, w.cares(1)), "plum.plain.plate.gold.none");
});
test("every border of hunger", () => {
  const w = world();
  for (const [h, body] of [[0, "well"], [14.3, "well"], [14.5, "peckish"], [35.9, "peckish"], [36.1, "hungry"], [71.9, "hungry"], [72.1, "weak"], [116.9, "weak"], [117.1, "curled"], [167.9, "curled"]]) assert.equal(w.how(h).body, body, `${h} h without water`);
  const fed = (h) => world(care(true, { water: T0 + h * H })).how(h).body;
  for (const [h, body] of [[15.9, "well"], [16.1, "peckish"], [39.9, "peckish"], [40.1, "hungry"], [79.9, "hungry"], [80.1, "weak"], [129.9, "weak"], [130.1, "curled"]]) assert.equal(fed(h), body, `${h} h without food`);
});
test("care by either counts for both", () => {
  const w = world(care(true, { fed: T0 + 40 * H }), care(false, { water: T0 + 41 * H, stroked: T0 + 30 * H }));
  assert.equal(w.how(42).body, "well");
  assert.equal(w.how(42).mood, "fine");
  assert.deepEqual(lastCare(w.cares(42)), { did: "water", mine: false, at: T0 + 41 * H });
});
test("company and play", () => {
  const w = (h) => world(care(true, { fed: T0 + h * H, water: T0 + h * H })).how(h);
  assert.equal(w(25).mood, "fine"); assert.equal(w(27).mood, "seeks"); assert.equal(w(57).mood, "huddled"); assert.equal(w(101).mood, "hiding");
  assert.equal(world(care(true, { fed: T0 + 60 * H, water: T0 + 60 * H, stroked: T0 + 60 * H })).how(60).mood, "bored");
});
test("getting better takes about three meals over a day and a half, through the same states", () => {
  const w = live([[140, "a", "fed"], [140, "a", "water"], [141, "b", "fed"], [152, "b", "fed"], [152, "b", "water"], [164, "a", "fed"], [164, "a", "water"]]);
  assert.deepEqual(w.saved, [true, true, false, true, true, true, true]);
  const until = (h) => live([[140, "a", "fed"], [140, "a", "water"], [152, "b", "fed"], [152, "b", "water"], [164, "a", "fed"], [164, "a", "water"]].filter(([t]) => t <= h)).how(h).body;
  assert.equal(live([]).how(139.9).body, "curled");
  assert.deepEqual([140, 151.9, 152, 163.9, 164, 170].map(until), ["hungry", "hungry", "peckish", "peckish", "well", "well"]);
  assert.equal(afterMeal(20), 0);
});
test("a full pet leaves the bowl; strokes are saved at most once in five minutes", () => {
  const w = live([[20, "a", "fed"], [22, "b", "fed"], [26, "b", "fed"], [30, "a", "stroked"], [30.05, "b", "stroked"], [30.2, "b", "stroked"]]);
  assert.deepEqual(w.saved, [true, false, true, true, false, true]);
});
test("a week without anybody: it goes, never earlier, and any care starts the week again", () => {
  const w = world(care(true, { stroked: T0 + 50 * H }));
  assert.equal(w.how(50 + 167.9).gone, false);
  assert.equal(w.how(50 + 168.1).gone, true);
  assert.equal(w.how(900).where.at, T0 + 50 * H + LEAVES_AFTER);
  assert.equal(w.how(900, { sure: false }).gone, false);
  assert.equal(w.how(900, { sure: false }).body, "curled");
});
test("one calls: it hears, and stays away; both call: it's home, hungry", () => {
  const one = live([[1, "a", "fed"], [200, "a", "called"], [201, "a", "called"], [202, "a", "fed"]]);
  assert.deepEqual(one.saved, [true, true, false, false]);
  assert.equal(one.how(203).gone, true);
  assert.deepEqual(one.how(203).where.heard, { mine: true, theirs: false });
  assert.deepEqual(one.how(203, "b").where.heard, { mine: false, theirs: true });
  const two = live([[1, "a", "fed"], [200, "a", "called"], [290, "b", "called"]]);
  assert.equal(two.how(289).gone, true);
  const home = two.how(290.1);
  assert.equal(home.gone, false); assert.equal(home.body, "hungry"); assert.equal(home.mood, "fine"); assert.equal(home.where.home, T0 + 290 * H);
  assert.equal(two.how(290 + 167).gone, false);
});
test("after coming home a normal life begins; it can leave a second time, and old calls don't count", () => {
  const w = live([[1, "a", "fed"], [200, "a", "called"], [290, "b", "called"], [291, "b", "fed"], [291, "b", "water"], [500, "a", "called"]]);
  assert.equal(w.how(292).body, "well"); // home at 40 hours: one meal is enough
  assert.equal(w.how(291 + 169).gone, true);
  assert.equal(w.how(510).gone, true);
  const again = live([[1, "a", "fed"], [200, "a", "called"], [290, "b", "called"], [500, "a", "called"]]); // nobody cared in between
  assert.equal(again.how(400).gone, false); assert.equal(again.how(470).gone, true); assert.equal(again.how(501).gone, true); assert.deepEqual(again.how(501).where.heard, { mine: true, theirs: false });
  const both = live([[1, "a", "fed"], [200, "a", "called"], [290, "b", "called"], [500, "a", "called"], [520, "b", "called"]]);
  assert.equal(both.how(521).gone, false); assert.equal(both.how(521).where.home, T0 + 520 * H);
});
test("both call twice", () => {
  const w = live([[200, "a", "called"], [200.5, "a", "called"], [201, "b", "called"], [201.5, "b", "called"]]);
  assert.deepEqual(w.saved, [true, false, true, false]);
  assert.equal(w.how(202).gone, false);
});
test("a phone that hears of care late: then it never left", () => {
  const p = petItem(); const pet = thePet([p]);
  const mine = care(true, { pet: p.id, called: T0 + 170 * H, calledFor: T0 + 168 * H });
  assert.equal(whereabouts(pet, caresOf([p, mine], pet, at(171)), at(171)).gone, true);
  const late = care(false, { pet: p.id, fed: T0 + 100 * H });
  assert.equal(whereabouts(pet, caresOf([p, mine, late], pet, at(171)), at(171)).gone, false);
});
test("a wrong clock never feeds it for next year", () => {
  const w = world(care(true, { fed: T0 + 9000 * H, water: (T0 + 5 * H) * 1000 }));
  assert.equal(w.how(20).hours.food, 0);
  assert.equal(Math.round(w.how(20).hours.water), 15); // milliseconds are read, too
  assert.ok(w.how(-5).hours.food >= 0);
});
test("care for another pet doesn't count", () => assert.equal(world(care(true, { pet: "other", fed: T0 + 74 * H })).how(75).body, "weak"));
test("once a day, at whatever hour, and it never gets worse than a little hungry; twice a day, and it shines", () => {
  // Morning one day, late in the evening the next: 34 hours are the longest anybody who comes once a day leaves it alone.
  const once = [0, 10, 44, 58, 92, 105].flatMap((h) => [[h, "a", "fed"], [h, "a", "water"], [h, "a", "stroked"], [h, "a", "played"]]);
  const w = live(once);
  for (let h = 0; h < 130; h += 1) { const how = live(once.filter(([t]) => t <= h)).how(h); assert.ok(["well", "peckish"].includes(how.body), `${h}: ${how.body}`); assert.ok(["fine", "seeks"].includes(how.mood), `${h}: ${how.mood}`); }
  assert.equal(w.how(105).body, "well");
  const twice = Array.from({ length: 12 }, (_, i) => i * 12 + (i % 2)).flatMap((h, i) => [[h, i % 2 ? "a" : "b", "fed"], [h, "a", "water"], [h, "b", "stroked"], ...(i % 2 ? [] : [[h, "a", "played"]])]);
  for (let h = 0; h < 140; h += 1) assert.equal(live(twice.filter(([t]) => t <= h)).how(h).shines, true, `${h} h`);
  assert.equal(live(once).how(120).shines, false);
  assert.equal(stateWords(live(twice).how(132), at(132)), "shining with happiness");
});
test("reminders: one word an evening at most, four in all, none for those who come, none when it's gone", () => {
  const w = live([]);
  const list = remindersFor(w.pet, w.cares(1), at(1));
  assert.equal(list.length, 4);
  for (const one of list) { const d = new Date(one.at * 1000); assert.deepEqual([d.getHours(), d.getMinutes()], [18, 30]); assert.ok(!/forgot|neglect|your fault|died?\b|hasn/i.test(one.body)); }
  const days = list.map((one) => new Date(one.at * 1000).toDateString()); assert.equal(new Set(days).size, 4);
  assert.ok(list.every((one, i) => !i || one.at > list[i - 1].at));
  assert.ok(list[0].at - w.pet.since >= 20 * H && list.at(-1).at < w.pet.since + LEAVES_AFTER);
  assert.equal(remindersFor(w.pet, w.cares(200), at(200)).length, 0);
  // Fed in the morning and again the next morning: the evening between stays quiet.
  const morning = new Date(2027, 2, 10, 8).getTime() / 1000;
  const p = petItem({ createdAt: morning }, { setAt: morning }), pet = thePet([p]);
  const fed = caresOf([p, care(true, { pet: pet.id, fed: morning, water: morning, stroked: morning, played: morning })], pet, morning * 1000);
  assert.equal(new Date(remindersFor(pet, fed, morning * 1000)[0].at * 1000).getDate(), 11);
  assert.equal(new Date(eveningFrom(new Date(2027, 2, 10, 23).getTime() / 1000) * 1000).getDate(), 11);
  assert.ok(remindersFor(pet, fed, morning * 1000, { locked: true }).every((one) => !JSON.stringify(one).includes(pet.name)));
});
test("words are facts", () => {
  const w = world();
  assert.match(stateWords(w.how(40), at(40)), /^thirsty since/);
  for (let h = 0; h < 170; h += 5) for (const words of [stateWords(w.how(h), at(h)), ...Object.values(needWords(w.how(h)))]) assert.ok(words && !/forgot|you didn|nobody|sick|dying/i.test(words), words);
  const noon = new Date(2027, 2, 10, 12).getTime();
  assert.equal(sinceWords(noon / 1000 - 4 * H, noon), "since this morning");
  assert.equal(whenWords(noon / 1000 - 26 * H, noon), "yesterday");
  assert.equal(daysWith(w.pet, at(0)), 1); assert.equal(daysWith(w.pet, at(24)), 2);
});
