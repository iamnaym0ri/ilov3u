// A love note drawn by hand (request 491): the strokes and their timing (src/world/draw/ink.js), how
// it travels inside a chat photo (lib/chatItems.js), and the native pieces that show it: the cold
// start on the canvas, the notification extension's picture and the Love note widgets.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decodeStroke } from "../shared/duo/drawing.js";
import { INKS, LIMITS, PAGE, chars, drawingBody, fitDrawing, inkBounds, pointsShown, readDrawing, recorder, timeline } from "../src/world/draw/ink.js";
import { itemOfMessage, messageOf } from "../src/lib/chatItems.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

function draw(rec, from, steps, { at = 0, ink = 1, size = 0, every = 16 } = {}) {
  rec.begin(from[0], from[1], at, { ink, size });
  for (let i = 1; i <= steps; i += 1) rec.add(from[0] + i * 9, from[1] + Math.round(Math.sin(i / 3) * 40), at + i * every);
  return rec.end(at + steps * every);
}

test("a stroke is recorded with its ink, its size, its points and their timing", () => {
  const rec = recorder();
  const first = draw(rec, [100, 400], 30, { ink: 1, size: 1 });
  const second = draw(rec, [120, 600], 10, { at: 1480, ink: 3, size: 0, every: 40 });
  const a = decodeStroke(first);
  const b = decodeStroke(second);
  assert.equal(a.ink, 1);
  assert.equal(a.size, 1);
  assert.equal(a.gap, 0);
  assert.deepEqual(a.points[0].slice(0, 2), [100, 400]);
  assert.ok(a.points.length > 5 && a.points.length <= 31, "nearly straight bits are simplified away");
  assert.equal(a.points.at(-1)[2], 48, "480 ms to draw, in centiseconds");
  assert.equal(b.gap, 100, "the pause before it: 1480 − 480 ms");
  assert.equal(b.ink, 3);
  assert.equal(rec.strokes.length, 2);
  rec.undo();
  assert.equal(rec.strokes.length, 1);
  rec.redo(second);
  assert.equal(rec.strokes.length, 2);
  assert.equal(INKS.length, 7, "the doodle post's six and cream for the night paper");
});

test("the page fills up: no stroke past the limit", () => {
  const rec = recorder();
  for (let i = 0; i < LIMITS.strokes; i += 1) draw(rec, [10 + (i % 90) * 10, 20 + Math.floor(i / 90) * 50], 1, { at: i * 100 });
  assert.equal(rec.begin(5, 5, 99_999, { ink: 0, size: 0 }), false);
  assert.ok(rec.fullness() >= 1);
});

test("the replay runs at the speed it was drawn, with long pauses shortened and a cap overall", () => {
  const rec = recorder();
  draw(rec, [100, 100], 20, { every: 20 });
  draw(rec, [100, 300], 20, { at: 5400, every: 20 });
  const { entries, total } = timeline(rec.strokes);
  assert.equal(entries[0].start, 0);
  assert.equal(entries[0].end, 400);
  assert.equal(entries[1].start, 400 + 900, "a five-second pause plays as 0.9 s");
  assert.equal(total, entries[1].end);
  assert.equal(pointsShown(entries[0], -1), 0);
  assert.equal(pointsShown(entries[0], 0), 1);
  assert.equal(pointsShown(entries[0], 10_000), entries[0].times.length);
  const mid = pointsShown(entries[0], 200);
  assert.ok(mid > 1 && mid < entries[0].times.length, `half way: ${mid}`);
  const slow = recorder();
  for (let i = 0; i < 40; i += 1) draw(slow, [100, 20 + i * 20], 60, { at: i * 3000, every: 30 });
  assert.ok(timeline(slow.strokes).total <= 14_000 + 1, "a long drawing plays faster, 14 s at most");
});

test("a love note travels as a chat photo carrying its strokes, made to fit the core's limit", () => {
  const rec = recorder();
  draw(rec, [200, 200], 40);
  const body = drawingBody({ strokes: rec.strokes, paper: "night" });
  assert.deepEqual(Object.keys(body).sort(), ["h", "paper", "strokes", "v", "w"]);
  assert.equal(body.w, PAGE);
  const back = drawingBody({ strokes: rec.strokes, paper: "nope", under: rec.strokes, back: "5f0c6c1e-0000-4000-8000-000000000001" });
  assert.equal(back.paper, "cream");
  assert.equal(back.under.length, 1);
  // Too much ink: simpler lines until it fits, the bottom layer first.
  const busy = recorder();
  for (let i = 0; i < 60; i += 1) draw(busy, [10, 10 + i * 15], 100, { at: i * 2000, every: 8 });
  const big = { v: 1, w: PAGE, h: PAGE, paper: "cream", strokes: busy.strokes, under: busy.strokes };
  const limit = Math.round(chars(busy.strokes) * 1.4);
  const fitted = fitDrawing(big, limit);
  assert.ok(fitted && JSON.stringify(fitted).length <= limit);
  assert.equal(fitDrawing(big, 200), null, "or it can't go");
  // The item: a photo with `drawing`; read back as a love note (its strokes stay in the store).
  const sent = itemOfMessage({ kind: "image", clientId: "c1", drawing: body, media: { items: [{ type: "image", width: 1000, height: 1000, mime: "image/png" }] } });
  assert.equal(sent.kind, "chat");
  assert.equal(sent.body.type, "image");
  assert.deepEqual(sent.body.drawing, body);
  const shown = messageOf({ id: "i1", kind: "chat", state: "open", body: sent.body, createdAt: 1 }, {});
  assert.equal(shown.drawing, true);
  assert.equal(messageOf({ id: "i2", kind: "chat", state: "open", body: { type: "image", album: [] }, createdAt: 1 }, {}).drawing, undefined);
  assert.deepEqual(readDrawing(body).strokes, body.strokes);
  assert.equal(readDrawing({ strokes: [["x"]] }), null);
  const box = inkBounds(rec.strokes);
  assert.ok(box.w > 300 && box.h > 50);
});

