// Request 559: the sign-in screen, drawn: a phone that remembers how its person signed in shows one button and
// "another way"; one that doesn't, or whose session ended, still draws (a crash here is a blank app).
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

// (The screen reads its own address: ?dev-seat=.)
globalThis.window ??= Object.assign(new EventTarget(), { location: new URL("http://localhost/") });

const root = new URL("..", import.meta.url).pathname;
mkdirSync(join(root, "node_modules/.cache"), { recursive: true });
const out = mkdtempSync(join(root, "node_modules/.cache/ilov3u-welcome-back-"));
after(() => rmSync(out, { recursive: true, force: true }));
await build({ root, configFile: false, logLevel: "silent", mode: "development", plugins: [react()], build: { ssr: "scripts/test-support/sign-in-screen.jsx", outDir: out, emptyOutDir: true, write: true, minify: false } });
const { AppSignIn, ENDED, unlockErrorMessage, forgetLastSignIn, lastSignIn, rememberSignIn, setSessionTokens } = await import(pathToFileURL(join(out, readdirSync(out).find((file) => /\.m?js$/.test(file)))).href);
const draw = () => renderToStaticMarkup(createElement(QueryClientProvider, { client: new QueryClient() }, createElement(MemoryRouter, null, createElement(AppSignIn, {}))));

test("nobody remembered: the ways in, as before", () => {
  const html = draw();
  assert.match(html, /new person \(development\)/);
  assert.doesNotMatch(html, /another way/);
});

test("somebody remembered: welcome back, one button, another way below", () => {
  rememberSignIn({ method: "dev", userId: "u1" });
  const html = draw();
  assert.match(html, /welcome/);
  assert.match(html, /continue \(development\)/);
  assert.match(html, /another way/);
  assert.doesNotMatch(html, /new person \(development\)/);
});

test("it survives an erase, and goes with a deleted account; what a session that ended says is calm", async () => {
  setSessionTokens({ accessToken: "a", refreshToken: "r", deviceId: "d", userId: "u1" });
  setSessionTokens(null, { reason: "revoked" });
  assert.equal(lastSignIn()?.userId, "u1");
  assert.match(draw(), /another way/);
  setSessionTokens({ accessToken: "a", refreshToken: "r", deviceId: "d", userId: "u1" });
  setSessionTokens(null, { reason: "expired" });
  assert.match(draw(), /nothing was removed/);
  assert.match(ENDED.expired.line, /nothing was removed/);
  await forgetLastSignIn();
  assert.equal(lastSignIn(), null);
  assert.match(draw(), /new person \(development\)/);
});

test("a passkey of a deleted account is said kindly", () => {
  assert.match(unlockErrorMessage({ status: 401, code: "bad_passkey" }), /isn’t one we know.*another/);
});
