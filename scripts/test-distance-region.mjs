// Distance in South Korea's App Store storefront (phase 6c; src/lib/region.js, shared/distance.js,
// ios/App/App/RegionPlugin.swift, Ilov3uKit's DistanceRegion, which DistanceRegionTests covers).
// There distance has no switch and never asks for location, this person's `distance` item says it's
// off for their region (so the partner's phone says "distance isn't available in your partner's
// region") and their locations are deleted; once the storefront is elsewhere, it's a plain "off".
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const { DISTANCE, PARTNER_REGION_TEXT, OWN_REGION_TEXT, REGION_OFF, distanceBody, newestDistance, offForRegion } = await import("../shared/distance.js");
const { applyDistanceRegion, regionState } = await import("../src/lib/region.js");
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const item = (id, mine, body, state = "open") => ({ id, kind: DISTANCE, mine, state, body });

/** A core that records what it was asked, holding the `distance` items. */
function fakeCore(items = []) {
  const asked = [];
  return {
    asked,
    items,
    send: async (kind, body) => (asked.push(["send", kind, body]), items.push(item(`n${items.length}`, true, body)), `n${items.length}`),
    edit: async (id, body) => (asked.push(["edit", id, body]), Object.assign(items.find((i) => i.id === id), { body })),
    forgetLocations: async () => asked.push(["forgetLocations"]),
  };
}

test("The words, and the item that says off for the region", () => {
  assert.equal(PARTNER_REGION_TEXT, "distance isn’t available in your partner’s region");
  assert.equal(OWN_REGION_TEXT, "distance isn’t available in your region");
  assert.deepEqual(distanceBody(true, { now: 5_000, unavailable: REGION_OFF }), { on: false, setAt: 5, unavailable: "region" }, "never on in the region");
  assert.deepEqual(distanceBody(true, { now: 5_000 }), { on: true, setAt: 5 });
  const items = [item("a", false, { on: true, setAt: 10 }), item("b", false, { on: false, setAt: 20, unavailable: "region" }), item("c", true, { on: true, setAt: 30 }), item("d", false, { on: true, setAt: 40 }, "deleted")];
  assert.equal(newestDistance(items, "theirs").id, "b");
  assert.equal(newestDistance(items, "mine").id, "c");
  assert.equal(offForRegion(items, "theirs"), true);
  assert.equal(offForRegion(items, "mine"), false);
  assert.equal(offForRegion([item("e", false, { on: false, setAt: 50 }), ...items], "theirs"), false, "their newest choice counts");
});

test("In the region: the item says off for it (once), and the locations go each time", async () => {
  const core = fakeCore([item("m1", true, { on: true, setAt: 10 })]);
  assert.equal(await applyDistanceRegion(false, { core, items: core.items, now: 20_000 }), "off");
  assert.deepEqual(core.asked, [["edit", "m1", { on: false, setAt: 20, unavailable: "region" }], ["forgetLocations"]]);
  assert.equal(await applyDistanceRegion(false, { core, items: core.items, now: 30_000 }), "off");
  assert.deepEqual(core.asked.slice(2), [["forgetLocations"]], "no second item; the locations are deleted again");
  // A first item when there was none.
  const fresh = fakeCore();
  await applyDistanceRegion(false, { core: fresh, items: fresh.items, now: 40_000 });
  assert.deepEqual(fresh.asked, [["send", "distance", { on: false, setAt: 40, unavailable: "region" }], ["forgetLocations"]]);
});

test("Elsewhere again: a plain off, and turning it on is theirs; otherwise nothing changes", async () => {
  const core = fakeCore([item("m1", true, { on: false, setAt: 20, unavailable: "region" })]);
  assert.equal(await applyDistanceRegion(true, { core, items: core.items, now: 50_000 }), "cleared");
  assert.deepEqual(core.asked, [["edit", "m1", { on: false, setAt: 50 }]]);
  assert.equal(await applyDistanceRegion(true, { core, items: core.items, now: 60_000 }), "nothing");
  assert.equal(core.asked.length, 1);
  // Off the app (no storefront): allowed.
  assert.deepEqual(await regionState(), { storefront: null, distanceAllowed: true });
});

test("The app reads the storefront at launch and on change; no switch and no location request in the region", () => {
  const plugin = read("ios/App/App/RegionPlugin.swift");
  assert.match(plugin, /jsName = "AppRegion"/);
  assert.match(plugin, /await Storefront\.current\?\.countryCode/);
  assert.match(plugin, /for await storefront in Storefront\.updates/);
  assert.match(plugin, /notifyListeners\("regionChange"/);
  assert.match(read("ios/App/App/MainViewController.swift"), /registerPluginInstance\(RegionPlugin\(\)\)/);
  assert.match(read("ios/Core/Sources/Ilov3uKit/DistanceRegion.swift"), /distanceOff: Set<String> = \["KOR"\]/);
  // LocationPlugin refuses before it touches CLLocationManager, in both ways of asking.
  const location = read("ios/App/App/LocationPlugin.swift");
  for (const method of ["request", "current"]) {
    const body = location.slice(location.indexOf(`@objc func ${method}(`));
    assert.ok(body.indexOf("RegionGate.shared.distanceAllowed") < body.indexOf("onMain"), `${method} checks the region first`);
  }
  const days = read("src/lib/days.js");
  assert.match(days, /export async function shareLocationNow\(\{ ask = false \} = \{\}\) \{\n  if \(!\(await regionState\(\)\)\.distanceAllowed\) return/);
  assert.match(days, /if \(on && !\(await regionState\(\)\)\.distanceAllowed\)/);
  const card = read("src/world/me/MeetCard.jsx");
  const own = card.slice(card.indexOf("if (state.allowed === false)"), card.indexOf("if (state.theirsRegionOff)"));
  assert.match(own, /OWN_REGION_TEXT/);
  assert.doesNotMatch(own, /<button/, "no switch in the region");
  assert.match(card.slice(card.indexOf("if (state.theirsRegionOff)")), /\{PARTNER_REGION_TEXT\}/);
  assert.match(read("src/shared/NativeApp.jsx"), /useDistanceRegion\(paired\);/);
});
