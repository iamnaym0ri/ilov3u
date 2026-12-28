// A love note drawn by hand (request 491): the strokes and their timing (src/world/draw/ink.js), how
// it travels inside a chat photo (lib/chatItems.js), and the native pieces that show it: the cold
// start on the canvas, the notification extension's picture and the Love note widgets.
import fs from "node:fs";
import { SCREEN_WISH, OLD_WISH, wishForWallpaper, wished } from "../src/lib/screenWish.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { decodeStroke } from "../shared/duo/drawing.js";
import { INKS, LIMITS, PAGE, chars, drawingBody, fitDrawing, inkBounds, pointsShown, readDrawing, recorder, timeline } from "../src/world/draw/ink.js";
import { comesNow, nextArrival } from "../src/world/draw/arrivals.js";
import { cutOf, drawHere, movedSpot, wallStyle, landing, openDoors, screensOf } from "../src/world/draw/doors.js";
import { chatPage, itemOfMessage, messageOf } from "../src/lib/chatItems.js";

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
  assert.match(opening, /if \(opensOnInk\(location\.pathname \+ location\.search\)\)/);
  // The sketchbook in play, from the widget or a drawing's notification, starts the same way (request 531).
  const opensOnInk = new Function(`return ${opening.match(/export const opensOnInk = (.+);/)[1]}`)();
  for (const path of ["/world/draw", "/world/draw?item=a", "/world/play?sketchbook=1", "/world/play?sketchbook=1&on=lock", "/world/play?doodle=ab-1"]) assert.ok(opensOnInk(path), path);
  for (const path of ["/world/play", "/world/play?gallery=1", "/world/play?sketchbook=10", "/world", "/world/drawer"]) assert.ok(!opensOnInk(path), path);
  assert.match(scene, /drawPath\(connectionOptions\.notificationResponse\)/);
  assert.match(controller, /actionIdentifier == UNNotificationDefaultActionIdentifier/);
  // The chat's composer has the draw button; the Control and the widgets open the same page.
  assert.match(read("../src/world/chat/Composer.jsx"), /key: "draw", label: "draw a love note", onPick: onDraw/);
  assert.match(read("../ios/App/Widgets/LoveNote/LoveNoteControl.swift"), /OpenURLIntent\(URL\(string: "ilov3u:\/\/open\/world\/draw"\)!\)/);
});

