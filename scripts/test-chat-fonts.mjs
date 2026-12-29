// Every font that can be chosen in the chat is drawn, for both people and in the picker, and asks for nothing from outside.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CHAT_FONTS, HEADER_FONTS } from "../src/world/chat/theme/list.js";

const css = ["themes.css", "fonts.css"].map((name) => readFileSync(new URL(`../src/world/chat/theme/${name}`, import.meta.url), "utf8")).join("\n");
const chat = readFileSync(new URL("../src/world/chat/Chat.css", import.meta.url), "utf8") + css;

test("each message font has its rule: mine, theirs and in the picker", () => {
  for (const { key, label } of CHAT_FONTS) {
    assert.match(label, /^[a-z0-9 &’-]{3,18}$/);
    if (key === "default") continue;
    for (const place of [`.chat[data-font="${key}"] .msg[data-mine] .bubble`, `.chat[data-font-theirs="${key}"] .msg:not([data-mine]) .bubble`, `:is(.chat-preview, .chat-themed)[data-font="${key}"] .bubble`]) assert.ok(css.includes(place), `${key}: ${place}`);
  }
  assert.equal(new Set(CHAT_FONTS.map((font) => font.key)).size, CHAT_FONTS.length);
});
test("each font for the name at the top has its rule", () => {
  for (const { key } of HEADER_FONTS) assert.ok(key === "roundhand" || chat.includes(`[data-header="${key}"] .chat__name`), key);
  assert.equal(new Set(HEADER_FONTS.map((font) => font.key)).size, HEADER_FONTS.length);
});
test("every one ends in a family any device has, and nothing is fetched", () => {
  const own = readFileSync(new URL("../src/world/chat/theme/fonts.css", import.meta.url), "utf8");
  assert.doesNotMatch(own, /url\(|@import|@font-face/);
  for (const [, stack] of own.matchAll(/font-family: ([^;]+);/g)) assert.match(stack, /(serif|cursive|monospace|fantasy)$/, stack);
});
