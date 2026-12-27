// The iOS project's guard: fails when ios/ picks up something it must never ship.
//   - the private `suspend` selector, or any `itms-services` (sideload install) link;
//   - background audio (UIBackgroundModes audio) or any background mode at all;
//   - a Team ID: a DEVELOPMENT_TEAM value, or a 10-character team id in a signing setting,
//     anywhere except the git-ignored Signing.local.xcconfig;
//   - a source-app identity entry (<personal-N> in the leak-check words file, when it is present);
//   - ids that disagree with shared/brand.js (bundle ids, app group, Keychain services), Keychain
//     names the extensions read that differ from the ones the app writes, or a passkey or link domain
//     other than the brand's.
// It reads the tracked files under ios/ (git ls-files), so build output never counts.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { BRAND } from "../shared/brand.js";
import { loadWords, scanBuffer } from "./check-leaks.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const files = spawnSync("git", ["ls-files", "-z", "--", "ios"], { cwd: root }).stdout.toString().split("\0").filter(Boolean);
const read = (file) => fs.readFileSync(path.join(root, file));
const text = (file) => read(file).toString("utf8");
const isText = (file) => !/\.(png|jpe?g|caf|ttf|otf|woff2?)$/i.test(file);

test("ios/ is tracked and has the four targets' folders", () => {
  for (const dir of ["ios/App/App/", "ios/App/NotificationService/", "ios/App/NotificationContent/", "ios/App/Widgets/", "ios/App/Shared/"])
    assert(files.some((f) => f.startsWith(dir)), `${dir} is in the repo`);
});

