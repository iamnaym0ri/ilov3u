import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { CLOSE_KM, DISTANCE, KM_PER_MILE, MILE_REGIONS, distanceBody, roundDistance, usesMiles } from "../shared/distance.js";
import { greatCircleKm } from "../shared/meetCountdown.js";

// Distance in words (phase 5c, decision M6): the page's side of the one rounding table
// (shared/fixtures/distance-rounding.json) that Ilov3uKit DistanceText passes too (XCTest
// DistanceTextTests). "close by" under 5 km; to 10 under 100 and to 50 from 100, in the unit the
// phone's region reads; never a map, never a place.
const table = JSON.parse(readFileSync(new URL("../shared/fixtures/distance-rounding.json", import.meta.url), "utf8"));

test("Every case in the rounding table, in km and in miles", () => {
  assert.ok(table.cases.length >= 20);
  assert.ok(table.cases.filter((c) => c.miles).length > 3, "miles cases too");
  for (const { km, miles, text } of table.cases) assert.equal(roundDistance(km, { miles })?.text, text, `${km} km, miles: ${miles}`);
});

test("The rules hold between the table's rows", () => {
  for (let km = 0; km < 3000; km += 0.7) {
    for (const miles of [false, true]) {
      const r = roundDistance(km, { miles });
      if (km < CLOSE_KM) {
        assert.deepEqual(r, { close: true, value: null, unit: null, text: "close by" });
        continue;
      }
      const amount = miles ? km / KM_PER_MILE : km;
      const step = amount < 100 ? 10 : 50;
      assert.equal(r.value % step, 0, `${km}: a multiple of ${step}`);
      assert.ok(r.value >= 10, "never about 0");
      assert.ok(Math.abs(r.value - amount) <= step / 2 + 1e-9 || r.value === 10, `${km}: within half a step`);
      assert.equal(r.unit, miles ? "mi" : "km");
    }
  }
  for (const bad of [null, undefined, -1, Number.NaN, Infinity, "12"]) assert.equal(roundDistance(bad), null);
});

test("Miles where the phone's region reads them", () => {
  assert.ok(table.regions.length >= 5);
  for (const { locale, miles } of table.regions) assert.equal(usesMiles(locale), miles, locale);
  assert.ok(MILE_REGIONS.includes("US") && MILE_REGIONS.includes("GB"));
  assert.equal(usesMiles("not a locale"), false);
});

test("The distance switch is an item of its own, on or off", () => {
  assert.equal(DISTANCE, "distance");
  assert.deepEqual(distanceBody(true, { now: 5_000 }), { on: true, setAt: 5 });
  assert.deepEqual(distanceBody(0, { now: 5_000 }), { on: false, setAt: 5 });
});

test("The great circle the core uses agrees with the page's", () => {
  const km = greatCircleKm({ lat: 51.51, lon: -0.13 }, { lat: 48.86, lon: 2.35 });
  assert.ok(Math.abs(km - 343.5) < 2, String(km));
  assert.equal(roundDistance(km).text, "about 350 km");
  assert.equal(roundDistance(km, { miles: true }).text, "about 200 mi");
});

test("The page shows only the rounded words: no map, no coordinates", () => {
  const card = readFileSync(new URL("../src/world/me/MeetCard.jsx", import.meta.url), "utf8");
  assert.match(card, /roundDistance\(/);
  assert.doesNotMatch(card, /leaflet|mapkit|maps\.apple|google\.com\/maps|openstreetmap|<Map\b|\.lat\b|\.lon\b/i);
  const plist = readFileSync(new URL("../ios/App/App/Info.plist", import.meta.url), "utf8");
  assert.match(plist, /<key>NSLocationDefaultAccuracyReduced<\/key>\s*<true\/>/, "approximate by default");
  assert.match(plist, /<key>NSLocationWhenInUseUsageDescription<\/key>\s*<string>[^<]*only while the app is open[^<]*<\/string>/, "plain words");
  assert.doesNotMatch(plist, /NSLocationAlways|<string>location<\/string>/, "never always, never a background mode");
  // Phase 5d (a phase 5 QC nit): no unit in the example (US and UK phones read miles), and the photo
  // library is asked for wherever photos are picked: the chat, the shrine and a chat wallpaper.
  const usage = (key) => new RegExp(`<key>${key}</key>\\s*<string>([^<]*)</string>`).exec(plist)?.[1] ?? "";
  assert.doesNotMatch(usage("NSLocationWhenInUseUsageDescription"), /\d+\s*(km|mi)\b|\bkm\b|\bmi\b|miles|kilomet/i, "no distance or unit in the words");
  assert.match(usage("NSPhotoLibraryUsageDescription"), /chat/);
  assert.match(usage("NSPhotoLibraryUsageDescription"), /shrine/);
  assert.match(usage("NSPhotoLibraryUsageDescription"), /wallpaper/);
  const plugin = readFileSync(new URL("../ios/App/App/LocationPlugin.swift", import.meta.url), "utf8");
  assert.match(plugin, /requestWhenInUseAuthorization\(\)/);
  assert.match(plugin, /kCLLocationAccuracyReduced/);
  assert.doesNotMatch(plugin, /requestAlwaysAuthorization|startUpdatingLocation|allowsBackgroundLocationUpdates|startMonitoringSignificantLocationChanges/);
});

test("Both on: this phone shares at once; after that only a place over 30 minutes old goes again (request 519)", async () => {
  const days = readFileSync(new URL("../src/lib/days.js", import.meta.url), "utf8");
  const { PLACE_OLD_MS } = Object.fromEntries([...days.matchAll(/export const (PLACE_OLD_MS) = 30 \* 60_000;/g)].map((m) => [m[1], 30 * 60_000]));
  const placeIsOld = new Function("PLACE_OLD_MS", `return ${days.match(/export const placeIsOld = (.*);/)[1]}`)(PLACE_OLD_MS);
  const now = 1_800_000_000_000;
  const ago = (minutes) => now / 1000 - minutes * 60;
  assert.deepEqual([null, ago(31), ago(29), ago(0)].map((at) => placeIsOld(at, now)), [true, true, false, false]);
  const hook = days.slice(days.indexOf("export function useShareLocationOnOpen"), days.indexOf("// ---------- stats"));
  assert.match(hook, /now === true \? shareLocationNow\(\) : freshenPlaces\(\)/);
  assert.match(hook, /const justBoth = both && was\.current === false;/);
  assert.match(hook, /if \(document\.hidden\) return;/);
  const toggle = days.slice(days.indexOf("export function useDistanceSwitch"), days.indexOf("export function useDistanceRegion"));
  assert.doesNotMatch(toggle, /await shareLocationNow/, "the switch never waits for the place");
});
