// lists/125: an invite link opens the app at /world/pair, and in a space that route says "you're
// already in a space" (since bea4a0d). Whoever joined by the link was still there after the safety
// code's "compare later", so the first run ended on that refusal instead of the app (the two-phone
// flow, build 10). The join drops the link (PairHome.jsx), so now: no link held, straight into the
// app; a link held (an invite opened by someone already in a space), told why, as before.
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
const out = mkdtempSync(join(root, "node_modules/.cache/ilov3u-already-paired-"));
after(() => rmSync(out, { recursive: true, force: true }));
await build({ root, configFile: false, logLevel: "silent", mode: "development", plugins: [react()], build: { ssr: "scripts/test-support/already-paired-screen.jsx", outDir: out, emptyOutDir: true, write: true, minify: false } });
const screen = await import(pathToFileURL(join(out, readdirSync(out).find((file) => /\.m?js$/.test(file)))).href);

const draw = () => renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(MemoryRouter, { initialEntries: ["/world/pair"] }, createElement(screen.AlreadyPaired))));
const words = (html) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

test("just joined by the link (the join dropped it): no refusal, the app comes next", () => {
  screen.dropInviteLink();
  assert.equal(words(draw()), "", "nothing of “already in a space”: it goes on to /world");
});

test("an invite opened by someone already in a space (the link is held): they're told why", () => {
  assert.ok(screen.holdInviteLink("ilov3u://pair#AAAAAAAAAAAAAAAAAAAAAA"));
  const seen = words(draw());
  assert.match(seen, /already/);
  assert.match(seen, /leave this one first in settings → space/);
  screen.dropInviteLink();
});
