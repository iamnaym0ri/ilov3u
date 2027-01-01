// Round 13: the full-screen viewer. What it goes by (viewerRules.js; the same numbers are asked of ViewerRules.swift in
// ios/CardTests/Tests/ViewerRulesTests.swift), what it offers (pictureActions.js), its icons, and that no film goes through the page.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { aboutMessage, chatActions, plainWords, shelfActions } from "../src/world/chat/pictureActions.js";
import { FILLS, ICONS } from "../src/world/chat/viewerIcons.js";
import { appCanShow, calmOf, cleanAction, cleanActions, clock, darkOf, footOf, isOurs, letsGo, mostOf, nearOf, placeOf, shapeOf, SIZES } from "../src/world/chat/viewerRules.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
// In the repository ios/ lies beside src/; in the round's folders one further up.
const ios = (path) => [`../ios/${path}`, `../../ios/${path}`].map((one) => new URL(one, import.meta.url)).find((url) => existsSync(url));
const swift = (name) => readFileSync(ios(`App/App/${name}`), "utf8");
const screen = { W: 393, H: 852 };
const near = (a, b, by = 0.05) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

test("A picture takes the whole screen it can, in its middle, whatever lies over it", () => {
  const foot = footOf({});
  assert.equal(foot, 58);
  assert.equal(footOf({ many: true }), 112);
  const wide = placeOf({ width: 1200, height: 900 }, { ...screen, top: 59, bottom: 34, foot });
  near(wide.y, 278.625);
  near(wide.h, 294.75);
  const upright = placeOf({ width: 600, height: 750 }, { ...screen, top: 59, bottom: 34, foot });
  assert.deepEqual([upright.x, upright.w], [0, 393]);
  near(upright.y, 180.375);
  // On a small phone one would go under the strip while there's room above: it moves up by that, never under the bar.
  const small = (width, height) => placeOf({ width, height }, { W: 375, H: 667, top: 20, bottom: 0, foot: 112 });
  near(small(600, 750).y, 86.25);
  near(small(600, 800).y, 76);
  near(small(720, 1280).y, 0.17);
  near(small(900, 600).y, 208.5);
  const tall = placeOf({ width: 1080, height: 2340 }, { ...screen, top: 59, bottom: 34, foot });
  near(tall.y, 0.25);
  near(tall.h, 851.5);
});

test("A picture said to have another shape than it has stands as it is", () => {
  const said = { width: 600, height: 1500 };
  assert.deepEqual(shapeOf(said, { width: 1200, height: 1500 }), { width: 1200, height: 1500 });
  assert.deepEqual(shapeOf(said, { width: 201, height: 500 }), said);
  assert.deepEqual(shapeOf(said, { width: 0, height: 0 }), said);
  assert.deepEqual(shapeOf(said, null), said);
});

test("Two taps fill the screen, a pull lets go, the clock", () => {
  near(nearOf({ w: 393, h: 294.75 }, screen), 852 / 294.75, 0.001);
  assert.equal(nearOf({ w: 393, h: 851.5 }, screen), 2.5);
  assert.equal(nearOf({ w: 393, h: 100 }, screen), 2.5);
  assert.equal(mostOf(1), 5);
  near(mostOf(0.33), 2 / 0.33, 0.001);
  for (const [by, speed, goes] of [[150, 0, true], [-150, -100, true], [150, -900, false], [40, 900, true], [40, 200, false], [5, 2000, false]]) assert.equal(letsGo(by, speed), goes, `${by} at ${speed}`);
  assert.equal(darkOf(0, 852), 1);
  assert.equal(darkOf(-600, 852), 0);
  assert.deepEqual([0, 74.9, 3725, NaN, -3].map(clock), ["0:00", "1:14", "1:02:05", "0:00", "0:00"]);
});

