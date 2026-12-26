// Signals: each one's words on both phones (fresh, sent back, answered with another), its
// notification title and its sound, and the iPhone's copy of these words
// (ios/App/Shared/AppSignals.swift). These checks keep the two the same. Since phase 5a the
// notification extension words every signal through the core (signals.rs, the same table), and
// the passphrase keyring that used to open sealed signals on the phone is gone.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { TAPS, answerMode, signalWordsTable, tapByKey, tapCategory, tapLine, tapWords } from "../shared/taps.js";

import { SWIFT_FILE, currentRustTable, currentSwiftTable, rustTable, swiftTable } from "./signal-words-swift.mjs";

const swift = await readFile(SWIFT_FILE, "utf8");
const service = await readFile(new URL("../ios/App/NotificationService/NotificationService.swift", import.meta.url), "utf8");
const apns = await readFile(new URL("../server/push/apns.js", import.meta.url), "utf8");

// The Swift table, read back the way AppSignals.words reads it.
function swiftEntries() {
  const block = swift.slice(swift.indexOf("static let all"), swift.indexOf("// END signal words"));
  const entries = {};
  for (const line of block.split("\n")) {
    const match = /^\s*("[^"]+"): \[(.*)\],$/.exec(line);
    if (!match) continue;
    entries[JSON.parse(match[1])] = Object.fromEntries([...match[2].matchAll(/("(?:[^"\\]|\\.)*"): ("(?:[^"\\]|\\.)*")/g)].map(([, k, v]) => [JSON.parse(k), JSON.parse(v)]));
  }
  return entries;
}
// AppSignals.words, as written in Swift: the same words whoever sends it.
const swiftWords = (entry, signal, sender, from, answers = null) => {
  const back = answers === signal;
  const responds = answers != null && !back;
  return {
    title: ((back ? entry["back.push"] : responds ? entry["respond.push"] : undefined) ?? entry.push ?? "").replaceAll("{from}", from),
    body: `${entry.kaomoji ?? ""}  ${(back ? entry["back.note"] : undefined) ?? entry.note ?? ""}`,
  };
};
const swiftCategory = (signal) => (signal === "thinking" ? "TAP" : `TAP_${signal.toUpperCase()}`);

test("The iPhone's copy of the signal words is exactly shared/taps.js (run scripts/signal-words-swift.mjs --write after changing it)", async () => {
  assert.equal(await currentSwiftTable(), swiftTable());
  assert.deepEqual(Object.keys(swiftEntries()).sort(), TAPS.map((tap) => tap.key).sort());
});

test("The core's copy (the notification extension words a signal from it) is exactly shared/taps.js too", async () => {
  assert.equal(await currentRustTable(), rustTable());
  for (const tap of TAPS) assert.match(rustTable(), new RegExp(`key: "${tap.key}"`));
});

test("A sealed signal's notification reads exactly as the server used to word it, for each of them", () => {
  const entries = swiftEntries();
  for (const tap of TAPS) {
    for (const [sender, from] of [["b", "Partner B"], ["a", "Partner A"]]) {
      // Fresh, sent back ("Partner A kissed you back 😘") and responding ("Partner B responded with a long hug 🫂").
      for (const answers of [null, tap.key, tap.key === "miss" ? "hug" : "miss"]) {
        const server = tapWords(tapByKey[tap.key], from, { answers });
        assert.deepEqual(swiftWords(entries[tap.key], tap.key, sender, from, answers), { title: server.title, body: `${tap.kaomoji}  ${server.note}` }, `${tap.key} from ${sender} answering ${answers}`);
        if (answers) assert(server.title.includes(from), `${tap.key} answering names who sent it`);
      }
      assert.equal(swiftCategory(tap.key), tapCategory(tap.key), `${tap.key} buttons from ${sender}`);
    }
  }
});

