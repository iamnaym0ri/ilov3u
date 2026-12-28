// Request 579: drawings on the whole lock screen, switched on in four steps (src/world/draw/wholeScreen.js).
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { goesOn, keptStep, openLink, runLink, SHORTCUT, START, WALL_LINK, wholeOffered, wholeOn } from "../src/world/draw/wholeScreen.js";

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");
const phone = { available: true, hello: true, debug: false, on: null, ios: 27, push: "on", shortcut: "off", wallpaper: true, ranAt: 100 };
const step = (name, more = {}) => ({ step: name, went: true, ranAt: 100, ...more });

test("each way back lands on the right step", () => {
  const next = (state, came, more) => goesOn(state, { came, doors: { ...phone, ...more } });
  assert.equal(next(step("helper")).step, "yes", "back from adding it");
  assert.equal(next(step("helper", { went: false })).step, "helper", "only looked away");
  const ran = next(step("yes"), "ran", { ranAt: 200 });
  assert.deepEqual([ran.step, ran.test, ran.went], ["switch", "quiet", false]);
  assert.equal(next(step("yes"), null, { ranAt: 200 }).step, "switch", "by themselves, and it ran");
  assert.equal(next(step("yes", { ranAt: null }), "ran", { ranAt: 1 }).step, "switch", "the first time ever");
  assert.deepEqual([next(step("yes"), "ran").step, next(step("yes"), "ran").say], ["yes", "again"], "it ran without ours");
  assert.equal(next(step("yes"), null).went, true, "still waiting for its word");
  const missing = next(step("yes"), "error", { ranAt: 200 });
  assert.deepEqual([missing.step, missing.say], ["helper", "missing"]);
  assert.deepEqual([next(step("yes"), "cancel").step, next(step("yes"), "cancel").say], ["yes", "later"]);
  // Shortcuts' word comes a moment after the phone was back.
  assert.equal(next(ran, "error", { ranAt: 200 }).step, "helper");
  assert.equal(next(ran, "ran", { ranAt: 200 }), ran);
  assert.equal(next(step("switch"), null).test, "loud", "back from the switch: the app tries it");
  assert.equal(next(step("switch", { went: false }), null).test, "quiet");
  assert.equal(next(step("switch"), null, { wallpaper: false }).step, "photo", "the photo was taken back");
});

test("it goes on where it was left", () => {
  assert.deepEqual(keptStep(JSON.stringify(step("yes"))), step("yes"));
  for (const bad of [null, "", "{", '{"step":"x"}', "null"]) assert.deepEqual(keptStep(bad), START);
});

test("without a link there's nothing to see, and only where it can work", () => {
  assert.equal(WALL_LINK, "", "the owner's link is a web release of its own");
  assert.equal(wholeOffered(phone), false);
  const link = "https://www.icloud.com/shortcuts/x";
  assert.equal(wholeOffered(phone, { link }), true);
  for (const no of [{ ios: 26 }, { hello: false }, { push: "off" }, { push: "ask" }, { on: false }, { available: false }]) assert.equal(wholeOffered({ ...phone, ...no }, { link }), false, JSON.stringify(no));
  assert.equal(wholeOffered(phone, { link, locked: true }), false);
  assert.equal(wholeOffered({ ...phone, debug: true, ios: 26 }), true, "a debug app shows it");
  assert.deepEqual([wholeOn(phone), wholeOn({ ...phone, shortcut: "on" }), wholeOn({ ...phone, shortcut: "on", wallpaper: false })], [false, true, false]);
  // Both places ask the same question.
  assert.match(read("../src/world/draw/ScreenSettings.jsx"), /\{offered && <Row[^\n]*let drawings fill my whole screen/);
  assert.match(read("../src/world/draw/ScreenArrivals.jsx"), /const may = wholeOffered\(doors, \{ locked \}\) && !wholeOn\(doors\)/);
});

test("Shortcuts' own addresses, and the way back", () => {
  const run = new URL(runLink());
  assert.equal(run.searchParams.get("name"), SHORTCUT);
  assert.doesNotMatch(runLink() + openLink(), /[ +]/, "spaces as Shortcuts reads them");
  for (const [key, what] of [["x-success", "ran"], ["x-cancel", "cancel"], ["x-error", "error"]]) assert.equal(run.searchParams.get(key), `ilov3u://open/world/me/drawings?whole=${what}`);
});

test("the phone's half: no card while the wallpaper takes it, and our own try is taken away again", () => {
  const prefs = read("../ios/App/Shared/LoveNote.swift");
  assert.match(prefs, /static func card\(on[\s\S]*?&& shortcutDoor\(now: now\) != "on"/);
  const app = read("../ios/App/App/DrawnOnScreen.swift");
  assert.match(app, /startNewest[\s\S]*?DrawnPrefs\.shortcutDoor\(\) != "on"/);
  assert.match(app, /"hello from your screen ♡", id: helloKind/);
  assert.match(app, /kind"\] as\? String == helloKind/);
  assert.match(read("../ios/App/App/Notifications.swift"), /DrawnOnScreen\.helloKind[^\n]*\[\.list\]/);
});
