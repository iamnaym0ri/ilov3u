// #381: while ilov3u plus isn't offered (PLUS_ON off, shared/limits.js), the word "plus" shows nowhere
// in the app: not in Us's settings row, not as a settings entry, not as a badge, a sparkle's spoken
// label or a line on a choice. This renders every screen that names it, once as the app is and once
// with the switch turned on (so the test is known to reach each place), and reads what a person sees
// or hears: the words, and the aria-label, title and alt of every element.
process.env.NODE_ENV = "development";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { build } from "vite";
import react from "@vitejs/plugin-react";

const root = new URL("..", import.meta.url).pathname;
mkdirSync(join(root, "node_modules/.cache"), { recursive: true });
const dirs = [];
after(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })));

// The server renderer has no portals: a sheet draws in place here.
const inPlace = { name: "sheets-in-place", transform: (code, id) => (id.includes("/src/") ? code.replace('import { createPortal } from "react-dom";', "const createPortal = (children) => children;") : null) };
// The same screens with plus switched on (both switches: a choice wears its mark only when something is limited).
const plusOn = { name: "plus-on", transform: (code, id) => (id.endsWith("/shared/limits.js") ? code.replace("export const PLUS_ON = PLUS_TEST;", "export const PLUS_ON = true;").replace("export const LIMITS_ON = PLUS_TEST;", "export const LIMITS_ON = true;") : null) };

async function screensWith(plugins) {
  const out = mkdtempSync(join(root, "node_modules/.cache/ilov3u-no-plus-"));
  dirs.push(out);
  await build({ root, configFile: false, logLevel: "silent", mode: "development", plugins: [react(), inPlace, ...plugins], build: { ssr: "scripts/test-support/no-plus-screens.jsx", outDir: out, emptyOutDir: true, write: true, minify: false } });
  return import(pathToFileURL(join(out, readdirSync(out).find((file) => /\.m?js$/.test(file)))).href);
}
const asIs = await screensWith([]);
const on = await screensWith([plusOn]);

/** Every screen that has a plus mark, rendered: `{ name: markup }`. */
function render(screens) {
  // A sheet names document.body as its place; drawn in place, it only needs to exist.
  const draw = (component, props) => {
    globalThis.document = { body: { classList: { contains: () => false } }, documentElement: { dataset: {}, classList: { contains: () => false } }, getElementById: () => ({}) };
    globalThis.getComputedStyle = () => ({ getPropertyValue: () => "" });
    globalThis.window = { innerWidth: 414, innerHeight: 896 };
    globalThis.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} });
    // Somebody the server said has no plus: while nobody could say yet, nothing wears a mark (usePaid).
    const client = new QueryClient();
    client.setQueryData(["plus"], { on: false });
    try {
      return renderToStaticMarkup(createElement(QueryClientProvider, { client }, createElement(MemoryRouter, null, createElement(component, props))));
    } finally {
      delete globalThis.document;
      delete globalThis.getComputedStyle;
      delete globalThis.window;
      delete globalThis.matchMedia;
    }
  };
  const me = { name: "bun", picture: null, ring: "plain" };
  const partner = { name: "mochi", picture: null };
  const shrine = screens.foldShrine([], { whose: "theirs" });
  const out = {
    "us, your half open": draw(screens.UsView, { paired: true, me, partner, myToday: {}, theirToday: {}, together: null, meeting: null, km: null, numbers: { streak: 1, notes: 0, letters: 0, games: 0 }, sheet: "mine", still: true }),
    settings: draw(screens.SettingsHome, {}),
    "the shrine's gifts": draw(screens.GiftPicker, { name: "mochi", onPick: () => {}, onClose: () => {} }),
  };
  for (const tab of ["theme", "background", "bubbles", "words", "privacy"]) out[`chat look, ${tab}`] = draw(screens.ChatLook, { prefs: {}, name: "mochi", onClose: () => {}, tab });
  for (const [tab] of screens.EDITOR_TABS) out[`shrine editor, ${tab}`] = draw(screens.DecoratePanel, { tab, setTab: () => {}, shrine, name: "mochi", counts: screens.countShrine(shrine), actions: {}, onClose: () => {} });
  return out;
}

