// #299 part A: three quick fixes after the feelings-and-alerts sheet. A1 the tab bar takes the
// feeling's page colour on every tab (it came out cream under pink pages with grumpy, icy blue under
// lilac with lonely: its own tab-bar-bg starts from white); A2 the drifting charms stay behind the
// cards and the text on every screen (in the app they fell in the top layer, over everything); A3 a
// pushed screen's back link names the screen it goes back to (widgets and notifications said "me").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { US_FEELINGS } from "../shared/feelings.js";
import { distance, mix } from "./lib/oklch.mjs";
import { parentPath, screenName } from "../src/world/me/screens.js";
import { previousEntry } from "../src/lib/appLinks.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8");
const noComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");

const palette = noComments(read("src/styles/palette.css"));
const darkAt = palette.indexOf(':root[data-scheme="dark"]');
const baseOf = (text) => Object.fromEntries([...text.matchAll(/--base-([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2].toLowerCase()]));
const BASE = { light: baseOf(palette.slice(0, darkAt)), dark: { ...baseOf(palette.slice(0, darkAt)), ...baseOf(palette.slice(darkAt, palette.indexOf("}", darkAt))) } };
const MOOD = Number(/--mood:\s*(\d+)%/.exec(palette)[1]);

test("A1 with a feeling, the tab bar takes the page's own bg on every tab; a chosen chat look keeps its own", () => {
  const tabs = noComments(read("src/shared/AppTabBar.css"));
  const rule = /:root\[data-feeling\] body:not\(:has\(\.chat:not\(\[data-theme="lilac"\]\)\)\) \.app-tabs \{\s*--tab-bar-bg: var\(--bg\);\s*\}/;
  assert.match(tabs, rule);
  // The bar still paints from the token, so the rule reaches it.
  assert.match(tabs, /\.app-tabs \{[^}]*background: color-mix\(in srgb, var\(--tab-bar-bg\) 94%, transparent\);/);
  // The chat's own rule stays (it also covers a mood without a feeling).
  assert.match(read("src/world/chat/theme/tint.css"), /body:has\(\.chat\[data-theme="lilac"\]\) \.app-tabs \{\s*--tab-bar-bg: var\(--bg\);/);
  // Why: the old token (white + the glow) is visibly off the page (bg + the glow) for every feeling.
  for (const scheme of ["light", "dark"]) {
    const base = BASE[scheme];
    for (const { key } of US_FEELINGS) {
      const glow = base[`feel-${key}-glow`];
      const page = mix(base.bg, glow, MOOD / 100);
      const old = mix(base["tab-bar-bg"], glow, MOOD / 100);
      if (scheme === "light") assert.ok(distance(page, old) > 0.02, `${key} ${scheme}: the old bar differed from the page`);
    }
  }
});

test("A2 the charms drift behind the page in the app: no top layer, no portal, below every card", () => {
  const jsx = read("src/shared/play/PlayfulWorld.jsx");
  assert.doesNotMatch(jsx, /createPortal|showPopover|popover/);
  const css = noComments(read("src/shared/play/PlayfulWorld.css"));
  assert.doesNotMatch(css, /popover|2147483646/);
  const app = /html\.app-shell \.ambient-charms \{([^}]*)\}/.exec(css);
  assert.ok(app, "the app's rule");
  const z = Number(/z-index:\s*(-?\d+)/.exec(app[1])?.[1]);
  assert.ok(z < 0, "behind the page's own content");
  // Above the screen's background, which is #root's ::before (its own stacking context).
  const daily = noComments(read("src/styles/daily-style.css"));
  assert.match(daily, /#root \{ isolation: isolate;/);
  const background = Number(/#root::before \{ z-index: (-?\d+);/.exec(daily)?.[1]);
  assert.ok(background < z, "the background stays under the charms");
  // They render inside the provider, so they share #root's stacking context with the cards.
  assert.match(jsx, /\{children\}\s*<AmbientCharms \/>/);
  // Still never a tap, still gone with still motion and Reduce Motion, still paused in the chat.
  assert.match(css, /\.ambient-charms \{[^}]*pointer-events: none;/);
  assert.match(css, /html\[data-little-motion="off"\] \.ambient-charms \{\s*display: none;/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.ambient-charms \{\s*display: none;/);
  assert.match(css, /html\.app-shell body\[data-tab="chat"\] \.ambient-charms > span,[^{]*\{\s*animation-play-state: paused;/);
});

test("A3 each screen of the us tab names the screen its back link goes to", () => {
  // Opened on their own (a notification, a link): the parent.
  for (const path of ["/world/me/notifications", "/world/me/widgets", "/world/me/icon", "/world/me/stats", "/world/me/you", "/world/me/space", "/world/me/delete"]) {
    assert.equal(parentPath(path), "/world/me/settings", path);
    assert.equal(screenName(parentPath(path)), "settings", path);
  }
  assert.equal(parentPath("/world/me/settings"), "/world/me");
  assert.equal(parentPath("/world/me/meet"), "/world/me");
  assert.equal(screenName("/world/me"), "us");
  assert.equal(screenName("/world/me/"), "us");
  assert.equal(parentPath("/world/me/safety"), "/world/me/space");
  assert.equal(parentPath("/world/me/recovery?x=1"), "/world/me/space");
  assert.equal(screenName("/world/me/space"), "space");
  // Nothing says the tab's old name.
  const parts = read("src/world/me/parts.jsx");
  assert.doesNotMatch(parts, /return "me";/);
  assert.match(parts, /const tab = screenName\(useBackPath\(parent\)\);/);
  assert.match(parts, /const back = useAppBack\(parent\);/);
});

test("A3 the back link reads the entry the button goes back to, even on the push's first render", () => {
  // Filed already: the one before it.
  assert.equal(previousEntry(["a", "b", "c"], "c", "POP", true), "b");
  assert.equal(previousEntry(["a", "b"], "b", "PUSH", true), "a");
  // A fresh push in the same tab, before the frame's layout effect files it: the current top.
  assert.equal(previousEntry(["a", "b"], "n", "PUSH", true), "b");
  // A replace takes the top's place: the one under it.
  assert.equal(previousEntry(["a", "b"], "n", "REPLACE", true), "a");
  // The tab's first screen, or one opened from another tab: nothing to name (the parent is used).
  assert.equal(previousEntry(["a"], "a", "POP", true), null);
  assert.equal(previousEntry(["a", "b"], "n", "PUSH", false), null);
  assert.equal(previousEntry([], "n", "PUSH", true), null);
  // A link to the screen already open (a notification, a widget) takes its place instead of stacking a
  // second copy, so its back link doesn't name the screen itself (the look's second, dark, opening).
  const native = read("src/shared/NativeApp.jsx");
  assert.match(native, /const go = \(to\) => navigate\(to, \{ replace: String\(to\)\.split\(\/\[\?#\]\/\)\[0\] === here \}\);/);
  assert.doesNotMatch(native.slice(native.indexOf("const go = ")), /\bnavigate\((next\.to|"\/world\/chat"|appPath)/);
  const frame = read("src/shared/AppFrame.jsx");
  assert.match(frame, /pathByKey\.set\(location\.key, location\.pathname\);/);
  assert.match(frame, /return \(previous && pathByKey\.get\(previous\)\) \|\| fallback;/);
});
