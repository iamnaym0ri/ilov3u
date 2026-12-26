// No row leads nowhere (phase 6c; App Review guideline 2.1): every in-app link in the Me tab and the
// website's shell goes to a screen that exists (a route of src/world/World.jsx or of
// src/world/me/MeSection.jsx), the four rows the source app left behind are gone ("your saves",
// "the merch shelf", "see your page like friends do" and the "your page" group with its two rows),
// and the only rows that leave the app are the website's own pages (src/lib/sitePages.js), Help &
// contact among them. Read from the source, as written.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync, readdirSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const routesOf = (source) => [...source.matchAll(/<Route\s+(?:index|path="([^"]+)")/g)].map((m) => m[1] ?? "").filter((p) => p !== "*");
const WORLD = routesOf(read("src/world/World.jsx"));
const ME = routesOf(read("src/world/me/MeSection.jsx"));

/** Whether an in-app address lands on a screen of its own (not the catch-all's redirect). */
function leadsSomewhere(to) {
  const path = to.split(/[?#]/)[0].replace(/\/$/, "");
  if (path === "/world" || path === "/world/me") return true;
  const me = path.match(/^\/world\/me\/(.+)$/);
  if (me) return ME.includes(me[1]);
  const world = path.match(/^\/world\/(.+)$/);
  if (world) return WORLD.some((route) => route === world[1] || (route.endsWith("/*") && world[1].startsWith(route.slice(0, -1))));
  return false;
}

const ME_FILES = readdirSync(new URL("../src/world/me/", import.meta.url)).filter((f) => f.endsWith(".jsx")).map((f) => `src/world/me/${f}`);
const FILES = [...ME_FILES, "src/world/WorldShell.jsx"];
const targets = (source) => [...source.matchAll(/<(?:Row|Link|NavLink)\b[^>]*?\bto="([^"]+)"/gs)].map((m) => m[1]);

test("Every row and link in the Me tab and the shell goes to a screen that exists", () => {
  assert.ok(WORLD.includes("me/*") && ME.includes("devices") && ME.includes("report"), `routes read: ${WORLD} / ${ME}`);
  const checked = [];
  for (const file of FILES) {
    for (const to of targets(read(file))) {
      checked.push(to);
      assert.ok(leadsSomewhere(to), `${file}: “${to}” leads nowhere`);
    }
  }
  assert.ok(checked.length >= 20, `${checked.length} links checked`);
  // The old settings anchors open only screens that exist.
  const anchors = read("src/world/me/MeHome.jsx").match(/const ANCHORS = \{([^}]*)\}/)[1];
  for (const [, screen] of anchors.matchAll(/:\s*"([^"]+)"/g)) assert.ok(ME.includes(screen), `the anchor's “${screen}” is a screen`);
});

test("The four leftover rows and their screens are gone", () => {
  const all = FILES.map(read).join("\n");
  for (const words of ["your saves", "the merch shelf", "see your page like friends do", 'title="your page"', "what friends can see", "how the app talks about you", "Your public profile", "The merch shelf", "Your saves"])
    assert.equal(all.includes(words), false, words);
  for (const gone of ["/world/saves", "/world/merch", "/?view=public", "/world/me/sharing", "/world/me/talk"]) assert.equal(all.includes(`"${gone}"`), false, gone);
  assert.doesNotMatch(read("src/world/me/SettingsScreens.jsx"), /SharingScreen|TalkScreen/);
  assert.doesNotMatch(read("src/world/me/MeSection.jsx"), /path="(sharing|talk)"/);
  assert.doesNotMatch(read("src/world/settings/SettingsPage.jsx"), /export function Sharing|view=public/);
});

test("lists/100 B: no row opens the website; privacy, terms & help are read in the app", () => {
  for (const file of ME_FILES) assert.doesNotMatch(read(file), /<Row\b[^>]*?\b(href=|external\b)/s, file);
  const account = read("src/world/me/AccountScreens.jsx");
  assert.match(account, /<Row to="\/world\/me\/legal" icon="[a-z]+" tone="[a-z]+" label="privacy, terms & help"/);
  assert.match(account, /<Row onClick=\{\(\) => setPage\("support"\)\} icon="[a-z]+" tone="[a-z]+" label="Help & contact"/);
  assert.match(account, /<LegalSheet name=\{page\} onClose=\{\(\) => setPage\(null\)\} \/>/);
});

test("The device list says a device was removed after 30 days away (phase 6c), and when one was last used", async () => {
  const { deviceHint, AWAY_HINT } = await import("../src/world/me/deviceWords.js");
  assert.equal(AWAY_HINT, "removed after 30 days away");
  assert.equal(deviceHint({ thisDevice: true, awayAt: null }), "this phone");
  assert.equal(deviceHint({ awayAt: "2027-01-05T04:00:00.000Z", lastSeenAt: "2026-12-01T10:00:00.000Z" }), "removed after 30 days away · it rejoins when it’s opened");
  assert.match(deviceHint({ lastSeenAt: "2026-12-01T10:00:00.000Z" }), /^last used /);
  assert.match(read("src/world/me/AccountScreens.jsx"), /hint=\{deviceHint\(device\)\}/);
  // lists/125: the sign-in's "five devices already" step says the same (it said the web view's own
  // "12/14/2026").
  const signIn = read("src/shared/opening/AppSignIn.jsx");
  assert.match(signIn, /<small>\{deviceHint\(device\)\}<\/small>/);
  assert.doesNotMatch(signIn, /toLocaleDateString\(\)/);
});
