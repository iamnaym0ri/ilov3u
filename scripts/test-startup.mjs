// The server fails closed (QC F1): ILOV3U_ENV picks development, test or production, and nothing
// else does. Each case boots a real entry point (scripts/serve.mjs, api/index.js,
// scripts/migrate.mjs) in a child process with only the variables given, so nothing from this
// machine's environment leaks in.
import assert from "node:assert/strict";
import { test } from "node:test";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { BRAND } from "../shared/brand.js";
import { productionBootVars, productionIntegrationVars } from "./test-support/production-vars.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const secret = () => randomBytes(32).toString("base64url");
const REMOTE = "postgresql://ilov3u:pw@db.example.invalid:5432/ilov3u";
const PRODUCTION = () => ({
  ILOV3U_ENV: "production",
  NODE_ENV: "production",
  SITE_URL: "https://ilov3u.love",
  SESSION_SECRET: secret(),
  SUB_HASH_SECRET: secret(),
  DATABASE_URL: REMOTE,
  ...productionBootVars(),
});

// The website pages' values (phase 6c), made up.
const LEGAL = {
  LEGAL_OWNER_NAME: "Rowan Example",
  LEGAL_POSTAL_ADDRESS: "1 Test Lane, Springfield",
  LEGAL_CONTACT_EMAIL: "hello@example.invalid",
  LEGAL_CONTACT_PHONE: "+1 555 0100",
  LEGAL_US_STATE: "Delaware",
  LEGAL_EFFECTIVE_DATE: "1 January 2027",
  LEGAL_BACKUP_RETENTION: "7 days",
};

/** Runs `node <args>` in the repo with exactly `vars` (plus PATH); returns { status, stdout, stderr }. */
const run = (args, vars) => spawnSync(process.execPath, args, { cwd: ROOT, encoding: "utf8", timeout: 30_000, env: { PATH: process.env.PATH, ...vars } });
const importEnv = (vars) => run(["--input-type=module", "-e", "await import('./server/env.js'); console.log('started');"], vars);

/** Starts scripts/serve.mjs and resolves with what it printed once it listens, or once it exits. */
function boot(vars, { timeoutMs = 30_000 } = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, ["scripts/serve.mjs"], { cwd: ROOT, env: { PATH: process.env.PATH, PORT: "0", ...vars } });
    let stdout = "";
    let stderr = "";
    const done = (result) => {
      clearTimeout(timer);
      child.kill("SIGKILL");
      resolve({ stdout, stderr, ...result });
    };
    const timer = setTimeout(() => done({ listening: false, status: "timeout" }), timeoutMs);
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
      if (/ilov3u on http:\/\/localhost:/.test(stdout)) done({ listening: true, status: null });
    });
    child.stderr.on("data", (chunk) => (stderr += chunk));
    child.on("exit", (status) => done({ listening: false, status }));
  });
}

