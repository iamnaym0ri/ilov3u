// Every old website link lands on the right tab in the iPhone app (src/lib/appLinks.js).
import assert from "node:assert/strict";
import { test } from "node:test";
import { appPath, tabOf } from "../src/lib/appLinks.js";

test("Notification, widget and shortcut paths land on the right tab", () => {
  const cases = [
    ["/world/notes?open=abc-1", "/world/mail?note=abc-1", "mail"],
    ["/world/letters?open=42", "/world/mail?letter=42", "mail"],
    ["/world/notes", "/world/notes", "mail"],
    ["/world/letters", "/world/letters", "mail"],
    ["/world#letters-hub", "/world/mail", "mail"],
    ["/world#note-jar", "/world/mail#note-jar", "mail"],
    ["/world?event=sg%20con#events", "/world/events/sg%20con", "home"],
    ["/world#events", "/world/events", "home"],
    ["/world/events/abc", "/world/events/abc", "home"],
    ["/world/saves", "/world/saves", "home"],
    ["/world/merch", "/world/merch", "home"],
    ["/world#play-desk", "/world/play", "play"],
    ["/world?gallery=1&doodle=d1#play-desk", "/world/play?doodle=d1&gallery=1", "play"],
    ["/world?paint=%23fff#play-desk", "/world/play?paint=%23fff", "play"],
    ["/world?ask=1", "/world/play?ask=1", "play"],
    ["/world/play?ask=1", "/world/play?ask=1", "play"],
    ["/world/settings", "/world/me", "me"],
    ["/world/settings?tab=phone#widgets", "/world/me?tab=phone#widgets", "me"],
    ["/world/chat", "/world/chat", "chat"],
    ["/world/memories", "/world/memories", "chat"],
    ["/world/art", "/world/art", "play"],
    ["/world?quick=status", "/world?quick=status", "home"],
    ["/world", "/world", "home"],
    ["/world/", "/world", "home"],
    ["/world/mail#note-jar", "/world/mail#note-jar", "mail"],
  ];
  for (const [from, to, tab] of cases) {
    assert.equal(appPath(from), to, from);
    assert.equal(tabOf(new URL(to, "https://x").pathname), tab, to);
  }
});

test("Location objects map too, and unchanged paths stay identical", () => {
  assert.equal(appPath({ pathname: "/world", search: "", hash: "#note-jar" }), "/world/mail#note-jar");
  assert.equal(appPath({ pathname: "/world/play", search: "?game=herb-match", hash: "" }), "/world/play?game=herb-match");
});

test("2k: the tabs, left to right: shrine, notes & letters, chat, play, us (photo); no settings tab", async () => {
  const { APP_TABS, tabOf } = await import("../src/lib/appLinks.js");
  assert.deepEqual(APP_TABS.map((tab) => tab.key), ["home", "mail", "chat", "play", "me"]);
  assert.equal(tabOf("/world/settings/notifications"), "me", "every setting lives in Us");
  const { readFile } = await import("node:fs/promises");
  const bar = await readFile(new URL("../src/shared/AppTabBar.jsx", import.meta.url), "utf8");
  const labels = [...bar.slice(bar.indexOf("export const TABS"), bar.indexOf("];", bar.indexOf("export const TABS"))).matchAll(/key: "(\w+)", label: "([^"]+)"/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(labels, [["home", "shrine"], ["mail", "notes"], ["chat", "chat"], ["play", "play"], ["me", "us"]]);
  assert.match(bar, /name: "notes & letters"/, "its full name for VoiceOver");
  assert.match(bar, /tab\.key === "me" \? <UsIcon open=\{[^}]+\} \/>/, "Us shows the round photo");
  assert.match(bar, /useCard\(\)/, "from this person's own sealed card");
  assert.doesNotMatch(bar, /settings/i, "no settings tab or icon");
});
