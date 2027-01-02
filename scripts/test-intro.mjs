// The intro slideshow (#411, lists/133): when it shows, and that the front door wires it in.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { SEEN, introSeen, keepIntroSeen, wantsIntro } from "../src/world/onboarding/intro/introSeen.js";

const memory = () => {
  const map = new Map();
  return { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)) };
};

test("in the app only, signed out, once per install; never with an invite, an ended session or a pause", () => {
  const base = { app: true, seen: false, invited: false, ended: null, paused: null };
  assert.equal(wantsIntro(base), true);
  assert.equal(wantsIntro({ ...base, app: false }), false);
  assert.equal(wantsIntro({ ...base, seen: true }), false);
  assert.equal(wantsIntro({ ...base, invited: true }), false);
  assert.equal(wantsIntro({ ...base, back: true }), false, "somebody this phone knows (request 559)");
  assert.equal(wantsIntro({ ...base, ended: "elsewhere" }), false);
  assert.equal(wantsIntro({ ...base, paused: { message: null } }), false);
  const store = memory();
  assert.equal(introSeen(store), false);
  keepIntroSeen(store);
  assert.equal(introSeen(store), true);
  assert.equal(store.getItem(SEEN), "yes");
  // Nowhere to keep it: shown again, never a crash.
  assert.equal(introSeen({ getItem: () => { throw new Error("no storage"); } }), false);
});

test("the front door: the sign-in sits behind the last page; no plus page in the slideshow", async () => {
  const entry = await readFile(new URL("../src/shared/opening/AppEntry.jsx", import.meta.url), "utf8");
  assert.match(entry, /wantsIntro\(\{ app: isAppShell\(\), seen: introSeen\(\), invited: Boolean\(heldInviteLink\(\)\)/);
  assert.match(entry, /<AppSignIn\s+onUnlocked=\{onUnlocked\}[\s\S]{0,200}\{\.\.\.\(intro \?/);
  const pages = await readFile(new URL("../src/world/onboarding/intro/pages.js", import.meta.url), "utf8");
  assert.doesNotMatch(pages, /paywall|PlusLockup|ilov3u_plus/i);
  const flow = await readFile(new URL("../ios/FlowTests/Tests/FlowUITests.swift", import.meta.url), "utf8");
  assert.equal(flow.match(/skipIntro\(\)\n\s+ready\(showing: signIn\)/g)?.length, 2);
});

test("seven pages, each one a show to hold; as many as the front door leafs past; no word about plus", async () => {
  const { PAGES, DOOR } = await import("../src/world/onboarding/intro/pages.js");
  const { INTRO_PAGES } = await import("../src/world/onboarding/intro/introSeen.js");
  const { SHOWS } = await import("../src/world/show/index.js");
  assert.equal(PAGES.length, 7);
  assert.equal(DOOR, PAGES.length);
  assert.equal(INTRO_PAGES, PAGES.length, "the sign-in behind it knows where it is");
  assert.equal(new Set(PAGES.map((page) => page.id)).size, PAGES.length);
  for (const page of PAGES) {
    assert.ok(SHOWS[page.id]?.load && SHOWS[page.id].todo && SHOWS[page.id].done, `${page.id} can be tried`);
    assert.doesNotMatch(`${page.title} ${page.says ?? ""} ${SHOWS[page.id].todo("mochi")} ${SHOWS[page.id].done("mochi")}`, /\bplus\b|[\u2013\u2014]/i, page.id);
  }
});

test("no emoji or kaomoji in the intro's own words and drawings: hearts and marks are ours", async () => {
  for (const file of ["Intro.jsx", "pages.js", "flights.js", "cast.js"]) {
    const source = (await readFile(new URL(`../src/world/onboarding/intro/${file}`, import.meta.url), "utf8")).replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
    assert.doesNotMatch(source, /\p{Extended_Pictographic}|[\u2709\uFE0F\uFE36\u02D8]/u, file);
  }
  assert.match(await readFile(new URL("../src/world/onboarding/intro/Intro.jsx", import.meta.url), "utf8"), /<RubyHeart/);
});
