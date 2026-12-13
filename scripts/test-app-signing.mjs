// Signed app updates (docs/phase-0.md, "Signed web-bundle updates"): the iPhone app takes a new web
// bundle only when its manifest carries a valid signature from the app's key. Covers the canonical
// form and signatures (good, bad, missing, another key, tampered), the one config value that turns
// updates on, the real src/lib/appUpdates.js deciding what to download (a version without a
// signature waits; no key configured, no check at all), the server keeping signatures behind its
// flag, and the signer's checks. Network off; the tests make their own key and never read a real one.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash, randomBytes, webcrypto } from "node:crypto";
import { execFileSync } from "node:child_process";
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { register } from "node:module";
import { drizzle } from "drizzle-orm/pglite";
import * as schema from "../server/db/schema.js";
import { BRAND } from "../shared/brand.js";
import { APP_BUNDLE_KEY, appBundleKeys, bundleDigest, canonicalBundle, keyIdOf, signBundle, toBase64, updatesConfigured, verifyBundle } from "../shared/appBundleSignature.js";
import { exportedCommit, isNewerVersion, needsReinstall, timeFromVersion, versionFromTime } from "../shared/appVersion.js";
import { buildInputs, builtInRecord, bundleFingerprint, bundleRecord, bundleVersionOf, chooseVersion, cleanBuildEnv, compareManifests, keyPermissionProblems, nothingToUpdateProblem, purposeProblem, readLedger, sandboxProfile, sourceProblem, unhashedName, writeLedger } from "./lib/app-signing.mjs";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";

const { subtle } = webcrypto;

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "APNS_KEY", "APNS_KEY_ID", "ABLY_API_KEY", "APP_ORIGINS", "APP_UPDATES", "OPS_KEY_SHA256"])
  process.env[name] = "";
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
// Production refuses to start without these (QC6 F2); a test that sets one itself keeps its own.
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
// Production needs a database address to start (server/env.js); never connected: testDb() hands the server its own.
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = BRAND.siteUrl;
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");

// ---- a test key and a manifest shaped like a live one ----------------------------------------------

async function makeKey() {
  const pair = await subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const spki = new Uint8Array(await subtle.exportKey("spki", pair.publicKey));
  return { privateKey: pair.privateKey, trusted: { id: await keyIdOf(spki, subtle), spki: toBase64(spki) } };
}
const key = await makeKey();
const otherKey = await makeKey();
const KEYS = [key.trusted];

const sha = (text) => Buffer.from(text).toString("hex").padEnd(64, "0").slice(0, 64);
function manifest(version = "1.20261201.93000", extra = {}) {
  const files = ["index.html", "assets/index-BKE0w8pW.js", "assets/World-CfOgxwXf.js", "app-icons/heart.png", "fonts/parisienne-latin-400-normal.woff2"];
  return {
    version,
    minBuild: 1,
    appBuild: 2,
    commit: null,
    builtAt: "2026-12-01T09:30:05.000Z",
    files: files.length,
    manifest: files.map((file_name) => ({ file_name, file_hash: sha(file_name + version), download_url: `${BRAND.siteUrl}/${file_name}` })),
    ...extra,
  };
}
const clone = (value) => JSON.parse(JSON.stringify(value));

// ---- canonical form and signatures -----------------------------------------------------------------

