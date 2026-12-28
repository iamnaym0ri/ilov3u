// Requests 579, 590: drawings on the whole lock screen, switched on in four steps (src/world/draw/wholeScreen.js); their lock
// screen's own look never leaves the phone, and one that has changed is left alone (ios/CardTests WallTurnTests).
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import test from "node:test";
import { cutOf, screensOf, spotOf } from "../src/world/draw/doors.js";
import { goesOn, keptStep, openLink, runLink, runsOf, SHORTCUT, START, STEPS, WALL_LINK, wholeOffered, wholeOn } from "../src/world/draw/wholeScreen.js";

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");
const phone = { available: true, hello: true, short: true, debug: false, on: null, ios: 27, push: "on", shortcut: "off", wallpaper: true, ready: true, seenAt: 100, ranAt: 100, style: "none" };
const step = (name, more = {}) => ({ step: name, went: true, said: false, at: { seen: 100, ran: 100 }, ...more });
const next = (state, came, more) => goesOn(state, { came, doors: { ...phone, ...more } });
const is = (state, ...want) => assert.deepEqual([state.step, state.say ?? state.test ?? null], want);

test("each way back lands on the right step", () => {
  is(next(step("helper")), "yes", null);
  is(next(step("helper", { went: false })), "helper", null);
  // Run 1: it saw the lock screen, and set nothing.
  const seen = next(step("yes"), "ran", { seenAt: 200, ready: false });
  is(seen, "photo", null);
  assert.deepEqual([seen.went, seen.said], [false, false]);
  is(next(step("yes"), null, { seenAt: 200, ready: false }), "photo", null);
  is(next(step("yes", { at: null }), "ran", { seenAt: 1, ranAt: null }), "photo", null);
  is(next(step("yes"), "ran"), "yes", "again");
  is(next(step("yes"), "cancel"), "yes", "later");
  is(next(step("yes"), "error"), "helper", "missing");
  is(next(step("yes"), "error", { seenAt: 200 }), "photo", null);
  assert.equal(next(step("yes"), null).went, true, "still waiting for its word");
  // Shortcuts' word comes a moment after the phone was back.
  is(next(seen, "error", { seenAt: 200 }), "photo", null);
  is(next(seen, "cancel"), "yes", "later");
  assert.equal(next(seen, "ran"), seen);
  // Run 2, after "yes ♡": the photo is set.
  const said = step("photo", { said: true });
  is(next(said, "ran", { ranAt: 200 }), "switch", "quiet");
  is(next(said, "ran", { seenAt: 200 }), "photo", "again");
  is(next(said, "cancel"), "photo", "later");
  assert.equal(next(said, "ran", { seenAt: 200 }).said, true, "the photo isn't asked about twice");
  // One of Apple's own wallpapers takes no photo.
  is(next(said, "error", { seenAt: 200, ranAt: 200 }), "yes", "own");
  is(next(next(said, null, { seenAt: 200, ranAt: 200 }), "error", { seenAt: 200, ranAt: 200 }), "yes", "own");
  is(next(said, "error"), "helper", "missing");
  is(next(step("switch")), "switch", "loud");
  is(next(step("switch", { went: false })), "switch", "quiet");
  is(next(step("switch"), null, { ready: false }), "photo", null);
});

test("the filter: off, then in the photo", () => {
  is(next(step("colour"), "ran", { style: "ours", ranAt: 200 }), "coloured", null);
  is(next(step("colour"), "ran", { style: "on", ranAt: 200 }), "colour", "still");
  assert.equal(next(step("colour", { went: false }), null, { style: "ours" }).step, "colour");
});

test("it goes on where it was left", () => {
  assert.deepEqual(keptStep(JSON.stringify(step("photo", { said: true }))), step("photo", { said: true }));
  for (const bad of [null, "", "{", '{"step":"x"}', "null"]) assert.deepEqual(keptStep(bad), START);
  // Left by build 26's sheet.
  assert.deepEqual(keptStep('{"step":"yes","went":true,"ranAt":5}'), { step: "yes", went: true, said: false, at: null });
  assert.deepEqual(runsOf({ seenAt: null, ranAt: 7 }), { seen: 7, ran: 7 });
  assert.equal(STEPS.length, 4);
});

