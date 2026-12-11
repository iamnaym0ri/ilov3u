import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
import * as schema from "../server/db/schema.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";

// Never load .env files or use a real database/provider. These requests run through the actual
// production API adapter with an isolated in-memory database and blocked external networking.
for (const name of [
  "DATABASE_URL",
  "DATABASE_MIGRATE_URL",
  "BLOB_READ_WRITE_TOKEN",
  "QSTASH_TOKEN",
  "QSTASH_CURRENT_SIGNING_KEY",
  "QSTASH_NEXT_SIGNING_KEY",
  "VAPID_PUBLIC_KEY",
  "VITE_VAPID_PUBLIC_KEY",
  "VAPID_PRIVATE_KEY",
  "VAPID_SUBJECT",
  "CRON_SECRET",
  "OPENAI_API_KEY",
])
  process.env[name] = "";
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
// Production needs a database address to start (server/env.js); never connected: testDb() hands the server its own.
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
Object.assign(process.env, productionBootVars());
const originalFetch = globalThis.fetch;
globalThis.fetch = () => {
  throw new Error(
    "External network is disabled in production regression tests",
  );
};

// Production never seeds (server/db/client.js); the test makes a space of two people to sign in to.
const { client, raw, db } = await testDb({ tz: "UTC" });
const { env } = await import("../server/env.js");
const { productionConfigurationIssues } = await import(
  "../server/configuration.js"
);
const { GET, POST, HEAD } = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
const { signIn } = await import("./test-support/session.mjs");
app.onError((error) => {
  throw error;
});