test("the partner's phone: every drawing is painted from its strokes; locked stays neutral", () => {
  const service = read("../ios/App/NotificationService/NotificationService.swift");
  const store = read("../ios/App/Shared/LoveNote.swift");
  const widget = read("../ios/App/Widgets/LoveNote/LoveNoteWidget.swift");
  const views = read("../ios/App/Widgets/LoveNote/LoveNoteViews.swift");
  const plugin = read("../ios/App/App/CorePlugin.swift");
  assert.match(service, /outcome\.category == "CHAT_DRAWING", !outcome\.locked/);
  assert.match(service, /if ChatPreviews\.hidden \{ return opened \}\s*opened\.thumbnail = LoveNotes\.attachment\(note, host: host\)/);
  assert.match(service, /WidgetCenter\.shared\.reloadTimelines\(ofKind: LoveNotes\.kind\)/);
  assert.match(service, /case "drawing": return itemId\.map \{ "\/world\/draw\?item=/);
  // This person's own screenshots wait sealed; opened only into a temporary file, gone at once.
  assert.match(store, /try\? host\.downloadSealed\(file, to: part, timeout: timeout\)/);
  assert.match(store, /defer \{ try\? FileManager\.default\.removeItem\(at: out\) \}/);
  assert.match(widget, /if LoveNotes\.locked\(host\) \{ return LoveNoteEntry\(date: now, shows: \.locked\) \}/);
  assert.match(widget, /\.supportedFamilies\(\[\.systemSmall, \.systemMedium, \.systemLarge, \.accessoryRectangular, \.accessoryCircular\]\)/);
  assert.match(views, /widgetAccentedRenderingMode\(\.fullColor\)/);
  assert.match(views, /ctx\.stroke\(path, with: \.foreground, style: style\)/, "the Lock Screen's tint");
  // Gone with the person: signing out, leaving, the store erased; the lock screen too.
  assert.equal((plugin.match(/LoveNotes\.forget\(\)\n\s*DrawnOnScreen\.wipe\(\)/g) ?? []).length, 4);
  assert.match(plugin, /if changed \{ WidgetCenter\.shared\.reloadTimelines\(ofKind: LoveNotes\.kind\) \}/);
  assert.match(read("../ios/scripts/targets.rb"), /%w\[Notes Con Signals Stats LoveNote\]/);
});

// ---------- request 503: on their screen ----------

const on = (id, place, more = {}) => ({ id, kind: "chat", state: "open", mine: false, place, createdAt: 1000 + place, body: { type: "image", drawing: { v: 1, w: 1000, h: 2174, on: "lock", strokes: [[2, 0, 100, 200, 50, 60, 4]] } }, ...more });

test("a drawing on their screen carries only its ink, as tall as their screen", () => {
  const rec = recorder();
  draw(rec, [200, 1500], 20);
  const body = drawingBody({ strokes: rec.strokes, paper: "night", on: "home", h: 2164.4 });
  assert.deepEqual(Object.keys(body).sort(), ["h", "on", "strokes", "v", "w"], "no paper, no picture of their screen");
  assert.equal(body.h, 2164);
  assert.equal(drawingBody({ strokes: rec.strokes, on: "fridge" }).on, undefined);
  assert.deepEqual([readDrawing(body).on, readDrawing(body).h], ["home", 2164]);
  assert.equal(readDrawing({ ...body, h: 1e9 }).h, 3000);
  assert.equal(readDrawing({ ...body, on: "x" }).on, null);
  assert.equal(messageOf({ id: "i1", kind: "chat", state: "open", body: { type: "image", drawing: body, album: [] }, createdAt: 1 }, {}).drawnOn, "home");
});

test("where a drawing lands is only what's open on the partner's phone; quiet hours win", () => {
  const door = (more) => landing({ name: "mochi", ...more });
  assert.equal(door({ on: "lock", doors: { lock: true, wall: true } }).door, "wall");
  assert.equal(door({ on: "lock", doors: { lock: true } }).words, "on mochi’s lock screen ♡");
  assert.equal(door({ on: "home", doors: { lock: true, widget: true } }).door, "widget");
  assert.equal(door({ on: "home", doors: { lock: true } }).door, "lock");
  assert.equal(door({ on: "lock", doors: null }).words, "it comes to mochi as a notification", "their phone never said");
  for (const doors of [{}, { widget: true }]) assert.equal(door({ on: "lock", doors }).words, "mochi’s lock screen is closed for drawings: it comes as a notification");
  assert.equal(drawHere({ name: "mochi", doors: { lock: true } }), "draw here, it lands on mochi’s lock screen ♡");
  for (const doors of [null, {}, { widget: true }]) assert.doesNotMatch(drawHere({ name: "mochi", doors }), /lands on/);
  assert.doesNotMatch(drawHere({ name: "mochi", doors: { lock: true }, quiet: true }), /lands on/);
  assert.deepEqual(door({ on: "lock", doors: { lock: true, wall: true }, quiet: true }), { door: null, words: "quiet hours: they see it now if they’re up, or when they wake ♡" });
});

test("what this phone tells the partner's: only doors that are really open, none with locked notifications", () => {
  const phone = { available: true, ios: 27, on: true, card: "on", shortcut: "on", wallpaper: true, widget: false };
  assert.deepEqual(openDoors(phone), { lock: true, wall: true });
  assert.deepEqual(openDoors({ ...phone, card: "wait", wallpaper: false }), {}, "no token yet; a shortcut without a photo sets nothing");
  assert.deepEqual(openDoors({ ...phone, on: null }), { lock: true, wall: true }, "never touched is a yes");
  for (const push of ["off", "ask"]) assert.equal(openDoors({ ...phone, push }).lock, undefined, "nothing arrives by itself");
  assert.deepEqual(openDoors({ ...phone, ios: 26 }), { lock: true }, "there it only changes when an app is opened");
  for (const shut of [{ on: false }, { available: false }]) assert.deepEqual(openDoors({ ...phone, ...shut }), {});
  assert.deepEqual(openDoors(phone, { locked: true }), {});
});

test("request 568: the film is gone with every door to it, and nobody is told to lock their phone", () => {
  assert.equal(fs.existsSync(new URL("../src/world/draw/setup", import.meta.url)), false);
  const all = (dir) => fs.readdirSync(new URL(dir, import.meta.url), { recursive: true }).filter((f) => /\.(jsx?|swift)$/.test(f) && !f.startsWith("App/public")).map((f) => read(`${dir}/${f}`)).join("\n");
  const code = all("../src") + all("../ios/App");
  assert.doesNotMatch(code, /useSetup|askEarly|askLockScreen|testDrawing|openShortcuts|SHORTCUT_LINK|HelloDrawing|lock your phone (once|now)/);
});

test("request 568: the wish is an item of its own, once a day; nothing but the drawing goes into the chat", async () => {
  const items = [];
  const sent = [];
  const core = {
    items: async ({ kinds }) => items.filter((x) => kinds.includes(x.kind) && x.state === "open"),
    delete: async (id) => (items.find((x) => x.id === id).state = "deleted"),
    send: async (kind, body) => (sent.push(kind), items.push({ id: `w${sent.length}`, kind, body, mine: true, state: "open", createdAt: body.setAt })),
  };
  const now = Date.UTC(2026, 11, 27, 12);
  assert.deepEqual(await Promise.all([wishForWallpaper(core, now), wishForWallpaper(core, now)]), ["sent", "sent"]);
  assert.equal(await wishForWallpaper(core, now + 23 * 3600_000), "already");
  assert.equal(await wishForWallpaper(core, now + 25 * 3600_000), "sent");
  assert.deepEqual(sent, [SCREEN_WISH, SCREEN_WISH], "two taps at once are one wish; the next day another");
  assert.equal(items.filter((x) => x.state === "open").length, 1, "only the newest stays");
  const theirs = items.map((x) => ({ ...x, mine: false }));
  assert.equal(wished(theirs), true);
  assert.equal(wished(theirs, now / 1000 + 26 * 3600), false, "a wallpaper came since");
  assert.equal(wished(items), false, "my own isn't theirs");
  const sending = read("../src/world/draw/useSendDrawing.js");
  assert.equal((sending.match(/sendMessageOptions\(/g) ?? []).length, 1, "the drawing's own message is the only one");
  assert.match(sending, /mutate\(\{ clientId, kind: "image", body: "", drawing,/);
});

test("request 568: the wishes sent as messages until 24 aren't drawn, and nothing else is hidden", () => {
  const said = (id, text) => ({ id, kind: "chat", state: "open", mine: false, createdAt: 1, place: 1, body: { type: "text", text } });
  const rows = chatPage([said("a", OLD_WISH), said("b", `${OLD_WISH} please`), said("c", "hi")], [], { me: "me", partner: "them" });
  assert.deepEqual(rows.map((m) => m.id), ["b", "c"]);
});

test("a photo is cut as iOS fills the screen with it, as far along as they put it", () => {
  const screen = { width: 828, height: 1792 };
  const lying = cutOf({ width: 4000, height: 3000 }, screen, { x: 0 });
  assert.deepEqual([Math.round(lying.x), Math.round(lying.y), Math.round(lying.h)], [0, 0, 3000]);
  assert.equal(Math.round(cutOf({ width: 4000, height: 3000 }, screen, { x: 1 }).x), Math.round(4000 - lying.w));
  const tall = cutOf({ width: 1000, height: 4000 }, screen);
  assert.deepEqual([tall.x, Math.round(tall.w)], [0, 1000]);
  assert.equal(Math.round(tall.y), Math.round((4000 - tall.h) / 2));
});

test("request 579: moved both ways and pinched, and the same cut in the sheet, the kept JPEG and the given one", () => {
  const screen = { width: 828, height: 1792 };
  const photo = { width: 3024, height: 4032 };
  const under = (cut, at) => [cut.x + at.x * cut.w, cut.y + at.y * cut.h];
  // Pinched to twice the size and dragged down and right: what lay under the fingers still does.
  const [from, to] = [{ x: 0.4, y: 0.3 }, { x: 0.55, y: 0.45 }];
  const spot = movedSpot(photo, screen, { x: 0.5, y: 0.5, zoom: 1 }, { from, to, grow: 2 });
  assert.equal(spot.zoom, 2);
  const [was, is] = [under(cutOf(photo, screen), from), under(cutOf(photo, screen, spot), to)];
  was.forEach((n, i) => assert.ok(Math.abs(n - is[i]) < 0.01));
  // Never past the photo's edge, never smaller than the screen.
  const far = movedSpot(photo, screen, spot, { from: { x: 0, y: 0 }, to: { x: 9, y: 9 }, grow: 0.1 });
  assert.deepEqual([far.x, far.zoom], [0, 1]);
  const cut = cutOf(photo, screen, far);
  assert.ok(cut.x >= 0 && cut.y >= 0 && cut.x + cut.w <= photo.width + 0.01 && cut.y + cut.h <= photo.height + 0.01);
  // The sheet lays the photo so that the cut's corners are the glass's.
  const one = cutOf(photo, screen, spot);
  const { "--wall-w": w, "--wall-x": x, "--wall-h": h, "--wall-y": y } = Object.fromEntries(Object.entries(wallStyle(photo, one)).map(([k, v]) => [k, parseFloat(v) / 100]));
  for (const [a, b] of [[-x / w, one.x / photo.width], [(1 - x) / w, (one.x + one.w) / photo.width], [-y / h, one.y / photo.height], [(1 - y) / h, (one.y + one.h) / photo.height]]) assert.ok(Math.abs(a - b) < 1e-4);
  // One JPEG of that cut, screen-shaped: given to the partner and kept here.
  const lib = read("../src/lib/drawnScreens.js");
  assert.match(lib, /const cut = cutOf\(bitmap, screen, spot\)/);
  assert.match(lib, /wallpaperOf\(file, \{ spot \}\)[\s\S]*giveScreen\(\{ which, blob, width, height, tone \}\)[\s\S]*keepHere\(blob, which, yes\)/);
  assert.equal((read("../src/world/draw/WallpaperSheet.jsx") + read("../src/world/draw/WholeScreen.jsx")).match(/file: photo\.file, spot(, yes: true)? \}/g).length, 2);
});

test("it comes by itself once, the newest only, and never where it mustn't", () => {
  const now = 1100 * 1000;
  assert.equal(nextArrival([on("a", 1), on("b", 2)], [], now).id, "b");
  assert.equal(nextArrival([on("a", 1), on("b", 2)], ["b"], now), null, "an older one doesn't follow it");
  assert.equal(nextArrival([on("a", 1, { mine: true })], [], now), null);
  assert.equal(nextArrival([on("a", 1, { state: "deleted" })], [], now), null);
  assert.equal(nextArrival([on("a", 1)], [], now + 4 * 86_400_000), null, "not days later");
  const arrival = nextArrival([on("a", 1)], [], now);
  const comes = (more) => comesNow({ arrival, on: true, path: "/world", ...more });
  assert.equal(comes({}), true);
  assert.equal(comes({ on: null }), true, "never touched is a yes: nothing asks first");
  assert.equal(comes({ on: false }), false);
  for (const no of [{ path: "/world/draw" }, { locked: true }, { chatLocked: true }, { quiet: true }, { visible: false }, { path: "/" }, { arrival: null }]) assert.equal(comes(no), false, JSON.stringify(no));
});

test("each person's newest screenshot per screen, by whose it is", () => {
  const item = (id, mine, which, createdAt, state = "open") => ({ id, mine, kind: "screen", state, createdAt, body: { which, width: 1206, height: 2622 } });
  const { mine, theirs } = screensOf([item("1", true, "lock", 1), item("2", true, "lock", 2), item("3", false, "home", 1), item("4", false, "lock", 1, "deleted")], (id) => `u:${id}`);
  assert.deepEqual([mine.lock.id, mine.home, theirs.home.url, theirs.home.tall, theirs.lock], ["2", null, "u:3", 2174, null]);
  // Round 4: a wallpaper stands for both screens until there's a second one; a screenshot only for its own.
  const wall = (id, which, tone) => ({ ...item(id, true, which, 5), body: { which, width: 1206, height: 2622, wall: true, tone } });
  const one = screensOf([wall("w", "lock", "light")], (id) => id).mine;
  assert.deepEqual([one.home.id, one.home.tone, one.lock.wall], ["w", "light", true]);
  assert.equal(screensOf([wall("w", "lock"), wall("v", "home")], (id) => id).mine.home.id, "v");
});

test("the lock screen: the picture first, then an opaque id; off, locked, hidden or quiet, nothing", () => {
  const service = read("../ios/App/NotificationService/NotificationService.swift");
  assert.match(service, /if DrawnPrefs\.card\(on: note\.drawing\.on, quiet: quiet\) \{\s*opened\.onScreen = LiveStart\.ask\(item: note\.id, drawing: note\.raw, at: note\.at, awake: quiet \? DrawnPrefs\.awake\(\) : nil,/);
  assert.ok(service.indexOf("opened.thumbnail = LoveNotes.attachment(note") < service.indexOf("DrawnPrefs.card(on:"), "the picture is there whatever comes of the card");
  const live = read("../ios/App/Shared/LiveStart.swift");
  // The owner said yes to both (request 509); their words are in the privacy policy. The wallpaper action is on since request 539.
  const shared = read("../ios/App/Shared/LoveNote.swift");
  assert.match(shared, /static let lockScreen = true/);
  assert.match(shared, /static var allowed: Bool \{ on != false \}/);
  assert.doesNotMatch(shared + service + read("../ios/App/App/DrawnOnScreen.swift"), /DrawnPrefs\.on [!=]= true/, "never touched is a yes everywhere");
  assert.match(read("../ios/App/App/WallpaperIntent.swift"), /^#if ILOV3U_WALLPAPER$/m);
  assert.match(read("../ios/App/App/AppShortcuts.swift"), /#if ILOV3U_WALLPAPER[\s\S]*DrawingOnWallpaperIntent[\s\S]*#endif/);
  const project = read("../ios/App/App.xcodeproj/project.pbxproj");
  assert.equal((project.match(/SWIFT_ACTIVE_COMPILATION_CONDITIONS = "?(DEBUG )?ILOV3U_WALLPAPER"?;/g) ?? []).length, 2, "the App target only, Debug and Release");
  assert.match(read("../src/lib/core.js"), /^const SKY = true;$/m);
  const policy = read("../server/content/pages/privacy.md");
  for (const words of [/that a phone put something on its\s+lock screen, and when, never the drawing/, /A number and the colour of each other's sky, not a map/, /remembers only whether you last had the app open, left it or closed it/]) assert.match(policy, words);
  assert.match(live, /DrawnCards\.write\(opaque, item: item, drawing: drawing, now: max\(Date\(\), at\)\)[\s\S]*\["token": token, "id": opaque\][\s\S]*if let awake \{ body\["awake"\] = awake \}/, "awake goes up in quiet hours only");
  assert.match(read("../ios/App/Shared/DrawnActivity.swift"), /struct ContentState: Codable, Hashable \{\s*var id: String\s*var turn: Int\?\s*\}/);
  assert.match(read("../ios/App/Widgets/LoveNote/LoveNoteActivity.swift"), /drawing = stale \? nil : DrawnCards\.read\(state\.id\)\?\.drawing/);
  assert.match(read("../ios/App/App/Info.plist"), /<key>NSSupportsLiveActivities<\/key>\s*<true\/>/);
  assert.match(read("../ios/App/App/WallpaperIntent.swift"), /DrawnPrefs\.allowed[\s\S]*host\.core\.lockedNotifications\(\)[\s\S]*if !locked \{/);
});

test("request 539: the card never opens the store; the web's doors; silent when Apple took it", () => {
  const card = read("../ios/App/Widgets/LoveNote/LoveNoteActivity.swift");
  assert.doesNotMatch(card, /RustCore|CoreHost|DrawnPrefs|LoveNotes\./);
  const app = read("../ios/App/App/DrawnOnScreen.swift");
  for (const words of [/"onScreen"\] as\? Bool == true/, /"your screen is yours again ♡"/, /shortcutWait: TimeInterval = 30/]) assert.match(app, words);
  const plugin = read("../ios/App/App/CorePlugin.swift");
  const bridge = read("../src/lib/core.js");
  for (const name of ["screenDoors", "screenHello", "putOnMyScreen"]) {
    assert.match(plugin, new RegExp(`@objc func ${name}\\(`));
    assert.equal(plugin.split(`"${name}"`).length, 2);
    assert.match(bridge, new RegExp(`${name}: .*call\\("${name}"`));
  }
});

test("the Us page's critter stays on the profile card, and the sky reaches the page", () => {
  const account = read("../src/lib/account.js");
  const cleanHalf = new Function("ADDRESS_MAX", "LINE_MAX", "RINGS", "LISTENS", "cleanNameLook", `return ${account.match(/export (function cleanHalf[\s\S]*?\n\})/)[1]}`)(16, 60, ["plain", "gold"], ["apple"], (look) => look);
  assert.deepEqual(cleanHalf({ critter: "bunny", line: "hi" }), { critter: "bunny", line: "hi" });
  const full = { stance: "sit", nameLook: { font: "script" }, listens: "apple", doors: { lock: true } };
  assert.deepEqual(cleanHalf({ ...full, doors: { lock: true, wall: false, other: true } }), full);
  assert.deepEqual(cleanHalf({ stance: "fly", listens: "radio", doors: "all" }), {});
  assert.deepEqual(cleanHalf({ critter: { kind: "cat" } }).critter, undefined);
  assert.equal(cleanHalf({ critter: "x".repeat(500) }).critter, undefined);
  assert.match(read("../core/crates/ilov3u-core/src/location.rs"), /"sky": sky\(mine && theirs,/);
});
