// The chat header (#270, the owner's final word on it; #268 fix 8): their photo, the name with the
// streak right after it, presence and the E2E tag under it, then design and memories on the far
// right. This bundles src/world/chat/header.jsx on its own and renders it with sample data.
process.env.NODE_ENV = "development";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const root = new URL("..", import.meta.url).pathname;
mkdirSync(join(root, "node_modules/.cache"), { recursive: true });
const out = mkdtempSync(join(root, "node_modules/.cache/ilov3u-chat-header-"));
after(() => rmSync(out, { recursive: true, force: true }));
await build({
  root,
  configFile: false,
  logLevel: "silent",
  mode: "development",
  plugins: [react()],
  build: { ssr: "src/world/chat/header.jsx", outDir: out, emptyOutDir: true, write: true, minify: false },
});
const header = await import(pathToFileURL(join(out, readdirSync(out).find((file) => /\.m?js$/.test(file)))).href);
const { ChatHeaderView, initialOf, streakShown, streakLabel, fitName } = header;

const draw = (props) => renderToStaticMarkup(createElement(MemoryRouter, null, createElement(ChatHeaderView, { name: "Sam", app: true, ...props })));
const css = readFileSync(new URL("../src/world/chat/Chat.css", import.meta.url), "utf8");
const rule = (selector) => {
  const at = css.indexOf(`\n${selector} {`);
  assert.ok(at !== -1, `${selector} has a rule`);
  return css.slice(at, css.indexOf("}", at));
};

test("left to right: the photo with presence on its corner, the name and its streak, then E2E and design (memories live in Us)", () => {
  const html = draw({ streak: 128, state: "active", picture: "data:image/png;base64,AAAA" });
  const order = ['class="chat__face"', 'class="chat__name"', 'class="chat__streak"', 'class="chat__e2e"', 'aria-label="chat design"'].map((part) => html.indexOf(part));
  assert.ok(order.every((at) => at !== -1), `every part is there: ${order}`);
  assert.deepEqual([...order].sort((a, b) => a - b), order, "in that order");
  assert.equal((html.match(/class="chat__icon-button"/g) ?? []).length, 1);
  assert.doesNotMatch(html, /chat__memories|<span>memories<\/span>/);
  assert.doesNotMatch(html, /href="\/world\/memories"/);
});

test("the photo: their picture, or a soft initial; a tap opens Us", () => {
  assert.match(draw({ picture: "data:image/png;base64,AAAA" }), /<button type="button" class="chat__face" data-state="inactive" aria-label="Sam: open us"><svg [^>]*aria-hidden="true">.*<image href="data:image\/png;base64,AAAA"/);
  assert.match(draw({ picture: null }), /<text class="chat__initial"[^>]*>s<\/text>/);
  assert.equal(initialOf("your partner"), "y");
  assert.equal(initialOf("  Émile"), "é");
  assert.equal(initialOf(""), "");
});

test("the streak: a flame and its number right after the name; nothing at 0", () => {
  for (const none of [0, -3, null, undefined, Number.NaN, 0.4]) assert.equal(streakShown(none), null, String(none));
  assert.equal(streakShown(128), 128);
  assert.equal(streakShown(2.9), 2);
  assert.doesNotMatch(draw({ streak: 0 }), /chat__streak|chat__flame/);
  const html = draw({ streak: 128 });
  // A button since #277 (a tap shows the bubble): VoiceOver reads its label, not the bare number.
  assert.match(html, /<span class="chat__streak-wrap"><button type="button" class="chat__streak" aria-label="128 days in a row"><svg class="chat__flame"[^>]*>.*<\/svg><b aria-hidden="true">128<\/b><\/button><\/span>/);
  assert.doesNotMatch(html, /chat__streak-tip/, "the bubble only after a tap");
  assert.ok(html.indexOf("chat__streak") > html.indexOf("chat__name") && html.indexOf("chat__streak") < html.indexOf("</h1>"), "on the name's line");
  assert.equal(streakLabel(1), "1 day in a row");
});

