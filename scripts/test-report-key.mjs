// QC6 F5: reports are sealed only to the moderation key the app pins in shared/brand.js; the
// server's GET /reports/key must name the same key, or reporting stays off. With no pin yet, a
// development server's key is taken, never a production one's.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { BRAND } from "../shared/brand.js";
import { reportKey } from "../src/lib/reportKey.js";

const key = () => randomBytes(32).toString("base64url");

test("A pinned key: the server's answer must match it, and the report is sealed to the pin", () => {
  const pinned = key();
  assert.deepEqual(reportKey({ available: true, publicKey: pinned }, { pinned, production: true }), { available: true, publicKey: pinned, mismatch: false });
  assert.deepEqual(reportKey({ available: true, publicKey: pinned }, { pinned, production: false }), { available: true, publicKey: pinned, mismatch: false });
  // A server handing out a key of its own: nothing is sealed, in production or not.
  for (const production of [true, false]) {
    const other = reportKey({ available: true, publicKey: key() }, { pinned, production });
    assert.deepEqual(other, { available: false, publicKey: null, mismatch: true });
  }
  // Reporting switched off on the server: off here too.
  assert.equal(reportKey({ available: false, publicKey: null }, { pinned, production: true }).available, false);
  assert.equal(reportKey(undefined, { pinned, production: true }).available, false);
});

test("No pin: production is off whatever the server says; a development server's key is used", () => {
  const served = key();
  assert.deepEqual(reportKey({ available: true, publicKey: served }, { pinned: "", production: true }), { available: false, publicKey: null, mismatch: false });
  assert.deepEqual(reportKey({ available: true, publicKey: served }, { pinned: "", production: false }), { available: true, publicKey: served, mismatch: false });
  assert.equal(reportKey({ available: false }, { pinned: "", production: false }).available, false);
});

test("The pin lives in shared/brand.js, and the report screen seals only through reportKey", () => {
  assert.equal(typeof BRAND.moderation.publicKey, "string");
  assert(BRAND.moderation.publicKey === "" || /^[A-Za-z0-9_-]{43}$/.test(BRAND.moderation.publicKey), "empty, or the 43-character key keygen.mjs prints");
  const screen = readFileSync(new URL("../src/world/me/AccountScreens.jsx", import.meta.url), "utf8");
  const report = screen.slice(screen.indexOf("export function ReportScreen"));
  assert.match(report, /const key = \{[^\n]*reportKey\(served\.data/);
  assert.match(report, /sealReport\(\{ publicKey: key\.data\.publicKey/);
  assert.equal((report.match(/served\.data\.publicKey/g) ?? []).length, 0, "the server's key is never used directly");
  assert.match(report, /key\.data\?\.mismatch/);
});
