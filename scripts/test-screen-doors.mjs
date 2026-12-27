// Request 542: what the web calls and what the iPhone answers to have the same names; the test drawing is the
// sketchbook's; WeatherKit stays behind its switch; YouTube's page may be framed by the app and nothing else.
import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { HELLO } from "../src/world/sketchbook/hello.js";
import { HSTS, PLAYER_PAGE, SITE_POLICY, securityHeaders } from "./site.mjs";

const read = (path) => fs.readFileSync(new URL(path, import.meta.url), "utf8");

test("the test drawing is the sketchbook's hello, stroke for stroke", () => {
  const json = read("../ios/App/App/HelloDrawing.swift").match(/json = #"(.*)"#/)[1];
  assert.deepEqual(JSON.parse(json), { v: 1, w: 1000, h: 2174, on: "lock", strokes: [...HELLO] });
});

test("the names the web uses are the names built", () => {
  const swift = (file) => read(`../ios/App/App/${file}`);
  const built = {
    AppTools: [swift("ToolsPlugin.swift"), swift("ToolsPlugin.swift") + swift("AskingPhone.swift"), ["allows", "ask", "openSettings"]],
    AppWeather: [swift("WeatherPlugin.swift"), swift("WeatherPlugin.swift"), ["now", "mornings", "quiet", "attribution"]],
  };
  for (const [js, [list, code, names]] of Object.entries(built)) {
    assert.match(list, new RegExp(`jsName = "${js}"`));
    for (const name of names) {
      assert.match(list, new RegExp(`\\[[^\\]]*"${name}"[^\\]]*\\]`), name);
      assert.match(code, new RegExp(`@objc func ${name}\\(`), name);
    }
  }
  assert.match(swift("MainViewController.swift"), /registerPluginInstance\(WeatherPlugin\(\)\)/);
  const core = swift("CorePlugin.swift");
  assert.match(core, /wallpaperPhoto[\s\S]*getString\("which"\)/);
  assert.equal((core.match(/LoveNotes\.forget\(\)\n\s*DrawnOnScreen\.wipe\(\)\n\s*Mornings\.forget\(\)/g) ?? []).length, 4, "signed out: no morning left behind");
  assert.doesNotMatch(core + read("../src/lib/core.js"), /openPhoneSettings/);
});

test("WeatherKit: its entitlement is the only difference, and the switch is a word or nothing", () => {
  const plain = read("../ios/App/App/App.entitlements");
  const weather = read("../ios/App/App/App-Weather.entitlements");
  assert.doesNotMatch(plain, /weatherkit/);
  const without = weather.replace(/\t<!-- WeatherKit[^\n]*-->\n\t<key>com\.apple\.developer\.weatherkit<\/key>\n\t<true\/>\n/, "");
  assert.equal(without, plain);
  assert.match(read("../ios/App/Config/Base.xcconfig"), /^ILOV3U_WEATHERKIT =( -Weather)?$/m);
  assert.match(read("../ios/App/App/Info.plist"), /<key>Ilov3uWeather<\/key>\s*<string>\$\(ILOV3U_WEATHERKIT\)<\/string>/);
  const project = read("../ios/App/App.xcodeproj/project.pbxproj");
  assert.equal((project.match(/CODE_SIGN_ENTITLEMENTS = "App\/App\$\(ILOV3U_WEATHERKIT\)\.entitlements";/g) ?? []).length, 2);
});

test("only YouTube's page may be framed, by the app; every other page by nobody", () => {
  const player = securityHeaders(PLAYER_PAGE, { production: true });
  assert.equal(player["X-Frame-Options"], undefined);
  assert.match(player["Content-Security-Policy"], /frame-ancestors 'self' capacitor:\/\/localhost$/);
  assert.equal(player["Referrer-Policy"], "strict-origin-when-cross-origin");
  assert.equal(player["Strict-Transport-Security"], HSTS);
  for (const page of ["/", "/yt", "/yt.html/x", "/privacy"]) {
    const other = securityHeaders(page, { production: true });
    assert.deepEqual([other["X-Frame-Options"], other["Content-Security-Policy"], other["Referrer-Policy"]], ["DENY", SITE_POLICY, "no-referrer"], page);
  }
});

test("request 545: a card's picture has the screen's own pixels (iOS greys out a bigger one on a 2x iPhone)", () => {
  for (const file of ["LoveNoteActivity.swift", "LoveNoteViews.swift"]) {
    const code = read(`../ios/App/Widgets/LoveNote/${file}`);
    assert.doesNotMatch(code, /scale: 3/);
    for (const [call] of code.matchAll(/(?:inkImage|LoveNotePaper\.picture)\([^\n]*/g)) assert.match(call, /scale: displayScale/);
  }
});

test("request 545: until our Shortcut has an address the setup leaves Shortcuts out; the app opens only iCloud's", () => {
  const web = read("../src/lib/drawnScreens.js");
  assert.match(web, /export const SHORTCUT_LINK = "(https:\/\/www\.icloud\.com\/shortcuts\/\w+)?";/);
  assert.match(web, /said\.shortcut === "off" && !SHORTCUT_LINK \? "none"/);
  assert.match(read("../ios/App/App/CorePlugin.swift"), /hasPrefix\("https:\/\/www\.icloud\.com\/shortcuts\/"\)/);
});
