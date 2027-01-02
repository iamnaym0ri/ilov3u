// Plus in the app (lists/83, #408): each free limit at its edge (signals, the candle a day wherever it's
// lit, chat looks, the shrine), the gate (nothing opens while plus is off), buying's outcomes, the
// stand-in store and the server's development route (never in production), and the paywall's and
// welcome's markup (the store's words, the couple's names, nothing typed in).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";
import { test } from "node:test";
import { SEEDED_USERS, testDb } from "./test-support/db.mjs";

register("./test-support/asset-hooks.mjs", import.meta.url);
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};
const limits = await import("../shared/limits.js");
const { BUY, buyOutcome, standIn } = await import("../src/lib/purchases.js");
const { openPaywall } = await import("../src/world/plus/open.js");
const { countToday, addToday, dayOf, CANDLES } = await import("../src/lib/dayCounts.js");
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("signals at the edge: the everyday four always; i love you, kiss and miss you are plus; answering and comfort never stop", () => {
  const on = { on: true, paid: false };
  assert.deepEqual(limits.FREE_SIGNALS, ["thinking", "hug", "night", "eat"]);
  for (const key of limits.FREE_SIGNALS) assert.ok(limits.signalAllowed(key, on), key);
  for (const key of ["love", "kiss", "miss"]) {
    assert.ok(!limits.signalAllowed(key, on), key);
    assert.ok(limits.signalAllowed(key, { ...on, answering: true }), `${key} back`);
    assert.ok(limits.signalAllowed(key, { ...on, comfort: true }), `${key} comfort`);
    assert.ok(limits.signalAllowed(key, { on: true, paid: true }), `${key} with plus`);
    assert.ok(limits.signalAllowed(key, { on: false }), `${key} with limits off`);
  }
  assert.equal(limits.LIMITS_ON, false, "off in this build");
  assert.ok(limits.signalAllowed("kiss"), "the default is the build's switch: off");
});

test("signals of their own: seven each, with plus; everybody has them while the limits are off", () => {
  assert.equal(limits.mayMakeSignal({ mine: 0, on: true, paid: false }), "plus");
  assert.equal(limits.mayMakeSignal({ mine: 6, on: true, paid: true }), "yes");
  assert.equal(limits.mayMakeSignal({ mine: 7, on: true, paid: true }), "full");
  assert.equal(limits.mayMakeSignal({ mine: 6 }), "yes");
  assert.equal(limits.mayMakeSignal({ mine: 7 }), "full");
});