test("without a link there's nothing to see, and only where it can work", () => {
  assert.equal(WALL_LINK, "", "the owner's link is a web release of its own");
  assert.equal(wholeOffered(phone), false);
  const link = "https://www.icloud.com/shortcuts/x";
  assert.equal(wholeOffered(phone, { link }), true);
  for (const no of [{ ios: 26 }, { hello: false }, { short: false }, { push: "off" }, { push: "ask" }, { on: false }, { available: false }]) assert.equal(wholeOffered({ ...phone, ...no }, { link }), false, JSON.stringify(no));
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

test("where the phone found a photo is the very piece the sheet cuts", () => {
  const [photo, screen] = [{ width: 3024, height: 4032 }, { width: 828, height: 1792 }];
  for (const spot of [{ x: 0.5, y: 0.5, zoom: 1 }, { x: 0.2, y: 0.8, zoom: 1.7 }, { x: 1, y: 0, zoom: 3 }]) {
    const cut = cutOf(photo, screen, spot);
    const again = cutOf(photo, screen, spotOf(photo, screen, { x: cut.x / photo.width, y: cut.y / photo.height, w: cut.w / photo.width, h: cut.h / photo.height }));
    for (const key of ["x", "y", "w", "h"]) assert.ok(Math.abs(again[key] - cut[key]) < 0.01, `${JSON.stringify(spot)} ${key}`);
  }
});

test("the look is never in a sealed item, never sent and never logged", () => {
  const lib = read("../src/lib/drawnScreens.js");
  assert.match(lib, /core\.send\(SCREEN, \{ which, width, height, wall: true, tone, setAt: Date\.now\(\) \}/);
  assert.equal(lib.match(/\.send\(SCREEN/g).length, 1);
  for (const file of ["../src/lib/drawnScreens.js", "../src/lib/core.js", "../src/world/draw/doors.js", "../ios/App/Shared/LoveNote.swift"]) assert.doesNotMatch(read(file), /keptLook|lookToGive|look: true|\\"look\\"/, file);
  // The page gets the photo's own piece (WallFinder `picture`), not the look.
  const calls = read("../ios/App/App/WallCalls.swift");
  assert.equal(calls.match(/base64EncodedString/g).length, 2);
  assert.match(calls, /found\.picture\.jpegData[\s\S]*found\.shown\?\.jpegData/);
  assert.match(read("../ios/App/App/WallFinder.swift"), /found\.shown = style\.over\(ScreenPhoto\.picture\(found\.picture/);
  for (const file of ["WallMatch", "WallTurn", "WallFinder", "WallCalls"]) assert.doesNotMatch(read(`../ios/App/App/${file}.swift`), /URLSession|CoreHost|RustCore|print\(|NSLog|os_log|Logger/, file);
  const [, intent] = read("../ios/App/App/WallpaperIntent.swift").split("struct LockScreenDrawingIntent");
  assert.doesNotMatch(intent, /URLSession|upload|print\(|NSLog/);
  assert.deepEqual(Object.keys(screensOf([], String)), ["mine", "theirs"]);
});

test("the ready-made shortcut: nothing given, nothing set", () => {
  const made = JSON.parse(execFileSync("python3", ["-c", "import sys,json; sys.path.insert(0,'ios/shortcut'); sys.dont_write_bytecode=True; import make; print(json.dumps([make.NAME, make.workflow('TEAM')['WFWorkflowActions']]))"], { cwd: new URL("..", import.meta.url), encoding: "utf8" }));
  assert.equal(made[0], SHORTCUT);
  const steps = made[1].map((x) => ({ id: x.WFWorkflowActionIdentifier, ...x.WFWorkflowActionParameters }));
  assert.deepEqual(steps.map((x) => x.id.split(".").pop()), ["get", "LockScreenDrawingIntent", "conditional", "set", "conditional", "nothing"]);
  const [get, ours, only, set, end] = steps;
  assert.deepEqual([only.WFControlFlowMode, only.WFCondition, end.WFControlFlowMode, only.GroupingIdentifier === end.GroupingIdentifier], [0, 100, 2, true]);
  assert.deepEqual([ours.picture.Value.OutputUUID, set.WFSelectedPoster.Value.OutputUUID], [get.UUID, get.UUID], "that same wallpaper");
  assert.deepEqual([only.WFInput.Variable.Value.OutputUUID, set.WFInput.Value.OutputUUID], [ours.UUID, ours.UUID]);
  assert.deepEqual([get.WFPosterType, set.WFWallpaperLocation, set.WFWallpaperShowPreview, set.WFWallpaperSmartCrop, set.WFWallpaperLegibilityBlur], ["Current", ["Lock Screen"], false, false, false]);
  assert.equal(new Set(steps.map((x) => x.UUID)).size, steps.length);
  assert.match(read("../ios/App/App/WallpaperIntent.swift"), /struct LockScreenDrawingIntent: AppIntent[\s\S]*?var picture: IntentFile[\s\S]*?ReturnsValue<IntentFile\?>/);
});

test("the phone's half: no card while the wallpaper takes it, the card when it doesn't", () => {
  const prefs = read("../ios/App/Shared/LoveNote.swift");
  assert.match(prefs, /static func card\(on[\s\S]*?&& shortcutDoor\(now: now\) != "on"/);
  assert.match(prefs, /if wallOff \{ return "off" \}/);
  const app = read("../ios/App/App/DrawnOnScreen.swift");
  assert.match(app, /startNewest[\s\S]*?DrawnPrefs\.shortcutDoor\(\) != "on"/);
  assert.match(app, /"hello from your screen ♡", id: helloKind/);
  assert.match(app, /kind"\] as\? String == helloKind/);
  assert.match(read("../ios/App/App/Notifications.swift"), /DrawnOnScreen\.helloKind[^\n]*\[\.list\]/);
  assert.match(read("../ios/App/App/WallpaperIntent.swift"), /DrawnPrefs\.wallpaperMissed = Date\(\)\s*if !back \{ await DrawnOnScreen\.cardInstead\(\) \}/);
});

test("the notification's buttons: wiped off without unlocking or opening the app, draw back on the canvas", () => {
  const swift = read("../ios/App/App/Notifications.swift");
  assert.match(swift, /identifier: Self\.wipeOff, title: "wipe it off ♡", options: \[\]/);
  assert.match(swift, /identifier: Self\.drawBack, title: "draw back", options: \[\.foreground\]/);
  assert.match(swift, /case AppNotificationCategories\.wipeOff:[\s\S]*?DrawnPrefs\.wipe\([\s\S]*?DrawnOnScreen\.wipedOff\(\)/);
  assert.match(swift, /"\/world\/draw\?back=/);
  assert.match(read("../ios/App/NotificationService/NotificationService.swift"), /note\.drawing\.on != nil, DrawnPrefs\.allowed \{\s*DrawnPrefs\.came\(\)\s*opened\.screen = true/);
});
