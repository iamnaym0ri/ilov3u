#!/usr/bin/env node
// The App Store archive (phase 6b) and the checks every upload needs (docs/deploy.md, step 12):
//
//   node scripts/ios-archive.mjs <dir> [--unsigned]   archive into <dir>/App.xcarchive, then check it
//   node scripts/ios-archive.mjs --check <archive>    only the checks, on an archive made before
//
// 1. `xcodebuild archive` (Release, a generic iPhone). Every target's debug info, the Swift packages'
//    too (they don't read the project's xcconfig, so the settings go on the command line), names
//    this Mac's home folder as `/~`: Swift's `-file-prefix-map`, Clang's `-ffile-prefix-map`. No
//    debug info points at a Clang module (CLANG_ENABLE_MODULE_DEBUGGING=NO; Swift's
//    `-no-clang-module-breadcrumbs`), and the Swift modules a dSYM embeds carry no compiler search
//    paths (SWIFT_SERIALIZE_DEBUGGING_OPTIONS=NO). The build folder (DerivedData) is outside the
//    home folder too, in the system's temporary folder: a dSYM's relocation file names the
//    binary's build path, which no flag maps. So the dSYMs can go up with the build and
//    Apple's crash reports come symbolicated (ios/App/ExportOptions.plist `uploadSymbols`).
//    The Rust core comes in prebuilt and stripped, its paths already mapped, with its own dSYM
//    in the xcframework (core/scripts/build-xcframework.sh, setup 2h U3), checked here like the rest.
// 2. The leak check (scripts/check-leaks.mjs --path) on the .app, extensions included, and on each
//    dSYM; and the home folder's own path, byte for byte, in none of them.
// 3. The privacy manifests: the app's, Ilov3uCore.framework's, and Capacitor's and Cordova's own.
// 4. Info.plist: ITSAppUsesNonExemptEncryption is NO (standard algorithms only; deploy.md).
// 5. A signed archive that passes: the web bundle built into it is recorded (setup 2h U2) in
//    <dir>/built-in-bundle.json and in this Mac's signing ledger (~/.cache/ilov3u-signing/), so the
//    signer refuses an over-the-air version whose files are the same as the store app's own.
//
// `--unsigned` archives with CODE_SIGNING_ALLOWED=NO (the checks need no Team ID); without it the
// archive is signed with Signing.local.xcconfig's team, ready for Organizer or `-exportArchive`. A
// signed archive passes -allowProvisioningUpdates (setup 2a): automatic signing makes or fetches the
// four bundles' profiles. It signs in to Apple with the App Store Connect API key (lists/84) when
// its folder holds one (scripts/lib/asc-key.mjs: ~/.appstoreconnect/ilov3u, or $ILOV3U_ASC_DIR),
// and xcodebuild's output is then redacted (no key ID, no issuer). Without the key, an Apple ID of
// the team signed in to Xcode (Settings → Accounts) does it, as before: the fallback.
// A signed archive needs the moderation key pinned in shared/brand.js first (phase 6d, QC6 F5):
// a build without it can't report, and App Review needs reporting (docs/deploy.md, step 2).
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BRAND } from "../shared/brand.js";
import { bundleRecord, readLedger, writeLedger } from "./lib/app-signing.mjs";
import { distributionLogBundles, findAscKey, redactor, runRedacted, scrubKeyFiles, xcodebuildAuthArgs } from "./lib/asc-key.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/** What the home folder becomes in the debug info. */
export const HOME_MAP = "/~";

/** Where the archive builds: outside the home folder (the system's per-user temporary folder). */
export const buildFolder = (tmp = os.tmpdir()) => path.join(tmp, "ilov3u-archive-build");