test("The extension words a signal through the core; the app's cards keep the same rules", async () => {
  // The Swift rules the checks above mirror, as written.
  assert.match(swift, /if signal == "thinking" \{ return "TAP" \}/);
  assert.match(swift, /let base = "TAP_\\\(signal\.uppercased\(\)\)"\n\s*return base\n/);
  assert.match(swift, /static func sound\(_ signal: String\) -> String \{ "SignalsWidget-\\\(entry\(signal\)\?\["sound"\] \?\? signal\)\.caf" \}/);
  assert.match(swift, /forKey: "signalWords"/, "reads the app's latest words");
  assert.match(apns, /tapSound\(signal\)/, "the same sound files the server names for plain signals");
  // The extension: the core's words, sound and buttons; the key the app's handlers read.
  for (const piece of ["host.handlePush(payload, budget: 20)", "content.title = title", "content.body = opened.words ?? outcome.body", "content.sound = UNNotificationSound", "content.categoryIdentifier = category", 'info["tap"] = category == "TAP" ? "thinking"'])
    assert(service.includes(piece), piece);
  // The passphrase keyring is gone everywhere on the phone.
  assert.doesNotMatch(service, /ChatCrypto|sealed\["s"\]|userInfo\["sealed"\]/);
  assert.doesNotMatch(swift, /sealTap|aad\(|ChatCrypto/);
  const plugin = await readFile(new URL("../ios/App/App/ChatPlugin.swift", import.meta.url), "utf8");
  for (const gone of ["setKeys", "hasKey", "setIdentity", "getIdentity"]) assert.doesNotMatch(plugin, new RegExp(`CAPPluginMethod\\(name: "${gone}"`), gone);
  assert.match(plugin, /removeLegacyKeyring\(\)/, "the old Keychain items are removed once");
  // Since phase 4b the phone's widgets, buttons and Siri send signals through the core (sealed
  // items), never the plain widget routes; a named one carries its words (phase 5a).
  const shared = await readFile(new URL("../ios/App/Shared/Shared.swift", import.meta.url), "utf8");
  assert.doesNotMatch(shared, /api\/widget\/(tap|reply|app)|URLSession/, "no plain route from the widgets");
  assert.match(await readFile(new URL("../ios/App/Shared/Intents.swift", import.meta.url), "utf8"), /RustCore\.sendSignal\(key, host: host\)/, "Siri sends through the core");
  const core = await readFile(new URL("../ios/App/Shared/Core.swift", import.meta.url), "utf8");
  assert.match(core, /static func sendNamedSignal\(_ id: String, host: CoreHost\)/);
  assert.match(core, /var body: \[String: Any\] = \["type": "text", "text": text\]/, "a notification's Reply is a text message");
});

test("Each signal reads right on both phones: fresh, sent back, and answered with another", () => {
  const her = { from: "Partner A", to: "Partner B" };
  const him = { from: "Partner B", to: "Partner A" };
  assert.equal(tapLine(tapByKey.thinking, { mine: false, ...him }), "Partner B is thinking of you");
  assert.equal(tapLine(tapByKey.thinking, { mine: true, ...him }), "You're thinking about Partner A");
  assert.equal(tapLine(tapByKey.kiss, { mine: true, ...him }), "You sent Partner A a kiss");
  assert.equal(tapLine(tapByKey.kiss, { mine: false, answers: "kiss", ...her }), "Partner A kissed you back");
  assert.equal(tapLine(tapByKey.kiss, { mine: false, answers: "thinking", ...him }), "Partner B responded with a kiss");
  assert.equal(tapLine(tapByKey.hug, { mine: false, answers: "miss", ...him }), "Partner B responded with a long hug");
  assert.equal(tapLine(tapByKey.hug, { mine: true, answers: "miss", ...him }), "You responded with a long hug");
  assert.equal(tapWords(tapByKey.hug, "Partner B", { answers: "miss" }).title, "Partner B responded with a long hug 🫂");
  assert.equal(tapWords(tapByKey.kiss, "Partner A", { answers: "kiss" }).title, "Partner A kissed you back 😘");
  assert.equal(answerMode("hug", "nope"), null, "an unknown answer reads as a fresh one");
  for (const tap of TAPS) {
    assert(tap.line?.theirs && tap.line.mine && tap.back?.push && tap.back.note && tap.back.theirs && tap.back.mine && tap.respond?.with, `${tap.key} has all its words`);
    assert.equal(signalWordsTable()[tap.key]["back.push"], tap.back.push);
    assert.equal(signalWordsTable()[tap.key]["respond.push"], `{from} responded with ${tap.respond.with} ${tap.emoji}`);
  }
});

test("The seven offered signals, and sounds borrowed where new", async () => {
  const { SIGNALS, tapSound } = await import("../shared/taps.js");
  assert.deepEqual(SIGNALS.map((tap) => tap.key), ["thinking", "love", "hug", "kiss", "miss", "night", "eat"]);
  assert.equal(tapCategory("thinking", "a"), "TAP");
  assert.equal(tapCategory("hug", "a"), "TAP_HUG");
  assert.equal(tapSound("love"), "SignalsWidget-morning.caf");
  assert.equal(tapSound("eat"), "SignalsWidget-water.caf");
  assert.equal(tapSound("hug"), "SignalsWidget-hug.caf");
  assert.equal(signalWordsTable().love.sound, "morning");
});
