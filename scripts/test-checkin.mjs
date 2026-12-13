import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { ADDRESS_OPTIONS, FEELINGS, MOODS } from "../shared/moods.js";
import { CHECKIN_KINDS, MOOD, STATUS, addressBody, checkinBodies, checkinCopy, checkinFrom, moodOfDay, latestStatus, patchStatus, onceEach, supersededMoods, tidyMoods } from "../shared/checkin.js";

// The daily check-in and each person's status (phase 5c): sealed `mood` and `status` items worked
// out on the phone (shared/checkin.js, the source's server/lib/checkin.js and personState.js moved
// there). A tiny space stands in for the core: each person's items, as each phone reads them
// (`mine` from the reader's side), saved the way src/lib/days.js useSetMood saves them (the day's
// mood item edited, never a second one; a status change when a form of address is picked).

let clock = Date.parse("2026-09-13T09:00:00Z");
function space() {
  const items = [];
  let next = 1;
  const read = (who) => items.map((item) => ({ ...item, mine: item.author === who }));
  const saveOwn = (who, kind, body, existing) => {
    clock += 1000;
    if (existing) {
      const item = items.find((i) => i.id === existing.id);
      item.body = body;
      item.updatedAt = clock;
    } else items.push({ id: `item-${next++}`, author: who, kind, body, state: "open", createdAt: clock, updatedAt: clock });
  };
  return {
    items,
    read: (who, day) => checkinFrom(read(who).filter((i) => CHECKIN_KINDS.includes(i.kind)), day, "mine"),
    readTheirs: (who, day) => checkinFrom(read(who), day, "theirs"),
    save(who, day, choice, zone = "Europe/London") {
      const mine = read(who);
      const today = moodOfDay(mine, day, "mine");
      const status = latestStatus(mine, "mine");
      const bodies = checkinBodies(choice, { day, zone, now: clock, status: status?.body ?? null, previous: today?.body ?? null });
      saveOwn(who, MOOD, bodies.mood, today);
      if (bodies.status) saveOwn(who, STATUS, bodies.status, status);
      return checkinFrom(read(who), day, "mine");
    },
    address(who, mood, label) {
      const status = latestStatus(read(who), "mine");
      saveOwn(who, STATUS, addressBody(status?.body ?? null, mood, label, { now: clock }), status);
    },
    identity(who, on = true) {
      const status = latestStatus(read(who), "mine");
      saveOwn(who, STATUS, patchStatus(status?.body ?? null, { identityCheckin: on }, { now: clock }), status);
    },
    status: (who) => latestStatus(read(who), "mine")?.body ?? null,
  };
}

test("Forms of address are off by default: a colour, a feeling and an energy, in neutral words", () => {
  const s = space();
  const plain = s.save("A", "2026-09-13", { mood: "rose", energy: 3, feeling: "happy" });
  assert.equal(plain.identity, false);
  assert.equal(plain.current.address, null);
  assert.ok(plain.choices.every((choice) => choice.address === null));
  assert.deepEqual(plain.addressOptions, []);
  assert.equal(plain.copy.ownWorld, "a world of their own");
  assert.equal(plain.labels.address, undefined);
  assert.match(plain.labels.identityHint, /Off unless you turn it on/);
  assert.throws(() => s.save("A", "2026-09-13", { mood: "rose", address: "she/her" }), { code: "identity_off" });
  assert.throws(() => s.address("A", "rose", "she/her"), { code: "identity_off" });
  assert.equal(s.status("A"), null, "nothing saved");
  // Turned on, the same check-in gains them.
  s.identity("A");
  assert.equal(s.read("A", "2026-09-13").current.address.label, "they/them");
});