/** xcodebuild's arguments for the archive (exported for scripts/test-ios-guard.mjs). */
export function archiveArgs({ archivePath, home = os.homedir(), unsigned = false, derivedData = buildFolder(), auth = [] }) {
  if (derivedData.startsWith(home)) throw new Error(`the archive's build folder must be outside the home folder: ${derivedData}`);
  return [
    "-project",
    "ios/App/App.xcodeproj",
    "-scheme",
    "App",
    "-configuration",
    "Release",
    "-destination",
    "generic/platform=iOS",
    "-archivePath",
    archivePath,
    "-derivedDataPath",
    derivedData,
    `OTHER_SWIFT_FLAGS=$(inherited) -file-prefix-map ${home}=${HOME_MAP} -Xfrontend -no-clang-module-breadcrumbs`,
    `OTHER_CFLAGS=$(inherited) -ffile-prefix-map=${home}=${HOME_MAP}`,
    "CLANG_ENABLE_MODULE_DEBUGGING=NO",
    "SWIFT_SERIALIZE_DEBUGGING_OPTIONS=NO",
    "DEBUG_INFORMATION_FORMAT=dwarf-with-dsym",
    // Signed (setup 2a): automatic signing may register the App IDs and make or fetch the profiles
    // for the app and its three extensions, signed in with the API key's three flags (`auth`,
    // lists/84) or else the account Xcode has signed in for the team. An unsigned archive never
    // talks to Apple, so it never gets the key.
    ...(unsigned ? ["CODE_SIGNING_ALLOWED=NO"] : ["-allowProvisioningUpdates", ...auth]),
    "archive",
  ];
}

function* files(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* files(full);
    else if (entry.isFile()) yield full;
  }
}

/** Every file under `dir` that holds `home` (its bytes, or its name): [relative path, hits]. */
export function homeHits(dir, home = os.homedir()) {
  const needle = Buffer.from(home);
  const found = [];
  for (const file of files(dir)) {
    const bytes = fs.readFileSync(file);
    let hits = 0;
    for (let at = bytes.indexOf(needle); at !== -1; at = bytes.indexOf(needle, at + 1)) hits++;
    if (path.relative(dir, file).includes(home)) hits++;
    if (hits) found.push([path.relative(dir, file), hits]);
  }
  return found;
}

// What only a development build may hold (#285): the flow server's live stand-in, src/lib/testLive.js,
// which lib/realtime.js reaches behind import.meta.env.DEV. A release bundle with either is refused.
export const DEV_ONLY_MARKERS = Object.freeze(["ilov3u-test-live", "/__test/live"]);

/** Files in the app's web bundle (App.app/public) holding a development-only marker: [relative path, marker]. */
export function devOnlyHits(app, markers = DEV_ONLY_MARKERS) {
  const web = path.join(app, "public");
  if (!fs.existsSync(web)) return [];
  const found = [];
  for (const file of files(web)) {
    const bytes = fs.readFileSync(file);
    for (const marker of markers) if (bytes.includes(Buffer.from(marker))) found.push([path.relative(app, file), marker]);
  }
  return found;
}

/** The privacy manifests an archived app must carry; the missing ones, by path. */
export function missingManifests(app) {
  const needed = ["PrivacyInfo.xcprivacy", "Frameworks/Ilov3uCore.framework/PrivacyInfo.xcprivacy", "Frameworks/Capacitor.framework/PrivacyInfo.xcprivacy", "Frameworks/Cordova.framework/PrivacyInfo.xcprivacy"];
  return needed.filter((rel) => !fs.existsSync(path.join(app, rel)));
}

const plistValue = (plist, key) => {
  const run = spawnSync("/usr/libexec/PlistBuddy", ["-c", `Print :${key}`, plist], { encoding: "utf8" });
  return run.status === 0 ? run.stdout.trim() : null;
};

