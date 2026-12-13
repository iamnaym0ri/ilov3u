// lists/100 A1 (the legal audit's gap 8): a small item's size says nothing about what's in it.
//
// The core seals every item through `item_plaintext` (core/crates/ilov3u-core/src/lib.rs), which
// brings any plaintext under PLAIN_FLOOR (512 bytes) up to the floor; Padmé then stores every one
// of them at 544 bytes, and so does every plaintext under 544. The core's own tests (floor_tests)
// prove the filler; this one builds the bodies with the app's real builders and checks that each
// one is small enough for the floor to cover it, so no feeling, battery level, signal, comfort or
// zone gets a size of its own.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { todayBody } from "../shared/checkin.js";
import { MOODS } from "../shared/moods.js";
import { US_FEELINGS, BATTERY_MAX, COMFORT, comfortSignal } from "../shared/feelings.js";
import { SIGNALS } from "../shared/taps.js";
import { noteFor } from "../src/lib/feelingNotes.js";

const core = readFileSync(new URL("../core/crates/ilov3u-core/src/lib.rs", import.meta.url), "utf8");
const ONE_SIZE = 544; // Padmé's size for every plaintext from 512 to 543 bytes
const AT = 1_765_000_000_000;
// The plaintext the core seals, as serde_json writes it (key order doesn't change the length).
const plain = (kind, body) => Buffer.byteLength(JSON.stringify({ kind, body, media: null, at: AT }));
const ZONES = ["UTC", "Asia/Tokyo", "Europe/Paris", "Asia/Dubai", "Africa/Nairobi", "Europe/Amsterdam", "America/Denver", "Pacific/Auckland", "America/Sao_Paulo", "Australia/Melbourne", "America/Argentina/Buenos_Aires", "America/Argentina/ComodRivadavia"];
const ID = "0b9c4f8e-1d8a-4c5e-9f1a-2b3c4d5e6f70";

test("the core seals every item through the floor", () => {
  assert.match(core, /pub const PLAIN_FLOOR: usize = 512;/);
  assert.match(core, /fn seal_new_version\([\s\S]*?let plain = item_plaintext\(kind, body, media, at\)\?;\s*Ok\(\(key, seal_item\(&key, &ctx, &plain\)\?\)\)/);
  const engine = core.slice(0, core.indexOf("#[cfg(test)]"));
  assert.equal((engine.match(/seal_item\(/g) ?? []).length, 1, "one place seals an item");
  assert.match(core, /value\["pad"\] = Value::String\("0"\.repeat\(PLAIN_FLOOR\.saturating_sub\(plain\.len\(\) \+ 9\)\)\)/);
  // What reads it takes only the named fields, as build 4 does (the core hasn't changed since).
  assert.match(core, /record\.kind = str_field\(&value, "kind"\);\s*record\.body = value\.get\("body"\)\.map\(Value::to_string\);\s*record\.media = value\.get\("media"\)/);
  assert.doesNotMatch(core.slice(core.indexOf("fn open_record"), core.indexOf("fn backup(")), /"pad"/);
});

test("every check-in (16 feelings, every battery level, every colour, a dozen zones) fits under the one size", () => {
  const sizes = new Set();
  let largest = 0;
  for (const zone of ZONES)
    for (const { key: mood } of MOODS)
      for (const feeling of [...US_FEELINGS.map((f) => f.key), null])
        for (const battery of [...Array(BATTERY_MAX + 1).keys(), null]) {
          const body = todayBody({ feeling, battery }, { day: "2026-12-13", zone, now: AT });
          // The core's test builds this same shape (floor_tests::every_feeling_battery_and_zone_is_one_size).
          assert.deepEqual(Object.keys(body), ["day", "zone", "mood", "energy", "feeling", "battery", "setAt"]);
          const size = plain("mood", { ...body, mood });
          largest = Math.max(largest, size);
          sizes.add(size < ONE_SIZE);
        }
  assert.equal(US_FEELINGS.length, 16);
  assert.deepEqual([...sizes], [true], `the largest is ${largest} bytes`);
});

test("every feeling note, signal, comfort and answer fits under the one size", () => {
  const bodies = [];
  for (const { key } of US_FEELINGS) bodies.push(["feeling_note", noteFor(null, { feeling: key, battery: BATTERY_MAX }, { setAt: AT / 1000 })]);
  for (let b = 0; b <= BATTERY_MAX; b++) bodies.push(["feeling_note", noteFor({ battery: null }, { feeling: null, battery: b }, { setAt: AT / 1000 })]);
  for (const [key, comfort] of Object.entries(COMFORT)) bodies.push(["signal", comfortSignal({ key, ...comfort })]);
  for (const s of SIGNALS) {
    bodies.push(["signal", { signal: s.key }]);
    for (const t of SIGNALS) bodies.push(["signal", { signal: s.key, answers: t.key, answering: ID, clientId: ID }]);
  }
  bodies.push(["distance", { on: true, setAt: AT }], ["location", { lat: -54.8019, lon: -179.9999, at: AT }]);
  const over = bodies.filter(([kind, body]) => body && plain(kind, body) >= ONE_SIZE);
  assert.ok(bodies.length > 80);
  assert.deepEqual(over, []);
});
