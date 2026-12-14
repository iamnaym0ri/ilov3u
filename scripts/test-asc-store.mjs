// scripts/asc-store.mjs (#425): the App Store page's screenshots and text, never a submission,
// a release, prices or countries; the read-only look makes no write at all.
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { check, client, dryRun, guard, pngsIn, replaceScreenshots, setText, splitText, token } from "./asc-store.mjs";

// The code itself (its comments name what it never does).
const source = fs.readFileSync(new URL("./asc-store.mjs", import.meta.url), "utf8").replace(/^\s*\/\/.*$/gm, "");
const { privateKey, publicKey } = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
const key = { keyId: "TESTKEY123", issuer: "00000000-0000-4000-8000-000000000000", pem: privateKey.export({ type: "pkcs8", format: "pem" }) };

test("no call for a review, a release, prices, availability, agreements or countries", () => {
  for (const word of ["appStoreVersionSubmissions", "reviewSubmission", "ReleaseRequest", "PhasedRelease", "appPrice", "PricePoint", "territor", "Availabilit", "greement", "inAppPurchase", "subscription"])
    assert.ok(!source.toLowerCase().includes(word.toLowerCase()), word);
  for (const [method, p] of [
    ["POST", "/v1/reviewSubmissions"],
    ["POST", "/v1/appStoreVersionSubmissions"],
    ["POST", "/v1/appStoreVersionReleaseRequests"],
    ["PATCH", "/v1/apps/123"],
    ["POST", "/v1/appPriceSchedules"],
    ["DELETE", "/v1/appScreenshotSets/abc"],
    ["DELETE", "/v1/appStoreVersions/abc"],
  ])
    assert.throws(() => guard(method, p), /refused/, `${method} ${p}`);
  assert.doesNotThrow(() => guard("GET", "/v1/apps"));
  assert.doesNotThrow(() => guard("POST", "/v1/appScreenshots"));
  assert.doesNotThrow(() => guard("PATCH", "/v1/appScreenshotSets/abc/relationships/appScreenshots"));
  assert.doesNotThrow(() => guard("PATCH", "/v1/appInfos/abc"));
});

