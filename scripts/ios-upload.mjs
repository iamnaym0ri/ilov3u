#!/usr/bin/env node
// Uploading an archive to App Store Connect (docs/deploy.md, step 12.1; lists/84):
//
//   node scripts/ios-upload.mjs <dir>            export <dir>/App.xcarchive, check it, upload it
//   node scripts/ios-upload.mjs --status <dir>   the processing state of <dir>'s last upload
//
// The normal way is the App Store Connect API key (scripts/lib/asc-key.mjs: the folder
// ~/.appstoreconnect/ilov3u, or $ILOV3U_ASC_DIR). Every tool's output is redacted: no key ID, no
// issuer, no JWT. With the key:
// 1. `xcodebuild -exportArchive` with ios/App/ExportOptions.plist (destination export, method
//    app-store-connect, symbols included), signed in with the key's three flags: Apple's
//    cloud-managed distribution certificate signs <dir>/export/App.ipa.
// 2. The checks on what goes up: the .ipa's App.app, extensions included, through the leak check,
//    and every bundle's app groups only BRAND.appGroup (setup 2b's lesson). A problem: no upload.
// 3. `altool --upload-package` with the same key, read from its own file (never from
//    ~/.appstoreconnect/private_keys). The app's Apple ID comes from `altool --list-apps`, matched by
//    BRAND.bundleId ($ILOV3U_ASC_APP_ID overrides). <dir>/upload.json keeps the version, the build
//    and the Delivery UUID, which `--status` reads.
// Not xcodebuild's own upload (destination upload) with the key: on 12 Dec 2026 its upload step was
// refused (401, "Account credentials have expired") right after the same key had reserved the build,
// while export + altool with that key went through.
//
// Without the key folder (the fallback): `xcodebuild -exportArchive` with destination upload and
// the Apple ID signed in to Xcode (setup 2h), as before.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BRAND } from "../shared/brand.js";
import { altoolAuthArgs, altoolLogsSince, distributionLogBundles, findAscKey, redactor, runRedacted, scrubKeyFiles, xcodebuildAuthArgs } from "./lib/asc-key.mjs";
import { defaultLeakCheck } from "./ios-archive.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const EXPORT_OPTIONS = path.join(ROOT, "ios/App/ExportOptions.plist");
export const APP_ID_ENV = "ILOV3U_ASC_APP_ID";

const plist = (file, key) => {
  const run = spawnSync("/usr/libexec/PlistBuddy", ["-c", `Print :${key}`, file], { encoding: "utf8" });
  return run.status === 0 ? run.stdout.trim() : null;
};

/** The export options for `destination` (export or upload), written next to the archive. */
export function writeExportOptions(dir, destination) {
  const file = path.join(dir, `ExportOptions-${destination}.plist`);
  fs.copyFileSync(EXPORT_OPTIONS, file);
  const set = spawnSync("/usr/libexec/PlistBuddy", ["-c", `Set :destination ${destination}`, file], { encoding: "utf8" });
  if (set.status !== 0) throw new Error(`couldn't set the destination in ${file}`);
  return file;
}

/** `xcodebuild -exportArchive`'s arguments (exported for scripts/test-asc-key.mjs). */
export const exportArgs = ({ archive, options, exportPath, auth = [] }) => [
  "-exportArchive",
  "-archivePath",
  archive,
  "-exportOptionsPlist",
  options,
  "-exportPath",
  exportPath,
  "-allowProvisioningUpdates",
  ...auth,
];

/** `altool --upload-package`'s arguments for an .ipa. */
export const uploadArgs = ({ ipa, appId, bundleId, version, build, key }) => [
  "altool",
  "--upload-package",
  ipa,
  "-t",
  "ios",
  "--apple-id",
  appId,
  "--bundle-id",
  bundleId,
  "--bundle-version",
  build,
  "--bundle-short-version-string",
  version,
  ...altoolAuthArgs(key),
  "--output-format",
  "normal",
];