const refusedFor = (result, variable) => {
  assert.notEqual(result.status, 0, "must not start");
  assert.equal(result.listening ?? false, false);
  assert.match(result.stderr, /The server won't start until its configuration is fixed/);
  assert.match(result.stderr, new RegExp(`- ${variable}:`));
};

await test("ILOV3U_ENV unset: the server, the API entry and the migrations all refuse to start", async () => {
  refusedFor(await boot({}), "ILOV3U_ENV");
  // Even with every production secret there: production is never guessed from them.
  const { ILOV3U_ENV, NODE_ENV, ...secrets } = PRODUCTION();
  refusedFor(await boot(secrets), "ILOV3U_ENV");
  refusedFor(run(["--input-type=module", "-e", "await import('./api/index.js')"], {}), "ILOV3U_ENV");
  refusedFor(run(["scripts/migrate.mjs"], { DATABASE_URL: REMOTE }), "ILOV3U_ENV");
});

await test("ILOV3U_ENV unknown, or a host that says production elsewhere: refused", () => {
  for (const mode of ["prod", "Production", "dev", " production", "staging"]) refusedFor(importEnv({ ILOV3U_ENV: mode }), "ILOV3U_ENV");
  // NODE_ENV or VERCEL_ENV says production, ILOV3U_ENV says something else: a misconfigured host.
  refusedFor(importEnv({ ILOV3U_ENV: "development", NODE_ENV: "production" }), "ILOV3U_ENV");
  refusedFor(importEnv({ ILOV3U_ENV: "test", VERCEL_ENV: "production" }), "ILOV3U_ENV");
});

await test("Production with a secret missing, or a development stand-in, refuses to start and names the variable only", async () => {
  for (const name of ["SESSION_SECRET", "SUB_HASH_SECRET", "DATABASE_URL"]) {
    const vars = PRODUCTION();
    delete vars[name];
    const result = await boot(vars);
    refusedFor(result, name);
    for (const [key, value] of Object.entries(vars)) if (/SECRET|DATABASE/.test(key)) assert(!result.stderr.includes(value), `${key}'s value never printed`);
  }
  // The development stand-ins never pass in production.
  refusedFor(importEnv({ ...PRODUCTION(), SESSION_SECRET: "dev-only-session-secret-change-me-0123456789" }), "SESSION_SECRET");
  refusedFor(importEnv({ ...PRODUCTION(), SUB_HASH_SECRET: "dev-only-sub-hash-secret-0123456789" }), "SUB_HASH_SECRET");
  refusedFor(importEnv({ ...PRODUCTION(), SESSION_SECRET: "too-short" }), "SESSION_SECRET");
  refusedFor(importEnv({ ...PRODUCTION(), SITE_URL: "http://ilov3u.love" }), "SITE_URL");
  refusedFor(importEnv({ ...PRODUCTION(), TRUST_PROXY_HOPS: "0" }), "TRUST_PROXY_HOPS");
  refusedFor(importEnv({ ...PRODUCTION(), MODERATION_PUBLIC_KEY: "not-a-key" }), "MODERATION_PUBLIC_KEY");
  // Migrations in production without a database stop too (before any connection).
  const { DATABASE_URL, ...noDatabase } = PRODUCTION();
  refusedFor(run(["scripts/migrate.mjs"], noDatabase), "DATABASE_URL");
});

await test("Production needs NODE_ENV=production too (phase 6a): unset or anything else, it refuses to start", async () => {
  const { NODE_ENV, ...noNodeEnv } = PRODUCTION();
  refusedFor(await boot(noNodeEnv), "NODE_ENV");
  for (const value of ["development", "test", "Production"]) refusedFor(importEnv({ ...PRODUCTION(), NODE_ENV: value }), "NODE_ENV");
  // The host-side checker says the same before the switch is flipped.
  const checked = run(["scripts/check-production-config.mjs"], noNodeEnv);
  assert.equal(checked.status, 1);
  assert.match(checked.stderr, /- NODE_ENV:/);
  // Phase 6c: it also asks for the website pages' values (server/pages.js), which the server
  // itself starts without (those pages answer "not published yet" until they're set).
  const noPages = run(["scripts/check-production-config.mjs"], PRODUCTION());
  assert.equal(noPages.status, 1);
  for (const name of ["LEGAL_OWNER_NAME", "LEGAL_POSTAL_ADDRESS", "LEGAL_CONTACT_EMAIL", "LEGAL_CONTACT_PHONE", "LEGAL_US_STATE", "LEGAL_EFFECTIVE_DATE", "LEGAL_BACKUP_RETENTION"]) assert.match(noPages.stderr, new RegExp(`- ${name}:`));
  const ok = run(["scripts/check-production-config.mjs"], { ...PRODUCTION(), ...productionIntegrationVars(), ...LEGAL });
  assert.doesNotMatch(ok.stderr, /- LEGAL_|- NODE_ENV:/, ok.stderr);
});

await test("QC6 F2: production refuses to start without the daily job's secret, the moderation key or Apple's revoke key", async () => {
  for (const name of ["CRON_SECRET", "MODERATION_PUBLIC_KEY", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY"]) {
    const vars = PRODUCTION();
    delete vars[name];
    const result = importEnv(vars);
    refusedFor(result, name);
    for (const [key, value] of Object.entries(vars)) if (/SECRET|KEY/.test(key) && value.length > 12) assert(!result.stderr.includes(value), `${key}'s value never printed`);
  }
  // Present but wrong: too short, not a key, not an EC key.
  refusedFor(importEnv({ ...PRODUCTION(), CRON_SECRET: "short" }), "CRON_SECRET");
  refusedFor(importEnv({ ...PRODUCTION(), APPLE_PRIVATE_KEY: "-----BEGIN PRIVATE KEY-----\\nnot a key\\n-----END PRIVATE KEY-----" }), "APPLE_PRIVATE_KEY");
  refusedFor(importEnv({ ...PRODUCTION(), APPLE_TEAM_ID: "team" }), "APPLE_TEAM_ID");
  // The full server refuses too (one boot, not one per variable: the import above is the same check).
  const { CRON_SECRET, ...noCron } = PRODUCTION();
  refusedFor(await boot(noCron), "CRON_SECRET");
  // A .p8 pasted as one line ("\n" sequences) is fine.
  const oneLine = PRODUCTION();
  oneLine.APPLE_PRIVATE_KEY = oneLine.APPLE_PRIVATE_KEY.replace(/\n/g, "\\n");
  assert.equal(importEnv(oneLine).status, 0);
});

await test("QC6 F2: the integrations production starts without are warned about at start, each by name", () => {
  const started = importEnv(PRODUCTION());
  assert.equal(started.status, 0, started.stderr);
  assert.match(started.stdout, /started/);
  for (const name of ["APNS_KEY", "APNS_KEY_ID", "APNS_TEAM_ID", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "DATABASE_MIGRATE_URL", "KLIPY_APP_KEY"]) {
    assert.match(started.stderr, new RegExp(`- ${name}:`), name);
    // With it set, that warning goes.
    const one = importEnv({ ...PRODUCTION(), [name]: productionIntegrationVars()[name], ...(name.startsWith("SUPABASE") ? { SUPABASE_URL: "https://p.supabase.example", SUPABASE_SERVICE_ROLE_KEY: secret() } : {}) });
    assert.equal(one.status, 0, one.stderr);
    assert.doesNotMatch(one.stderr, new RegExp(`- ${name}:`), name);
  }
  const all = importEnv({ ...PRODUCTION(), ...productionIntegrationVars() });
  assert.equal(all.status, 0, all.stderr);
  if (BRAND.moderation.publicKey) assert.doesNotMatch(all.stderr, /warnings/);
  else assert.deepEqual(all.stderr.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.split(":")[0]), ["- shared/brand.js BRAND.moderation.publicKey"]);
});

await test("QC6 F2: check:production requires every one of them, by name; the server's start doesn't print values", () => {
  const full = { ...PRODUCTION(), ...productionIntegrationVars(), ...LEGAL };
  for (const name of ["CRON_SECRET", "MODERATION_PUBLIC_KEY", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY", "APNS_KEY", "APNS_KEY_ID", "APNS_TEAM_ID", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "DATABASE_MIGRATE_URL", "KLIPY_APP_KEY"]) {
    const vars = { ...full };
    delete vars[name];
    const checked = run(["scripts/check-production-config.mjs"], vars);
    assert.equal(checked.status, 1, name);
    assert.match(checked.stderr, new RegExp(`- ${name}:`), name);
    for (const [key, value] of Object.entries(vars)) if (/SECRET|KEY/.test(key) && value.length > 12) assert(!checked.stderr.includes(value), `${key}'s value never printed`);
  }
  // Everything set: it passes, once the moderation key is pinned in shared/brand.js (QC6 F5). Until
  // then that pin is the one thing it still asks for.
  const checked = run(["scripts/check-production-config.mjs"], full);
  if (BRAND.moderation.publicKey) assert.equal(checked.status, 0, checked.stderr);
  else {
    assert.equal(checked.status, 1);
    assert.deepEqual(checked.stderr.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.split(":")[0]), ["- shared/brand.js BRAND.moderation.publicKey"]);
  }
});

await test("QC6 F5: production's moderation key must be the one the app pins", async () => {
  const { productionConfigurationIssues, productionWarnings, readEnv } = await import("../server/configuration.js");
  const vars = PRODUCTION();
  const config = readEnv(vars);
  const pinned = secret();
  const mismatch = productionConfigurationIssues(config, { pinnedModerationKey: pinned });
  assert.equal(mismatch.filter((i) => i.startsWith("MODERATION_PUBLIC_KEY: must be the key pinned")).length, 1);
  assert(!mismatch.join(" ").includes(pinned) && !mismatch.join(" ").includes(vars.MODERATION_PUBLIC_KEY), "names, never values");
  assert.deepEqual(productionConfigurationIssues(readEnv({ ...vars, MODERATION_PUBLIC_KEY: pinned }), { pinnedModerationKey: pinned }), []);
  assert.equal(productionWarnings(config, { pinnedModerationKey: pinned }).some((w) => w.startsWith("shared/brand.js")), false);
  assert.equal(productionWarnings(config, { pinnedModerationKey: "" }).some((w) => w.startsWith("shared/brand.js")), true);
});

await test("Production with everything set starts and listens", async () => {
  const started = await boot(PRODUCTION());
  assert.equal(started.listening, true, started.stderr);
});

await test("Development and the tests refuse a remote database; PGlite and localhost are fine", async () => {
  for (const mode of ["development", "test"]) {
    refusedFor(await boot({ ILOV3U_ENV: mode, DATABASE_URL: REMOTE }), "DATABASE_URL");
    refusedFor(importEnv({ ILOV3U_ENV: mode, DATABASE_URL: "postgresql://u:p@10.0.0.5:5432/db" }), "DATABASE_URL");
    refusedFor(importEnv({ ILOV3U_ENV: mode, DATABASE_MIGRATE_URL: REMOTE }), "DATABASE_MIGRATE_URL");
    refusedFor(importEnv({ ILOV3U_ENV: mode, DATABASE_URL: "postgresql://u:p@localhost.example.com/db" }), "DATABASE_URL");
    for (const local of [undefined, "postgresql://u:p@localhost:5432/db", "postgres://u:p@127.0.0.1/db", "postgresql://u:p@[::1]:5432/db"]) {
      const result = importEnv({ ILOV3U_ENV: mode, ...(local ? { DATABASE_URL: local } : {}) });
      assert.equal(result.status, 0, result.stderr);
      assert.match(result.stdout, /started/);
    }
  }
  // The local server itself starts on a database on this machine (a closed port: nothing is
  // written, unlike PGlite's folder).
  assert.equal((await boot({ ILOV3U_ENV: "development", DATABASE_URL: "postgresql://u:p@127.0.0.1:1/db" })).listening, true);
});

await test("The checks are pure: modes, local addresses and the issue list", async () => {
  const { MODES, isLocalDatabase, modeOf, readEnv, startupIssues } = await import("../server/configuration.js");
  assert.deepEqual(MODES, ["development", "test", "production"]);
  assert.equal(modeOf({}), null);
  assert.equal(modeOf({ ILOV3U_ENV: "" }), null);
  assert.equal(modeOf({ ILOV3U_ENV: "test" }), "test");
  assert.equal(isLocalDatabase("postgresql://u:p@localhost/db"), true);
  assert.equal(isLocalDatabase("mysql://u:p@localhost/db"), false);
  assert.equal(isLocalDatabase("not a url"), false);
  // Production: no stand-in for anything secret; development: stand-ins, and the dev tools.
  const production = readEnv({ ILOV3U_ENV: "production" });
  assert.equal(production.sessionSecret, undefined);
  assert.equal(production.subHashSecret, undefined);
  assert.equal(production.isProd, true);
  assert.equal(production.devTools, false);
  const development = readEnv({ ILOV3U_ENV: "development" });
  assert.equal(development.devTools, true);
  assert.equal(development.isProd, false);
  assert.deepEqual(startupIssues(development, { ILOV3U_ENV: "development" }), []);
  // Unknown mode: neither production nor the dev tools.
  const unknown = readEnv({ ILOV3U_ENV: "staging" });
  assert.equal(unknown.isProd, false);
  assert.equal(unknown.devTools, false);
  assert.equal(startupIssues(unknown, { ILOV3U_ENV: "staging" }).length, 1);
});
