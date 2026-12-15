// lists/125: settings → space → recovery code → "make a new recovery code" opened the first run's step
// (again) with no way back but the tab bar: whoever tapped it had to make a new code. From settings it
// has "back" now (not while it's making one); the first run's step still has none.
process.env.NODE_ENV = "development";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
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
const out = mkdtempSync(join(root, "node_modules/.cache/ilov3u-recovery-back-"));
after(() => rmSync(out, { recursive: true, force: true }));
await build({ root, configFile: false, logLevel: "silent", mode: "development", plugins: [react()], build: { ssr: "scripts/test-support/recovery-step-screen.jsx", outDir: out, emptyOutDir: true, write: true, minify: false } });
const { RecoveryStep } = await import(pathToFileURL(join(out, readdirSync(out).find((file) => /\.m?js$/.test(file)))).href);

const draw = (props) => renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(MemoryRouter, null, createElement(RecoveryStep, { onDone: () => {}, ...props }))));
const backButton = (html) => /<button[^>]*class="jy-back"/.test(html);

test("from settings (a new recovery code): there's a way back", () => {
  const html = draw({ again: true, onBack: () => {} });
  assert.match(html, /a new/);
  assert.ok(backButton(html), "a back button in the top bar");
});

test("the first run's spare key: no way back (it's a step of its own)", () => {
  const html = draw({ again: false });
  assert.match(html, /spare key/);
  assert.equal(backButton(html), false);
});

test("#445 A2: the spare key that waited (finish setting up): there's a way back", () => {
  const html = draw({ again: false, onBack: () => {} });
  assert.match(html, /spare key/);
  assert.match(html, /we can’t get it back for you/);
  assert.ok(backButton(html));
});
