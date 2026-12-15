// lists/146: the keyboard slides the page, it never squeezes it. How far: enough for the field and the
// button that sends it, never past the top, a sheet's save never off the screen; and the app's side of it
// (the Keyboard plugin leaves the web view alone, older app builds keep what they had).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { slideFor } from "../src/lib/keyboardSlide.js";

const phone = { height: 896, overlap: 346, safeTop: 48 }; // the keyboard's top: 550
const small = { height: 667, overlap: 260, safeTop: 20 }; // 407
const after = ({ top, bottom }, { slide, scroll }) => ({ top: top - slide - scroll, bottom: bottom - slide - scroll });

test("a field clear of the keyboard, or no keyboard: nothing moves", () => {
  assert.deepEqual(slideFor({ ...phone, field: { top: 300, bottom: 350 } }), { slide: 0, scroll: 0 });
  assert.deepEqual(slideFor({ ...phone, overlap: 0, field: { top: 800, bottom: 850 } }), { slide: 0, scroll: 0 });
  assert.deepEqual(slideFor({ ...phone, field: null }), { slide: 0, scroll: 0 });
});

test("a field under it comes just above it, and its button too when there's room", () => {
  assert.deepEqual(slideFor({ ...phone, field: { top: 700, bottom: 750 } }), { slide: 212, scroll: 0 });
  assert.deepEqual(slideFor({ ...phone, field: { top: 700, bottom: 750 }, send: { top: 800, bottom: 854 } }), { slide: 316, scroll: 0 });
  // Too far apart to show both: the field.
  assert.deepEqual(slideFor({ ...small, field: { top: 120, bottom: 170 }, send: { top: 590, bottom: 644 } }), { slide: 0, scroll: 0 });
});

test("the field never goes off the top", () => {
  const field = { top: 100, bottom: 640 };
  const moved = after(field, slideFor({ ...small, field }));
  assert.ok(moved.top >= small.safeTop);
});

test("a sheet with room above it slides; a tall one keeps its title and save, and scrolls inside", () => {
  assert.deepEqual(slideFor({ ...phone, field: { top: 700, bottom: 750 }, sheet: { top: 400, body: 460 } }), { slide: 212, scroll: 0 });
  const field = { top: 560, bottom: 650 }, sheet = { top: 58, body: 118 };
  const moves = slideFor({ ...phone, field, sheet });
  assert.deepEqual(moves, { slide: 10, scroll: 102 });
  assert.ok(sheet.top - moves.slide >= phone.safeTop);
  assert.ok(after(field, moves).bottom <= 550 - 12);
});

test("a long letter: the line being written is what shows", () => {
  const field = { top: 250, bottom: 640 }, sheet = { top: 30, body: 90 };
  const first = slideFor({ ...small, field, sheet, line: { top: 260, bottom: 288 } });
  assert.deepEqual(first, { slide: 0, scroll: 0 });
  const line = { top: 600, bottom: 628 };
  const last = after(line, slideFor({ ...small, field, sheet, line }));
  assert.ok(last.bottom <= 407 - 12 && last.top >= sheet.body - 10);
});

test("the app: the plugin leaves the web view alone, and the page slides in the keyboard's own curve", () => {
  const config = JSON.parse(readFileSync(new URL("../capacitor.config.json", import.meta.url)));
  assert.equal(config.plugins.Keyboard.resize, "none");
  const swift = readFileSync(new URL("../ios/App/App/KeyboardSlide.swift", import.meta.url), "utf8");
  assert.match(swift, /keyboardAnimationDurationUserInfoKey/);
  assert.match(swift, /keyboardAnimationCurveUserInfoKey/);
  // Builds before this one resize, and the chat must give that back there.
  const chat = readFileSync(new URL("../src/world/chat/keyboard.js", import.meta.url), "utf8");
  assert.match(chat, /if \(!pageSlides\(\)\) Keyboard\.setResizeMode\(\{ mode: "native" \}\)/);
});
