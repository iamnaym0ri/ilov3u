// The two skies on the Us tab (round 2): the real sun and moon, worked out on the phone.
import test from "node:test";
import assert from "node:assert/strict";
import { moonPhase, placeOf, seasonOf, skyOf, sunAt } from "../src/world/me/us/sky.js";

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

test("the core's degree comes first; a zone that isn't listed takes a neighbour with the same hours", () => {
  const now = Date.parse("2026-12-25T12:00:00Z");
  assert.deepEqual(placeOf("Europe/London", { lat: 57, lon: -4 }, now), { lat: 57, lon: -4 });
  assert.deepEqual(placeOf("Asia/Kuching", null, now), placeOf("Asia/Kuala_Lumpur", null, now));
  assert.deepEqual(placeOf("UTC", null, now), { lat: 38, lon: 0 });
  assert.deepEqual(placeOf("nonsense", null, now), { lat: 38, lon: 0 });
});
