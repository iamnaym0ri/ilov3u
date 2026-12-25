// The chat's and the signals' notifications on the iPhone (NOTIFICATIONS.md section 2): every
// category the core gives a message (notify.rs) is registered with its line for hidden previews and
// the name beside it (2.2); the reply's words (2.3); each signal's buttons, free and plus (2.4). The
// core's own tests cover the words of each kind (2.1).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TAPS } from "../shared/taps.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const swift = read("../ios/App/App/Notifications.swift");
const notify = read("../core/crates/ilov3u-core/src/notify.rs");

const HIDDEN = {
  CHAT: "sent you something ♡",
  CHAT_PHOTO: "sent you something to look at 👀",
  CHAT_ALBUM: "sent you a few things to look at ✧",
  CHAT_VIDEO: "sent you something to watch 👀",
  CHAT_VOICE: "wants you to hear something ♪",
  CHAT_GIF: "sent you something that moves ✧",
  CHAT_SPOILER: "is keeping a secret, for now ✧",
  CHAT_ONCE: "sent something you can see once 👀",
  CHAT_DRAWING: "drew you something ♡",
};

test("every chat category the core gives is registered with its hidden-preview line and the name", () => {
  const fromCore = new Set([...notify.matchAll(/"(CHAT(?:_[A-Z]+)?)"/g)].map((m) => m[1]));
  assert.deepEqual([...fromCore].sort(), Object.keys(HIDDEN).sort());
  for (const [id, line] of Object.entries(HIDDEN)) assert.ok(swift.includes(`("${id}", "${line}")`), id);
  assert.match(swift, /category\(kind\.id, \[reply, loveIt\] \+ \(plus \? \[sayLove\] : \[\]\), hidden: kind\.hidden, showTitle: true\)/);
  assert.match(swift, /options: showTitle \? \[\.hiddenPreviewsShowTitle\] : \[\]/);
  assert.match(swift, /category\("SHRINE", \[\], hidden: "did something in your shrine ✧", showTitle: true\)/);
});

test("the reply reads as NOTIFICATIONS.md 2.3 and is registered again when the name changes", () => {
  assert.match(swift, /identifier: Self\.reply, title: "reply"/);
  assert.match(swift, /textInputButtonTitle: "send", textInputPlaceholder: "write back to \\\(name\)…"/);
  assert.match(swift, /title: "your reply didn’t send", body: "tap to try again\. it’s saved, so nothing’s lost"/);
  assert.match(read("../ios/App/App/CorePlugin.swift"), /AppNotificationCategories\.register\(partner: name\)/);
  assert.match(read("../ios/App/NotificationService/NotificationService.swift"), /content\.subtitle = subtitle/);
});

test("each of the seven signals answers in kind, then one more; plus adds three, never a repeat", () => {
  const table = swift.slice(swift.indexOf("static let inKind"), swift.indexOf("static let plusAnswers"));
  const inKind = Object.fromEntries([...table.matchAll(/\("([a-z]+)", "([^"]+)", "[a-z0-9.]+"\),/g)].map((m) => [m[1], m[2]]));
  assert.deepEqual(
    Object.fromEntries(TAPS.filter((t) => !t.retired).map((t) => [t.key, inKind[t.key]])),
    { thinking: "thinking of you too", love: "i love you too ♡", hug: "hug back", kiss: "kiss back", miss: "miss you too", night: "goodnight ♡", eat: "you eat too" },
  );
  // Free: "send a hug", or "thinking of you" after a hug; plus: i love you, kiss, miss you, skipping the in-kind one.
  assert.match(swift, /key == "hug"\s*\? \[first, \(id: sendPrefix \+ "thinking", title: "thinking of you"/);
  assert.match(swift, /: \[first, \(id: sendPrefix \+ "hug", title: "send a hug"/);
  assert.match(swift, /plusAnswers\.filter \{ \$0\.key != key \}/);
  const plus = [...swift.matchAll(/\("(love|kiss|miss)", "(i love you|kiss|miss you)", /g)].map((m) => m[2]);
  assert.deepEqual(plus, ["i love you", "kiss", "miss you"]);
  // ♡ is TAP, the rest TAP_<KEY>, as the core says.
  assert.match(notify, /\(false, "thinking"\) => "TAP"\.into\(\)/);
  assert.match(swift, /key == "thinking" \? "TAP" : "TAP_\\\(key\.uppercased\(\)\)"/);
  // "♡ love it" puts a heart on the message.
  assert.match(swift, /RustCore\.react\(itemId, reaction: "heart"/);
});
