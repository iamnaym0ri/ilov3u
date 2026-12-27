// The two skies on the Us tab (round 2): the real sun and moon, worked out on the phone.
import test from "node:test";
import assert from "node:assert/strict";
import { groundOf, moonAt, moonPhase, placeOf, seasonOf, skyOf, sunAt } from "../src/world/me/us/sky.js";

const clock = (ms, zone) => new Intl.DateTimeFormat("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(ms);
const minutes = (text) => Number(text.slice(0, 2)) * 60 + Number(text.slice(3));

test("sunrise and sunset are the almanac's, to a few minutes, north and south", () => {
  for (const [zone, noon, rise, set] of [
    ["America/Chicago", "2026-12-25T18:00:00Z", "07:16", "16:24"],
    ["Europe/London", "2026-12-25T12:00:00Z", "08:06", "15:56"],
    ["Asia/Tokyo", "2026-06-21T03:00:00Z", "04:25", "19:00"],
    ["Australia/Sydney", "2026-12-21T02:00:00Z", "05:41", "20:05"],
  ]) {
    const now = Date.parse(noon);
    const sun = sunAt(placeOf(zone, null, now), now);
    assert.ok(sun.up, `${zone}: the sun is up at noon`);
    for (const [got, want] of [[sun.rise, rise], [sun.set, set]]) assert.ok(Math.abs(minutes(clock(got, zone)) - minutes(want)) <= 8, `${zone}: ${clock(got, zone)}, not ${want}`);
  }
  assert.equal(sunAt({ lat: 70, lon: 20 }, Date.parse("2026-12-21T11:00:00Z")).rise, null, "polar night: no sunrise, no crash");
  assert.ok(skyOf({ lat: 70, lon: 20 }, Date.parse("2026-12-21T11:00:00Z")).top);
});

test("the moon was full on 24 December 2026, and the seasons turn over in the south", () => {
  assert.ok(Math.abs(moonPhase(Date.parse("2026-12-24T01:28:00Z")) - 0.5) < 0.03);
  const now = Date.parse("2026-12-25T12:00:00Z");
  assert.deepEqual([seasonOf({ lat: 52 }, now), seasonOf({ lat: -34 }, now), seasonOf({ lat: 1 }, now)], ["winter", "summer", "summer"]);
});

test("the moon stands where it really stands, and goes from its rise to its setting", () => {
  // The full moon of 24 December 2026 rises about as the sun sets, and is high around midnight.
  const chicago = placeOf("America/Chicago", null, 0);
  const evening = moonAt(chicago, Date.parse("2026-12-24T22:45:00Z"));
  const night = moonAt(chicago, Date.parse("2026-12-25T06:30:00Z"));
  assert.ok(evening.height < 12 && evening.way < 0.15, `just up: ${JSON.stringify(evening)}`);
  assert.ok(night.up && night.height > 55 && Math.abs(night.way - 0.5) < 0.15, `high: ${JSON.stringify(night)}`);
  assert.equal(moonAt(chicago, Date.parse("2026-12-24T18:00:00Z")).up, false);
});

test("morning and evening have their own light, and neither jumps at noon or at midnight", () => {
  const london = { lat: 52, lon: 0 };
  const at = (time) => skyOf(london, Date.parse(`2026-03-26T${time}:00Z`));
  assert.notEqual(at("07:00").foot, at("17:20").foot);
  const channels = (css) => css.match(/[0-9]+/g).map(Number);
  for (let m = 0; m < 24 * 60; m += 10) {
    const [a, b] = [0, 10].map((more) => skyOf(london, Date.parse("2026-03-26T00:00:00Z") + (m + more) * 60_000));
    for (const part of ["top", "middle", "foot"]) channels(a[part]).forEach((v, i) => assert.ok(Math.abs(v - channels(b[part])[i]) < 40, `${part} jumps at ${m} minutes`));
  }
});

test("the weather says what lies on the ground: a mild winter day has no snow, freezing has, a snowfall always", () => {
  const now = Date.parse("2026-12-26T12:00:00Z");
  const london = { lat: 52, lon: 0 };
  assert.deepEqual([null, { sky: "clear", temp: 9 }, { sky: "clear", temp: -4 }, { sky: "snow", temp: 2 }].map((w) => groundOf(london, now, w)), ["winter", "bare", "winter", "winter"]);
  assert.equal(groundOf({ lat: 34, lon: -118 }, now), "bare");
});

test("the core's degree comes first; a zone that isn't listed takes a neighbour with the same hours", () => {
  const now = Date.parse("2026-12-25T12:00:00Z");
  assert.deepEqual(placeOf("Europe/London", { lat: 57, lon: -4 }, now), { lat: 57, lon: -4 });
  assert.deepEqual(placeOf("Asia/Kuching", null, now), placeOf("Asia/Kuala_Lumpur", null, now));
  assert.deepEqual(placeOf("UTC", null, now), { lat: 38, lon: 0 });
  assert.deepEqual(placeOf("nonsense", null, now), { lat: 38, lon: 0 });
});