test("The signed text covers version, minBuild, appBuild and each file's name and hash, in a fixed order", async () => {
  const latest = manifest();
  const shuffled = { ...clone(latest), manifest: [...latest.manifest].reverse(), builtAt: "later", commit: "abc" };
  assert.equal(canonicalBundle(shuffled), canonicalBundle(latest), "file order, builtAt and commit don't matter");
  const moved = clone(latest);
  moved.manifest[0].download_url = "https://example.com/elsewhere";
  assert.equal(canonicalBundle(moved), canonicalBundle(latest), "download_url isn't covered: the updater checks every file's hash itself");
  assert.match(canonicalBundle(latest), /^\["ilov3u\.love app bundle v1","1\.20261201\.93000",1,2,\[\["app-icons\/heart\.png","[0-9a-f]{64}"\],/, "the context label, then the fields, files sorted by name");
  for (const change of [
    (m) => (m.version = "1.20261201.93001"),
    (m) => (m.minBuild = 2),
    (m) => (m.appBuild = 3),
    (m) => (m.appBuild = null),
    (m) => (m.manifest[1].file_hash = sha("evil")),
    (m) => (m.manifest[1].file_name = "assets/evil.js"),
    (m) => m.manifest.pop(),
    (m) => m.manifest.push({ file_name: "assets/extra.js", file_hash: sha("extra"), download_url: `${BRAND.siteUrl}/assets/extra.js` }),
  ]) {
    const changed = clone(latest);
    change(changed);
    assert.notEqual(canonicalBundle(changed), canonicalBundle(latest));
  }
  for (const bad of [
    (m) => (m.version = "1.2026.x"),
    (m) => (m.version = 1),
    (m) => (m.manifest[0].file_hash = "ABC"),
    (m) => (m.manifest[0].file_hash = "AB".repeat(32)),
    (m) => (m.manifest[0].file_name = "../outside.js"),
    (m) => (m.manifest[0].file_name = "/etc/passwd"),
    (m) => (m.manifest[0].file_name = "assets//x.js"),
    (m) => (m.manifest[0].file_name = "assets/a\nb.js"),
    (m) => m.manifest.push({ ...m.manifest[0] }),
    (m) => (m.manifest = []),
    (m) => (m.minBuild = -1),
  ]) {
    const odd = clone(latest);
    bad(odd);
    assert.throws(() => canonicalBundle(odd));
  }
});

test("A good signature verifies; a wrong, missing, foreign or tampered one never does", async () => {
  const latest = manifest();
  const record = await signBundle(latest, key.privateKey, key.trusted.id, { subtle });
  assert.equal(record.signature.length, 86, "64 raw bytes (r‖s), base64url");
  const good = await verifyBundle(latest, record, { keys: KEYS });
  assert.equal(good.ok, true);
  assert.equal(good.digest, await bundleDigest(latest, subtle));
  assert.equal(good.digest, record.digest);

  assert.deepEqual(await verifyBundle(latest, null, { keys: KEYS }), { ok: false, reason: "missing" });
  assert.deepEqual(await verifyBundle(latest, { error: "not_signed" }, { keys: KEYS }), { ok: false, reason: "format" });

  const flipped = Buffer.from(record.signature, "base64url");
  flipped[10] ^= 1;
  assert.equal((await verifyBundle(latest, { ...record, signature: flipped.toString("base64url") }, { keys: KEYS })).ok, false);
  assert.equal((await verifyBundle(latest, { ...record, signature: "not base64!" }, { keys: KEYS })).ok, false);
  assert.equal((await verifyBundle(latest, { ...record, signature: record.signature.slice(0, 40) }, { keys: KEYS })).reason, "signature");

  const foreign = await signBundle(latest, otherKey.privateKey, otherKey.trusted.id, { subtle });
  assert.equal((await verifyBundle(latest, foreign, { keys: KEYS })).reason, "key", "a key the app doesn't know");
  const impostor = await signBundle(latest, otherKey.privateKey, key.trusted.id, { subtle });
  assert.equal((await verifyBundle(latest, impostor, { keys: KEYS })).reason, "signature", "another key under the trusted key's id");

  const tampered = clone(latest);
  tampered.manifest[1].file_hash = sha("evil code");
  assert.equal((await verifyBundle(tampered, record, { keys: KEYS })).reason, "signature", "a file hash changed after signing");
  const renamed = clone(latest);
  renamed.manifest[1].file_name = "assets/evil.js";
  assert.equal((await verifyBundle(renamed, record, { keys: KEYS })).reason, "signature", "a file renamed after signing");
  const raised = clone(latest);
  raised.minBuild = 9;
  assert.equal((await verifyBundle(raised, record, { keys: KEYS })).ok, false);
  const older = manifest("1.20261130.62422");
  assert.equal((await verifyBundle(older, record, { keys: KEYS })).reason, "version", "a signature for another version");
  const broken = { ...clone(latest), manifest: "nope" };
  assert.equal((await verifyBundle(broken, { ...record, version: broken.version }, { keys: KEYS })).reason, "manifest");
});

test("The app's key is one config value: empty means no key and nothing verifies; set, it must be a P-256 key", async () => {
  // The committed value: empty until the owner makes the signing key (docs/phase-0.md), or a real
  // P-256 public key. Never the source app's.
  assert.equal(APP_BUNDLE_KEY, BRAND.updates.publicKey);
  const configured = await appBundleKeys({ subtle });
  if (APP_BUNDLE_KEY === "") {
    assert.equal(updatesConfigured(), false);
    assert.deepEqual(configured, [], "no key: updates are off");
  } else {
    assert.equal(configured.length, 1);
    assert.equal(configured[0].spki, APP_BUNDLE_KEY);
  }
  // The default key list is the configured one: the test key is never trusted by default.
  const latest = manifest();
  const record = await signBundle(latest, key.privateKey, key.trusted.id, { subtle });
  assert.equal((await verifyBundle(latest, record)).reason, "key", "the test key isn't the app's key");
  // A configured value: one key, its id from its bytes.
  assert.deepEqual(await appBundleKeys({ spki: key.trusted.spki, subtle }), [key.trusted]);
  assert.equal(updatesConfigured(key.trusted.spki), true);
  assert.equal(updatesConfigured(""), false);
  await assert.rejects(appBundleKeys({ spki: "bm90IGEga2V5", subtle }), "a value that isn't a public key never passes as off");
  // The URLs come from the brand.
  assert.equal(BRAND.updates.manifestUrl, "https://ilov3u.love/app-bundle/latest.json");
  assert.equal(BRAND.updates.signatureUrl, "https://ilov3u.love/api/app-bundle/signature");
});

test("Versions come from the commit time and still sort by time", () => {
  // A commit made at 06:23:54 UTC on 30 Nov 2026.
  assert.equal(versionFromTime(1796019834), "1.20261130.62354");
  assert.equal(timeFromVersion("1.20261130.62354"), 1796019834);
  assert.equal(timeFromVersion("1.20261130.62422"), 1796019862);
  assert.equal(versionFromTime(Date.UTC(2026, 11, 1, 0, 0, 7) / 1000), "1.20261201.7");
  assert.equal(timeFromVersion("1.20261201.7"), Date.UTC(2026, 11, 1, 0, 0, 7) / 1000);
  for (const bad of ["dev", "1.20261301.0", "1.20261130.246000", "1.20261130.62", "2.20261130.62422", "1.20261130.062422"]) assert.equal(timeFromVersion(bad), null, bad);
  assert.equal(isNewerVersion(versionFromTime(1796019834 + 60), "1.20261130.62422"), true);
  assert.equal(isNewerVersion(versionFromTime(1796019834), "1.20261130.62422"), false, "a build-time version already live is a little later than its commit's");
  assert.equal(isNewerVersion("1.20261201.1", "dev"), true, "a dev build takes any real version");
  assert.equal(isNewerVersion("dev", "1.20261201.1"), false);
});

test("The native build gates: minBuild holds a bundle back, appBuild names the newer store build", () => {
  assert.equal(needsReinstall({ minBuild: 1, appBuild: null }, "1"), null);
  assert.equal(needsReinstall({ minBuild: 1, appBuild: 3 }, "2"), 3, "a newer store build");
  assert.equal(needsReinstall({ minBuild: 4, appBuild: null }, "2"), 4, "web code that needs newer native code");
  assert.equal(needsReinstall({ minBuild: 2, appBuild: 2 }, "2"), null);
  assert.equal(needsReinstall({ minBuild: 9, appBuild: 9 }, "dev"), null, "no build number: no note");
});

// ---- the app: what src/lib/appUpdates.js does with a manifest ----------------------------------

register("./test-support/app-updates-hooks.mjs", import.meta.url);
globalThis.__APP_BUNDLE_VERSION__ = "1.20261130.62422";
const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };

function fakeUpdater(bundles = []) {
  const calls = { list: 0, download: [], next: [], ready: 0 };
  let n = 0;
  return {
    calls,
    bundles,
    list: async () => {
      calls.list += 1;
      return { bundles: bundles.map((b) => ({ ...b })) };
    },
    download: async (options) => {
      calls.download.push(options);
      const bundle = { id: `dl${(n += 1)}`, version: options.version, status: "pending" };
      bundles.push(bundle);
      return bundle;
    },
    next: async ({ id }) => {
      calls.next.push(id);
      return {};
    },
    notifyAppReady: async () => {
      calls.ready += 1;
      return {};
    },
  };
}

/** Serves latest.json and the signature route the way the site would, recording every request. */
function serve({ latest, record, signatureStatus = record ? 200 : 404, offline = false }) {
  const seen = [];
  globalThis.fetch = async (url) => {
    seen.push(String(url));
    const { origin, pathname, searchParams } = new URL(url);
    assert.equal(origin, BRAND.siteUrl, "updates only ever ask the brand's site");
    if (pathname === "/app-bundle/latest.json") return new Response(JSON.stringify(latest), { status: 200 });
    if (pathname === "/api/app-bundle/signature") {
      if (offline) throw new TypeError("Load failed");
      assert.equal(searchParams.get("version"), latest.version);
      return new Response(JSON.stringify(signatureStatus === 200 ? record : { error: "not_signed" }), { status: signatureStatus });
    }
    throw new Error(`unexpected fetch ${url}`);
  };
  return seen;
}

const updates = await import("../src/lib/appUpdates.js");
let shownBuild = null;
updates.onNewerBuild((build) => (shownBuild = build));
async function check(setup) {
  const updater = fakeUpdater(setup.bundles);
  globalThis.__appUpdates = { build: setup.build ?? 2, keys: KEYS, updater, configured: setup.configured ?? true };
  const seen = serve(setup);
  const result = await updates.checkForUpdate({ force: true });
  return { result, updater, seen };
}

test("App: no key configured means no update check at all; notifyAppReady still runs", async () => {
  const latest = manifest("1.20261201.92000");
  const record = await signBundle(latest, key.privateKey, key.trusted.id, { subtle });
  const { result, updater, seen } = await check({ latest, record, configured: false });
  assert.equal(result ?? null, null);
  assert.deepEqual(seen, [], "nothing is fetched");
  assert.equal(updater.calls.list + updater.calls.download.length + updater.calls.next.length, 0);
  await updates.markAppReady();
  assert.equal(updater.calls.ready, 1, "the started version is still confirmed, so a bad bundle rolls back");
});

test("App: a newer signed version downloads exactly the signed files, then switches on the next background", async () => {
  const latest = manifest("1.20261201.93000", { appBuild: 2 });
  latest.manifest[0].cache_hint = "the server added this";
  const record = await signBundle(latest, key.privateKey, key.trusted.id, { subtle });
  const { result, updater, seen } = await check({ latest, record });
  assert.equal(result, "1.20261201.93000");
  assert.equal(seen[0], BRAND.updates.manifestUrl);
  assert.equal(seen[1], `${BRAND.updates.signatureUrl}?version=1.20261201.93000`);
  assert.equal(updater.calls.download.length, 1);
  const sent = updater.calls.download[0];
  assert.equal(sent.version, latest.version);
  assert.deepEqual(sent.manifest, latest.manifest.map(({ file_name, file_hash, download_url }) => ({ file_name, file_hash, download_url })), "only name, hash and URL reach the updater");
  assert.deepEqual(updater.calls.next, ["dl1"]);
});

test("App: a version without a signature waits: nothing is downloaded or switched", async () => {
  const latest = manifest("1.20261201.94000", { appBuild: 5 });
  const { result, updater } = await check({ latest, record: null });
  assert.equal(result, null);
  assert.equal(updater.calls.list, 0);
  assert.equal(updater.calls.download.length, 0);
  assert.equal(updater.calls.next.length, 0);
  assert.equal(shownBuild, null, "an unsigned appBuild doesn't show the store note either");

  // Offline signature route, a junk answer, a signature from another key: the same.
  const record = await signBundle(latest, otherKey.privateKey, otherKey.trusted.id, { subtle });
  for (const setup of [{ latest, record: null, offline: true }, { latest, record: { hello: 1 }, signatureStatus: 200 }, { latest, record }]) {
    const outcome = await check(setup);
    assert.equal(outcome.result, null);
    assert.equal(outcome.updater.calls.download.length + outcome.updater.calls.next.length, 0);
  }
});

test("App: a tampered manifest under a real signature waits too", async () => {
  const latest = manifest("1.20261201.95000");
  const record = await signBundle(latest, key.privateKey, key.trusted.id, { subtle });
  for (const tamper of [
    (m) => (m.manifest[1].file_hash = sha("evil")),
    (m) => m.manifest.push({ file_name: "assets/evil.js", file_hash: sha("evil"), download_url: `${BRAND.siteUrl}/assets/evil.js` }),
    (m) => (m.minBuild = 0),
    (m) => (m.appBuild = 99),
    (m) => (m.version = "1.20261201.95001"),
  ]) {
    const served = clone(latest);
    tamper(served);
    const { result, updater } = await check({ latest: served, record: { ...record, version: served.version } });
    assert.equal(result, null);
    assert.equal(updater.calls.download.length + updater.calls.next.length, 0);
  }
  assert.equal(shownBuild, null);
});

test("App: a signed appBuild shows the store note; signed but not newer doesn't download", async () => {
  const latest = manifest("1.20261130.62422", { appBuild: 3 });
  const record = await signBundle(latest, key.privateKey, key.trusted.id, { subtle });
  const { result, updater } = await check({ latest, record });
  assert.equal(result, null, "the same version the app runs");
  assert.equal(updater.calls.download.length, 0);
  assert.equal(shownBuild, 3, "the note now names build 3");
  const back = manifest("1.20261130.62422", { appBuild: 2 });
  await check({ latest: back, record: await signBundle(back, key.privateKey, key.trusted.id, { subtle }) });
  assert.equal(shownBuild, null);
});

test("App: a bundle it didn't verify itself is never reused, even with the signed version's name", async () => {
  const latest = manifest("1.20261201.96000");
  const record = await signBundle(latest, key.privateKey, key.trusted.id, { subtle });
  // Something else (an iframe can reach the native updater) downloaded its own files as this version.
  const planted = [{ id: "planted", version: latest.version, status: "pending" }];
  const first = await check({ latest, record, bundles: planted });
  assert.equal(first.updater.calls.download.length, 1, "downloads the signed files instead");
  assert.deepEqual(first.updater.calls.next, ["dl1"]);
  assert.equal(first.updater.calls.next.includes("planted"), false);
  // Next check: its own verified download is reused, without downloading again.
  const second = await check({ latest, record, bundles: first.updater.bundles });
  assert.equal(second.updater.calls.download.length, 0);
  assert.deepEqual(second.updater.calls.next, ["dl1"]);
  assert.match(store.get("ilov3u:verified-bundles"), /"dl1"/);
  // An errored copy isn't reused either.
  const errored = await check({ latest, record, bundles: [{ id: "dl1", version: latest.version, status: "error" }] });
  assert.equal(errored.updater.calls.download.length, 1);
});

test("App: native code too old for a signed version (minBuild) waits for the store build", async () => {
  const latest = manifest("1.20261201.97000", { minBuild: 3, appBuild: 3 });
  const record = await signBundle(latest, key.privateKey, key.trusted.id, { subtle });
  const { result, updater } = await check({ latest, record, build: 2 });
  assert.equal(result, null);
  assert.equal(updater.calls.download.length, 0);
  assert.equal(shownBuild, 3);
});

// ---- the server keeps signatures, behind its flag ----------------------------------------------

const { client, raw, db } = await testDb();
const handlers = await import("../api/index.js");
const { env } = await import("../server/env.js");
const routes = await import("../server/routes/appBundle.js");

function request(route, { method = "GET", auth, body, headers = {} } = {}) {
  const original = new URL(`/api/${route}`, BRAND.siteUrl);
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](new Request(rewritten, {
    method,
    headers: { ...headers, ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json", "x-ilov3u": "1" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  }));
}
async function unlock(role) {
  globalThis.fetch = () => {
    throw new Error("External network is disabled in these tests");
  };
  const { signIn } = await import("./test-support/session.mjs");
  return (await signIn(role, { db: raw })).auth;
}
const bundleOf = (latest) => ({ version: latest.version, minBuild: latest.minBuild, appBuild: latest.appBuild, manifest: latest.manifest.map(({ file_name, file_hash }) => ({ file_name, file_hash })) });

test("Server: the signature routes are off by default (404) and keep nothing", async () => {
  assert.equal(env.appUpdates, false, "APP_UPDATES unset: off");
  const partnerB = await unlock("partnerB");
  const latest = manifest("1.20261202.70000");
  const record = await signBundle(latest, key.privateKey, key.trusted.id, { subtle });
  routes.trustedKeys.list = KEYS;
  try {
    assert.equal((await request("app-bundle/signature?version=1.20261202.70000")).status, 404);
    assert.equal((await request("app-bundle/signature", { method: "PUT", body: { record, bundle: bundleOf(latest) } })).status, 404);
    assert.equal((await request("admin/app-bundle/signatures", { auth: partnerB })).status, 404);
  } finally {
    routes.trustedKeys.list = null;
  }
  const [row] = await db.select().from(schema.kv);
  assert.equal(row, undefined, "nothing stored while off");
});

test("Server: on, with no app key configured, every signature is refused", async () => {
  env.appUpdates = true;
  try {
    const latest = manifest("1.20261202.75000");
    const record = await signBundle(latest, key.privateKey, key.trusted.id, { subtle });
    const refused = await request("app-bundle/signature", { method: "PUT", body: { record, bundle: bundleOf(latest) } });
    assert.equal(refused.status, 422);
    if (APP_BUNDLE_KEY === "") assert.match((await refused.json()).message, /\(key\)/);
  } finally {
    env.appUpdates = false;
  }
});

test("Server: anyone stores a signature, but only one that verifies; anyone can read it by version", async () => {
  env.appUpdates = true;
  routes.trustedKeys.list = KEYS;
  try {
    const partnerB = await unlock("partnerB");
    const partnerA = await unlock("partnerA");
    const latest = manifest("1.20261202.80000");
    const record = await signBundle(latest, key.privateKey, key.trusted.id, { subtle, commit: "a".repeat(40) });

    assert.equal((await request("app-bundle/signature?version=1.20261202.80000")).status, 404);
    assert.equal((await request("app-bundle/signature")).status, 400);
    // No login needed to store one: only a signature that verifies with the app's key is kept.
    const noHeader = await handlers.PUT(new Request(`${BRAND.siteUrl}/api?__route=app-bundle/signature`, { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ record, bundle: bundleOf(latest) }) }));
    assert.equal(noHeader.status, 400, "writes need x-ilov3u");

    const tampered = bundleOf(latest);
    tampered.manifest[0].file_hash = sha("evil");
    const refused = await request("app-bundle/signature", { method: "PUT", body: { record, bundle: tampered } });
    assert.equal(refused.status, 422, "a tampered manifest is refused, signed in or not");
    assert.equal((await request("app-bundle/signature", { method: "PUT", auth: partnerB, body: { record, bundle: tampered } })).status, 422);
    const foreign = await signBundle(latest, otherKey.privateKey, otherKey.trusted.id, { subtle });
    assert.equal((await request("app-bundle/signature", { method: "PUT", auth: partnerA, body: { record: foreign, bundle: bundleOf(latest) } })).status, 422, "another key is refused");
    assert.equal((await request("app-bundle/signature", { method: "PUT", body: { record: { ...record, digest: "0".repeat(64) }, bundle: bundleOf(latest) } })).status, 422);
    assert.equal((await request("app-bundle/signature?version=1.20261202.80000")).status, 404, "nothing refused was kept");

    const stored = await request("app-bundle/signature", { method: "PUT", body: { record, bundle: bundleOf(latest) } });
    assert.equal(stored.status, 200);
    assert.equal((await stored.json()).version, latest.version);

    const served = await request("app-bundle/signature?version=1.20261202.80000", { headers: { origin: "capacitor://localhost" } });
    assert.equal(served.status, 200);
    assert.equal(served.headers.get("access-control-allow-origin"), "capacitor://localhost");
    assert.equal(served.headers.get("cache-control"), "no-store");
    const body = await served.json();
    assert.deepEqual(body, { ...record });
    assert.equal((await verifyBundle(latest, body, { keys: KEYS })).ok, true, "what the app fetches verifies");

    // A second version is kept beside the first; re-signing a version replaces it.
    const next = manifest("1.20261202.90000");
    await request("app-bundle/signature", { method: "PUT", body: { record: await signBundle(next, key.privateKey, key.trusted.id, { subtle }), bundle: bundleOf(next) } });
    await request("app-bundle/signature", { method: "PUT", body: { record, bundle: bundleOf(latest) } });
    // The list is for operations: the ops key (its hash in config), never a person's session.
    assert.equal((await request("admin/app-bundle/signatures", { auth: partnerB })).status, 404, "no ops key configured: the route isn't there");
    const opsKey = randomBytes(32).toString("base64url");
    env.opsKeySha256 = createHash("sha256").update(opsKey).digest("hex");
    try {
      assert.equal((await request("admin/app-bundle/signatures", { auth: partnerB })).status, 401, "a signed-in session never opens it");
      assert.equal((await request("admin/app-bundle/signatures")).status, 401);
      assert.equal((await request("admin/app-bundle/signatures", { auth: `Bearer ${opsKey}x` })).status, 401);
      assert.equal((await request("admin/app-bundle/signatures", { auth: `Bearer ${env.opsKeySha256}` })).status, 401, "the hash itself isn't the key");
      const list = await (await request("admin/app-bundle/signatures", { auth: `Bearer ${opsKey}` })).json();
      assert.deepEqual(list.records.map((r) => r.version), ["1.20261202.80000", "1.20261202.90000"]);
    } finally {
      env.opsKeySha256 = undefined;
    }
    assert.equal((await request("app-bundle/signature?version=1.20261202.90000")).status, 200);
  } finally {
    env.appUpdates = false;
    routes.trustedKeys.list = null;
  }
});

// ---- the signer's checks -----------------------------------------------------------------------

test("Signer: signs only when this commit's build and the site match file for file", () => {
  const live = manifest("1.20261202.80000");
  assert.deepEqual(compareManifests(clone(live), live).problems, []);
  assert.equal(compareManifests(clone(live), live).same, live.manifest.length);
  const changed = clone(live);
  changed.manifest[2].file_hash = sha("the host built something else");
  changed.manifest.push({ file_name: "assets/only-here.js", file_hash: sha("x") });
  changed.appBuild = 3;
  const result = compareManifests(changed, live);
  assert.equal(result.ok, false);
  assert.deepEqual(result.differ, [live.manifest[2].file_name]);
  assert.deepEqual(result.onlyLocal, ["assets/only-here.js"]);
  assert.match(result.problems.join("\n"), /appBuild: this commit builds 3, ilov3u\.love has 2/);
  assert.equal(compareManifests({ ...clone(live), manifest: [] }, { ...clone(live), manifest: [] }).ok, false, "an empty build is never fine");
});

test("Signer: the version is the commit's; the live one only with --trust-live-version, and only if plausible", () => {
  const commitTime = 1796019834; // 06:23:54 UTC
  const now = commitTime + 900;
  assert.deepEqual(chooseVersion({ commitTime, liveVersion: "1.20261130.62354", now }), { ok: true, version: "1.20261130.62354", expected: "1.20261130.62354" });
  const waiting = chooseVersion({ commitTime, liveVersion: "1.20261129.172915", now });
  assert.equal(waiting.ok, false);
  assert.equal(waiting.waiting, true, "the previous deploy is still live");
  const buildTime = chooseVersion({ commitTime, liveVersion: "1.20261130.62422", now });
  assert.equal(buildTime.ok, false);
  assert.match(buildTime.problem, /--trust-live-version/);
  assert.deepEqual(chooseVersion({ commitTime, liveVersion: "1.20261130.62422", now, trustLive: true }), { ok: true, version: "1.20261130.62422", expected: "1.20261130.62354", trusted: true });
  assert.equal(chooseVersion({ commitTime, liveVersion: "1.99991231.235959", now, trustLive: true }).ok, false, "far ahead would freeze later updates");
  assert.equal(chooseVersion({ commitTime, liveVersion: "1.20261130.junk", now, trustLive: true }).ok, false);
});

test("Signer: key folder 700 and file 600; build inputs public and clean", () => {
  assert.deepEqual(keyPermissionProblems({ dirMode: 0o40700, fileMode: 0o100600 }), []);
  assert.equal(keyPermissionProblems({ dirMode: 0o40755, fileMode: 0o100600 }).length, 1);
  assert.equal(keyPermissionProblems({ dirMode: 0o40700, fileMode: 0o100644 }).length, 1);
  const vapid = `B${"x".repeat(86)}`;
  assert.deepEqual(buildInputs({ "//": "note", VITE_VAPID_PUBLIC_KEY: vapid }), { VITE_VAPID_PUBLIC_KEY: vapid });
  assert.deepEqual(buildInputs({ VITE_VAPID_PUBLIC_KEY: "" }), {}, "empty until web push is set up");
  assert.throws(() => buildInputs({ VITE_VAPID_PUBLIC_KEY: vapid, VITE_API_ORIGIN: "http://localhost:5173" }), /VITE_API_ORIGIN/);
  assert.throws(() => buildInputs({}), /VITE_VAPID_PUBLIC_KEY/);
  assert.throws(() => buildInputs({ VITE_VAPID_PUBLIC_KEY: "short" }), /VITE_VAPID_PUBLIC_KEY/);
  process.env.VITE_API_ORIGIN = "http://stray.example";
  const env = cleanBuildEnv({ nodeBin: "/opt/node/bin", home: "/Users/someone", version: "1.20261130.62354", inputs: { VITE_VAPID_PUBLIC_KEY: vapid }, tmp: "/tmp/x" });
  delete process.env.VITE_API_ORIGIN;
  assert.equal("VITE_API_ORIGIN" in env, false, "nothing leaks in from the shell");
  assert.equal("NODE_ENV" in env, false, "npm ci must still install vite");
  assert.equal(env.APP_BUNDLE_VERSION, "1.20261130.62354");
  assert.equal(env.SITE_URL, BRAND.siteUrl);
  assert.match(env.PATH, /^\/opt\/node\/bin:/);
  assert.match(sandboxProfile("/Users/someone/.ilov3u-signing"), /\(deny file-read\* file-write\* \(subpath "\/Users\/someone\/\.ilov3u-signing"\)\)/);
});

test("The committed build inputs are valid, the native gates are numbers, and the version comes from the commit", async () => {
  const json = JSON.parse(await readFile(new URL("../mobile/app-build-env.json", import.meta.url), "utf8"));
  assert.doesNotThrow(() => buildInputs(json));
  const native = JSON.parse(await readFile(new URL("../mobile/app-native.json", import.meta.url), "utf8"));
  assert(Number.isSafeInteger(native.minBuild) && native.minBuild >= 1, "minBuild is a build number");
  assert(native.appBuild === null || Number.isSafeInteger(native.appBuild), "appBuild is a build number or null");
  const config = await readFile(new URL("../vite.config.js", import.meta.url), "utf8");
  assert.match(config, /APP_BUNDLE_VERSION \|\| exportVersion\(\) \|\| commitVersion\(\)/, "the signer's version, then an export's commit, then git");
  assert.match(config, /RAILWAY_GIT_COMMIT_SHA \|\| process\.env\.VERCEL_GIT_COMMIT_SHA \|\| "HEAD"/, "the commit Railway (production, phase 6a) or Vercel builds");
  const capacitor = JSON.parse(await readFile(new URL("../capacitor.config.json", import.meta.url), "utf8"));
  const updater = capacitor.plugins.CapacitorUpdater;
  assert.equal(updater.autoUpdate, false, "manual mode: only src/lib/appUpdates.js decides");
  for (const url of ["updateUrl", "statsUrl", "channelUrl"]) assert.equal(updater[url], "", `${url}: no Capgo cloud`);
  assert(updater.appReadyTimeout > 0, "a version that never calls notifyAppReady rolls back");
});

test("An over-the-air update is a fix or content, named every time; anything else is refused (phase 6b)", async () => {
  assert.equal(purposeProblem("fix"), null);
  assert.equal(purposeProblem("content"), null);
  for (const other of [undefined, "", "feature", "Fix", "new-screen"]) assert.match(purposeProblem(other), /store build through App Review/, String(other));
  const signer = await readFile(new URL("./sign-app-bundle.mjs", import.meta.url), "utf8");
  const main = signer.slice(signer.indexOf("async function main()"));
  // Before the key, the build or anything published.
  assert(main.indexOf("purposeProblem(args.purpose)") < main.indexOf("keyProblems()"), "checked first");
  assert.match(main, /if \(notAllowed\) throw new Error\(notAllowed\);/);
});

test("An export carries its commit's version, the same on every rebuild without git (setup 2g)", async () => {
  // Railway built the private remote's export without git, so each build took its own build time as
  // the version (a redeploy of 49c67af went from 1.20261211.201435 to 1.20261211.201804): a "new"
  // version per rebuild that only --trust-live-version could sign. git archive now writes the
  // exported commit and its time into mobile/app-commit.json (export-subst).
  const root = fileURLToPath(new URL("..", import.meta.url));
  assert.equal(execFileSync("git", ["-C", root, "check-attr", "export-subst", "mobile/app-commit.json"], { encoding: "utf8" }).trim(), "mobile/app-commit.json: export-subst: set");
  const placeholders = await readFile(path.join(root, "mobile/app-commit.json"), "utf8");
  assert.equal(exportedCommit(placeholders), null, "a work tree holds git's placeholders: the build asks git");
  // The same mechanism in a repository of its own: the real file and attribute, a commit at a known time.
  const dir = await mkdtemp(path.join(os.tmpdir(), "ilov3u-export-"));
  try {
    const repo = path.join(dir, "repo");
    await mkdir(path.join(repo, "mobile"), { recursive: true });
    await copyFile(path.join(root, ".gitattributes"), path.join(repo, ".gitattributes"));
    await copyFile(path.join(root, "mobile/app-commit.json"), path.join(repo, "mobile/app-commit.json"));
    const when = { GIT_COMMITTER_DATE: "@1796019834 +0000", GIT_AUTHOR_DATE: "@1796019834 +0000" };
    const git = (...args) => execFileSync("git", ["-C", repo, "-c", "user.name=t", "-c", "user.email=t@example.invalid", "-c", "commit.gpgsign=false", ...args], { encoding: "utf8", env: { ...process.env, ...when } }).trim();
    git("init", "-q");
    git("add", "-A");
    git("commit", "-q", "-m", "release");
    const sha = git("rev-parse", "HEAD");
    const exported = () => {
      git("archive", "--format=tar", `--output=${path.join(dir, "export.tar")}`, sha);
      return execFileSync("tar", ["-xOf", path.join(dir, "export.tar"), "mobile/app-commit.json"], { encoding: "utf8" });
    };
    const first = exportedCommit(exported());
    assert.deepEqual(first, { commit: sha, time: 1796019834, version: "1.20261130.62354" });
    assert.deepEqual(exportedCommit(exported()), first, "the same export, the same version");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
  for (const bad of ["", "not json", "{}", '{"commit":"abc","time":"1796019834"}', `{"commit":"${"a".repeat(40)}","time":"0"}`, `{"commit":"${"a".repeat(40)}","time":"$Format:%ct$"}`, `{"commit":"$Format:%H$","time":"1796019834"}`])
    assert.equal(exportedCommit(bad), null, bad);
  // The build takes it after the signer's own value and before git; latest.json names it.
  const config = await readFile(path.join(root, "vite.config.js"), "utf8");
  assert.match(config, /readFileSync\(new URL\("\.\/mobile\/app-commit\.json", import\.meta\.url\)/);
  assert.match(await readFile(path.join(root, "scripts/build-app-bundle.mjs"), "utf8"), /JSON\.stringify\(\{ version, minBuild, appBuild, commit, sourceCommit, builtAt/);
  // The signer says which commit the site was built from when it's another.
  const signing = "1".repeat(40);
  assert.equal(sourceProblem({ sha: signing, liveSource: undefined, commitArg: "main" }), null, "a site that doesn't say: the file check decides");
  assert.equal(sourceProblem({ sha: signing, liveSource: null, commitArg: "main" }), null);
  assert.equal(sourceProblem({ sha: signing, liveSource: signing, commitArg: "main" }), null);
  assert.match(sourceProblem({ sha: signing, liveSource: "2".repeat(40), commitArg: "main" }), /built from the export of 222222222222, not 111111111111 \(main\)\. Run again with --commit 2{40}\./);
  assert.match(sourceProblem({ sha: signing, liveSource: "junk", commitArg: "main" }), /isn't a commit/);
});

// Setup 2h U2: one version per export, so a docs-only release builds the same files under a new
// version (its content-hashed names change with the version literal). The signer refuses those.
function bundleAt(version, { hashes = ["AAAAAAAA", "BBBBBBBB", "CCCCCCCC"], chunk = "export const ok = 1;", font = [1, 2, 3], extra = [] } = {}) {
  const [entry, lazy, css] = hashes;
  const files = {
    "index.html": `<script type="module" src="/assets/index-${entry}.js"></script><link rel="stylesheet" href="/assets/index-${css}.css">`,
    [`assets/index-${entry}.js`]: `const v="${version}";const later=()=>import("./Lazy_Part-${lazy}.js");`,
    [`assets/Lazy_Part-${lazy}.js`]: chunk,
    [`assets/index-${css}.css`]: "body{color:#c55}",
    "fonts/allura-400.woff2": Buffer.from(font),
    ...Object.fromEntries(extra),
  };
  return Object.entries(files).map(([name, data]) => ({ name, data: Buffer.isBuffer(data) ? data : Buffer.from(data) }));
}

test("Signer: nothing to update: the same files under a new version fingerprint the same; any real change doesn't (setup 2h U2)", () => {
  assert.equal(unhashedName("assets/index-zkYekEyP.js"), "assets/index.js");
  assert.equal(unhashedName("assets/MeSection-CVz3v27_.js"), "assets/MeSection.js");
  assert.equal(unhashedName("fonts/allura-400.woff2"), "fonts/allura-400.woff2", "only assets/ carry content hashes");
  const before = bundleAt("1.20261211.203145");
  // The docs-only export: a new version literal, so the entry chunk's hash, and the name the page uses, change.
  const docsOnly = bundleAt("1.20261211.230030", { hashes: ["DDDDDDDD", "BBBBBBBB", "CCCCCCCC"] });
  assert.equal(bundleVersionOf(before), "1.20261211.203145");
  assert.equal(bundleVersionOf(docsOnly), "1.20261211.230030");
  assert.equal(bundleFingerprint(docsOnly), bundleFingerprint(before));
  // A lazy chunk renamed by a dependency's hash only: still the same.
  assert.equal(bundleFingerprint(bundleAt("1.20261212.1", { hashes: ["EEEEEEEE", "FFFFFFFF", "CCCCCCCC"] })), bundleFingerprint(before));
  // Real changes: code, a font's bytes, a new file, a file gone.
  for (const changed of [
    bundleAt("1.20261211.230030", { chunk: "export const ok = 2;" }),
    bundleAt("1.20261211.230030", { font: [1, 2, 4] }),
    bundleAt("1.20261211.230030", { extra: [["stickers/new.webp", Buffer.from([9])]] }),
    before.filter((file) => !file.name.endsWith(".css")),
  ])
    assert.notEqual(bundleFingerprint(changed), bundleFingerprint(before));
  // A version-looking text that isn't in quotes is content, not the version.
  assert.notEqual(bundleFingerprint(bundleAt("1.20261211.203145", { chunk: "// 1.20261211.203145" })), bundleFingerprint(bundleAt("1.20261211.203145", { chunk: "// 1.20261211.230030" })));
});

test("Signer: the fingerprint stays linear on a long run of name characters (the word list's chunk is one run of 477 KB)", { timeout: 20_000 }, () => {
  // The first fingerprint looked back over the whole run before each hash: about n² steps here.
  const words = Array.from({ length: 30_000 }, (_, i) => `w${i.toString(36)}`).join("-");
  const lexicon = `export const packed="${words}";import("./Lazy_Part-BBBBBBBB.js");`;
  const started = performance.now();
  const one = bundleFingerprint(bundleAt("1.20261211.203145", { chunk: lexicon }));
  const two = bundleFingerprint(bundleAt("1.20261211.230030", { chunk: lexicon, hashes: ["DDDDDDDD", "BBBBBBBB", "CCCCCCCC"] }));
  assert.ok(performance.now() - started < 5_000, `fingerprinted in ${Math.round(performance.now() - started)} ms`);
  assert.equal(one, two);
  // A hashed name inside the run is still found (the run ran into its prefix).
  const inside = (hash) => bundleAt("1.2", { chunk: `x="${words.slice(0, 5000)}-a.Lazy_Part-${hash}.js"`, hashes: ["AAAAAAAA", hash, "CCCCCCCC"] });
  assert.equal(bundleFingerprint(inside("BBBBBBBB")), bundleFingerprint(inside("GGGGGGGG")));
});

test("Signer: refuses when the files equal the last signed or the built-in bundle's, or when it can't know (setup 2h U2)", () => {
  const fingerprint = "a".repeat(64);
  const other = "b".repeat(64);
  const builtIn = { version: "1.20261211.203145", fingerprint: other, appBuild: "1" };
  assert.equal(nothingToUpdateProblem({ fingerprint, version: "1.2", ledger: { signed: null, builtIn } }), null);
  assert.equal(nothingToUpdateProblem({ fingerprint, version: "1.2", ledger: { signed: { version: "1.1", fingerprint: other }, builtIn } }), null);
  assert.match(nothingToUpdateProblem({ fingerprint, version: "1.2", ledger: { signed: { version: "1.1", fingerprint }, builtIn } }), /^Nothing to update: 1\.2's files are the same as 1\.1's, the version signed last/);
  assert.match(nothingToUpdateProblem({ fingerprint, version: "1.2", ledger: { signed: null, builtIn: { ...builtIn, fingerprint } } }), /^Nothing to update: .*built into the store app \(1\.20261211\.203145, build 1\)/);
  assert.match(nothingToUpdateProblem({ fingerprint, version: "1.2", ledger: { signed: null, builtIn: null } }), /--built-in/);
  assert.match(nothingToUpdateProblem({ fingerprint, version: "1.2", ledger: undefined }), /--built-in/);
});

test("Signer: the same record from dist/, dist-app/ and an archive; the ledger keeps the last signed and built-in (setup 2h U2)", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "ilov3u-ledger-"));
  try {
    const files = bundleAt("1.20261211.203145");
    const hashes = {};
    const site = path.join(dir, "dist");
    const app = path.join(dir, "dist-app");
    const archived = path.join(dir, "App.xcarchive/Products/Applications/App.app/public");
    for (const root of [site, app, archived])
      for (const { name, data } of files) {
        await mkdir(path.dirname(path.join(root, name)), { recursive: true });
        await writeFile(path.join(root, name), data);
        hashes[name] = { sha256: createHash("sha256").update(data).digest("hex"), size: data.length };
      }
    await mkdir(path.join(site, "app-bundle"));
    await writeFile(path.join(site, "app-bundle/latest.json"), JSON.stringify({ manifest: files.map(({ name }) => ({ file_name: name })) }));
    // The app folders list their files in ota-builtin-hashes.json, as scripts/build-app-bundle.mjs
    // writes it ({ files }); Capacitor adds files of its own.
    const builder = await readFile(fileURLToPath(new URL("./build-app-bundle.mjs", import.meta.url)), "utf8");
    assert.match(builder, /writeFile\(path\.join\(out, "ota-builtin-hashes\.json"\), JSON\.stringify\(\{ files: hashes \}\)\)/);
    for (const root of [app, archived]) await writeFile(path.join(root, "ota-builtin-hashes.json"), JSON.stringify({ files: hashes }));
    await writeFile(path.join(archived, "cordova.js"), "// capacitor");
    const records = await Promise.all([bundleRecord(site), bundleRecord(app), bundleRecord(path.join(dir, "App.xcarchive"))]);
    for (const record of records) assert.deepEqual(record, { version: "1.20261211.203145", fingerprint: bundleFingerprint(files), files: files.length });
    await assert.rejects(bundleRecord(path.join(dir, "nowhere-to-be-found")), /ENOENT|isn't a bundle/);

    const ledgerFile = path.join(dir, "cache/ledger.json");
    assert.deepEqual(await readLedger(ledgerFile), { signed: null, builtIn: null });
    await writeLedger({ signed: null, builtIn: { ...records[2], appBuild: "1" } }, ledgerFile);
    const recordFile = path.join(dir, "built-in-bundle.json");
    await writeFile(recordFile, JSON.stringify({ ...records[2], appBuild: "1" }));
    assert.deepEqual(await builtInRecord(recordFile), (await readLedger(ledgerFile)).builtIn);
    assert.deepEqual(await builtInRecord(path.join(dir, "App.xcarchive")), records[2]);
    // The docs-only version of the same app is refused against the built-in record.
    const docsOnly = bundleFingerprint(bundleAt("1.20261211.230030", { hashes: ["DDDDDDDD", "BBBBBBBB", "CCCCCCCC"] }));
    assert.match(nothingToUpdateProblem({ fingerprint: docsOnly, version: "1.20261211.230030", ledger: await readLedger(ledgerFile) }), /^Nothing to update/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("Signer: the refusal comes before the key is loaded; the ledger changes only after a publish; signed archives record the built-in bundle", async () => {
  const signer = await readFile(fileURLToPath(new URL("./sign-app-bundle.mjs", import.meta.url)), "utf8");
  const run = signer.slice(signer.indexOf("async function main"));
  const at = (needle) => {
    const index = run.indexOf(needle);
    assert(index > 0, `sign-app-bundle.mjs main() has ${needle}`);
    return index;
  };
  assert(at("compareManifests(local, live)") < at("nothingToUpdateProblem("));
  assert(at("nothingToUpdateProblem(") < at("const { key, pub } = await loadSigningKey();"));
  assert(at("nothingToUpdateProblem(") < at("signBundle(live"));
  assert(at("if (args.dryRun)") < at("await writeLedger("));
  assert(at("if (!check.ok)") < at("await writeLedger("));
  assert.match(signer, /"--built-in"\]/);
  const archive = await readFile(fileURLToPath(new URL("./ios-archive.mjs", import.meta.url)), "utf8");
  const main = archive.slice(archive.indexOf("async function main"));
  assert.match(main, /if \(problems\.length\) return 1;\n  if \(signed\) \{\n    const record = await recordBuiltIn\(archive\);/);
  assert.match(main, /signed = !unsigned;/);
});
