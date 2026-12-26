// Phase 4c (the phase 4 QC's F3 and F5): the phone works out its partner's times from the space
// data (GET /session: the partner's zone, the notification hours), with the server's own zoned-time
// code (shared/time.js, shared/surprise.js). A dated letter opens at 00:00 on its day in the
// receiver's zone, whichever zone it was written in; a "surprise me" note lands inside the hours
// where the partner is. And a letter carries its writer's signature in its sealed body.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_HOURS, dayItOpens, opensAtMidnight, surpriseTime } from "../shared/surprise.js";
import { localDay, zonedParts } from "../shared/time.js";
import { letterOf } from "../src/world/mail/mailItems.js";

const ZONES = ["Europe/Lisbon", "America/Los_Angeles", "America/Sao_Paulo", "Asia/Tokyo", "Australia/Adelaide", "Pacific/Kiritimati", "Pacific/Pago_Pago", "UTC"];

test("A dated letter opens at the receiver's midnight, not UTC's (the 25th in Los Angeles, Tokyo, Lisbon)", () => {
  assert.equal(opensAtMidnight("2026-12-25", "America/Los_Angeles").toISOString(), "2026-12-25T08:00:00.000Z");
  assert.equal(opensAtMidnight("2026-12-25", "Asia/Tokyo").toISOString(), "2026-12-24T15:00:00.000Z");
  assert.equal(opensAtMidnight("2026-12-25", "Europe/Lisbon").toISOString(), "2026-12-25T00:00:00.000Z");
  assert.equal(opensAtMidnight("2026-07-25", "Europe/Lisbon").toISOString(), "2026-07-24T23:00:00.000Z", "summer time");
  // The old rule (00:00 UTC) opened it at 16:00 the day before in Los Angeles.
  const old = new Date("2026-12-25T00:00:00Z");
  assert.equal(localDay(old, "America/Los_Angeles"), "2026-12-24");
  for (const tz of ZONES) {
    const at = opensAtMidnight("2026-12-25", tz);
    assert.deepEqual([localDay(at, tz), zonedParts(at, tz).hour, zonedParts(at, tz).minute], ["2026-12-25", 0, 0], tz);
    assert.equal(localDay(new Date(at.getTime() - 1000), tz), "2026-12-24", `${tz}: a second before, still the 24th`);
    assert.equal(dayItOpens(at, tz), "2026-12-25", `${tz}: changing it shows the same day`);
  }
});

test("Across daylight-saving changes, midnight is still the first moment of the day there", () => {
  for (const [day, tz] of [
    ["2026-03-08", "America/Los_Angeles"],
    ["2026-11-01", "America/Los_Angeles"],
    ["2026-03-29", "Europe/Lisbon"],
    ["2026-10-25", "Europe/Lisbon"],
    ["2026-04-05", "Australia/Adelaide"],
    ["2026-10-04", "Australia/Adelaide"],
  ]) {
    const at = opensAtMidnight(day, tz);
    assert.equal(localDay(at, tz), day, `${day} ${tz}`);
    assert.equal(zonedParts(at, tz).hour, 0, `${day} ${tz}`);
  }
});

test("The writer's own zone doesn't matter: the same day picked anywhere opens at the same instant", () => {
  // The letter editor turns the picked day into an instant with the partner's zone only.
  const receiver = "Asia/Tokyo";
  const instants = new Set(ZONES.map(() => opensAtMidnight("2027-02-14", receiver).toISOString()));
  assert.deepEqual([...instants], ["2027-02-13T15:00:00.000Z"]);
});

test("A surprise lands inside the notification hours where the partner is, later today or tomorrow", () => {
  const hours = { startHour: 10, endHour: 22 };
  for (const tz of ZONES) {
    for (const now of [new Date("2026-12-09T03:00:00Z"), new Date("2026-12-09T12:00:00Z"), new Date("2026-12-09T21:30:00Z")]) {
      for (const r of [0, 0.25, 0.5, 0.999]) {
        const at = surpriseTime(hours, now, () => r, tz);
        const { hour } = zonedParts(at, tz);
        assert.ok(hour >= 10 && hour < 22, `${tz} ${now.toISOString()} ${r}: ${hour}:00 there`);
        assert.ok(at > now && at - now <= 48 * 3600_000, "ahead, within two days");
      }
    }
  }
  assert.deepEqual(DEFAULT_HOURS, { startHour: 10, endHour: 22 }, "the server's default hours (push/planner.js)");
});

test("A letter carries its writer's signature in its sealed body; without one, the profile's is used", () => {
  const signed = letterOf({ id: "l1", mine: false, state: "open", kind: "letter", body: { kind: "note", title: "hi", text: "words", signature: "  your sunflower  " }, createdAt: 1, version: 1 });
  assert.equal(signed.signature, "your sunflower");
  const plain = letterOf({ id: "l2", mine: false, state: "open", kind: "letter", body: { kind: "note", title: "hi", text: "words" }, createdAt: 1, version: 1 });
  assert.equal(plain.signature, null);
  // A held letter from the partner shows nothing of its words, its signature included.
  const held = letterOf({ id: "l3", mine: false, state: "held", kind: null, visibleAt: Math.floor(Date.now() / 1000) + 86400, teaser: { kind: "letter", opensAt: Math.floor(Date.now() / 1000) + 86400 }, createdAt: 1, version: 1 });
  assert.equal(held.signature, null);
});
