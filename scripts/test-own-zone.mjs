// Request 498: nobody's time zone is guessed. Without one there are no quiet hours (notifications
// make their sound), and the phone saves its own zone by itself; one picked by hand stays.
import assert from "node:assert/strict";
import { test } from "node:test";
import { inQuietHours, sendAtFor } from "../shared/quietHours.js";
import { zoneStep } from "../shared/timeZone.js";

const usual = { quietStart: "22:00", quietEnd: "08:00" };

test("No known zone, no quiet hours: 23:00 UTC is loud, whatever the hours say", () => {
  const night = new Date("2026-12-25T23:00:00Z"); // 5 pm in Texas
  assert.equal(inQuietHours({ tz: null, ...usual }, night), false);
  assert.equal(inQuietHours({ ...usual }, night), false);
  assert.equal(inQuietHours({ tz: "UTC", ...usual }, night), true, "someone who lives by UTC has them");
});

test("Texas: quiet at 22:30, loud at 17:00, by their own clock", () => {
  const texas = { tz: "America/Chicago", ...usual };
  assert.equal(inQuietHours(texas, new Date("2026-12-26T04:30:00Z")), true, "22:30");
  assert.equal(inQuietHours(texas, new Date("2026-12-25T23:00:00Z")), false, "17:00");
  const at = new Date("2026-12-26T04:30:00Z");
  assert.equal(sendAtFor(at, { tz: "America/Chicago", quiet: { start: "22:00", end: "08:00" } }).toISOString(), "2026-12-26T14:00:00.000Z");
});

test("The phone saves its zone when there's none, and again when it has moved since", () => {
  assert.deepEqual(zoneStep({ saved: null, last: null, phone: "America/Chicago" }), { save: "America/Chicago", keep: "America/Chicago" });
  assert.deepEqual(zoneStep({ saved: "America/Chicago", last: "America/Chicago", phone: "America/Chicago" }), { save: null, keep: "America/Chicago" });
  assert.deepEqual(zoneStep({ saved: "America/Chicago", last: "America/Chicago", phone: "Europe/Lisbon" }), { save: "Europe/Lisbon", keep: "Europe/Lisbon" });
  assert.deepEqual(zoneStep({ saved: "America/Chicago", last: null, phone: "America/Chicago" }), { save: null, keep: "America/Chicago" }, "after a reinstall it follows again");
  assert.equal(zoneStep({ saved: null, last: null, phone: null }).save, null, "a phone that can't say saves no guess");
});

test("A zone picked by hand stays: on this phone, and on the other one", () => {
  assert.equal(zoneStep({ saved: "Asia/Tokyo", last: "picked", phone: "America/Chicago" }).save, null);
  assert.deepEqual(zoneStep({ saved: "America/Chicago", last: "picked", phone: "America/Chicago" }), { save: null, keep: "picked" });
  assert.equal(zoneStep({ saved: "Asia/Tokyo", last: "America/Chicago", phone: "America/Chicago" }).save, null);
  assert.equal(zoneStep({ saved: "Asia/Tokyo", last: null, phone: "America/Chicago" }).save, null);
});