/** What a person reads or hears: the text, and the labels VoiceOver and a long press give. */
const seen = (html) =>
  [...html.matchAll(/\s(?:aria-label|title|alt|placeholder)="([^"]*)"/g)].map((m) => m[1]).join(" ") + " " + html.replace(/<[^>]*>/g, " ");
const plusIn = (html) => [...seen(html).matchAll(/[^.]{0,30}(?<![-\w])plus(?![-\w])[^.]{0,30}/gi)].map((m) => m[0].trim());

test("the switch is off, and gating can't be on without it", () => {
  assert.equal(asIs.PLUS_ON, false);
  assert.equal(on.PLUS_ON, true, "the second build has it on");
  assert.ok(!asIs.LIMITS_ON || asIs.PLUS_ON, "LIMITS_ON needs PLUS_ON");
});

test("with plus off, no screen says plus: Us's settings row and photo rings, the chat's looks, a letter, the shrine", () => {
  const found = Object.entries(render(asIs)).flatMap(([name, html]) => plusIn(html).map((words) => `${name}: ${words}`));
  assert.deepEqual(found, []);
});

test("the test reaches every place: with plus on, each of those screens names it", () => {
  const screens = render(on);
  const named = ["settings", "the shrine's gifts", "chat look, theme", "chat look, bubbles", "shrine editor, photo"];
  for (const name of named) assert.ok(plusIn(screens[name]).length > 0, `${name} names plus when it's on`);
  assert.match(seen(screens.settings), /ilov3u plus/);
});

test("no other screen or native part names plus outside a PLUS_ON check", () => {
  // Every line of app code with the word in a string or JSX text sits in a file that reads PLUS_ON;
  // the native code (widgets, notifications) never writes it.
  const files = execList();
  const loose = [];
  for (const file of files) {
    const source = readFileSync(join(root, file), "utf8");
    const lines = source.split("\n");
    lines.forEach((line, at) => {
      const code = line.replace(/\/\/.*$|^\s*\*.*$|\/\*.*?\*\//g, "");
      // (An import's path, "../plus/open.js", is code, not words anyone reads.)
      if (!/["'`>][^"'`<]*(?<![-\w])plus(?![-\w])/i.test(code) || /M PLUS|name="plus"|name: "plus"|\bplus: <|panel === "plus"|now === "plus"|className="plus"|"\.\/plus\.css"/.test(code) || /^\s*import .* from "[^"]*";\s*$/.test(code)) return;
      if (/\.swift$/.test(file) || !source.includes("PLUS_ON")) loose.push(`${file}:${at + 1}`);
    });
  }
  assert.deepEqual(loose, []);
});

function execList() {
  const walk = (dir) =>
    readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) return rel.includes("/public") ? [] : walk(rel);
      return /\.(jsx?|swift)$/.test(entry.name) ? [rel] : [];
    });
  return [...walk("src"), ...walk("ios/App/Widgets"), ...walk("ios/App/NotificationContent"), ...walk("ios/App/NotificationService")].filter((file) => !/\/play\/(games|together\/games)\/|\/us\/rings\/art\//.test(file));
}

test("lists/83: only a development build with ILOV3U_PLUS_TEST=1 turns plus on; production can't", async () => {
  const config = readFileSync(new URL("../vite.config.js", import.meta.url), "utf8");
  assert.match(config, /__ILOV3U_PLUS_TEST__: JSON\.stringify\(mode === "development" && process\.env\.ILOV3U_PLUS_TEST === "1"\)/);
  const limits = readFileSync(new URL("../shared/limits.js", import.meta.url), "utf8");
  assert.match(limits, /export const PLUS_ON = PLUS_TEST;/);
  assert.match(limits, /export const LIMITS_ON = PLUS_TEST;/);
});