test("the candle a day: the second today needs plus, a new day lights again, and the lock screen keeps the same day", () => {
  const today = "2026-12-14";
  assert.ok(limits.candleAllowed({ candleDay: null, today, on: true }));
  assert.ok(!limits.candleAllowed({ candleDay: today, today, on: true }));
  assert.ok(limits.candleAllowed({ candleDay: "2026-12-13", today, on: true }));
  assert.ok(limits.candleAllowed({ candleDay: today, today, on: true, paid: true }));
  assert.ok(limits.candleAllowed({ candleDay: today, today, on: false }));
  // "light one back" on the lock screen asks the same question before it lights, and writes the day.
  const swift = read("ios/App/Shared/Core.swift");
  assert.match(swift, /static func lightCandle\(host: CoreHost\) throws -> \(pin: String, notice: String\?\) \{\n\s+guard CandleLimit\.allows\(\) else \{ throw CandleLimit\.Reached\(\) \}/);
  assert.match(swift, /CandleLimit\.lit\(\)\n\s+return \(pin, notice\)/);
  assert.match(swift, /value\["on"\] as\? Bool == true, value\["plus"\] as\? Bool != true else \{ return true \}/, "limits off or plus: it lights");
  assert.match(read("ios/App/App/Notifications.swift"), /catch is CandleLimit\.Reached/);
  assert.match(read("ios/App/App/CorePlugin.swift"), /"setLimits"/);
  // The ledge counts the same day, and tells the lock screen.
  const ledge = read("src/shrine/stage/Ledge.jsx");
  assert.match(ledge, /candleAllowed\(\{ candleDay, today, paid \}\)/);
  assert.match(read("src/lib/dayCounts.js"), /if \(key === CANDLES\) tellNativeLimits\(\{ on: true, plus: false, candleDay: day \}\)/);
});

test("today's counts: one more each time, and a new day starts again at zero", () => {
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
  const monday = new Date(2026, 11, 14, 9), tuesday = new Date(2026, 11, 15, 0, 1);
  assert.equal(dayOf(monday), "2026-12-14");
  assert.equal(countToday(CANDLES, monday), 0);
  assert.equal(addToday(CANDLES, monday), 1);
  assert.equal(countToday(CANDLES, monday), 1);
  assert.equal(countToday(CANDLES, tuesday), 0);
  delete globalThis.localStorage;
});

test("chat looks at the edge: the free plan's choices save, a plus one (or a photo, or your own colours) needs plus", () => {
  const on = { on: true, paid: false };
  assert.ok(limits.lookAllowed({ theme: "lilac" }, on));
  assert.ok(limits.lookAllowed({ bubble: "cloud", typing: "dots" }, on));
  assert.ok(limits.lookAllowed({ background: "plain" }, on));
  assert.ok(limits.lookAllowed({ sound: "none" }, on));
  assert.ok(limits.lookAllowed({ photo: { x: 0 } }, on), "moving a photo isn't a choice");
  assert.ok(!limits.lookAllowed({ theme: "sky" }, on));
  assert.ok(!limits.lookAllowed({ theme: "custom" }, on));
  assert.ok(!limits.lookAllowed({ background: "photo" }, on));
  assert.ok(!limits.lookAllowed({ font: "pixel" }, on));
  assert.ok(limits.lookAllowed({ theme: "sky" }, { on: true, paid: true }));
  assert.ok(limits.lookAllowed({ theme: "sky" }, { on: false }));
});

test("the shrine at the edge: free frames, pins and a candle a day; the rest with plus", () => {
  const free = limits.SHRINE_LIMITS;
  const shrine = (pins, litToday = 0) => ({ pins: Array.from({ length: pins }, (_, n) => ({ id: `p${n}`, type: "reasons" })), ledge: { litToday, candles: [] } });
  assert.ok(limits.shrineAllows(shrine(free.pins - 1), "pin", "reasons", { on: true }));
  assert.ok(!limits.shrineAllows(shrine(free.pins), "pin", "reasons", { on: true }));
  assert.ok(limits.shrineAllows(shrine(free.pins), "pin", "reasons", { on: true, paid: true }));
  assert.ok(limits.shrineAllows(shrine(0, 0), "candle", null, { on: true }));
  assert.ok(!limits.shrineAllows(shrine(0, 1), "candle", null, { on: true }));
  assert.ok(limits.shrineAllows(shrine(free.pins + 5, 3), "candle", null, { on: false }));
});

test("the gate: with plus off nothing opens, and every plus-thing tap goes through openPaywall", () => {
  let heard = 0;
  globalThis.window = { dispatchEvent: () => heard++ };
  assert.equal(openPaywall("candle"), false);
  assert.equal(heard, 0);
  delete globalThis.window;
  // Every chooser asks the one gate (src/world/plus/gate.jsx); nothing else opens the paywall by itself.
  const gated = ["src/world/chat/SignalPicker.jsx", "src/world/chat/SignalCard.jsx", "src/world/chat/SignalMaker.jsx", "src/world/chat/WidgetSignals.jsx", "src/world/chat/emoji/OursSheet.jsx", "src/shrine/stage/Ledge.jsx", "src/shrine/editor/gate.jsx", "src/world/plus/lookGate.jsx", "src/world/plus/mailGate.jsx", "src/world/me/us/CritterSheet.jsx", "src/world/me/us/UsTitle.jsx", "src/world/me/us/rings/DressUp.jsx", "src/world/me/us/counts/CountSheet.jsx"];
  for (const file of gated) assert.match(read(file), /usePlusGate\(\)/, file);
  assert.match(read("src/world/plus/gate.jsx"), /if \(!LIMITS_ON \|\| !PLUS_ON \|\| paid\) return ALL;/, "off, everything passes");
  // Not in the intro itself: it has no plan page. By itself it opens once, after the name (test-plus-table.mjs, plus/firstOffer.js).
  assert.doesNotMatch(read("src/world/onboarding/intro/Intro.jsx") + read("src/shared/opening/AppEntry.jsx"), /openPaywall|PlusHost|Paywall/);
});

test("buying: Apple's outcomes as the person reads them", () => {
  assert.equal(buyOutcome({ userCancelled: true }), BUY.cancelled);
  assert.equal(buyOutcome({ code: "1" }), BUY.cancelled);
  assert.equal(buyOutcome({ code: "20" }), BUY.pending);
  assert.equal(buyOutcome({ code: 10 }), BUY.offline);
  assert.equal(buyOutcome({ code: "35" }), BUY.offline);
  assert.equal(buyOutcome({ code: "7" }), BUY.already);
  assert.equal(buyOutcome({ code: "2" }), BUY.failed);
  assert.equal(buyOutcome(null), BUY.failed);
});

test("the stand-in store: the same two plans and free week; cancelled buys nothing; restore finds only what was bought", async () => {
  const posted = [];
  const kept = { bought: false };
  const post = async (path, body) => {
    posted.push([path, body.action]);
    if (body.action === "buy") kept.bought = true;
    return { restored: body.action === "restore" && kept.bought };
  };
  const store = standIn({ post });
  const { packages } = await store.offering();
  assert.deepEqual(packages.map((p) => [p.packageType, p.product.priceString]), [["ANNUAL", "$29.99"], ["MONTHLY", "$5.99"]]);
  assert.equal(await store.restore(), false, "nothing bought yet");
  assert.equal(await store.buy(packages[0], () => false), BUY.cancelled);
  assert.deepEqual(posted.map(([, a]) => a), ["restore"], "a cancelled sheet posts nothing");
  assert.equal(await store.buy(packages[0], () => true), BUY.done);
  assert.equal(await store.restore(), true);
});

test("the development route keeps a sandbox purchase for both phones, restores it, and doesn't exist in production", async () => {
  const { db } = await testDb({ tz: "UTC" });
  void db;
  const { default: app } = await import("../server/app.js");
  const { bearer } = await import("./test-support/session.mjs");
  const { env } = await import("../server/env.js");
  const call = async (who, body) => {
    const res = await app.request("/api/plus/dev", { method: "POST", headers: { authorization: await bearer(who), "content-type": "application/json", "x-ilov3u": "1" }, body: JSON.stringify(body) });
    return { status: res.status, body: await res.json() };
  };
  const was = env.mode;
  try {
    assert.equal(env.devTools, true, "the tests run as development tools allow");
    assert.equal((await call("a", { action: "restore" })).body.restored, false, "nothing to restore yet");
    const bought = await call("a", { action: "buy", period: "year" });
    assert.equal(bought.status, 200);
    assert.equal(bought.body.on, true);
    assert.equal(bought.body.by, "me");
    const partner = await app.request("/api/plus", { headers: { authorization: await bearer("b"), "x-ilov3u": "1" } });
    const theirs = await partner.json();
    assert.equal(theirs.on, true, "the partner unlocks");
    assert.equal(theirs.by, "partner");
    assert.equal(theirs.paired, true);
    assert.equal((await call("a", { action: "end" })).body.on, false, "ended");
    const back = await call("a", { action: "restore" });
    assert.equal(back.body.restored, true);
    assert.equal(back.body.on, true);
    env.mode = "production";
    assert.equal(env.devTools, false);
    assert.equal((await call("a", { action: "buy" })).status, 404, "production has no such route");
  } finally {
    env.mode = was;
  }
  void SEEDED_USERS;
});

test("the paywall's words: the store's prices, a trial only when the store gave one, nothing typed", async () => {
  const { planCards, smallPrint } = await import("../shared/plus.js");
  const { PAYWALL, WELCOME } = await import("../src/world/plus/words.js");
  const store = standIn({ post: async () => ({}) });
  const { packages } = await store.offering();
  const [year] = planCards(packages, await store.eligibility(), "en-US");
  assert.equal(PAYWALL.join(year), "start 7 days free");
  assert.match(smallPrint(year), /7 days free, then \$29\.99 a year/);
  const [again] = planCards(packages, {}, "en-US");
  assert.equal(PAYWALL.join({ ...again, trialDays: 0 }), "join for $29.99 a year");
  assert.equal(WELCOME.theirs("Ari"), "Ari got you both plus");
  // The month's worth of a year is written the way the store wrote the price.
  const euro = planCards([{ packageType: "ANNUAL", product: { identifier: "y", price: 29.99, priceString: "29,99 €", currencyCode: "EUR" } }], {}, "en-US")[0];
  assert.equal(euro.perMonth, "2,50 € a month");
  for (const file of ["words.js", "Paywall.jsx", "First.jsx", "plans.js", "Table.jsx", "table.js", "Welcome.jsx", "PlusNote.jsx", "rows.jsx", "gate.jsx"]) assert.doesNotMatch(read(`src/world/plus/${file}`).replace(/\/\/.*$/gm, ""), /[$€£]\d/, `no price is typed in ${file}`);
});
