// lists/125: units and times follow the phone. Inside the app the web view's language is "en-US" on
// every iPhone (the app is localised in English only), so the phone's own measurement system and
// 24-hour setting come from the native side (Ilov3uKit PhoneUnits: on the page before it starts, and
// RegionPlugin `units` on every return). The words stay the app's own; only the clock and the unit move.
import test, { afterEach } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { clockFormat, clockText, hour24, hourText, milesHere, resetPhoneUnits, setPhoneUnits } from "../shared/phoneUnits.js";
import { roundDistance } from "../shared/distance.js";
import { openedLine } from "../shared/letters.js";
import { phoneZone } from "../shared/timeZone.js";
import { groupArtworksByDate } from "../src/world/studio/drawingTools.js";
import { groupByMonth } from "../src/world/play/gallery/kinds.js";

const root = new URL("..", import.meta.url).pathname;
afterEach(() => resetPhoneUnits());
const evening = new Date("2026-12-12T19:41:00Z");
const morning = new Date("2026-12-12T09:05:00Z");
const UTC = { timeZone: "UTC" };

test("a 12-hour phone: \"7:41 pm\", miles where it measures in miles", () => {
  setPhoneUnits({ miles: true, hour24: false });
  assert.equal(clockText(evening, UTC), "7:41 pm");
  assert.equal(clockText(morning, UTC), "9:05 am");
  assert.equal(milesHere(), true);
  assert.equal(roundDistance(1500, { miles: milesHere() }).text, "about 950 mi");
  assert.equal(hourText(21), "9 pm");
  assert.equal(hourText(12), "12 noon");
});

test("a 24-hour metric phone (an Irish one, say): \"19:41\" and \"09:05\", kilometres", () => {
  setPhoneUnits({ miles: false, hour24: true });
  assert.equal(clockText(evening, UTC), "19:41");
  assert.equal(clockText(morning, UTC), "09:05");
  assert.equal(milesHere(), false);
  assert.equal(roundDistance(1500, { miles: milesHere() }).text, "about 1,500 km");
  assert.equal(hourText(21), "21:00");
  assert.equal(hourText(7), "07:00");
});

test("the words stay the app's own: weekday, day and month around the phone's clock", () => {
  setPhoneUnits({ miles: false, hour24: true });
  assert.equal(clockFormat({ weekday: "short", ...UTC }).format(evening).toLowerCase(), "sat 19:41");
  setPhoneUnits({ miles: true, hour24: false });
  assert.equal(clockFormat({ weekday: "short", ...UTC }).format(evening).toLowerCase(), "sat 7:41 pm");
  assert.equal(openedLine(evening, { now: new Date("2026-12-12T22:00:00Z"), tz: "UTC" }), "opened today 7:41 pm ♡");
  setPhoneUnits({ miles: false, hour24: true });
  assert.equal(openedLine(evening, { now: new Date("2026-12-12T22:00:00Z"), tz: "UTC" }), "opened today 19:41 ♡");
});

test("a change on the phone shows from the next format; a broken answer changes nothing", () => {
  assert.equal(setPhoneUnits({ miles: true, hour24: false }), true);
  assert.equal(setPhoneUnits({ miles: true, hour24: false }), false, "the same answer again");
  assert.equal(setPhoneUnits({ miles: "yes" }), false);
  assert.equal(hour24(), false);
  assert.equal(setPhoneUnits({ miles: true, hour24: true }), true);
  assert.equal(clockText(evening, UTC), "19:41");
});

test("the page's start: what the native side put there is read before anything asks", async () => {
  globalThis.__ILOV3U_PHONE_UNITS__ = { miles: false, hour24: true };
  try {
    const fresh = await import(`../shared/phoneUnits.js?start=${Date.now()}`);
    assert.equal(fresh.hour24(), true);
    assert.equal(fresh.milesHere(), false);
  } finally {
    delete globalThis.__ILOV3U_PHONE_UNITS__;
  }
});

test("no screen fixes its own clock or unit: every time shown goes through shared/phoneUnits.js", () => {
  // Formats for sums (an hour of the day, quiet hours, countdowns) keep a fixed 24-hour clock.
  // mail/format.js localInput: a datetime-local field's value, which is always 24-hour ("2026-11-27T20:00"). me/Hours.jsx: the angles of a drawn clock's hands.
  const SUMS = new Set(["src/world/mail/format.js", "src/world/me/us/sky.js", "src/world/me/Hours.jsx", "src/world/chat/ChatPage.jsx", "src/world/play/games/luck/_kit/parts.jsx", "shared/time.js", "shared/quietHours.js", "shared/meetCountdown.js"]);
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(js|jsx)$/.test(name)) files.push(relative(root, path));
    }
  };
  walk(join(root, "src"));
  walk(join(root, "shared"));
  const fixed = [];
  for (const file of files) {
    if (file === "shared/phoneUnits.js" || file === "shared/distance.js") continue;
    const text = readFileSync(join(root, file), "utf8");
    text.split("\n").forEach((line, i) => {
      if (/hour12\s*:|toLocaleTimeString\(|usesMiles\(/.test(line)) fixed.push(`${file}:${i + 1}`);
      if (/hourCycle\s*:/.test(line) && !SUMS.has(file)) fixed.push(`${file}:${i + 1}`);
      if (/getHours\(\)\}:\$\{/.test(line)) fixed.push(`${file}:${i + 1}`);
    });
  }
  assert.deepEqual(fixed, []);
});