test("No private suspend selector and no sideload install links", () => {
  for (const file of files.filter(isText)) {
    const s = text(file);
    assert(!/#selector\s*\(\s*[\w.]*suspend\s*\)/.test(s), `${file}: the private suspend selector`);
    assert(!/sendAction\s*\([^)]*suspend/.test(s), `${file}: sending suspend`);
    assert(!/itms-services/i.test(s), `${file}: an itms-services link`);
    assert(!/\binstallUpdate\b/.test(s), `${file}: the sideload installUpdate path`);
  }
});

test("No background modes (background audio included)", () => {
  for (const file of files.filter((f) => /\.plist$/.test(f))) {
    const s = text(file);
    assert(!/UIBackgroundModes/.test(s), `${file}: UIBackgroundModes`);
    assert(!/<string>audio<\/string>/.test(s), `${file}: an audio background mode`);
  }
});

test("No Team ID in the repository (it lives in the git-ignored Signing.local.xcconfig)", () => {
  assert(!files.includes("ios/App/Config/Signing.local.xcconfig"), "Signing.local.xcconfig is never committed");
  const ignored = spawnSync("git", ["check-ignore", "-q", "ios/App/Config/Signing.local.xcconfig"], { cwd: root });
  assert.equal(ignored.status, 0, "Signing.local.xcconfig is git-ignored");
  for (const file of files.filter(isText)) {
    const s = text(file);
    // DEVELOPMENT_TEAM may appear only empty (the example, the labs' "no team" setting).
    for (const m of s.matchAll(/DEVELOPMENT_TEAM["']?\s*(?:=|\]\s*=)\s*("?)([^";\n]*)\1/g))
      assert.equal(m[2].trim(), "", `${file}: DEVELOPMENT_TEAM has a value`);
    for (const m of s.matchAll(/(?:TeamIdentifier|teamID|APNS_TEAM_ID|com\.apple\.developer\.team-identifier)\W{0,40}([A-Z0-9]{10})\b/g))
      assert.fail(`${file}: a team id (${m[1].length} characters)`);
  }
  assert(!files.some((f) => /\.(mobileprovision|p12|p8|cer|certSigningRequest)$/i.test(f)), "no profiles or certificates");
});

test("No source-app identity words in ios/ (the leak check's <personal-N> entries)", (t) => {
  let words;
  try {
    words = loadWords().filter((w) => /^<personal-\d+>$/.test(w.label));
  } catch {
    t.skip("the identity words file isn't on this machine (the leak check fails closed on its own)");
    return;
  }
  const allow = JSON.parse(fs.readFileSync(path.join(root, "scripts/leak-allowlist.json"), "utf8"));
  const hits = [];
  for (const file of files) {
    for (const { label } of [...scanBuffer(file, words), ...scanBuffer(read(file), words)]) {
      if (!allow.some((a) => a.file === file && a.label === label)) hits.push(`${file} ${label}`);
    }
  }
  assert.deepEqual(hits, []);
});

test("The project's ids match shared/brand.js", () => {
  const pbx = text("ios/App/App.xcodeproj/project.pbxproj");
  const ids = new Set([...pbx.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = "?([^";]+)"?;/g)].map((m) => m[1]));
  assert.deepEqual([...ids].sort(), [BRAND.bundleId, `${BRAND.bundleId}.notecard`, `${BRAND.bundleId}.notifications`, `${BRAND.bundleId}.widgets`].sort());
  for (const file of files.filter((f) => /\.entitlements$/.test(f))) {
    const groups = [...text(file).matchAll(/<string>(group\.[^<]+)<\/string>/g)].map((m) => m[1]);
    assert.deepEqual(groups, [BRAND.appGroup], `${file}: the app group`);
  }
  const swift = files.filter((f) => f.endsWith(".swift") && f.startsWith("ios/App/")).map(text).join("\n");
  for (const m of swift.matchAll(/"(group\.[\w.]+)"/g)) assert.equal(m[1], BRAND.appGroup, "every app group in Swift");
  for (const m of swift.matchAll(/(?:Service|service)\w*\s*=\s*"([\w.-]+)"/g))
    assert(m[1].startsWith(`${BRAND.bundleId}.`), `a Keychain service under ${BRAND.bundleId}.*: ${m[1]}`);
  const info = text("ios/App/App/Info.plist");
  assert(info.includes(`<string>${BRAND.urlScheme}</string>`), "the URL scheme");
  assert(!/INAlternativeAppNames/.test(info), "no alternative app names");
  assert.equal((info.match(/ITSAppUsesNonExemptEncryption/g) ?? []).length, 1, "the encryption answer once (phase 6b; checked below)");
  // Phase 6a: Debug pushes through Apple's sandbox, Release through production.
  assert.match(text("ios/App/App/App.entitlements"), /<key>aps-environment<\/key>\s*<string>\$\(ILOV3U_APS_ENVIRONMENT\)<\/string>/);
  const xcconfig = text("ios/App/Config/Base.xcconfig");
  assert.match(xcconfig, /^ILOV3U_APS_ENVIRONMENT = development$/m);
  assert.match(xcconfig, /^ILOV3U_APS_ENVIRONMENT\[config=Release\] = production$/m);
  // The server is told the same environment with the token: from the build, never the web bundle's mode.
  assert.match(info, /<key>Ilov3uPushEnvironment<\/key>\s*<string>\$\(ILOV3U_APS_ENVIRONMENT\)<\/string>/);
  assert.match(text("ios/App/App/ToolsPlugin.swift"), /"pushEnvironment"[^\]]*\]\.map/);
  const native = fs.readFileSync(path.join(root, "src/lib/native.js"), "utf8");
  assert.match(native, /pushEnvironment\(\)\s*\.then\(\(env\) => api\(`\/devices\/\$\{id\}\/push`/);
});

// Phase 2d: the extension key is written by the app (Ilov3uKit AppKeychain) and read by the widgets
// and the notification extension (App/Shared/Shared.swift, which can't link the app's code): the
// same service, account, group and prefix on both sides. Passkeys and invite links name the domain.
test("The Keychain names the extensions read match the ones the app writes; passkeys and links use the brand's domain", () => {
  const kit = fs.readFileSync(path.join(root, "ios/Core/Sources/Ilov3uKit/AppKeychain.swift"), "utf8");
  const shared = fs.readFileSync(path.join(root, "ios/App/Shared/Shared.swift"), "utf8");
  const constant = (name) => kit.match(new RegExp(`static let ${name} = "([^"]+)"`))?.[1];
  assert.equal(constant("sharedGroup"), BRAND.appGroup);
  const service = constant("extensionService");
  const account = kit.match(/CoreKeyItem\(service: extensionService, account: "([^"]+)"/)?.[1];
  assert.ok(service && account, "AppKeychain names the extension key's item");
  assert.match(shared, new RegExp(`kSecAttrService as String: "${service.replace(/\./g, "\\.")}"`), "Shared.swift reads the same service");
  assert.match(shared, new RegExp(`kSecAttrAccount as String: "${account}"`), "and the same account");
  assert.match(shared, /kSecAttrAccessGroup as String: AppGroup\.id/, "in the shared group");
  assert.match(shared, /static let id = "([^"]+)"/);
  assert.equal(shared.match(/static let id = "([^"]+)"/)[1], BRAND.appGroup);
  assert.ok(kit.includes('hasPrefix("ilu_")') && shared.includes('hasPrefix("ilu_")'), "both check the server's ilu_ prefix");
  const server = fs.readFileSync(path.join(root, "server/auth/tokens.js"), "utf8");
  assert.match(server, /ilu_/, "the server issues ilu_ keys");

  const entitlements = text("ios/App/App/App.entitlements");
  assert.match(entitlements, new RegExp(`<string>webcredentials:${BRAND.domain.replace(/\./g, "\\.")}</string>`));
  assert.match(entitlements, new RegExp(`<string>applinks:${BRAND.domain.replace(/\./g, "\\.")}</string>`));
  assert.match(entitlements, /<key>com\.apple\.developer\.applesignin<\/key>\s*<array>\s*<string>Default<\/string>/);
  const auth = fs.readFileSync(path.join(root, "ios/Core/Sources/Ilov3uAuth/AuthRequests.swift"), "utf8");
  assert.equal(auth.match(/static let relyingParty = "([^"]+)"/)?.[1], BRAND.domain, "the passkey relying party");
});

// Phase 3e (QC F7): a Release build's extensions use only the brand's API host(s), from one config
// value; the recovery code never passes through the page; the extension key goes in a header only.
test("Release extensions are pinned to the brand's API host; the recovery code stays native", () => {
  const xcconfig = text("ios/App/Config/Base.xcconfig");
  const hosts = xcconfig.match(/^ILOV3U_API_HOSTS = (.+)$/m)?.[1].trim().split(/\s+/);
  assert.ok(hosts?.length, "ILOV3U_API_HOSTS is set");
  for (const host of hosts) assert(host === BRAND.domain || host.endsWith(`.${BRAND.domain}`), `${host} is the brand's`);
  for (const plist of ["ios/App/App/Info.plist", "ios/App/NotificationService/NotificationService-Info.plist", "ios/App/NotificationContent/NotificationContent-Info.plist", "ios/App/Widgets/Widgets-Info.plist"])
    assert.match(text(plist), /<key>Ilov3uApiHosts<\/key>\s*<string>\$\(ILOV3U_API_HOSTS\)<\/string>/, plist);
  const shared = text("ios/App/Shared/Core.swift");
  assert.match(shared, /#if DEBUG\s+return nil\s+#else\s+return CoreHostConfig\.configuredApiHosts\(\)\s+#endif/, "Release reads the list");
  // Phase 6a: a Release extension's root is pinned (never read from the App Group), and the app
  // takes no other host from the page.
  assert.match(shared, /extensionApiBase\(allowedHosts: allowedApiHosts\)/);
  assert(!/sharedApiBase\(/.test(shared), "the extensions never read the App Group's root directly");
  const plugin = text("ios/App/App/CorePlugin.swift");
  assert.match(plugin, /rememberApiBase\(apiBase, allowedHosts: RustCore\.allowedApiHosts\)/);
  assert.match(plugin, /if let base, base != apiBase, RustCore\.allowedApiHosts\.map\(\{ CoreHostConfig\.allowedApiBase\(base, hosts: \$0\) \}\) \?\? true \{/);
  // The page asks; the sheet is native; a code from the page is refused.
  assert.match(plugin, /@objc func restoreTyped/);
  assert.match(plugin, /guard call\.getValue\("code"\) == nil else/);
  assert(!/getString\("code"\)/.test(plugin), "CorePlugin never reads a code from the page");
  const gate = fs.readFileSync(path.join(root, "src/world/onboarding/AccountGate.jsx"), "utf8");
  assert(!/<input[^>]*onboard-code|setCode\(/.test(gate), "no recovery-code field in the page");
  const core = fs.readFileSync(path.join(root, "src/lib/core.js"), "utf8");
  assert.match(core, /restore: async \(accountId\) => status\(await call\("restore", \{ accountId \}\)\)/);
});

test("An App Store export uploads its symbols, and nothing in them names this Mac", async () => {
  // Phase 6a kept the dSYMs here (they carried this Mac's paths). Phase 6b maps every path under
  // the home folder in Release (Base.xcconfig, and scripts/ios-archive.mjs for the Swift packages),
  // so the symbols go up and Apple's crash reports come symbolicated. ios-archive.mjs checks each
  // dSYM before an upload.
  const options = text("ios/App/ExportOptions.plist");
  assert.match(options, /<key>method<\/key>\s*<string>app-store-connect<\/string>/);
  assert.match(options, /<key>uploadSymbols<\/key>\s*<true\/>/);
  assert(!/<key>teamID<\/key>/.test(options), "the Team ID stays in Signing.local.xcconfig");

  const base = text("ios/App/Config/Base.xcconfig");
  assert.match(base, /^OTHER_SWIFT_FLAGS\[config=Release\] = .*-file-prefix-map \$\(HOME\)=\/~ -Xfrontend -no-clang-module-breadcrumbs$/m);
  assert.match(base, /^OTHER_CFLAGS\[config=Release\] = .*-ffile-prefix-map=\$\(HOME\)=\/~$/m);
  assert.match(base, /^CLANG_ENABLE_MODULE_DEBUGGING\[config=Release\] = NO$/m);
  assert.match(base, /^SWIFT_SERIALIZE_DEBUGGING_OPTIONS\[config=Release\] = NO$/m);

  const { archiveArgs, buildFolder, HOME_MAP, releasePinIssues } = await import("./ios-archive.mjs");
  // Phase 6d (QC6 F5): a signed archive waits for the moderation key's pin.
  assert.match(releasePinIssues({ moderation: { publicKey: "" } }).join(), /BRAND\.moderation\.publicKey isn't pinned/);
  assert.equal(releasePinIssues({ moderation: { publicKey: "x" } }).length, 1, "43 base64url characters");
  assert.deepEqual(releasePinIssues({ moderation: { publicKey: "A".repeat(43) } }), []);
  const args = archiveArgs({ archivePath: "/tmp/x/App.xcarchive", home: "/Users/someone", unsigned: true, derivedData: "/var/folders/ab/T/ilov3u-archive-build" });
  // A dSYM's relocation file names the binary's build path, which no flag maps: it builds outside the home folder.
  assert.equal(args[args.indexOf("-derivedDataPath") + 1], "/var/folders/ab/T/ilov3u-archive-build");
  assert.throws(() => archiveArgs({ archivePath: "/tmp/x", home: "/Users/someone", derivedData: "/Users/someone/Library/DerivedData" }), /outside the home folder/);
  assert.equal(buildFolder("/var/folders/ab/T"), "/var/folders/ab/T/ilov3u-archive-build");
  assert.equal(HOME_MAP, "/~");
  assert(args.includes("OTHER_SWIFT_FLAGS=$(inherited) -file-prefix-map /Users/someone=/~ -Xfrontend -no-clang-module-breadcrumbs"), "the Swift packages' too");
  assert(args.includes("OTHER_CFLAGS=$(inherited) -ffile-prefix-map=/Users/someone=/~"));
  for (const setting of ["CLANG_ENABLE_MODULE_DEBUGGING=NO", "SWIFT_SERIALIZE_DEBUGGING_OPTIONS=NO", "-configuration", "Release", "generic/platform=iOS", "CODE_SIGNING_ALLOWED=NO", "archive"]) assert(args.includes(setting), setting);
  assert(!archiveArgs({ archivePath: "/tmp/x", home: "/h", derivedData: "/tmp/dd" }).includes("CODE_SIGNING_ALLOWED=NO"), "signed unless asked");
  // Setup 2a: a signed archive may make and fetch the profiles automatic signing needs (Xcode's
  // signed-in account for the team); an unsigned one never talks to Apple.
  const signed = archiveArgs({ archivePath: "/tmp/x", home: "/h", derivedData: "/tmp/dd" });
  assert(signed.includes("-allowProvisioningUpdates"), "a signed archive gets its profiles");
  assert(signed.indexOf("-allowProvisioningUpdates") < signed.indexOf("archive"), "an option, before the action");
  assert(!args.includes("-allowProvisioningUpdates"), "an unsigned archive doesn't");

  // The Rust core: its C (SQLite) and Rust paths mapped too; it ships stripped, with its dSYM
  // (setup 2h U3): line tables kept for this build only, dsymutil before the strip on a copy outside
  // the home folder, the dSYM in the xcframework, and no home folder in either.
  const core = fs.readFileSync(path.join(root, "core/scripts/build-xcframework.sh"), "utf8");
  assert.match(core, /--remap-path-prefix/);
  assert.match(core, /export CFLAGS="-ffile-prefix-map=\$CORE=\/ilov3u\/core -ffile-prefix-map=\$CARGO_HOME_DIR=\/cargo"/);
  assert.match(core, /^export CARGO_PROFILE_RELEASE_DEBUG=line-tables-only$/m);
  assert.match(core, /^export CARGO_PROFILE_RELEASE_STRIP=none$/m);
  assert.match(core, /^export CARGO_PROFILE_RELEASE_SPLIT_DEBUGINFO=unpacked$/m);
  assert.match(core, /case "\$DSYM_WORK" in "\$HOME"\/\*\) echo "core: \$DSYM_WORK is inside the home folder"; exit 1 ;; esac/);
  const maker = core.slice(core.indexOf("make_framework() {"));
  const dsym = maker.indexOf('dsymutil "$work/$NAME" -o "$slice_dir/$NAME.framework.dSYM"');
  assert(dsym > 0 && dsym < maker.indexOf('strip -S -x "$fw/$NAME"'), "dsymutil before the strip");
  assert(maker.indexOf('cp "$fw/$NAME" "$work/$NAME"') < dsym, "on a copy outside the home folder");
  assert.match(maker, /grep -rlF "\$HOME" "\$slice_dir\/\$NAME\.framework\.dSYM"/);
  assert.match(core, /-framework "\$STAGE\/ios-arm64\/\$NAME\.framework" -debug-symbols "\$STAGE\/ios-arm64\/\$NAME\.framework\.dSYM"/);
  assert.match(core, /-framework "\$STAGE\/ios-simulator\/\$NAME\.framework" \\\n  -output/, "the simulator's slice never ships: no dSYM (request 506)");
  assert.match(core, /grep -rlF "\$HOME" "\$STAGE\/\$NAME\.xcframework"/);
  // The release profile in Cargo.toml stays without debug info (wasm and the tests use it).
  assert.match(fs.readFileSync(path.join(root, "core/Cargo.toml"), "utf8"), /\[profile\.release\][^[]*debug = false/);
});

test("The privacy manifests: the app's and the Rust core's, as App Store Connect is told (phase 6b)", () => {
  const plist = (file) => {
    const out = spawnSync("plutil", ["-convert", "json", "-o", "-", path.join(root, file)], { encoding: "utf8" });
    assert.equal(out.status, 0, `${file} is a valid plist`);
    return JSON.parse(out.stdout);
  };
  const app = plist("ios/App/App/PrivacyInfo.xcprivacy");
  assert.equal(app.NSPrivacyTracking, false);
  assert.deepEqual(app.NSPrivacyTrackingDomains ?? [], []);
  const collected = Object.fromEntries(app.NSPrivacyCollectedDataTypes.map((t) => [t.NSPrivacyCollectedDataType.replace("NSPrivacyCollectedDataType", ""), t]));
  // lists/100 A8 (the legal audit's gap 11): games' moves and scores are kept on the server, so Gameplay Content.
  assert.deepEqual(Object.keys(collected).sort(), ["DeviceID", "GameplayContent", "OtherDataTypes", "OtherDiagnosticData", "ProductInteraction", "SearchHistory", "UserID"]);
  for (const [name, entry] of Object.entries(collected)) {
    assert.equal(entry.NSPrivacyCollectedDataTypeTracking, false, name);
    assert.deepEqual(entry.NSPrivacyCollectedDataTypePurposes, ["NSPrivacyCollectedDataTypePurposeAppFunctionality"], name);
    assert.equal(entry.NSPrivacyCollectedDataTypeLinked, name !== "SearchHistory", `${name}: linked except search history`);
  }
  assert(!Object.keys(collected).some((name) => /Email|Location|Contacts|Health|Financial|Advertising|PhotosorVideos/.test(name)), "no email (decision A2); sealed content isn't collected");
  const reasons = Object.fromEntries(app.NSPrivacyAccessedAPITypes.map((t) => [t.NSPrivacyAccessedAPIType.replace("NSPrivacyAccessedAPICategory", ""), t.NSPrivacyAccessedAPITypeReasons]));
  assert.deepEqual(reasons, { UserDefaults: ["CA92.1", "1C8F.1"], FileTimestamp: ["C617.1"], DiskSpace: ["E174.1"], ActiveKeyboards: ["54BD.1"] });

  const core = plist("core/apple/PrivacyInfo.xcprivacy");
  assert.equal(core.NSPrivacyTracking, false);
  assert.deepEqual(core.NSPrivacyCollectedDataTypes, []);
  const coreReasons = Object.fromEntries(core.NSPrivacyAccessedAPITypes.map((t) => [t.NSPrivacyAccessedAPIType.replace("NSPrivacyAccessedAPICategory", ""), t.NSPrivacyAccessedAPITypeReasons]));
  assert.deepEqual(coreReasons, { FileTimestamp: ["C617.1"], DiskSpace: ["E174.1"] });
  assert.match(fs.readFileSync(path.join(root, "core/scripts/build-xcframework.sh"), "utf8"), /cp "\$CORE\/apple\/PrivacyInfo\.xcprivacy"/, "the framework carries it");

  // The reasons match the code: the keyboard list (ChatPlugin), UserDefaults (the App Group).
  assert.match(text("ios/App/App/ChatPlugin.swift"), /UITextInputMode\.activeInputModes/);
});

test("Export compliance, age range and sensitive content: Info.plist and the entitlements (phase 6b)", () => {
  assert.match(text("ios/App/App/Info.plist"), /<key>ITSAppUsesNonExemptEncryption<\/key>\s*<false\/>/);
  const entitlements = text("ios/App/App/App.entitlements");
  assert.match(entitlements, /<key>com\.apple\.developer\.declared-age-range<\/key>\s*<true\/>/);
  assert.match(entitlements, /<key>com\.apple\.developer\.sensitivecontentanalysis\.client<\/key>\s*<array>\s*<string>analysis<\/string>\s*<\/array>/);
  assert.match(text("ios/App/App/CorePlugin.swift"), /analyzer\.analysisPolicy != \.disabled/);
});
