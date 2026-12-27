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
const { MORNING, TELL, WEATHER_OLD_MS, degrees, feltAs, shareWeatherNow, tellWords, weatherOf, weathersOf } = await import(pathToFileURL(path.join(out, fs.readdirSync(out).find((file) => /\.m?js$/.test(file)))).href);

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
});

test("the words: cold, hot or neither; every line has its place; °F only where the phone says so", () => {
  assert.deepEqual([5, 6, 29, 30].map((temp) => feltAs({ temp })), ["cold", null, null, "hot"]);
  assert.equal(feltAs(null), null);
  assert.ok(TELL.cold.includes(tellWords("cold", NOW)));
  for (const line of [...MORNING.cold, ...MORNING.hot]) assert.match(line, /\{t\}/);
  assert.deepEqual([degrees(-3, false), degrees(0, true)], ["−3°", "32°"]);
});

test("shareWeatherNow: without the app's core nothing is asked or written", async () => {
  assert.deepEqual(await shareWeatherNow(NOW), { shared: false, reason: "region" });
});
