// The App Store Connect API key (lists/84): finding it, never showing it, and the archive and
// upload scripts that pass it. Every test uses a throwaway folder; none reads the real one.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { altoolAuthArgs, altoolLogsSince, ascDir, defaultAscDir, distributionLogBundles, findAscKey, redactor, runRedacted, scrubKeyFiles, trimIssuer, xcodebuildAuthArgs } from "./lib/asc-key.mjs";
import { appleSignIn, archiveArgs } from "./ios-archive.mjs";
import { appIdFrom, buildStatusFrom, deliveryFrom, exportArgs, otherGroups, uploadArgs, uploadSucceeded } from "./ios-upload.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const KEY_ID = "TESTKEY123";
const ISSUER = "0a1b2c3d-4e5f-6a7b-8c9d-0e1f2a3b4c5d";

function folder(t, { p8s = [`AuthKey_${KEY_ID}.p8`], issuer = `${ISSUER}\n`, dirMode = 0o700, fileMode = 0o600 } = {}) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "asc-key-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const dir = path.join(base, "ilov3u");
  fs.mkdirSync(dir);
  for (const name of p8s) fs.writeFileSync(path.join(dir, name), "not a real key\n", { mode: fileMode });
  if (issuer != null) fs.writeFileSync(path.join(dir, "issuer.txt"), issuer, { mode: fileMode });
  for (const name of fs.readdirSync(dir)) fs.chmodSync(path.join(dir, name), fileMode);
  fs.chmodSync(dir, dirMode);
  return dir;
}

const shows = (text) => text.includes(KEY_ID) || text.toLowerCase().includes(ISSUER);

test("the key folder is ~/.appstoreconnect/ilov3u unless ILOV3U_ASC_DIR names another", () => {
  assert.equal(defaultAscDir("/Users/x"), "/Users/x/.appstoreconnect/ilov3u");
  assert.equal(ascDir({}, "/Users/x"), "/Users/x/.appstoreconnect/ilov3u");
  assert.equal(ascDir({ ILOV3U_ASC_DIR: "/elsewhere" }, "/Users/x"), "/elsewhere");
});

test("a ready key: its ID from the file name, the issuer trimmed of a BOM, CRLF and spaces", (t) => {
  const dir = folder(t, { issuer: `﻿  ${ISSUER.toUpperCase()}\r\n\r\n` });
  const key = findAscKey({ dir });
  assert.equal(key.state, "ready");
  assert.equal(key.keyId, KEY_ID);
  assert.equal(key.issuer, ISSUER.toUpperCase());
  assert.equal(key.keyPath, path.join(dir, `AuthKey_${KEY_ID}.p8`));
  assert.equal(trimIssuer(`﻿${ISSUER}\r\n`), ISSUER);
});

test("no folder, or neither file in it: none, so the scripts fall back to Xcode's account", (t) => {
  assert.deepEqual(findAscKey({ dir: path.join(os.tmpdir(), "asc-key-missing-folder") }), { state: "none" });
  const dir = folder(t, { p8s: [], issuer: null });
  fs.writeFileSync(path.join(dir, ".DS_Store"), "");
  assert.deepEqual(findAscKey({ dir }), { state: "none" });
});