test("The check-in stays chosen on later days until its person changes it; one mood item a day", () => {
  const s = space();
  s.identity("A");
  const empty = s.read("A", "2026-09-14");
  assert.equal(empty.current, null);
  assert.equal(empty.choices.length, 4);
  const chosen = s.save("A", "2026-09-14", { mood: "night", energy: 1, address: "they/them" });
  assert.equal(chosen.current.label, "Night");
  assert.equal(chosen.current.address.label, "they/them");
  assert.equal(chosen.current.energy, 1);
  assert.equal(chosen.current.setDay, "2026-09-14");
  assert.equal(chosen.current.zone, "Europe/London");
  assert.ok(chosen.current.setAt);
  assert.equal(chosen.copy.ownWorld, "a world of their own");
  assert.equal(chosen.copy.stamp, "✿ HELLO");
  assert.deepEqual(s.read("A", "2026-09-14").current, chosen.current);
  const nextWeek = s.read("A", "2026-09-21");
  assert.deepEqual(nextWeek.current, chosen.current, "a new day keeps the last choice instead of asking again");
  s.save("A", "2026-09-21", { mood: "rose", energy: 4, address: "he/him" });
  // Again the same day: an edit of that day's item.
  s.save("A", "2026-09-21", { mood: "rose", energy: 3 });
  assert.equal(s.items.filter((i) => i.kind === MOOD).length, 2, "one per day");
  const changed = s.read("A", "2026-10-01");
  assert.equal(changed.current.key, "rose");
  assert.equal(changed.current.energy, 3);
  assert.equal(changed.copy.ownWorld, "a world of his own");
  assert.equal(changed.choices.find((m) => m.key === "night").address.label, "they/them", "each colour keeps its own address");
  assert.equal(s.items.filter((i) => i.kind === STATUS).length, 1, "the status is one item, edited forward");
});

test("Each saved address preference merges without dropping other colours", () => {
  const s = space();
  s.identity("A");
  s.save("A", "2026-10-01", { mood: "rose", energy: 2, address: "he/him" });
  s.address("A", "cloud", "any/all");
  s.address("A", "iris", "he/they");
  const map = Object.fromEntries(s.read("A", "2026-10-01").choices.map((m) => [m.key, m.address.label]));
  assert.deepEqual(map, { rose: "he/him", iris: "he/they", night: "they/them", cloud: "any/all" });
  s.address("A", "rose", "she/her");
  const updated = s.read("A", "2026-10-01");
  assert.equal(updated.current.address.label, "she/her");
  assert.equal(updated.copy.ownWorld, "a world of her own");
  assert.throws(() => s.address("A", "rose", "__proto__"));
  assert.throws(() => s.address("A", "constructor", "she/her"));
});

test("The feeling is independent of colour, address and energy, carries over, and a note stays the day's", () => {
  const s = space();
  s.identity("A");
  for (const feeling of FEELINGS) {
    const selected = s.save("A", "2026-10-02", { mood: "iris", address: "he/they", energy: 1, feeling: feeling.key });
    assert.equal(selected.current.feeling.key, feeling.key);
    assert.equal(selected.current.key, "iris");
    assert.equal(selected.current.address.label, "he/they");
    assert.equal(selected.current.energy, 1);
    assert.equal(s.read("A", "2026-10-09").current.feeling.key, feeling.key);
  }
  const old = s.read("A", "2026-10-02");
  s.save("A", "2026-10-03", { mood: "night", energy: 4, note: "  a slow morning  " });
  const changed = s.save("A", "2026-10-03", { mood: "night", energy: 4 });
  assert.equal(changed.current.feeling, null, "a new day starts without one");
  assert.equal(changed.current.note, "a slow morning", "the day's note stays when a later check-in that day has none");
  s.save("A", "2026-10-04", { mood: "night", energy: 4, feeling: old.current.feeling.key });
  const kept = s.save("A", "2026-10-04", { mood: "rose", energy: 2 });
  assert.equal(kept.current.feeling.key, old.current.feeling.key, "an older screen sends no feeling: the day's stays");
  const cleared = s.save("A", "2026-10-04", { mood: "rose", energy: 2, feeling: null });
  assert.equal(cleared.current.feeling, null);
  assert.equal(s.save("A", "2026-10-04", { mood: "rose", energy: 2, note: "x".repeat(400) }).current.note.length, 280, "a note is at most 280 characters");
});

