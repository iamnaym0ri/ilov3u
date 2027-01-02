// One pet on two phones (shared/petTwo.js): both phones always work out the same, whoever calls, however often and however close together.
import assert from "node:assert/strict";
import { test } from "node:test";
import { careBody, caresOf, thePet } from "../src/lib/pet.js";
import { POINTS, favourOf, heartOf } from "../src/lib/petHeart.js";
import { JUMPS_MS, LISTENS_MS, STAYS_MS, hears, nobody, saidAt, stands } from "../shared/petTwo.js";

const flip = (who) => ({ me: "them", them: "me", both: "both" })[who];
/** The same words, heard on both phones: what the one calls "me" is "them" for the other. Answers how it stands on both, from a's side. */
function pair(words, { now, favour = "me", together = true }) {
  const [a, b] = [1, 0].map((first) => {
    const heard = words.reduce((state, { who, ...word }) => hears(state, first ? who : flip(who), word), nobody());
    return stands(heard, { now, together, favour: first ? favour : flip(favour), first: Boolean(first) });
  });
  assert.equal(a.with, flip(b.with), "both phones know the same");
  assert.equal(a.dear, flip(b.dear));
  assert.equal(a.both, b.both);
  return { a, b };
}
const there = (me, them) => [{ who: "me", what: "at", mark: me, at: 0 }, { who: "them", what: "at", mark: them, at: 0 }];
const call = (who, at, x = 0.5) => ({ who, what: "call", at, x, y: 0.5 });

test("alone it's here, whoever it loves; the other one in a game or a letter counts as not there", () => {
  const heard = there("shrine", "us").reduce((state, { who, ...word }) => hears(state, who, word), nobody());
  assert.equal(stands(heard, { now: 9, together: false, favour: "them", first: false }).here, true);
  const away = hears(heard, "them", { what: "at", mark: null, at: 5 });
  assert.equal(stands(away, { now: 9, together: true, favour: "them", first: false }).here, true);
  assert.equal(stands(hears(heard, "me", { what: "at", mark: null, at: 5 }), { now: 9, together: true, favour: "me", first: true }).here, false);
});

test("as the app opens nothing flickers: until both have said where they are, it's here", () => {
  const theirs = hears(nobody(), "them", { what: "at", mark: "us", at: 1 });
  assert.equal(stands(theirs, { now: 9, together: true, favour: "them", first: false }).here, true);
});

test("a call counts from the server's moment on both phones, and one that never got there is taken back", () => {
  const mine = hears(nobody(), "me", { what: "call", x: 0.1, y: 0.1, at: 500 });
  assert.equal(saidAt(mine, 500, 730).calls[0].at, 730);
  assert.deepEqual(saidAt(mine, 500, null).calls, []);
  assert.equal(saidAt(hears(mine, "them", { what: "call", x: 0, y: 0, at: 500 }), 500, null).calls.length, 1, "only mine");
});

test("in the same section it's on both screens; in different ones with its favourite", () => {
  const same = pair(there("us", "us"), { now: 10 });
  assert.ok(same.a.here && same.b.here && same.a.both);
  const apart = pair(there("us", "chat"), { now: 10 });
  assert.ok(apart.a.here && !apart.b.here);
  const theirs = pair(there("us", "chat"), { now: 10, favour: "them" });
  assert.ok(!theirs.a.here && theirs.b.here);
});

test("the other one calls: it listens, goes, stays a while, and goes back", () => {
  const words = [...there("us", "chat"), call("them", 1000)];
  const first = pair(words, { now: 1000 + LISTENS_MS / 2 });
  assert.ok(first.a.here && !first.b.here);
  assert.deepEqual([first.a.called.goes, first.a.called.x, first.b.called], [true, 0.5, null]);
  assert.equal(first.a.next, LISTENS_MS / 2);
  const gone = pair(words, { now: 1000 + LISTENS_MS });
  assert.ok(!gone.a.here && gone.b.here && !gone.a.called);
  assert.equal(gone.a.next, STAYS_MS - LISTENS_MS);
  assert.ok(pair(words, { now: 999 + STAYS_MS }).b.here);
  assert.ok(pair(words, { now: 1000 + STAYS_MS }).a.here);
  // Cared for there, it stays longer.
  assert.ok(pair([...words, { who: "them", what: "stay", at: 60_000 }], { now: 1000 + STAYS_MS }).b.here);
});

test("the favourite calls it back: it's off at once; and when both call, the favourite is heard", () => {
  const words = [...there("us", "chat"), call("them", 1000), call("me", 20_000)];
  assert.ok(pair(words, { now: 20_000 + JUMPS_MS - 1 }).b.here);
  assert.ok(pair(words, { now: 20_000 + JUMPS_MS - 1 }).b.called.goes);
  assert.ok(pair(words, { now: 20_000 + JUMPS_MS }).a.here);
  for (const [one, two] of [["me", "them"], ["them", "me"]]) {
    const close = [...there("us", "chat"), call(one, 1000), call(two, 1900)];
    assert.ok(pair(close, { now: 9000 }).a.here, `${one} first`);
  }
  // Called in vain: it listens, and stays.
  const vain = pair([...there("us", "chat"), call("me", 1000), call("them", 1900)], { now: 2000 });
  assert.deepEqual([vain.a.here, vain.a.called.goes], [true, false]);
  // Later it goes after all.
  assert.ok(pair([...there("us", "chat"), call("me", 1000), call("them", 5000)], { now: 9000 }).b.here);
});