/** The app's Apple ID in `altool --list-apps --output-format json` (one JSON value per app). */
export function appIdFrom(output, bundleId) {
  const values = [];
  for (let at = output.search(/[[{]/); at !== -1 && at < output.length; ) {
    const end = jsonEnd(output, at);
    if (end === -1) break;
    try {
      values.push(JSON.parse(output.slice(at, end)));
    } catch {
      // not JSON after all: skip this brace
    }
    const next = output.slice(end).search(/[[{]/);
    at = next === -1 ? -1 : end + next;
  }
  const apps = values.flatMap((v) => (Array.isArray(v) ? v : Array.isArray(v?.applications) ? v.applications : Array.isArray(v?.data) ? v.data : [v]));
  const app = apps.find((a) => (a?.bundleId ?? a?.attributes?.bundleId) === bundleId);
  return app?.id ? String(app.id) : null;
}

/** Where the JSON value starting at `at` ends (strings and nesting respected), or -1. */
function jsonEnd(text, at) {
  let depth = 0;
  let inString = false;
  for (let i = at; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (c === "\\") i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === "{" || c === "[") depth++;
    else if (c === "}" || c === "]") {
      depth--;
      if (depth === 0) return i + 1;
    }
  }
  return -1;
}

export const deliveryFrom = (output) => /Delivery UUID:\s*([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})/i.exec(output)?.[1] ?? null;
export const uploadSucceeded = (output) => /UPLOAD SUCCEEDED/.test(output);
export const buildStatusFrom = (output) => /BUILD-STATUS:\s*([A-Z_]+)/.exec(output)?.[1] ?? null;

/** The app groups in a bundle's entitlements (codesign's XML) that aren't `appGroup`. */
export function otherGroups(entitlementsXml, appGroup = BRAND.appGroup) {
  const block = /<key>com\.apple\.security\.application-groups<\/key>\s*<array>([\s\S]*?)<\/array>/.exec(entitlementsXml)?.[1] ?? "";
  return [...block.matchAll(/<string>([^<]*)<\/string>/g)].map((m) => m[1]).filter((group) => group !== appGroup);
}

function* bundles(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const full = path.join(dir, entry.name);
    if (/\.(app|appex)$/.test(entry.name)) yield full;
    yield* bundles(full);
  }
}

/** The checks on an exported .ipa: { problems, report }. Names counts only, never a group's name. */
export function checkIpa(ipa, { leakCheck = defaultLeakCheck } = {}) {
  const problems = [];
  const report = [];
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "ilov3u-ipa-"));
  try {
    const unzip = spawnSync("/usr/bin/unzip", ["-q", ipa, "-d", tmp], { encoding: "utf8" });
    const app = path.join(tmp, "Payload/App.app");
    if (unzip.status !== 0 || !fs.existsSync(app)) return { problems: [`couldn't open ${path.basename(ipa)}`], report };
    const leaks = leakCheck(app);
    report.push(`App.ipa's App.app: ${leaks.leaks} leak(s), ${leaks.allowed} allowlisted`);
    if (leaks.leaks) problems.push(`the leak check found ${leaks.leaks} in the .ipa${leaks.lines?.length ? `: ${leaks.lines.join("; ")}` : ""}`);
    let count = 0;
    let wrong = 0;
    for (const bundle of [app, ...bundles(app)]) {
      count++;
      const ent = spawnSync("/usr/bin/codesign", ["-d", "--entitlements", "-", "--xml", bundle], { encoding: "utf8" });
      const others = otherGroups(ent.stdout);
      const inOurs = ent.stdout.includes(`<string>${BRAND.appGroup}</string>`);
      if (!inOurs) problems.push(`${path.basename(bundle)} isn't in ${BRAND.appGroup}`);
      if (others.length) problems.push(`${path.basename(bundle)} lists ${others.length} other app group(s): fix the App ID in the portal (docs/deploy.md, step 1)`);
      if (!inOurs || others.length) wrong++;
    }
    report.push(`bundles: ${count}, each only in ${BRAND.appGroup}: ${wrong ? `no (${wrong})` : "yes"}`);
    if (fs.existsSync(path.join(tmp, "Symbols"))) report.push(`symbol files: ${fs.readdirSync(path.join(tmp, "Symbols")).length}`);
    else problems.push("the .ipa has no symbols (ExportOptions uploadSymbols)");
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return { problems, report };
}

const say = (line) => console.log(`ios-upload: ${line}`);

async function upload(dir) {
  const archive = path.join(dir, "App.xcarchive");
  if (!fs.existsSync(archive)) {
    say(`no App.xcarchive in ${dir}: run node scripts/ios-archive.mjs ${dir} first`);
    return 1;
  }
  const info = path.join(archive, "Info.plist");
  const version = plist(info, "ApplicationProperties:CFBundleShortVersionString");
  const build = plist(info, "ApplicationProperties:CFBundleVersion");
  const bundleId = plist(info, "ApplicationProperties:CFBundleIdentifier");
  if (bundleId !== BRAND.bundleId) {
    say(`the archive is ${bundleId}, not ${BRAND.bundleId}: not uploading`);
    return 1;
  }
  say(`${bundleId} ${version} (${build})`);

  const key = findAscKey();
  if (key.state === "unusable") {
    for (const line of key.problems) say(`the API key folder: ${line}`);
    return 1;
  }
  if (key.state === "none") {
    say("no App Store Connect API key folder: uploading with Xcode's signed-in account (the fallback)");
    const options = writeExportOptions(dir, "upload");
    const run = spawnSync("xcodebuild", exportArgs({ archive, options, exportPath: path.join(dir, "upload") }), { cwd: ROOT, stdio: ["ignore", "inherit", "inherit"] });
    return run.status === 0 ? 0 : 1;
  }

  const redact = redactor(key);
  say(`with the App Store Connect API key in ${key.dir}`);
  const since = Date.now();
  const exportPath = path.join(dir, "export");
  const records = [exportPath, info];
  try {
    return await uploadWithKey({ dir, archive, exportPath, key, redact, records, version, build, bundleId });
  } finally {
    // Apple's own records of the run hold the key ID and the issuer: redact them (asc-key.mjs).
    const { files, changed } = scrubKeyFiles([...records, ...altoolLogsSince(since)], redact);
    say(`redacted the key from ${changed} of ${files} log file(s) Apple's tools wrote`);
  }
}

async function uploadWithKey({ dir, archive, exportPath, key, redact, records, version, build, bundleId }) {
  fs.rmSync(exportPath, { recursive: true, force: true });
  const options = writeExportOptions(dir, "export");
  const exported = await runRedacted("xcodebuild", exportArgs({ archive, options, exportPath, auth: xcodebuildAuthArgs(key) }), { cwd: ROOT, redact });
  records.push(...distributionLogBundles(exported.output));
  const ipa = path.join(exportPath, "App.ipa");
  if (exported.status !== 0 || !fs.existsSync(ipa)) {
    say(`the export failed (${exported.status}): nothing uploaded`);
    return 1;
  }

  const { problems, report } = checkIpa(ipa);
  for (const line of report) say(line);
  for (const line of problems) say(`PROBLEM ${line}`);
  if (problems.length) {
    say(`${problems.length} problem(s): not uploading`);
    return 1;
  }

  let appId = process.env[APP_ID_ENV] || null;
  if (!appId) {
    const list = await runRedacted("xcrun", ["altool", "--list-apps", ...altoolAuthArgs(key), "--output-format", "json"], { redact, echo: () => {} });
    appId = appIdFrom(list.output, BRAND.bundleId);
    if (!appId) {
      say(`App Store Connect has no app with the bundle id ${BRAND.bundleId} for this key (altool --list-apps, exit ${list.status}); set ${APP_ID_ENV} to override`);
      return 1;
    }
  }

  const sent = await runRedacted("xcrun", uploadArgs({ ipa, appId, bundleId, version, build, key }), { redact });
  const deliveryId = deliveryFrom(sent.output);
  if (sent.status !== 0 || !uploadSucceeded(sent.output)) {
    say(`the upload failed (${sent.status})`);
    return 1;
  }
  fs.writeFileSync(path.join(dir, "upload.json"), `${JSON.stringify({ bundleId, version, build, deliveryId, at: new Date().toISOString() }, null, 2)}\n`);
  say(`uploaded ${version} (${build}), delivery ${deliveryId}: node scripts/ios-upload.mjs --status ${dir} shows its processing`);
  return 0;
}

async function status(dir) {
  const record = JSON.parse(fs.readFileSync(path.join(dir, "upload.json"), "utf8"));
  const key = findAscKey();
  if (key.state !== "ready") {
    say(key.state === "none" ? "--status needs the App Store Connect API key folder" : key.problems.join("; "));
    return 1;
  }
  const since = Date.now();
  const redact = redactor(key);
  const run = await runRedacted("xcrun", ["altool", "--build-status", "--delivery-id", record.deliveryId, ...altoolAuthArgs(key), "--output-format", "normal"], { redact });
  scrubKeyFiles(altoolLogsSince(since), redact);
  const state = buildStatusFrom(run.output);
  say(`${record.version} (${record.build}), delivery ${record.deliveryId}: ${state ?? "no status yet"}`);
  return run.status === 0 && state ? 0 : 1;
}

async function main(argv) {
  const statusMode = argv[0] === "--status";
  const dir = statusMode ? argv[1] : argv[0];
  if (!dir || dir.startsWith("--")) {
    console.error("usage: node scripts/ios-upload.mjs <dir> | --status <dir>");
    return 2;
  }
  return statusMode ? status(path.resolve(dir)) : upload(path.resolve(dir));
}

/** Run as a command (not imported)? Both sides as real paths, so a symlinked path (macOS's /tmp)
 * still runs it: comparing URLs skipped the command there and exited 0 without checking anything. */
function isMain() {
  try {
    return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMain()) main(process.argv.slice(2)).then((code) => process.exit(code));
