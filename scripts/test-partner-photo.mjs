// N1: the partner's picture on their notifications (Communication Notifications). The Swift logic
// itself is tested on the simulator (ios/CardTests/Tests/PartnerAvatarTests.swift, npm run
// test:cards-ios); this checks the wiring around it: the capability on love.ilov3u.app only, the
// extension's IntentsSupported, every path that must delete the copy, the page keeping it only while
// the space is joined, and the neutral "something new ♡" left alone.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");
const COMMUNICATION = "com.apple.developer.usernotifications.communication";

test("the capability is on the app's App ID only", async () => {
  assert.match(await read("ios/App/App/App.entitlements"), new RegExp(`<key>${COMMUNICATION.replaceAll(".", "\\.")}</key>\\s*<true/>`));
  for (const other of ["ios/App/NotificationService/NotificationService.entitlements", "ios/App/NotificationContent/NotificationContent.entitlements", "ios/App/Widgets/Widgets.entitlements"]) {
    assert.doesNotMatch(await read(other), new RegExp(COMMUNICATION.replaceAll(".", "\\.")), other);
  }
  // Never time-sensitive: no such entitlement, no such interruption level anywhere in the extension.
  assert.doesNotMatch(await read("ios/App/App/App.entitlements"), /time-sensitive/);
  assert.doesNotMatch(await read("ios/App/NotificationService/NotificationService.swift"), /timeSensitive/);
});

test("the partner's own pushes are the ones with their picture (the jar and surprises keep the icon)", async () => {
  const avatar = await read("ios/App/Shared/PartnerAvatar.swift");
  const kinds = JSON.parse(avatar.match(/static let partnerKinds: Set<String> = (\[[^\]]*\])/)[1]);
  assert.deepEqual(kinds.sort(), ["ask", "chat", "day_answer", "feeling_note", "letter", "meeting", "note", "opened", "screen_wish", "shrine_notice", "signal"]);
  assert.ok(!kinds.includes("jar"));
});

test("the extension and the app declare INSendMessageIntent", async () => {
  const nse = await read("ios/App/NotificationService/NotificationService-Info.plist");
  assert.match(nse, /<key>NSExtensionAttributes<\/key>\s*<dict>\s*<key>IntentsSupported<\/key>\s*<array>\s*<string>INSendMessageIntent<\/string>/);
  assert.match(await read("ios/App/App/Info.plist"), /<key>NSUserActivityTypes<\/key>\s*<array>\s*<string>INSendMessageIntent<\/string>/);
});