/** The checks on an archive: { problems: [...], report: [...] } (no problem: ready to upload). */
export function checkArchive(archive, { home = os.homedir(), leakCheck = defaultLeakCheck } = {}) {
  const problems = [];
  const report = [];
  const app = path.join(archive, "Products/Applications/App.app");
  if (!fs.existsSync(app)) return { problems: [`no App.app in ${archive}`], report };
  const dsymDir = path.join(archive, "dSYMs");
  const dsyms = fs.existsSync(dsymDir) ? fs.readdirSync(dsymDir).filter((name) => name.endsWith(".dSYM")) : [];
  if (!dsyms.some((name) => name.startsWith("App.app"))) problems.push("no App.app.dSYM in the archive");

  for (const [label, dir] of [["App.app", app], ...dsyms.map((name) => [`dSYMs/${name}`, path.join(dsymDir, name)])]) {
    const leaks = leakCheck(dir);
    const hits = homeHits(dir, home);
    const homeCount = hits.reduce((n, [, count]) => n + count, 0);
    report.push(`${label}: ${leaks.leaks} leak(s), ${leaks.allowed} allowlisted, home folder ${homeCount}`);
    // lists/66 U6: a dSYM's allowlisted count that moved is a note in the report, not a problem.
    for (const warning of leaks.warnings ?? []) report.push(`${label}: note: ${warning}`);
    if (leaks.leaks) problems.push(`${label}: the leak check found ${leaks.leaks}${leaks.lines?.length ? `: ${leaks.lines.join("; ")}` : ""}`);
    if (homeCount) problems.push(`${label}: this Mac's home folder in ${hits.map(([file, n]) => `${file} (${n})`).join(", ")}`);
  }
  for (const missing of missingManifests(app)) problems.push(`App.app: no ${missing}`);
  const devOnly = devOnlyHits(app);
  report.push(`development-only code in the web bundle: ${devOnly.length}`);
  for (const [file, marker] of devOnly) problems.push(`App.app/${file}: development-only code (${marker})`);
  for (const manifest of ["PrivacyInfo.xcprivacy", "Frameworks/Ilov3uCore.framework/PrivacyInfo.xcprivacy"]) {
    const file = path.join(app, manifest);
    if (fs.existsSync(file) && plistValue(file, "NSPrivacyTracking") !== "false") problems.push(`App.app/${manifest}: NSPrivacyTracking isn't false`);
  }
  if (plistValue(path.join(app, "Info.plist"), "ITSAppUsesNonExemptEncryption") !== "false") problems.push("App.app/Info.plist: ITSAppUsesNonExemptEncryption isn't NO");
  report.push(`privacy manifests: ${4 - missingManifests(app).length}/4; dSYMs: ${dsyms.length}`);
  return { problems, report };
}

/** check-leaks --path on one directory: { leaks, allowed, lines } (lines name places and labels only). */
export function defaultLeakCheck(dir) {
  const run = spawnSync(process.execPath, [path.join(ROOT, "scripts/check-leaks.mjs"), "--path", dir], { cwd: ROOT, encoding: "utf8" });
  const line = run.stdout.split("\n").find((l) => l.startsWith("check-leaks:")) ?? "";
  const leaks = Number(/(\d+) leak\(s\)/.exec(line)?.[1] ?? NaN);
  const allowed = Number(/(\d+) allowlisted/.exec(line)?.[1] ?? 0);
  // Its LEAK lines name the place and the label only, never the matched text.
  const lines = run.stdout.split("\n").filter((l) => l.startsWith("LEAK ")).map((l) => l.slice(5));
  const warnings = run.stdout.split("\n").filter((l) => l.startsWith("WARNING ")).map((l) => l.slice(8));
  if (!Number.isFinite(leaks)) return { leaks: 1, allowed, lines: [(run.stderr || run.stdout).trim().slice(0, 300)], warnings };
  return { leaks, allowed, lines, warnings };
}

/** What an upload needs pinned in shared/brand.js before it is archived (exported for test-ios-guard). */
export function releasePinIssues(brand = BRAND) {
  const issues = [];
  if (!/^[A-Za-z0-9_-]{43}$/.test(brand.moderation?.publicKey ?? ""))
    issues.push("shared/brand.js: BRAND.moderation.publicKey isn't pinned: run keygen.mjs and pin its public key first (docs/deploy.md, step 2)");
  return issues;
}