test("called again where it is already, it doesn't look round", () => {
  const words = [...there("us", "chat"), call("them", 1000), call("them", 9000)];
  const { a, b } = pair(words, { now: 9100 });
  assert.ok(b.here && !a.here && !a.called && !b.called);
});

test("in one section a call is heard on the other screen too, and it stays on both", () => {
  const { a, b } = pair([...there("us", "us"), call("them", 1000, 0.2)], { now: 1100 });
  assert.ok(a.here && b.here && a.called.goes && a.called.x === 0.2 && !b.called);
});

test("loved the same, it goes to whoever called last", () => {
  const words = [...there("us", "chat"), call("them", 1000)];
  assert.ok(pair(there("us", "chat"), { now: 10, favour: "both" }).a.here);
  assert.ok(pair(words, { now: 9000, favour: "both" }).b.here);
  assert.ok(pair([...words, call("me", 20_000)], { now: 29_000, favour: "both" }).a.here);
  const listening = pair(words, { now: 1100, favour: "both" });
  assert.ok(listening.a.here && listening.a.called.goes);
});

test("whatever they do, in whatever order it's heard, both phones agree at every moment, and `next` names the next change", () => {
  let seed = 7;
  const dice = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let round = 0; round < 400; round++) {
    const favour = ["me", "them", "both"][dice(3)];
    const words = there("us", ["us", "chat", "play"][dice(3)]);
    let at = 0;
    for (let n = 0; n < 6; n++) words.push({ who: ["me", "them"][dice(2)], what: dice(4) ? "call" : "stay", at: (at += 1 + dice(dice(3) ? 4000 : 70_000)), x: 0.5, y: 0.5 });
    const mixed = [...words.slice(0, 2), ...words.slice(2).sort(() => dice(3) - 1)];
    for (let n = 0; n < 12; n++) {
      const now = dice(at + STAYS_MS * 2);
      const heard = mixed.filter((word) => word.at <= now);
      const { a } = pair(heard, { now, favour });
      if (a.next !== null && a.next > 1) assert.equal(pair(heard, { now: now + Math.ceil(a.next) - 1, favour }).a.with, a.with, "nothing changes before");
    }
  }
});

// ---------- whom it loves most ----------
const PET = { id: "p1", kind: "pet", state: "open", mine: true, createdAt: 1_800_000_000, body: { species: "dog", breed: "corgi", name: "bean", collar: "red", setAt: 1_800_000_000 } };
const DAY = 86_400;
function raised(deeds) {
  const items = [PET, { id: "a", kind: "pet_care", state: "open", mine: true, body: null }, { id: "b", kind: "pet_care", state: "open", mine: false, body: null }];
  const all = (flip = false) => items.filter((one) => one.body).map((one) => (flip ? { ...one, mine: !one.mine } : one));
  for (const [day, who, did] of deeds) {
    const now = (PET.createdAt + day * DAY) * 1000, pet = thePet(all());
    const body = careBody(pet, caresOf(all(who === "b"), pet, now), did, now);
    if (body) items.find((one) => one.id === who).body = body;
  }
  return (day) => { const now = (PET.createdAt + day * DAY) * 1000; return favourOf(caresOf(all(), thePet(all()), now), now); };
}

test("it loves whoever does more for it, forgets half of that every week, and both phones count the same", () => {
  const at = raised([[1, "a", "fed"], [1.1, "a", "stroked"], [2, "a", "fed"], [2.1, "b", "stroked"], [3, "a", "fed"]]);
  assert.equal(at(3).who, "me");
  assert.ok(Math.abs(at(10).mine - at(3).mine / 2) < 0.02);
  const turned = raised([[1, "a", "fed"], [2, "a", "fed"], [8, "b", "fed"], [8.3, "b", "played"], [9, "b", "fed"]]);
  assert.equal(turned(9).who, "them");
  assert.equal(raised([[1, "a", "fed"], [1.3, "b", "fed"]])(2).who, "both");
  assert.equal(raised([])(2).who, "both");
});

test("care from before the points still counts, and a phone whose clock is ahead gains nothing by it", () => {
  const care = { fed: 1000, water: 900, stroked: 0, played: 0, called: 0, body: {} };
  assert.ok(Math.abs(heartOf(care, 1000) - POINTS.fed - POINTS.water) < 0.01);
  assert.equal(heartOf({ ...care, body: { heart: { n: 8, at: 99_999 } } }, 1000), 8);
});