test("Each person's check-in and forms of address are their own; the partner's is read-only", () => {
  const s = space();
  s.identity("A");
  s.save("A", "2026-10-03", { mood: "night", energy: 4, address: "he/him" });
  const before = s.read("A", "2026-10-03");
  assert.equal(s.read("B", "2026-10-03").current, null);
  assert.throws(() => s.save("B", "2026-10-03", { mood: "cloud", address: "she/they" }), { code: "identity_off" }, "A's switch isn't B's");
  s.identity("B");
  const tested = s.save("B", "2026-10-03", { mood: "cloud", energy: 0, address: "she/they", feeling: "sad" }, "Asia/Tokyo");
  assert.equal(tested.current.key, "cloud");
  assert.deepEqual(s.read("A", "2026-10-03"), before);
  s.address("B", "night", "any/all");
  assert.equal(s.read("A", "2026-10-03").choices.find((m) => m.key === "night").address.label, "he/him", "B's choice for a colour leaves A's alone");
  // A reads B's: B's own words and zone, marked read-only.
  const theirs = s.readTheirs("A", "2026-10-03");
  assert.equal(theirs.readOnly, true);
  assert.equal(theirs.current.key, "cloud");
  assert.equal(theirs.current.zone, "Asia/Tokyo");
  assert.equal(theirs.current.address.label, "she/they");
  assert.equal(s.readTheirs("B", "2026-10-03").current.key, "night");
});

test("Invalid check-ins change nothing", () => {
  const s = space();
  s.save("A", "2026-10-03", { mood: "rose", energy: 2 });
  const before = JSON.stringify(s.items);
  for (const body of [{ mood: "missing" }, { mood: "constructor" }, { mood: "rose", energy: 5 }, { mood: "rose", energy: 1.5 }, { mood: "rose", address: "__proto__" }, { mood: "rose", feeling: "constructor" }, { mood: "rose", feeling: "missing" }, null])
    assert.throws(() => s.save("A", "2026-10-03", body), JSON.stringify(body));
  assert.equal(JSON.stringify(s.items), before);
  assert.throws(() => patchStatus(null, { hints: { nope: true } }));
  assert.throws(() => patchStatus(null, { sharing: { feeling: "yes" } }));
});

test("Personal wording follows permitted address forms, including mixed and any/all choices", () => {
  for (const [label, address] of Object.entries(ADDRESS_OPTIONS)) {
    const copy = checkinCopy(address);
    const own = label === "he/him" ? "his" : label === "she/her" ? "her" : "their";
    assert.equal(copy.ownWorld, `a world of ${own} own`);
    assert.match(copy.example, label === "he/him" ? /^He belongs/ : label === "she/her" ? /^She belongs/ : /^They belong/);
  }
});