/** Records the archive's built-in web bundle next to it and in the signing ledger (step 5). */
export async function recordBuiltIn(archive, { ledgerFile } = {}) {
  const app = path.join(archive, "Products/Applications/App.app");
  const record = {
    ...(await bundleRecord(archive)),
    appVersion: plistValue(path.join(app, "Info.plist"), "CFBundleShortVersionString"),
    appBuild: plistValue(path.join(app, "Info.plist"), "CFBundleVersion"),
    at: new Date().toISOString(),
  };
  fs.writeFileSync(path.join(path.dirname(archive), "built-in-bundle.json"), `${JSON.stringify(record, null, 2)}\n`);
  const ledger = await readLedger(ledgerFile);
  await writeLedger({ ...ledger, builtIn: record }, ledgerFile);
  return record;
}

/** How a signed archive or upload signs in to Apple: { auth, redact, note } or { problems }. */
export function appleSignIn({ find = findAscKey } = {}) {
  const key = find();
  if (key.state === "unusable") return { problems: key.problems };
  if (key.state === "ready") return { key, auth: xcodebuildAuthArgs(key), redact: redactor(key), note: `signing in to Apple with the App Store Connect API key in ${key.dir}` };
  return { auth: [], note: "no App Store Connect API key folder: Xcode's signed-in account signs in (the fallback)" };
}

async function main(argv) {
  let archive;
  let signed = false;
  if (argv[0] === "--check") {
    archive = path.resolve(argv[1] ?? "");
  } else {
    const dir = argv.find((a) => !a.startsWith("--"));
    if (!dir) {
      console.error("usage: node scripts/ios-archive.mjs <dir> [--unsigned] | --check <archive>");
      return 2;
    }
    const unsigned = argv.includes("--unsigned");
    signed = !unsigned;
    const pins = releasePinIssues();
    if (pins.length && !unsigned) {
      for (const line of pins) console.error(`ios-archive: ${line}`);
      return 1;
    }
    for (const line of pins) console.log(`ios-archive: note (unsigned, not for upload): ${line}`);
    const signIn = unsigned ? { auth: [] } : appleSignIn();
    if (signIn.problems) {
      for (const line of signIn.problems) console.error(`ios-archive: the API key folder: ${line}`);
      return 1;
    }
    if (signIn.note) console.log(`ios-archive: ${signIn.note}`);
    fs.mkdirSync(dir, { recursive: true });
    archive = path.join(path.resolve(dir), "App.xcarchive");
    const args = archiveArgs({ archivePath: archive, unsigned, auth: signIn.auth });
    const run = signIn.redact
      ? await runRedacted("xcodebuild", args, { cwd: ROOT, redact: signIn.redact })
      : spawnSync("xcodebuild", args, { cwd: ROOT, stdio: ["ignore", "inherit", "inherit"] });
    // Apple's own records of a keyed run hold the key ID and the issuer (scripts/lib/asc-key.mjs).
    if (signIn.redact) scrubKeyFiles([path.join(archive, "Info.plist"), ...distributionLogBundles(run.output)], signIn.redact);
    if (run.status !== 0) {
      console.error(`ios-archive: xcodebuild failed (${run.status})`);
      return 1;
    }
  }
  const { problems, report } = checkArchive(archive);
  for (const line of report) console.log(`ios-archive: ${line}`);
  for (const line of problems) console.log(`ios-archive: PROBLEM ${line}`);
  console.log(problems.length ? `ios-archive: ${problems.length} problem(s): don't upload` : "ios-archive: ready to upload, symbols included");
  if (problems.length) return 1;
  if (signed) {
    const record = await recordBuiltIn(archive);
    console.log(`ios-archive: built-in web bundle ${record.version} (${record.files} files, build ${record.appBuild}) recorded for the signer`);
  }
  return 0;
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