test("the token: ES256 for the key, for App Store Connect, 15 minutes", () => {
  const jwt = token(key, 1_800_000_000);
  const [head, body, sig] = jwt.split(".");
  assert.deepEqual(JSON.parse(Buffer.from(head, "base64url")), { alg: "ES256", kid: key.keyId, typ: "JWT" });
  const claims = JSON.parse(Buffer.from(body, "base64url"));
  assert.equal(claims.aud, "appstoreconnect-v1");
  assert.equal(claims.iss, key.issuer);
  assert.equal(claims.exp - claims.iat, 900);
  assert.ok(crypto.verify("sha256", Buffer.from(`${head}.${body}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(sig, "base64url")));
});

test("the folder's PNGs in file name order; the JSON's fields to the app info or the version", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ilov3u-asc-"));
  try {
    for (const name of ["10-private.png", "02-comfort.png", "01-us.png", "notes.txt", ".hidden.png"]) fs.writeFileSync(path.join(dir, name), "x");
    assert.deepEqual(pngsIn(dir).map((f) => path.basename(f)), ["01-us.png", "02-comfort.png", "10-private.png"]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  assert.deepEqual(splitText({ locale: "en-US", name: "ilov3u", description: "d", privacyPolicyUrl: "https://x", keywords: "k", primaryCategory: "LIFESTYLE" }), {
    info: { name: "ilov3u", privacyPolicyUrl: "https://x" },
    version: { description: "d", keywords: "k" },
    categories: { primaryCategory: "LIFESTYLE" },
  });
  assert.throws(() => splitText({ locale: "fr-FR", name: "x" }), /for fr-FR/);
  assert.throws(() => splitText({ price: "0" }), /unknown fields: price/);
});

/** A tiny App Store Connect: one app, no version yet; every request kept. */
function fakeStore() {
  const calls = [];
  const db = { versions: [], vlocs: [], sets: [], shots: [] };
  let n = 0;
  const id = (p) => `${p}${(n += 1)}`;
  const json = (value, status = 200) => ({ ok: status < 300, status, text: async () => (value == null ? "" : JSON.stringify(value)) });
  const fetchImpl = async (url, { method = "GET", body } = {}) => {
    const u = new URL(url);
    calls.push(`${method} ${u.pathname}`);
    if (u.host === "upload.example") return json(null);
    const b = body && typeof body === "string" ? JSON.parse(body) : null;
    const p = u.pathname;
    if (p === "/v1/apps") return json({ data: [{ id: "app1", attributes: { bundleId: "love.ilov3u.app", name: "ilov3u" } }] });
    if (p === "/v1/apps/app1/appStoreVersions") return json({ data: db.versions });
    if (p === "/v1/apps/app1/appInfos") return json({ data: [{ id: "info1", attributes: { appStoreState: "PREPARE_FOR_SUBMISSION" } }] });
    if (p === "/v1/appInfos/info1/appInfoLocalizations") return json({ data: [{ id: "iloc1", attributes: { locale: "en-US", name: "ilov3u" } }] });
    if (p === "/v1/appStoreVersions" && method === "POST") {
      const v = { id: id("v"), attributes: { ...b.data.attributes, appVersionState: "PREPARE_FOR_SUBMISSION" } };
      db.versions.push(v);
      return json({ data: v }, 201);
    }
    if (/^\/v1\/appStoreVersions\/[^/]+\/appStoreVersionLocalizations$/.test(p)) return json({ data: db.vlocs });
    if (p === "/v1/appStoreVersionLocalizations" && method === "POST") {
      const l = { id: id("l"), attributes: { locale: b.data.attributes.locale } };
      db.vlocs.push(l);
      return json({ data: l }, 201);
    }
    if (/^\/v1\/appStoreVersionLocalizations\/[^/]+\/appScreenshotSets$/.test(p)) return json({ data: db.sets });
    if (p === "/v1/appScreenshotSets" && method === "POST") {
      const s = { id: id("s"), attributes: b.data.attributes };
      db.sets.push(s);
      return json({ data: s }, 201);
    }
    if (/^\/v1\/appScreenshotSets\/[^/]+\/appScreenshots$/.test(p)) return json({ data: db.shots });
    if (p === "/v1/appScreenshots" && method === "POST") {
      const s = { id: id("a"), attributes: { ...b.data.attributes, uploadOperations: [{ method: "PUT", url: "https://upload.example/part", offset: 0, length: b.data.attributes.fileSize, requestHeaders: [] }] } };
      return json({ data: s }, 201);
    }
    if (/^\/v1\/appScreenshots\/[^/]+$/.test(p) && method === "GET") return json({ data: { attributes: { assetDeliveryState: { state: "COMPLETE" } } } });
    if (method === "PATCH") return json(method === "PATCH" && p.includes("relationships") ? null : { data: {} });
    return json({ errors: [{ code: "NOT_FOUND", detail: p }] }, 404);
  };
  return { calls, db, fetchImpl };
}

test("the read-only look only reads; a change makes 1.0 with a manual release, then sends the pictures in order", async () => {
  const store = fakeStore();
  const lines = [];
  const api = client({ key, fetchImpl: store.fetchImpl, say: (l) => lines.push(l) });
  await dryRun(api);
  assert.ok(store.calls.every((c) => c.startsWith("GET ")), store.calls.join("\n"));
  assert.ok(lines.some((l) => /version 1\.0: not there yet/.test(l)));

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ilov3u-asc-"));
  try {
    for (const name of ["02-b.png", "01-a.png"]) fs.writeFileSync(path.join(dir, name), name);
    store.calls.length = 0;
    const ids = await replaceScreenshots(api, "APP_IPHONE_67", dir, { fetchImpl: store.fetchImpl, pause: async () => {} });
    assert.equal(store.db.versions[0].attributes.releaseType, "MANUAL");
    assert.equal(store.db.versions[0].attributes.versionString, "1.0");
    assert.equal(ids.length, 2);
    assert.equal(store.calls.at(-1), `PATCH /v1/appScreenshotSets/${store.db.sets[0].id}/relationships/appScreenshots`);
    assert.ok(lines.some((l) => l.includes("01-a.png sent")) && lines.findIndex((l) => l.includes("01-a.png")) < lines.findIndex((l) => l.includes("02-b.png")));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
  store.calls.length = 0;
  await setText(api, { locale: "en-US", subtitle: "s", description: "d", primaryCategory: "LIFESTYLE" });
  assert.ok(store.calls.includes(`PATCH /v1/appStoreVersionLocalizations/${store.db.vlocs[0].id}`));
  assert.ok(store.calls.includes("PATCH /v1/appInfoLocalizations/iloc1"));
  assert.ok(store.calls.includes("PATCH /v1/appInfos/info1"));
  // The read-back only reads, and says what differs (the fake keeps no text).
  store.calls.length = 0;
  const empty = fs.mkdtempSync(path.join(os.tmpdir(), "ilov3u-asc-"));
  const problems = await check(api, "APP_IPHONE_67", empty, { subtitle: "s" });
  fs.rmSync(empty, { recursive: true, force: true });
  assert.ok(store.calls.every((c) => c.startsWith("GET ")), store.calls.join("\n"));
  assert.ok(problems.some((p) => /subtitle differs/.test(p)));
  // No token, key id or issuer in what it says.
  assert.ok(!lines.join("\n").includes(key.keyId) && !lines.join("\n").includes(key.issuer));
});
