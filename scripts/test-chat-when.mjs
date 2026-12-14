// The chat's day labels and message times (src/world/chat/when.js): Today,
// Yesterday, the weekday for the rest of the week, then "Nov 26 Saturday" (and the year when it
// isn't this one). Each phone's own clock (phase 5b: the phone's time zone, 5a Unresolved 12).
import assert from "node:assert/strict";
import { test } from "node:test";
import { dayKey, dayLabel, timeOf } from "../src/world/chat/when.js";
import { resetPhoneUnits, setPhoneUnits } from "../shared/phoneUnits.js";

// These read the phone's zone; the first tests pin it to UTC (node takes TZ changes at once).
const zone = process.env.TZ;
process.env.TZ = "UTC";

// Monday 30 November 2026, 10:00 in the chat's zone (UTC).
const now = Date.parse("2026-11-30T10:00:00Z");
const at = (local) => new Date(`${local}Z`).toISOString();

test("Days read Today, Yesterday, a weekday, then the date", () => {
  assert.equal(dayLabel(at("2026-11-30T00:05:00"), now), "Today");
  assert.equal(dayLabel(at("2026-11-29T23:59:00"), now), "Yesterday");
  assert.equal(dayLabel(at("2026-11-28T12:00:00"), now), "Saturday");
  assert.equal(dayLabel(at("2026-11-24T08:00:00"), now), "Tuesday", "six days ago: still its weekday");
  assert.equal(dayLabel(at("2026-11-23T08:00:00"), now), "Nov 23 Monday", "a week ago: the date");
  assert.equal(dayLabel(at("2026-11-26T08:00:00"), now - 7 * 86_400_000), "Today");
  assert.equal(dayLabel(at("2026-10-03T08:00:00"), now), "Oct 3 Saturday");
  assert.equal(dayLabel(at("2025-11-26T08:00:00"), now), "Nov 26 Wednesday, 2025");
});

test("The day in a UTC phone's zone", () => {
  // 23:30 UTC on the 29th is still the 29th there.
  assert.equal(dayKey("2026-11-29T23:30:00Z"), "2026-11-29");
  assert.equal(dayLabel("2026-11-29T23:30:00Z", now), "Yesterday");
  assert.equal(dayLabel("2026-11-30T00:30:00Z", now), "Today");
});

test("Times read like the rest of the chat: 3:42 pm, or 15:42 on a 24-hour phone (lists/125)", () => {
  setPhoneUnits({ miles: true, hour24: false });
  assert.match(timeOf(at("2026-11-30T15:42:00")), /^3:42\s?pm$/u);
  assert.match(timeOf(at("2026-11-30T09:05:00")), /^9:05\s?am$/u);
  setPhoneUnits({ miles: false, hour24: true });
  assert.equal(timeOf(at("2026-11-30T15:42:00")), "15:42");
  assert.equal(timeOf(at("2026-11-30T09:05:00")), "09:05");
  resetPhoneUnits();
});

test("Each phone reads the chat in its own time zone", () => {
  setPhoneUnits({ miles: true, hour24: false });
  try {
    process.env.TZ = "Asia/Tokyo";
    // 23:30 UTC on the 29th is 08:30 on the 30th in Tokyo.
    assert.equal(dayKey("2026-11-29T23:30:00Z"), "2026-11-30");
    assert.equal(dayLabel("2026-11-29T23:30:00Z", now), "Today");
    assert.match(timeOf("2026-11-29T23:30:00Z"), /^8:30\s?am$/u);
    process.env.TZ = "America/Los_Angeles";
    assert.equal(dayKey("2026-11-30T05:00:00Z"), "2026-11-29");
    assert.match(timeOf("2026-11-30T05:00:00Z"), /^9:00\s?pm$/u);
  } finally {
    process.env.TZ = zone ?? "UTC";
    if (zone === undefined) delete process.env.TZ;
    resetPhoneUnits();
  }
});