test("Both viewers have the same measures and the same icons", () => {
  const rules = swift("ViewerRules.swift");
  for (const [name, points] of Object.entries(SIZES)) assert.match(rules, new RegExp(`static let ${name}: CGFloat = ${points}\\n`), name);
  const lines = Object.fromEntries([...swift("ViewerIcons.swift").matchAll(/^ {8}"([a-z]+)": "([^"]+)",$/gm)].map(([, name, path]) => [name, path]));
  assert.deepEqual(lines, { ...ICONS });
  assert.deepEqual([...swift("ViewerIcons.swift").match(/fills: Set<String> = \[([^\]]*)\]/)[1].matchAll(/"([a-z]+)"/g)].map((one) => one[1]).sort(), [...FILLS].sort());
  for (const [name, path] of Object.entries(ICONS)) assert.match(path, /^(?:[MLHVCZ](?:-?[\d.]+)?|-?[\d.]+)(?: (?:[MLHVCZ](?:-?[\d.]+)?|-?[\d.]+))*$/, name);
});

test("What the app can open itself", () => {
  const id = "0b1f7c1e-9d53-4a27-8b6e-0f1f2a3b4c5d";
  for (const ours of [`ilov3u-media://item/${id}`, `ilov3u-media://item/${id}/full/0`, `ilov3u-media://item/${id}/thumb`, "ilov3u-media://stage/ab_12-x/full"]) assert.ok(isOurs(ours), ours);
  for (const not of [null, "blob:capacitor://localhost/1", "https://example.com/a.jpg", "ilov3u-media://stage/a.b/full", "ilov3u-media://item/x/full"]) assert.ok(!isOurs(not), String(not));
  assert.ok(appCanShow([{ type: "video", src: `ilov3u-media://item/${id}/full/1` }, { type: "gif", src: "https://example.com/a.gif" }]));
  assert.ok(!appCanShow([{ type: "image", src: "https://example.com/a.jpg" }]));
  assert.ok(!appCanShow([]));
});

test("An action comes as it's meant, or not at all", () => {
  assert.equal(cleanAction({ label: "no id" }), null);
  assert.deepEqual(cleanAction({ id: "heart", label: "give it a heart", on: false, danger: false, text: "", odd: 1 }), { id: "heart", icon: "more", label: "give it a heart", on: false });
  assert.deepEqual(cleanActions(null), { main: [], more: [] });
  assert.equal(cleanActions({ main: Array.from({ length: 9 }, (_, i) => ({ id: `a${i}`, label: "a" })) }).main.length, 4);
});

const ids = (made) => [made.main.map((one) => one.id), made.more.map((one) => one.id)];
const can = { save: true, share: true, heart: true, reply: true, remove: true, show: true };
test("In the chat: three main things at most, the rest behind the dots", () => {
  const kept = null;
  assert.deepEqual(ids(chatActions({ slide: { type: "image" }, here: 0, parts: [0], kept, mine: false, hearted: false, can })), [["heart", "keep", "save"], ["reply", "share"]]);
  assert.deepEqual(ids(chatActions({ slide: { type: "video" }, here: 1, parts: [0, 1], kept, mine: true, hearted: false, can })), [["keep", "save"], ["reply", "keep-all", "share", "delete"]]);
  assert.deepEqual(ids(chatActions({ slide: { type: "image" }, here: 0, parts: [0], kept, mine: false, hearted: false })), [["keep"], []]);
  const own = chatActions({ slide: { type: "image" }, here: 0, parts: [0], kept, mine: true, hearted: false, can });
  assert.ok(own.more.find((one) => one.id === "delete").ask, "deleting asks once more");
});
test("On our memories: where it was said, take it out (it asks), save, share", () => {
  const made = shelfActions({ slide: { type: "image" }, can });
  assert.deepEqual(ids(made), [["show", "out", "save"], ["share"]]);
  assert.equal(made.main[1].ask, "take it out?");
});
test("The words: hidden ones stay hidden, those of a picture to see once too", () => {
  assert.equal(aboutMessage({ body: "the harbour", createdAt: null }, "mochi").words, "the harbour");
  assert.equal(aboutMessage({ body: "the harbour", createdAt: null, spoilerCaption: true }, "mochi").words, "");
  assert.equal(aboutMessage({ body: "the harbour", createdAt: null, once: true }, "mochi").words, "");
  assert.equal(plainWords("  a   b "), "a b");
});

