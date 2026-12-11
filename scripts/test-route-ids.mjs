// Every route that takes an id checks its shape before anything else (QC F8): a malformed id is
// the plain 404 (an invite's answers exactly like an unknown invite: `invite_gone`), never a
// database error's 500. The shapes live in the routes themselves
// (server/lib/ids.js); this checks every parameterised route has one, then probes each route with
// malformed and with well-formed unknown values as a signed-in member.
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { testDb } from "./test-support/db.mjs";

process.env.ILOV3U_ENV = "test";
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};
await testDb();
const { default: app } = await import("../server/app.js");
const { signIn } = await import("./test-support/session.mjs");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const a = await signIn("a", { platform: "ios", label: "phone" });

const routes = app.routes.filter((route) => route.path.includes("/:"));
const handlers = routes.filter((route) => route.method !== "ALL");

const MALFORMED = ["not-a-uuid", "1", "0", "%27%20OR%201%3D1--", "x".repeat(300), "00000000-0000-0000-0000-00000000000g", "0123456789ABCDEF0123456789ABCDEF", "%E2%99%A1", "..%2F..%2Fetc"];
const isInvite = (route) => route.path.startsWith("/api/invites/");
// A well-formed body where the route checks it before the id (accepting an invite).
const bodyFor = (route) => (isInvite(route) && route.path.endsWith("/accept") ? JSON.stringify({ reply: "AAAA" }) : "{}");
const send = (method, path, body = "{}") => {
  resetLimits();
  return app.fetch(
    new Request(`https://ilov3u.love${path}`, {
      method,
      headers: { "x-ilov3u": "1", "x-ilov3u-device": a.deviceId, authorization: a.auth, "content-type": "application/json" },
      ...(method === "GET" || method === "HEAD" ? {} : { body }),
    }),
  );
};
/** The route's path with each parameter replaced by `value` (or, given a function, by its result for the name). */
const fill = (path, value) => path.replace(/:([A-Za-z]+)\{(?:[^{}]|\{[^{}]*\})*\}/g, (_, name) => (typeof value === "function" ? value(name) : value));

await test("Every parameterised route states its parameter's shape", () => {
  // 56 since phase 4a took the plain notes, letters and jar routes; 51 since phase 5a took the plain
  // chat's; 40 since phase 5b took the home's, the songs', the doodles' and the pins'.
  assert(handlers.length >= 40, `found ${handlers.length}`);
  const loose = routes.filter((route) => /\/:[A-Za-z]+(\/|$)/.test(route.path));
  assert.deepEqual(loose.map((route) => `${route.method} ${route.path}`), []);
});

await test("A malformed id answers 404 on every route, before any query", async () => {
  const wrong = [];
  for (const route of handlers) {
    for (const value of MALFORMED) {
      const response = await send(route.method, fill(route.path, value), bodyFor(route));
      if (response.status !== 404) wrong.push(`${route.method} ${fill(route.path, value).slice(0, 80)} -> ${response.status}`);
      else assert.equal((await response.json()).error, isInvite(route) ? "invite_gone" : "not_found", route.path);
    }
  }
  assert.deepEqual(wrong, []);
});

await test("A well-formed id nobody has never answers 500", async () => {
  const sample = { id: null, userId: randomUUID(), noteId: randomUUID(), offer: "0123456789abcdef0123456789abcdef", game: "four-in-a-row", key: "unknown-key" };
  const broken = [];
  for (const route of handlers) {
    const path = fill(route.path, (name) => (name === "id" ? (route.path.includes("/invites/") ? "fedcba9876543210fedcba9876543210" : randomUUID()) : sample[name]));
    const response = await send(route.method, path, bodyFor(route));
    if (response.status >= 500) broken.push(`${route.method} ${path} -> ${response.status}`);
  }
  assert.deepEqual(broken, []);
});

await test("The QC's example: a malformed id is a 404 (the songs route it was found on went in phase 5b)", async () => {
  const response = await send("POST", "/api/me/duo/matches/not-a-uuid/end");
  assert.equal(response.status, 404);
});