test("PartnerAvatar.swift is built into the app, the extension and the widgets (the Love note widget shows it small, request 503)", async () => {
  const project = await read("ios/App/App.xcodeproj/project.pbxproj");
  const ref = project.match(/(\w{24}) \/\* PartnerAvatar\.swift \*\/ = \{isa = PBXFileReference/)?.[1];
  assert.ok(ref, "file reference");
  const builds = [...project.matchAll(new RegExp(`(\\w{24}) /\\* PartnerAvatar\\.swift in Sources \\*/ = \\{isa = PBXBuildFile; fileRef = ${ref}`, "g"))].map((m) => m[1]);
  assert.equal(builds.length, 3);
  const phase = (id) => project.match(new RegExp(`${id} /\\* Sources \\*/ = \\{[\\s\\S]*?files = \\(([\\s\\S]*?)\\);`))?.[1] ?? "";
  const app = phase("504EC3001FED79650016851F");
  const nse = phase("DA0F548C15B187AEDDBB57C9");
  const widgets = phase("3AE92971D3C75622102FF90E");
  assert.ok(builds.some((b) => app.includes(b)), "app");
  assert.ok(builds.some((b) => nse.includes(b)), "extension");
  assert.ok(builds.some((b) => widgets.includes(b)), "widgets");
  assert.match(await read("ios/scripts/card-tests.rb"), /PartnerAvatar\.swift/);
  assert.match(await read("ios/scripts/card-tests.rb"), /PartnerAvatarTests\.swift/);
});

test("the extension wraps only what shows() allows, and keeps its content otherwise", async () => {
  const nse = await read("ios/App/NotificationService/NotificationService.swift");
  const communicate = nse.slice(nse.indexOf("static func communicate("), nse.indexOf("static func replaceOlderFeelingNotes"));
  assert.match(communicate, /PartnerAvatar\.shows\(kind: outcome\.kind, opened: outcome\.opened, locked: outcome\.locked,\s*hiddenChat: outcome\.kind == "chat" && ChatPreviews\.hidden\)/);
  assert.match(communicate, /else \{ return content \}/);
  assert.match(communicate, /store\.picture\(\) \?\? PartnerAvatar\.letterAvatar\(opened\.partner\)/, "the copy, else the app's letter avatar");
  assert.match(communicate, /store\.purgeIfAsked\(\)/, "old donations go before a new one");
  assert.match(communicate, /\?\? content$/m, "a refused update shows the content as it was");
  // It runs after present(), on what present() made; serviceExtensionTimeWillExpire still hands over the neutral words.
  assert.match(nse, /Self\.present\(opened, in: content\)\s*let shown = Self\.communicate\(opened, content\)\s*DispatchQueue\.main\.async \{ self\.deliver\(shown\) \}/);
  assert.match(nse, /override func serviceExtensionTimeWillExpire\(\) \{\s*if let best \{ deliver\(best\) \}/);
  // Nothing about the picture is fetched: no URL session, no address in the extension's picture path.
  const avatar = await read("ios/App/Shared/PartnerAvatar.swift");
  assert.doesNotMatch(avatar, /URLSession|URLRequest|https?:\/\//);
  assert.match(avatar, /content: nil,/, "no message words in the intent");
  assert.match(avatar, /INPersonHandle\(value: ids\.person, type: \.unknown\)/);
  assert.match(avatar, /contactIdentifier: nil, customIdentifier: ids\.person/);
  assert.match(avatar, /completeFileProtectionUntilFirstUserAuthentication/);
  assert.match(avatar, /isExcludedFromBackup = true/);
});

test("the neutral words stay exactly 'something new ♡'", async () => {
  assert.match(await read("core/crates/ilov3u-core/src/notify.rs"), /"something new ♡"/);
  assert.match(await read("server/push/content.js"), /export const FALLBACK_WORDS = "something new ♡";/);
});

test("every way the partner leaves this phone deletes the copy", async () => {
  const plugin = await read("ios/App/App/CorePlugin.swift");
  for (const method of ["wipe", "signOut", "leave", "forgetPartner"]) {
    const body = plugin.slice(plugin.indexOf(`@objc func ${method}(`), plugin.indexOf("@objc func", plugin.indexOf(`@objc func ${method}(`) + 10));
    assert.match(body, /PartnerAvatarStore\.shared\?\.forget\(\)/, method);
  }
  assert.match(plugin, /"setPartnerPhoto", "forgetPartner"/, "registered with the bridge");
  const photo = plugin.slice(plugin.indexOf("@objc func setPartnerPhoto("), plugin.indexOf("@objc func forgetPartner("));
  assert.match(photo, /store\.save\(bytes\)/);
  assert.match(photo, /store\.removePicture\(\)/, "a removed picture deletes the copy");

  const account = await read("src/lib/account.js");
  assert.match(account, /await keepPartnerPhoto\(card\.picture\);\s*return card;/, "every read of their card keeps it current");
  const keep = account.slice(account.indexOf("async function keepPartnerPhoto("), account.indexOf("export async function forgetPartnerPhoto("));
  assert.match(keep, /if \(keptPhoto === next\) return;/, "only on a change");
  assert.match(keep, /if \(next && !\(await core\(\)\.status\(\)\.catch\(\(\) => null\)\)\?\.joined\) return;/, "not again for a closed space");
  assert.match(keep, /\.setPartnerPhoto\(next\)/);
  // Sign out and account deletion go through wipeThisPhone (core().wipe), leaving through the core's leave.
  assert.match(account, /export async function wipeThisPhone\(.*\) \{\s*started = null;\s*keptPhoto = undefined;/);
  assert.match(account, /export async function deleteAccount[\s\S]*?wipeThisPhone\(user, \{ keys: true \}\)/);
  assert.match(account, /export async function signOutHere[\s\S]*?await wipeThisPhone\(user\);/);
  assert.match(account, /export async function leaveTheSpace[\s\S]*?core\(\)\.leave\(\{ block \}\)[\s\S]*?keptPhoto = undefined;/);
  // The partner left or blocked: this phone sees the space closing.
  assert.match(await read("src/world/onboarding/AccountGate.jsx"), /space\?\.status === "closing"\) \{\s*defaultCore\(\)\.sync\(\)\.catch\(\(\) => \{\}\);\s*forgetPartnerPhoto\(\);/);
  const core = await read("src/lib/core.js");
  assert.match(core, /setPartnerPhoto: \(picture\) => call\("setPartnerPhoto", \{ picture: typeof picture === "string" \? picture : null \}\)/);
  assert.match(core, /forgetPartner: \(\) => call\("forgetPartner"\)/);
});