test("one tap is ink: a love-note link starts the app on the canvas, with no opening scene", () => {
  const scene = read("../ios/App/App/SceneDelegate.swift");
  const controller = read("../ios/App/App/MainViewController.swift");
  const main = read("../src/main.jsx");
  const opening = read("../src/shared/opening/index.js");
  // The launch link is read before the screen loads, and handed to the page before it starts.
  assert.ok(scene.indexOf("MainViewController.launchPath = ") < scene.indexOf("window?.rootViewController = MainViewController()"));
  assert.match(controller, /url\.path == "\/world\/draw"/);
  assert.match(controller, /window\.__ILOV3U_LAUNCH__ = /);
  assert.match(main, /history\.replaceState\(null, "", window\.__ILOV3U_LAUNCH__\)/);
  assert.match(main, /<Route path="\/world\/draw" element={<DrawPage \/>} \/>/);
  assert.match(main, /^import DrawPage from "\.\/world\/draw\/DrawPage\.jsx";$/m, "in the first bundle, nothing to load");
  assert.match(opening, /location\.pathname\.startsWith\("\/world\/draw"\)/);
  // The chat's composer has the draw button; the Control and the widgets open the same page.
  assert.match(read("../src/world/chat/Composer.jsx"), /aria-label="Draw a love note"/);
  assert.match(read("../ios/App/Widgets/LoveNote/LoveNoteControl.swift"), /OpenURLIntent\(URL\(string: "ilov3u:\/\/open\/world\/draw"\)!\)/);
});

test("the partner's phone: the picture on the notification and in the widgets, kept sealed; locked stays neutral", () => {
  const service = read("../ios/App/NotificationService/NotificationService.swift");
  const store = read("../ios/App/Shared/LoveNote.swift");
  const widget = read("../ios/App/Widgets/LoveNote/LoveNoteWidget.swift");
  const views = read("../ios/App/Widgets/LoveNote/LoveNoteViews.swift");
  const plugin = read("../ios/App/App/CorePlugin.swift");
  assert.match(service, /outcome\.category == "CHAT_DRAWING", !outcome\.locked/);
  assert.match(service, /LoveNotes\.keep\(note, host: host, timeout: max\(1, 20 - handled\.seconds\), open: !ChatPreviews\.hidden\)/);
  assert.match(service, /WidgetCenter\.shared\.reloadTimelines\(ofKind: LoveNotes\.kind\)/);
  assert.match(service, /case "drawing": return itemId\.map \{ "\/world\/draw\?item=/);
  // Sealed as the server holds it; opened only into a temporary file, gone at once.
  assert.match(store, /try host\.downloadSealed\(thumb, to: part, timeout: timeout\)/);
  assert.match(store, /defer \{ try\? FileManager\.default\.removeItem\(at: out\) \}/);
  assert.doesNotMatch(store, /\.write\(to:/, "no plain picture is written");
  assert.match(store, /if locked\(host\) \{\s*return remember|let isLocked = locked\(host\)/);
  assert.match(widget, /if LoveNotes\.locked\(host\) \{ return LoveNoteEntry\(date: now, shows: \.locked\) \}/);
  assert.match(widget, /\.supportedFamilies\(\[\.systemSmall, \.systemMedium, \.systemLarge, \.accessoryRectangular, \.accessoryCircular\]\)/);
  assert.match(views, /widgetAccentedRenderingMode\(\.fullColor\)/);
  assert.match(views, /ctx\.stroke\(path, with: \.foreground, style: style\)/, "the Lock Screen's tint");
  // Gone with the person: signing out, leaving, the store erased.
  assert.equal((plugin.match(/LoveNotes\.forget\(\)/g) ?? []).length, 4);
  assert.match(plugin, /if changed \{ WidgetCenter\.shared\.reloadTimelines\(ofKind: LoveNotes\.kind\) \}/);
  assert.match(read("../ios/scripts/targets.rb"), /%w\[Notes Con Signals Stats LoveNote\]/);
});