test("the iPhone side: the page gets the units before it starts, and the widgets' clock follows the phone", () => {
  const main = readFileSync(join(root, "ios/App/App/MainViewController.swift"), "utf8");
  assert.match(main, /WKUserScript\(source: PhoneUnits\.pageScript\(\), injectionTime: \.atDocumentStart/);
  const region = readFileSync(join(root, "ios/App/App/RegionPlugin.swift"), "utf8");
  assert.match(region, /CAPPluginMethod\(name: "units"/);
  assert.match(region, /call\.resolve\(PhoneUnits\.json\(\)\)/);
  const widget = readFileSync(join(root, "ios/App/Widgets/Notes/NotesWidgetModel.swift"), "utf8");
  assert.match(widget, /PhoneUnits\.clock\(date, timeZone: calendar\.timeZone\)/);
  assert.doesNotMatch(widget, /"h:mm a"/);
  const app = readFileSync(join(root, "src/shared/NativeApp.jsx"), "utf8");
  assert.equal(app.match(/refreshPhoneUnits\(\)/g)?.length, 2, "at the start and on every return");
});

// #400: the dates someone reads are on the phone's own calendar, not the server's fallback zone (UTC).
test("no DEFAULT_TZ in src/ for a moment someone reads: only a fixed day (…T12:00:00Z) prints in it", () => {
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/\.(js|jsx)$/.test(name)) files.push(relative(root, path));
    }
  };
  walk(join(root, "src"));
  const found = [];
  for (const file of files) {
    const lines = readFileSync(join(root, file), "utf8").split("\n");
    const uses = lines.map((line, i) => [line, i + 1]).filter(([line]) => /\bDEFAULT_TZ\b/.test(line) && !/^\s*import\b/.test(line));
    for (const [line, n] of uses) if (!/T12:00:00Z/.test(line)) found.push(`${file}:${n}`);
    if (!uses.length && lines.some((line) => /^\s*import\b.*\bDEFAULT_TZ\b/.test(line))) found.push(`${file}: imported, never used`);
  }
  assert.deepEqual(found, []);
});

test("at 23:30 in Chicago it's still that day there: the gallery, the doodles' days and the capsules' midnight", async () => {
  const { mkdirSync, mkdtempSync, rmSync } = await import("node:fs");
  const { pathToFileURL } = await import("node:url");
  const { build } = await import("vite");
  const { default: react } = await import("@vitejs/plugin-react");
  const was = process.env.TZ;
  process.env.TZ = "America/Chicago";
  mkdirSync(join(root, "node_modules/.cache"), { recursive: true });
  const out = mkdtempSync(join(root, "node_modules/.cache/ilov3u-phone-dates-"));
  try {
    assert.equal(phoneZone(), "America/Chicago");
    // 23:30 on 14 December in Chicago (CST) is already 05:30 on the 15th in UTC.
    const at = "2026-12-15T05:30:00Z";
    const days = groupArtworksByDate([{ id: "a", createdAt: at }]);
    assert.deepEqual([days[0].key, days[0].label], ["2026-12-14", "14 December 2026"]);
    // 23:30 on 30 November there.
    const months = groupByMonth([{ id: "b", createdAt: "2026-12-01T05:30:00Z" }]);
    assert.deepEqual([months[0].key, months[0].label], ["2026-11", "november 2026"]);
    await build({ root, configFile: false, logLevel: "silent", mode: "development", plugins: [react()], build: { ssr: "scripts/test-support/phone-dates.jsx", outDir: out, emptyOutDir: true, write: true, minify: false } });
    const { savedOn, untilTomorrow } = await import(pathToFileURL(join(out, readdirSync(out).find((file) => /\.m?js$/.test(file)))).href);
    assert.equal(savedOn(at), "14 dec 2026", "a drawing saved now shows today's date");
    assert.equal(untilTomorrow(new Date(at)), "in 30 min", "new capsules at this phone's midnight, half an hour away");
  } finally {
    if (was === undefined) delete process.env.TZ;
    else process.env.TZ = was;
    rmSync(out, { recursive: true, force: true });
  }
});
