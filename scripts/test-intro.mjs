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

test("no emoji or kaomoji in the intro: envelopes, candles and hearts are our drawn glyphs", async () => {
  const scenes = await readFile(new URL("../src/world/onboarding/intro/Scenes.jsx", import.meta.url), "utf8");
  const words = scenes.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "");
  assert.doesNotMatch(words, /\p{Extended_Pictographic}|[\u2709\uFE0F\uFE36\u02D8]/u);
  assert.match(scenes, /a new letter for you <Glyph name="envelope"/);
  assert.match(scenes, /thinking of you <Glyph name="candle"/);
  assert.match(scenes, /right now <RubyHeart/);
});