test("The page never holds a film in the app", () => {
  const id = "0b1f7c1e-9d53-4a27-8b6e-0f1f2a3b4c5d";
  assert.equal(calmOf(`ilov3u-media://item/${id}/full`), `ilov3u-media://item/${id}/calm`);
  assert.equal(calmOf(`ilov3u-media://item/${id}`), `ilov3u-media://item/${id}/calm`);
  assert.equal(calmOf(`ilov3u-media://item/${id}/full/2`), `ilov3u-media://item/${id}/calm/2`);
  assert.match(read("src/lib/filmBytes.js"), /nativeViewer\(\) \? calmBytes\(src\) : fileBytes\(src\)/);
  // What still reads a whole one: the page's own viewer and saving in an app without the plugin; the app's viewer comes first.
  const viewer = read("src/world/chat/viewer.js");
  assert.ok(viewer.indexOf("openNative(ours") > 0 && viewer.indexOf("openNative(ours") < viewer.indexOf("filmFromTap(slides[at])"));
  assert.doesNotMatch(read("src/world/chat/media.jsx"), /useFilmBytes|mediaBlob/);
  assert.doesNotMatch(read("src/world/chat/viewerNative.js"), /new Blob|arrayBuffer|createObjectURL|base64/);
  const save = read("src/world/chat/savePhotos.js");
  assert.ok(save.indexOf("nativeSave(") > 0 && save.indexOf("nativeSave(") < save.indexOf("await mediaBlob("));
});

test("Seen once: in the app it counts as seen only when it's on the screen", () => {
  const chat = read("src/lib/chat.js");
  assert.match(chat, /if \(inApp\) return \{ \.\.\.what, src: item\.url \};/);
  assert.match(chat, /if \(!inApp\) await seen\(\);\n {2}try \{\n {4}await show\(slides, seen\);/);
  const screenSwift = swift("ViewerScreen.swift");
  assert.ok(screenSwift.indexOf("self.isSeen = true") < screenSwift.indexOf('tell?("seen"'));
  assert.match(swift("ViewerPlugin.swift"), /guard !found\.temporary else \{ throw MediaError\.noFile \}/); // never saved, never shared
});

test("The two halves of the bridge use the same names", () => {
  const plugin = swift("ViewerPlugin.swift"), page = read("src/world/chat/viewerNative.js");
  assert.match(plugin, /jsName = "AppViewer"/);
  const methods = [...plugin.matchAll(/CAPPluginMethod\(name: "(\w+)"/g)].map((one) => one[1]);
  for (const [, name] of page.matchAll(/app\(\)\.(\w+)\(/g)) assert.ok(name === "addListener" || methods.includes(name), name);
  for (const name of methods) assert.match(plugin, new RegExp(`@objc func ${name}\\(_ call: CAPPluginCall\\)`), name);
  const told = new Set([...swift("ViewerScreen.swift").matchAll(/tell\?\("(\w+)"/g)].map((one) => one[1]));
  for (const what of told) assert.match(page, new RegExp(`type === "${what}"`), what);
});

test("Every new Swift file is in the App target", { skip: !ios("scripts/targets.rb") }, () => {
  const targets = readFileSync(ios("scripts/targets.rb"), "utf8");
  for (const name of ["Rules", "Icons", "Pictures", "Film", "CalmFilm", "Parts", "Bars", "Page", "Screen", "Plugin"]) assert.match(targets, new RegExp(`Viewer${name}\\.swift`));
});