test("presence as a mark on the photo, said only to VoiceOver, and the E2E tag (NOTIFICATIONS.md §3.1)", () => {
  for (const [state, words] of [["typing", "typing"], ["active", "active"], ["idle", "away for a moment"], ["inactive", "not here right now"], ["nonsense", "not here right now"]]) {
    assert.match(draw({ state }), new RegExp(`data-state="${state === "nonsense" ? "inactive" : state}"[^>]*>.*<span class="sr-only" role="status">${words}</span>`));
  }
  assert.match(draw({ state: "idle" }), /class="chat__moon"/);
  const html = draw({});
  assert.match(html, /<button type="button" class="chat__e2e" aria-label="end-to-end encrypted" aria-describedby="([^"]+)">.*<span aria-hidden="true">E2E<\/span><span id="\1" hidden="">shows who can read this chat<\/span><\/button>/);
});

test("the web's own back link only outside the app", () => {
  assert.doesNotMatch(draw({ app: true }), /Back to letters/);
  assert.match(draw({ app: false }), /aria-label="Back to letters &amp; notes"/);
});

test("a long name gives way with an ellipsis; the photo, the streak and both buttons never shrink (CSS)", () => {
  const name = rule(".chat__name");
  for (const decl of ["min-width: 0;", "overflow: hidden;", "text-overflow: ellipsis;", "white-space: nowrap;", "flex: 0 1 auto;"]) assert.ok(name.includes(decl), `.chat__name ${decl}`);
  for (const selector of [".chat__face", ".chat__streak", ".chat__actions", ".chat__e2e"]) assert.ok(rule(selector).includes("flex: none;"), `${selector} never shrinks`);
  assert.ok(rule(".chat__who").includes("min-width: 0;"));
  const face = rule(".chat__face");
  assert.ok(face.includes("width: 44px;") && face.includes("height: 44px;"), "a 44 pt target");
  assert.match(css, /\.chat__face img,\n\.chat__initial \{\n {2}width: 40px;\n {2}height: 40px;\n {2}border-radius: 50%;/, "a 40 pt round photo");
  const button = rule(".chat__icon-button");
  assert.ok(button.includes("min-width: 44px;") && button.includes("min-height: 44px;"), "44 pt buttons");
  // Over a clean bg with a hairline under it; it never scrolls with the messages (outside the scroller).
  assert.ok(rule(".chat__head").includes("border-bottom: 0.5px solid var(--chat-line);"));
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\n {2}(?:[^{}]*,\n {2})?\.chat__flame \{\n {4}animation: none !important;/, "the flame stills for Reduce Motion");
});

test("ChatPage draws this header with real data: their card's picture, the stats' streak", () => {
  const page = readFileSync(new URL("../src/world/chat/ChatPage.jsx", import.meta.url), "utf8");
  assert.match(page, /<ChatHeaderView[\s\S]*picture=\{card\.data\?\.picture \?\? null\}[\s\S]*streak=\{stats\.data\?\.streak \?\? 0\}/);
  assert.match(page, /onOpenUs=\{\(\) => navigate\("\/world\/me"\)\}/);
  assert.match(page, /<E2ESheet name=\{name\}/);
  assert.doesNotMatch(page, /chat__memories/);
  // The looks sheet's preview: a long name gives way there too (#268 fix 8).
  const sheet = readFileSync(new URL("../src/world/chat/theme/sheet.css", import.meta.url), "utf8");
  const preview = sheet.slice(sheet.indexOf(".chat-preview__name {"), sheet.indexOf("}", sheet.indexOf(".chat-preview__name {")));
  for (const decl of ["min-width: 0;", "overflow: hidden;", "text-overflow: ellipsis;", "white-space: nowrap;"]) assert.ok(preview.includes(decl), `preview name ${decl}`);
});

test("the empty chat shows the promise card (NOTIFICATIONS.md §4): the words, its link, the chat's own colours", () => {
  const e2e = readFileSync(join(root, "src/world/chat/e2e.jsx"), "utf8");
  for (const words of [
    "just you two in here ♡",
    "what you write, snap and record here opens only on your phones and {name}'s",
    "not us, not our servers, not anyone in between. we can't read it",
    "the keys live on your phones. your backup opens only with your recovery code",
    "how it works",
  ])
    assert.ok(e2e.includes(JSON.stringify(words)), words);
  // The link opens the E2E sheet (§3.2), not a web page.
  assert.match(e2e, /export function PromiseCard[\s\S]*?onClick=\{\(\) => setOpen\(true\)\}[\s\S]*?<E2ESheet name=\{name\}/);
  // Only before the first message.
  const page = readFileSync(join(root, "src/world/chat/ChatPage.jsx"), "utf8");
  assert.match(page, /visible\.length === 0 && \([\s\S]{0,120}<PromiseCard name=/);
  // Every colour is the chat theme's own (so a chosen look and dark mode follow it), AA on its paper.
  const css = readFileSync(join(root, "src/world/chat/e2e.css"), "utf8");
  const card = css.slice(css.indexOf(".chat-promise {"));
  assert.doesNotMatch(card, /#[0-9a-f]{3,8}\b|rgb\(/i);
  const themes = readFileSync(join(root, "src/world/chat/theme/themes.css"), "utf8");
  const lum = (hex) => {
    const [r, g, b] = [0, 2, 4].map((i) => parseInt(hex.slice(1 + i, 3 + i), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  let checked = 0;
  for (const [, selector, body] of themes.matchAll(/([^{}]+)\{([^{}]+)\}/g)) {
    const v = Object.fromEntries([...body.matchAll(/--(chat-[a-z-]+):\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2]]));
    if (!v["chat-theirs"] || !v["chat-meta"] || !v["chat-accent"]) continue;
    for (const ink of ["chat-meta", "chat-accent", "chat-theirs-ink"])
      if (v[ink]) assert.ok(ratio(v[ink], v["chat-theirs"]) >= 4.5, `${selector.trim()}: ${ink} on chat-theirs`);
    checked++;
  }
  assert.ok(checked >= 14, `${checked} themes checked`);
});

test("#277 the streak's bubble: 1 day, 2 days, 128 days in a row; never at 0; under the flame, over the messages", () => {
  for (const [days, words] of [[1, "1 day in a row"], [2, "2 days in a row"], [128, "128 days in a row"]]) {
    const html = draw({ streak: days, streakTipOpen: true });
    assert.match(html, new RegExp(`<span class="chat__streak-wrap is-open"><button type="button" class="chat__streak" aria-label="${words}">[\\s\\S]*?</button><span class="chat__streak-tip">${words}</span></span>`), words);
  }
  assert.doesNotMatch(draw({ streak: 0, streakTipOpen: true }), /chat__streak/);
  const tip = rule(".chat__streak-tip");
  assert.match(tip, /position: absolute/);
  assert.match(tip, /pointer-events: none/);
  assert.match(tip, /animation: chat-tip-in 180ms/);
  assert.match(rule(".chat__streak-tip.is-leaving"), /chat-tip-out 140ms/);
  // A 44 pt tall target around the flame and its number.
  assert.match(rule(".chat__streak::before"), /inset: -14px -8px -14px -3px/);
  // Reduce Motion: the bubble only fades, and the flame doesn't flicker.
  const reduced = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
  assert.match(reduced, /\.chat__streak-tip \{\s*animation-name: chat-tip-fade-in;/);
});

test("#281 A10: a long name is cut with its \u2026 right before the flame (measured, not the browser's own ellipsis)", () => {
  const measure = (text) => Array.from(text).length * 10;
  assert.equal(fitName("Sam", 100, measure), "Sam");
  assert.equal(fitName("Alexandria-Rose", 80, measure), "Alexand\u2026");
  assert.ok(measure(fitName("Alexandria-Rose", 80, measure)) <= 80);
  // No space left hanging before the \u2026.
  assert.equal(fitName("Mary Ann Smith", 60, measure), "Mary\u2026");
  assert.equal(fitName("", 50, measure), "");
  assert.equal(fitName("Sam", 0, measure), "Sam", "no room measured yet: the whole name");
  // The VoiceOver copy keeps the whole name when it's cut (NameLine), so the cut is only visual.
  const source = readFileSync(join(root, "src/world/chat/header.jsx"), "utf8");
  assert.match(source, /\{cut && <span className="sr-only">\{name\}<\/span>\}/);
});
