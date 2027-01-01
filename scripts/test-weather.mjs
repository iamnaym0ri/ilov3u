// The weather over each of them (round 4): what's kept of an answer, whose is shown, when a phone writes its own again.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test, { after } from "node:test";
import { pathToFileURL } from "node:url";
import { build } from "vite";

const root = new URL("..", import.meta.url).pathname;
fs.mkdirSync(path.join(root, "node_modules/.cache"), { recursive: true });
const out = fs.mkdtempSync(path.join(root, "node_modules/.cache/ilov3u-weather-"));
after(() => fs.rmSync(out, { recursive: true, force: true }));
await build({ root, configFile: false, logLevel: "silent", mode: "development", build: { ssr: "src/lib/weather.js", outDir: out, emptyOutDir: true, minify: false } });
const { bothShow, MORNING, TELL, WEATHER_OLD_MS, degrees, feltAs, shareWeatherNow, tellWords, weatherOf, weathersOf } = await import(pathToFileURL(path.join(out, fs.readdirSync(out).find((file) => /\.m?js$/.test(file)))).href);

const NOW = Date.UTC(2026, 11, 26, 12);
const at = NOW / 1000;
const rain = { sky: "rain", wind: 2, temp: 4, at };
const item = (mine, body, more = {}) => ({ id: mine ? "m" : "t", kind: "distance", state: "open", mine, createdAt: 1, body: { on: true, setAt: at, ...body }, ...more });

test("weatherOf: a weather made whole, or null", () => {
  assert.deepEqual(weatherOf({ ...rain, wind: 9, temp: 4.4, city: "x" }), { ...rain, wind: 3 });
  assert.equal(weatherOf({ ...rain, wind: null }).wind, 0);
  for (const bad of [null, undefined, {}, { ...rain, sky: "frogs" }, { ...rain, temp: null }, { ...rain, temp: 400 }, { ...rain, at: 0 }, { ...rain, at: "x" }]) assert.equal(weatherOf(bad), null);
});

test("weathersOf: only while both share, only what's fresh", () => {
  const none = { mine: null, theirs: null };
  assert.deepEqual(weathersOf([item(true, { weather: rain }), item(false, {})], NOW), { mine: rain, theirs: null });
  assert.deepEqual(weathersOf([item(true, { weather: rain }), item(false, { on: false, weather: rain })], NOW), none);
  assert.deepEqual(weathersOf([item(true, { weather: rain })], NOW), none);
  assert.deepEqual(weathersOf([item(true, { weather: rain }), item(false, { weather: rain })], NOW + WEATHER_OLD_MS), none);
  assert.deepEqual(weathersOf([], NOW), none);
  assert.deepEqual([[item(true, {}), item(false, {})], [item(true, {}), item(false, { on: false })], [item(true, {})]].map(bothShow), [true, false, false]);
});

test("the words: cold, hot or neither; every line has its place; °F only where the phone says so", () => {
  assert.deepEqual([5, 6, 29, 30].map((temp) => feltAs({ temp })), ["cold", null, null, "hot"]);
  assert.equal(feltAs(null), null);
  assert.ok(TELL.cold.includes(tellWords("cold", NOW)));
  // A notification has no room for Apple's weather mark, so it names none of Apple's degrees.
  for (const line of [...MORNING.cold, ...MORNING.hot]) assert.doesNotMatch(line, /\{t\}|°|\d/);
  assert.deepEqual([degrees(-3, false), degrees(0, true)], ["−3°", "32°"]);
});

test("shareWeatherNow: without the app's core nothing is asked or written", async () => {
  assert.deepEqual(await shareWeatherNow(NOW), { shared: false, reason: "region" });
});

// The phone's side, with a stand-in for the core, the App Store's region and the weather plugin.
const stand = {};
globalThis.__weatherStand = stand;
const STUBS = {
  "@capacitor/core": "export const registerPlugin = () => ({ now: () => globalThis.__weatherStand.now() });",
  "./native.js": "export const isNativeApp = () => true;",
  "./region.js": "export const regionState = async () => ({ distanceAllowed: globalThis.__weatherStand.allowed });",
  "./core.js": "export const coreAvailable = () => true; export const defaultCore = () => globalThis.__weatherStand.core;",
};
const phoneOut = path.join(out, "phone");
await build({
  root, configFile: false, logLevel: "silent", mode: "development",
  plugins: [{ name: "stand-in", enforce: "pre", resolveId: (id, from) => (STUBS[id] && from?.endsWith("src/lib/weather.js") ? `\0stand:${id}` : null), load: (id) => (id.startsWith("\0stand:") ? STUBS[id.slice(7)] : null) }],
  build: { ssr: "src/lib/weather.js", outDir: phoneOut, emptyOutDir: true, minify: false },
});
const phone = await import(pathToFileURL(path.join(phoneOut, fs.readdirSync(phoneOut).find((file) => /\.m?js$/.test(file)))).href);