test("Siri and Shortcuts check in through the core with the same feelings, and no colour (no plain route)", () => {
  const kit = readFileSync(new URL("../ios/Core/Sources/Ilov3uKit/CheckIn.swift", import.meta.url), "utf8");
  const intent = readFileSync(new URL("../ios/App/App/CheckInIntent.swift", import.meta.url), "utf8");
  const list = (name) => JSON.parse(kit.match(new RegExp(`static let ${name} = (\\[[^\\]]*\\])`))[1]);
  assert.deepEqual(list("moods"), MOODS.map((m) => m.key));
  assert.deepEqual(list("feelings"), FEELINGS.map((f) => f.key));
  const cases = (enumName) => intent.match(new RegExp(`enum ${enumName}[^{]*\\{\\s*case ([^\\n]+)`))[1].split(",").map((c) => c.trim().split(" ")[0]);
  assert.deepEqual(cases("CheckInFeeling"), FEELINGS.map((f) => f.key));
  // Today's colour is gone (lists/110 fix 3): no colour to choose; the item carries the first key.
  assert.doesNotMatch(intent, /CheckInColour|@Parameter\(title: "Colour"|today’s colour/);
  assert.match(intent, /CheckIn\.save\(host: host, mood: CheckIn\.moods\[0\], energy: battery\.rawValue/);
  assert.match(intent, /CheckIn\.save\(host: host/, "sealed by the core");
  const code = (intent + kit).split("\n").filter((line) => !/^\s*\/\//.test(line)).join("\n");
  assert.doesNotMatch(code, /\/widget\/status|\/me\/mood|URLSession/, "no plain route");
});

test("The app tidies a day's superseded Shortcut moods: one mood item a day stays, on both phones (phase 5d)", async () => {
  // Three Shortcut check-ins on one day (each a new item: the extension can't edit), one the day
  // before, the app's own for today, and the partner's two for the same day (theirs to tidy).
  const own = (id, day, mood, setAt, extra = {}) => ({ id, kind: MOOD, mine: true, state: "open", body: { day, zone: "Europe/London", mood, energy: 2, setAt }, updatedAt: setAt, ...extra });
  const items = [
    own("m-yesterday", "2026-09-12", "sun", 100),
    own("s-1", "2026-09-13", "rose", 200),
    own("s-2", "2026-09-13", "sky", 300),
    own("s-3", "2026-09-13", "night", 400),
    { ...own("p-1", "2026-09-13", "rose", 250), mine: false },
    { ...own("p-2", "2026-09-13", "sun", 350), mine: false },
    own("gone", "2026-09-13", "iris", 500, { state: "deleted" }),
    { id: "st", kind: STATUS, mine: true, state: "open", body: { setAt: 50 }, updatedAt: 50 },
  ];
  assert.deepEqual(supersededMoods(items).map((i) => i.id).sort(), ["s-1", "s-2"], "the day's newest and other days stay; the partner's and deleted ones aren't ours to tidy");
  const removed = [];
  const left = await tidyMoods(items, async (id) => {
    if (id === "s-1" && !removed.includes("retry")) {
      removed.push("retry");
      throw new Error("offline");
    }
    removed.push(id);
  });
  assert.deepEqual(left.map((i) => i.id), ["m-yesterday", "s-1", "s-3", "p-1", "p-2", "gone", "st"], "a delete that failed stays for next time");
  assert.equal(checkinFrom(left, "2026-09-13", "mine").current.key, "night", "the newest shows");
  const again = await tidyMoods(left, async (id) => removed.push(id));
  assert.deepEqual(again.filter((i) => i.kind === MOOD && i.mine && i.state === "open" && i.body.day === "2026-09-13").map((i) => i.id), ["s-3"], "one mood item for the day");
  assert.equal(await tidyMoods(again, () => assert.fail("nothing more to delete")), again);

  // Reads that overlap (the Me tab's poll starts one while the last still deletes) delete each once.
  const calls = [];
  const once = onceEach(async (id) => {
    calls.push(id);
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  await Promise.all([tidyMoods(items, once), tidyMoods(items, once), tidyMoods(items, once)]);
  assert.deepEqual(calls.sort(), ["s-1", "s-2"], "one delete per superseded item, not one per read");
  let tries = 0;
  const flaky = onceEach(async () => {
    tries += 1;
    if (tries === 1) throw new Error("offline");
  });
  await assert.rejects(flaky("x"));
  await flaky("x");
  assert.equal(tries, 2, "a failed delete may be tried again");

  // The app does it where it reads and saves the check-in.
  const days = readFileSync(new URL("../src/lib/days.js", import.meta.url), "utf8");
  assert.match(days, /const removeMood = onceEach\(\(id\) => defaultCore\(\)\.delete\(id\)\);/);
  assert.match(days, /tidyMoods\(items, removeMood\)/);
  assert.match(days, /whose === "mine" \? await tidy\(items\)/, "on reading this person's check-in");
  assert.match(days, /const items = await tidy\(await read\(CHECKIN_KINDS/, "and before saving one");
});

test("lists/110 fix 3: the jar reads the Us battery in its five steps; today's colour tints nothing", async () => {
  const { batteryOf, energyOf } = await import("../shared/feelings.js");
  const steps = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((battery) => energyOf(batteryOf({ battery })));
  assert.deepEqual(steps, [0, 1, 1, 2, 2, 3, 3, 4, 4], "0, 1-2, 3-4, 5-6, 7-8");
  assert.equal(batteryOf({ battery: null }), null, "none set: the jar takes the middle step");
  const jar = readFileSync(new URL("../src/world/mail/useJar.js", import.meta.url), "utf8");
  assert.match(jar, /const energy = jarEnergy\(daily\.current\);/);
  assert.match(jar, /const cells = batteryOf\(current\);\s*return cells == null \? 2 : energyOf\(cells\);/);
  assert.doesNotMatch(jar, /daily\.current\?\.energy/, "never the old 0-4 energy");
  // No colour is picked or applied anywhere in the app.
  const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  for (const path of ["src/shared/DailyStyle.jsx", "src/lib/world.js", "src/world/chat/theme/themes.css", "src/world/chat/theme/tint.css", "src/styles/daily-style.css"]) {
    assert.doesNotMatch(read(path).replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, ""), /data-mood|dataset\.mood|useMoodTheme/, path);
  }
  assert.doesNotMatch(read("src/world/today/MoodCheckin.jsx"), /data\.choices\.map|mood-option|mood-address/, "no colour picker");
  assert.doesNotMatch(read("src/world/settings/SettingsPage.jsx"), /useSetAddress|How the site talks about you/, "no form of address per colour");
});