test("a wrong folder is unusable, and its problems never show the key ID or the issuer", (t) => {
  const cases = [
    [{ p8s: [`AuthKey_${KEY_ID}.p8`, "AuthKey_OTHER99999.p8"] }, /exactly one \.p8 \(it has 2\)/],
    [{ p8s: ["mykey.p8"] }, /AuthKey_<key id>\.p8/],
    [{ issuer: null }, /no issuer\.txt/],
    [{ issuer: " \r\n" }, /issuer\.txt is empty/],
    [{ issuer: "not-a-uuid\n" }, /doesn't hold an Issuer ID/],
    [{ p8s: [], issuer: `${ISSUER}\n` }, /exactly one \.p8 \(it has 0\)/],
    [{ dirMode: 0o755 }, /must be 700/],
    [{ fileMode: 0o644 }, /must be 600/],
  ];
  for (const [options, problem] of cases) {
    const key = findAscKey({ dir: folder(t, options) });
    assert.equal(key.state, "unusable", JSON.stringify(options));
    assert.ok(key.problems.some((p) => problem.test(p)), `${problem}: ${key.problems.join("; ")}`);
    assert.ok(!shows(key.problems.join(" ")));
  }
});

test("the flags: xcodebuild's three, altool's with the key's own file (never private_keys)", (t) => {
  const key = findAscKey({ dir: folder(t) });
  assert.deepEqual(xcodebuildAuthArgs(key), ["-authenticationKeyPath", key.keyPath, "-authenticationKeyID", KEY_ID, "-authenticationKeyIssuerID", ISSUER]);
  assert.deepEqual(altoolAuthArgs(key), ["--apiKey", KEY_ID, "--apiIssuer", ISSUER, "--p8-file-path", key.keyPath]);
  assert.ok(path.isAbsolute(key.keyPath));
});

test("redaction takes out the key ID, the issuer (any case) and any JWT", () => {
  const redact = redactor({ keyId: KEY_ID, issuer: ISSUER });
  const jwt = "eyJhbGciOiJFUzI1NiJ9.eyJpc3MiOiJ4eHh4eHgifQ.c2lnbmF0dXJlc2lnbmF0dXJl";
  const out = redact(`-authenticationKeyID ${KEY_ID} -authenticationKeyIssuerID ${ISSUER.toUpperCase()} AuthKey_${KEY_ID}.p8 Bearer ${jwt}`);
  assert.equal(out, "-authenticationKeyID [key-id] -authenticationKeyIssuerID [issuer] AuthKey_[key-id].p8 Bearer [jwt]");
});

test("runRedacted shows and returns a tool's output (stdout and stderr) already redacted", async () => {
  const shown = [];
  const script = `console.log("id ${KEY_ID}"); console.error("issuer ${ISSUER}"); process.stdout.write("last ${KEY_ID}")`;
  const run = await runRedacted(process.execPath, ["-e", script], { redact: redactor({ keyId: KEY_ID, issuer: ISSUER }), echo: (l) => shown.push(l) });
  assert.equal(run.status, 0);
  assert.deepEqual([...shown].sort(), ["id [key-id]", "issuer [issuer]", "last [key-id]"]);
  assert.ok(!shows(run.output) && !shows(shown.join("\n")));
});

test("a signed archive passes the key's flags after -allowProvisioningUpdates; an unsigned one never gets them", (t) => {
  const key = findAscKey({ dir: folder(t) });
  const auth = xcodebuildAuthArgs(key);
  const signed = archiveArgs({ archivePath: "/tmp/x/App.xcarchive", home: "/Users/x", derivedData: "/tmp/b", auth });
  const at = signed.indexOf("-allowProvisioningUpdates");
  assert.deepEqual(signed.slice(at + 1, at + 7), auth);
  assert.equal(signed.at(-1), "archive");
  const unsigned = archiveArgs({ archivePath: "/tmp/x/App.xcarchive", home: "/Users/x", derivedData: "/tmp/b", unsigned: true, auth });
  assert.ok(!unsigned.includes("-authenticationKeyPath") && !unsigned.includes("-allowProvisioningUpdates"));
  assert.deepEqual(archiveArgs({ archivePath: "/a", home: "/Users/x", derivedData: "/tmp/b" }).filter((a) => a.startsWith("-authentication")), []);
});

test("appleSignIn: the key when ready (redacted), Xcode's account when none, a stop when unusable", (t) => {
  const ready = findAscKey({ dir: folder(t) });
  const withKey = appleSignIn({ find: () => ready });
  assert.deepEqual(withKey.auth, xcodebuildAuthArgs(ready));
  assert.equal(withKey.redact(`x ${KEY_ID}`), "x [key-id]");
  assert.ok(!shows(withKey.note));
  const fallback = appleSignIn({ find: () => ({ state: "none" }) });
  assert.deepEqual(fallback.auth, []);
  assert.match(fallback.note, /Xcode's signed-in account/);
  assert.deepEqual(appleSignIn({ find: () => ({ state: "unusable", problems: ["p"] }) }), { problems: ["p"] });
});

test("the upload: export with the key, then altool --upload-package with the archive's version and build", (t) => {
  const key = findAscKey({ dir: folder(t) });
  const ex = exportArgs({ archive: "/d/App.xcarchive", options: "/d/ExportOptions-export.plist", exportPath: "/d/export", auth: xcodebuildAuthArgs(key) });
  assert.deepEqual(ex.slice(0, 8), ["-exportArchive", "-archivePath", "/d/App.xcarchive", "-exportOptionsPlist", "/d/ExportOptions-export.plist", "-exportPath", "/d/export", "-allowProvisioningUpdates"]);
  assert.deepEqual(ex.slice(8), xcodebuildAuthArgs(key));
  assert.deepEqual(exportArgs({ archive: "/a", options: "/o", exportPath: "/e" }).slice(-1), ["-allowProvisioningUpdates"], "the fallback: no key flags");
  const up = uploadArgs({ ipa: "/d/export/App.ipa", appId: "123", bundleId: "love.ilov3u.app", version: "1.0", build: "2", key });
  assert.deepEqual(up.slice(0, 3), ["altool", "--upload-package", "/d/export/App.ipa"]);
  for (const [flag, value] of [["-t", "ios"], ["--apple-id", "123"], ["--bundle-id", "love.ilov3u.app"], ["--bundle-version", "2"], ["--bundle-short-version-string", "1.0"], ["--p8-file-path", key.keyPath]])
    assert.equal(up[up.indexOf(flag) + 1], value, flag);
  assert.ok(!up.join(" ").includes("private_keys"));
});

test("reading altool: the app's Apple ID by bundle id, the Delivery UUID, success and the build status", () => {
  const list = `Running altool at path '/x/altool'...\n2026-12-12 INFO: [ContentDelivery.Uploader.1] listing\n{"id":"111","bundleId":"other.app","name":"Other {x}","appStoreVersions":[{"id":"v"}]}\n{"id":"1234567890","bundleId":"love.ilov3u.app","name":"ilov3u"}\n`;
  assert.equal(appIdFrom(list, "love.ilov3u.app"), "1234567890");
  assert.equal(appIdFrom(`{"applications":[{"id":"9","bundleId":"love.ilov3u.app"}]}`, "love.ilov3u.app"), "9");
  assert.equal(appIdFrom(`{"data":[{"id":"8","attributes":{"bundleId":"love.ilov3u.app"}}]}`, "love.ilov3u.app"), "8");
  assert.equal(appIdFrom(list, "love.missing.app"), null);
  const sent = "UPLOAD SUCCEEDED with no errors, 1 warning\nDelivery UUID: 11111111-2222-4333-8444-555555555555\n";
  assert.equal(deliveryFrom(sent), "11111111-2222-4333-8444-555555555555");
  assert.ok(uploadSucceeded(sent) && !uploadSucceeded("UPLOAD FAILED"));
  assert.equal(buildStatusFrom("= BUILD-STATUS: VALID\n= PROCESSING-WARNINGS:\n"), "VALID");
  assert.equal(buildStatusFrom("nothing"), null);
});

test("the .ipa check: app groups other than ilov3u's are counted, never named", () => {
  const xml = (groups) => `<plist><dict><key>com.apple.security.application-groups</key><array>${groups.map((g) => `<string>${g}</string>`).join("")}</array></dict></plist>`;
  assert.deepEqual(otherGroups(xml(["group.love.ilov3u.app"]), "group.love.ilov3u.app"), []);
  assert.deepEqual(otherGroups(xml(["group.love.ilov3u.app", "group.other.app"]), "group.love.ilov3u.app"), ["group.other.app"]);
  assert.deepEqual(otherGroups("<plist/>", "group.love.ilov3u.app"), []);
  const src = fs.readFileSync(path.join(ROOT, "scripts/ios-upload.mjs"), "utf8");
  assert.match(src, /lists \$\{others\.length\} other app group\(s\)/);
  assert.ok(!/\$\{others(?!\.length)/.test(src), "no group's name in a message");
});

test("neither script ever writes the key ID, the issuer or the key's path into a message", () => {
  for (const file of ["scripts/ios-archive.mjs", "scripts/ios-upload.mjs", "scripts/lib/asc-key.mjs"]) {
    const src = fs.readFileSync(path.join(ROOT, file), "utf8");
    assert.ok(!/\$\{key\.(keyId|issuer|keyPath)\}/.test(src), `${file}: a template with the key`);
    assert.ok(!/console\.(log|error)\([^)]*key\.(keyId|issuer|keyPath)/.test(src), `${file}: logs the key`);
    const code = src.split("\n").filter((line) => !line.trim().startsWith("//")).join("\n");
    assert.ok(!/set -x/.test(code), `${file}: shell tracing`);
  }
  const ignore = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8").split("\n");
  for (const rule of ["*.p8", "AuthKey_*", "issuer.txt"]) assert.ok(ignore.includes(rule), `.gitignore: ${rule}`);
});

test("Apple's own records of a run are rewritten with the key redacted: logs, an XML Info.plist; never an .ipa", (t) => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "asc-scrub-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const write = (rel, text) => (fs.mkdirSync(path.dirname(path.join(base, rel)), { recursive: true }), fs.writeFileSync(path.join(base, rel), text, { mode: 0o600 }));
  const jwt = "eyJhbGciOiJFUzI1NiJ9.eyJpc3MiOiJ4eHh4eHgifQ.c2lnbmF0dXJlc2lnbmF0dXJl";
  write("export/Packaging.log", `key ${KEY_ID} issuer ${ISSUER} token ${jwt}\n`);
  write("export/App.ipa", `PK binary ${KEY_ID}`);
  write("App.xcarchive/Info.plist", `<?xml version="1.0"?>\n<plist><dict><key>providerId</key><string>${ISSUER}</string></dict></plist>\n`);
  write("App_x.xcdistributionlogs/IDEDistributionPipeline.log", `API Key <identifier: ${KEY_ID}; issuer: ${ISSUER.toUpperCase()}>\n`);
  write("altool/com.apple.itunes.altool_1.txt", `--apiKey ${KEY_ID}\n`);
  const redact = redactor({ keyId: KEY_ID, issuer: ISSUER });
  const result = scrubKeyFiles([path.join(base, "export"), path.join(base, "App.xcarchive/Info.plist"), path.join(base, "App_x.xcdistributionlogs"), ...altoolLogsSince(0, path.join(base, "altool"))], redact);
  assert.deepEqual(result, { files: 4, changed: 4 });
  for (const rel of ["export/Packaging.log", "App.xcarchive/Info.plist", "App_x.xcdistributionlogs/IDEDistributionPipeline.log", "altool/com.apple.itunes.altool_1.txt"]) {
    const text = fs.readFileSync(path.join(base, rel), "utf8");
    assert.ok(!shows(text) && !text.includes(jwt), rel);
    assert.equal(fs.statSync(path.join(base, rel)).mode & 0o777, 0o600, `${rel} keeps its mode`);
  }
  assert.match(fs.readFileSync(path.join(base, "App.xcarchive/Info.plist"), "utf8"), /<string>\[issuer\]<\/string>/, "still a valid plist string");
  assert.equal(fs.readFileSync(path.join(base, "export/App.ipa"), "utf8"), `PK binary ${KEY_ID}`, "the .ipa is never rewritten");
  assert.deepEqual(distributionLogBundles(`x [MT] IDEDistribution: Created bundle at path "/var/T/App_2026.xcdistributionlogs".\n`), ["/var/T/App_2026.xcdistributionlogs"]);
  assert.deepEqual(altoolLogsSince(Date.now() + 60_000, path.join(base, "altool")), []);
});

test("deploy.md 12.1: the key is the normal way, Xcode's account the fallback, and how to replace a revoked key", () => {
  const doc = fs.readFileSync(path.join(ROOT, "docs/deploy.md"), "utf8");
  const step = doc.slice(doc.indexOf("1. **Uploading a build, with its symbols**"), doc.indexOf("2. **The review invite**"));
  assert.match(step, /\*\*The normal way is the App Store Connect API key\*\*/);
  assert.match(step, /node scripts\/ios-upload\.mjs <dir>/);
  assert.match(step, /\*\*The fallback\*\*, with no key folder: Xcode/);
  assert.match(step, /\*\*If the key is ever revoked or lost\*\*/);
  assert.match(step, /Cloud signing permission error/);
  assert.ok(!/AuthKey_[A-Z0-9]{10}\.p8/.test(doc), "no real key ID in the docs");
});