function request(route, { method = "GET", auth, body, headers = {} } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return (method === "HEAD" ? HEAD : method === "GET" ? GET : POST)(
    new Request(rewritten, {
      method,
      headers: {
        "x-ilov3u": "1",
        ...(auth ? { authorization: auth } : {}),
        ...headers,
        ...(body === undefined ? {} : { "content-type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}
await test("Production configuration reads DATABASE_URL and excludes optional services", () => {
  const config = {
    ...env,
    databaseUrl: "postgresql://test:test@example.invalid/ilov3u",
  };
  assert.deepEqual(productionConfigurationIssues(config), []);
  const invalid = productionConfigurationIssues({
    ...config,
    subHashSecret: "",
    sessionSecret: "",
    databaseUrl: undefined,
  });
  assert(invalid.some((issue) => issue.startsWith("SUB_HASH_SECRET:")));
  assert(invalid.some((issue) => issue.startsWith("SESSION_SECRET:")));
  assert(invalid.some((issue) => issue.startsWith("DATABASE_URL")));
  assert(!invalid.join(" ").includes(config.sessionSecret), "names, never values");
  const probe = spawnSync(
    process.execPath,
    [
      "--input-type=module",
      "-e",
      "const {env}=await import('./server/env.js'); console.log(JSON.stringify({url:env.databaseUrl===process.env.DATABASE_URL}));",
    ],
    {
      encoding: "utf8",
      env: {
        PATH: process.env.PATH,
        ILOV3U_ENV: "production",
        NODE_ENV: "production",
        SITE_URL: "https://ilov3u.love",
        SESSION_SECRET: randomBytes(32).toString("base64url"),
        SUB_HASH_SECRET: randomBytes(32).toString("base64url"),
        DATABASE_URL: config.databaseUrl,
        ...productionBootVars(),
      },
    },
  );
  assert.equal(probe.status, 0, probe.stderr);
  assert.equal(JSON.parse(probe.stdout).url, true);
  // Without a database, production stops before anything connects (server/env.js; test-startup.mjs).
  const migration = spawnSync(process.execPath, ["scripts/migrate.mjs"], {
    encoding: "utf8",
    env: { PATH: process.env.PATH, ILOV3U_ENV: "production", NODE_ENV: "production" },
  });
  assert.equal(migration.status, 1);
  assert.match(migration.stderr, /- DATABASE_URL: missing or invalid Postgres connection/);
});

await test("Production reaches none of the development tools (QC F1)", async () => {
  assert.equal(env.mode, "production");
  assert.equal(env.devTools, false);
  for (const value of [env.sessionSecret, env.subHashSecret]) assert(!value.startsWith("dev-only-"), "no development stand-in");
  const a = await signIn("a", { db: raw });
  const routes = [
    ["auth/dev/sign-in", "POST", { seat: "a", device: { platform: "ios" } }, undefined],
    ["me/chat/keys", "GET", undefined, a.auth],
    ["me/chat/keys", "PUT", {}, a.auth],
    ["me/chat/keys/pending", "GET", undefined, a.auth],
    ["me/dev/reset-today", "POST", {}, a.auth],
    ["app/test", "GET", undefined, a.auth],
    ["app/test/mode", "POST", { on: true }, a.auth],
    ["uploads/local", "POST", {}, a.auth],
  ];
  for (const [route, method, body, auth] of routes) {
    const response = await app.fetch(new Request(`https://ilov3u.love/api/${route}`, { method, headers: { "x-ilov3u": "1", "content-type": "application/json", ...(auth ? { authorization: auth } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) }));
    assert.equal(response.status, 404, `${method} ${route}`);
  }
  // Deletion's development shortcut asks for a fresh sign-in like any other request.
  const deletion = await app.fetch(new Request("https://ilov3u.love/api/account/delete", { method: "POST", headers: { "x-ilov3u": "1", "content-type": "application/json", authorization: a.auth }, body: JSON.stringify({ dev: true }) }));
  assert.equal(deletion.status, 401);
  assert.equal((await deletion.json()).error, "reauth_required");
  // Nothing was seeded beyond the test's own two people.
  const { count } = await import("drizzle-orm");
  const [{ n }] = await raw.select({ n: count() }).from(schema.users);
  assert.equal(n, 2);
});

await test("Production sign-in: bearer sessions only, no passphrases, no test sign-in, and rewrite routing", async () => {
  assert.equal((await request("health")).status, 200);
  assert.equal((await request("health", { method: "HEAD" })).status, 200);
  // The old passphrase routes are gone, and the development sign-in answers as if it weren't there.
  assert.equal((await request("auth/dev/sign-in", { method: "POST", body: { seat: "a", device: { platform: "ios" } } })).status, 404);
  assert.equal((await request("devices")).status, 401);
  const a = await signIn("a", { db: raw });
  const partnerA = a.auth;
  for (const route of ["session/unlock", "session/app", "admin/credentials", "me/passphrase/check"])
    assert.equal((await request(route, { method: "POST", auth: partnerA, body: {} })).status, 404, route);
  // Files are sealed on the phone and kept in Supabase Storage (lib/storage.js): until the owner
  // connects the project, production says so; the plain upload routes are gone.
  const upload = await request("media", { method: "POST", auth: partnerA, body: { size: 1000 } });
  assert.equal(upload.status, 503);
  assert.equal((await upload.json()).error, "not_configured");
  for (const route of ["uploads/config", "uploads/local"]) assert.equal((await request(route, { method: route.endsWith("local") ? "POST" : "GET", auth: partnerA, body: route.endsWith("local") ? {} : undefined })).status, 404, route);
  // An access token lasts an hour; after that only the refresh token helps.
  const b = await signIn("b", { db: raw });
  assert.equal((await request("devices", { auth: b.auth })).status, 200);
  await raw.update(schema.sessions).set({ accessExpiresAt: new Date(Date.now() - 1000) }).where(eq(schema.sessions.deviceId, b.deviceId));
  assert.equal((await request("devices", { auth: b.auth })).status, 401);
  const refreshed = await request("auth/refresh", { method: "POST", body: { refreshToken: b.refreshToken } });
  assert.equal(refreshed.status, 200);
  const next = await refreshed.json();
  assert.equal(refreshed.headers.has("set-cookie"), false, "no cookies: the app keeps its tokens");
  assert.equal((await request("devices", { auth: `Bearer ${next.accessToken}` })).status, 200);
  // A refresh token used twice was stolen or replayed: the device is signed out.
  assert.equal((await request("auth/refresh", { method: "POST", body: { refreshToken: b.refreshToken } })).status, 401);
  assert.equal((await request("devices", { auth: `Bearer ${next.accessToken}` })).status, 401);
  // Signing out ends this device's session.
  assert.equal((await request("auth/signout", { method: "POST", auth: partnerA })).status, 200);
  assert.equal((await request("devices", { auth: partnerA })).status, 401);
});

globalThis.fetch = originalFetch;
await client.close();