/** A phone whose store holds `items`; `now` is what Apple says. */
function aPhone(items, now = async () => ({ ...rain, sky: "clear", fahrenheit: false })) {
  const edits = [];
  let asked = 0;
  Object.assign(stand, { allowed: true, now: () => ((asked += 1), now(items)), core: { items: async () => items, edit: async (id, body) => void edits.push({ id, body }) } });
  return { edits, asked: () => asked };
}
const both = (mine = {}) => [item(true, mine), item(false, {})];

test("shareWeatherNow: it goes into this person's own item, and nothing else in it changes", async () => {
  const it = aPhone(both({ extra: 1 }));
  assert.deepEqual(await phone.shareWeatherNow(NOW), { shared: true });
  assert.deepEqual(it.edits, [{ id: "m", body: { on: true, setAt: at, extra: 1, weather: { ...rain, sky: "clear" } } }]);
});

test("shareWeatherNow: Apple isn't asked where distance is off or not allowed, nor while the last answer is fresh", async () => {
  for (const [items, allowed, reason] of [
    [[item(true, { on: false }), item(false, {})], true, "off"],
    [[item(true, {}), item(false, { on: false })], true, "off"],
    [both(), false, "region"],
    [both({ weather: rain }), true, "fresh"],
  ]) {
    const it = aPhone(items);
    stand.allowed = allowed;
    assert.deepEqual(await phone.shareWeatherNow(NOW), { shared: false, reason });
    assert.deepEqual([it.asked(), it.edits.length], [0, 0]);
  }
  aPhone(both({ weather: rain }));
  assert.equal((await phone.shareWeatherNow(NOW + phone.WEATHER_AGAIN_MS)).shared, true);
});

test("shareWeatherNow: no answer writes nothing; nor does one that comes after the switch went off", async () => {
  for (const now of [async () => null, async () => undefined, async () => Promise.reject(new Error("no"))]) {
    const it = aPhone(both(), now);
    assert.deepEqual(await phone.shareWeatherNow(NOW), { shared: false, reason: "unavailable" });
    assert.equal(it.edits.length, 0);
  }
  const it = aPhone(both(), async (items) => ((items[0] = item(true, { on: false })), rain));
  assert.deepEqual(await phone.shareWeatherNow(NOW), { shared: false, reason: "off" });
  assert.equal(it.edits.length, 0);
});

test("shareWeatherNow: asked again while Apple is still answering (as the app opens), it's written once", async () => {
  const it = aPhone(both());
  assert.deepEqual(await Promise.all([phone.shareWeatherNow(NOW), phone.shareWeatherNow(NOW)]), [{ shared: true }, { shared: true }]);
  assert.equal(it.edits.length, 1);
});

test("the card: no weather without Apple's mark, so an app from before shows none and no empty foot", () => {
  const card = fs.readFileSync(path.join(root, "src/world/me/us/ApartCard.jsx"), "utf8");
  assert.match(card, /const seen = shown && paired && mark \? weathers : null;/);
  assert.match(card, /\(seen\?\.mine \|\| seen\?\.theirs\) && <Source from=\{mark\} beside=\{ahead \? until : null\} \/>/);
  // Small and quiet, never gone: 10 px, still readable, 44 px for a finger, Apple's words for VoiceOver (request 561).
  const css = fs.readFileSync(path.join(root, "src/world/me/us/apart.css"), "utf8");
  assert.match(css, /\.apart__source img \{[^}]*height: 10px; opacity: \.65;/);
  assert.match(css, /\.apart__source \{[^}]*min-width: 44px; height: 44px;/);
  assert.match(card, /href=\{from\.legal\}[^>]*aria-label="weather from Apple Weather\. its legal page"/);
  const plist = fs.readFileSync(path.join(root, "ios/App/App/Info.plist"), "utf8");
  assert.match(plist, /roughly how far apart you are and the weather over each of you\./);
});
