// Production serves the site and the API from Railway's one replica (docs/deploy.md): the site's
// files go with the right headers (scripts/site.mjs), and the daily cron script calls the daily job
// with the secret in a header and prints only the status (scripts/cron-daily.mjs).
import assert from "node:assert/strict";
import { test } from "node:test";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import "./test-support/test-env.mjs";
import { siteHandler } from "./site.mjs";

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL("..", import.meta.url));

test("The site: the association file as JSON, the page and the update manifest never cached, nothing outside the folder", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "ilov3u-site-"));
  try {
    const dist = path.join(dir, "dist");
    await mkdir(path.join(dist, ".well-known"), { recursive: true });
    await mkdir(path.join(dist, "app-bundle"), { recursive: true });
    await mkdir(path.join(dist, "assets"), { recursive: true });
    await writeFile(path.join(dist, "index.html"), "<!doctype html><title>ilov3u</title>");
    await writeFile(path.join(dist, ".well-known", "apple-app-site-association"), '{"applinks":{}}');
    await writeFile(path.join(dist, "app-bundle", "latest.json"), '{"version":"1"}');
    await writeFile(path.join(dist, "assets", "index-abc123.js"), "export {}");
    await writeFile(path.join(dir, "secret.txt"), "outside");
    const site = siteHandler(dist);
    const get = (p, method = "GET") => site(new Request(`https://ilov3u.love${p}`, { method }));

    const aasa = await get("/.well-known/apple-app-site-association");
    assert.equal(aasa.status, 200);
    assert.equal(aasa.headers.get("content-type"), "application/json");
    assert.equal(aasa.headers.get("cache-control"), "no-cache");
    assert.deepEqual(await aasa.json(), { applinks: {} });
    const latest = await get("/app-bundle/latest.json");
    assert.equal(latest.headers.get("cache-control"), "no-cache");
    assert.equal(latest.headers.get("content-type"), "application/json");
    const asset = await get("/assets/index-abc123.js");
    assert.equal(asset.headers.get("cache-control"), "public, max-age=31536000, immutable");
    assert.equal(asset.headers.get("x-content-type-options"), "nosniff");
    // An app route gets the page, uncached.
    for (const route of ["/pair", "/world/me"]) {
      const page = await get(route);
      assert.equal(page.headers.get("content-type"), "text/html; charset=utf-8");
      assert.equal(page.headers.get("cache-control"), "no-cache");
      assert.match(await page.text(), /<title>ilov3u/);
    }
    // Nothing outside dist/, however the path is written.
    for (const escape of ["/../secret.txt", "/%2e%2e/secret.txt", "/assets/../../secret.txt"]) assert.doesNotMatch(await (await get(escape)).text(), /outside/, escape);
    assert.equal((await get("/%E0%A4%A")).status, 400);
    assert.equal(await (await get("/app-bundle/latest.json", "HEAD")).text(), "");
    // Before a build: says so.
    assert.equal((await siteHandler(path.join(dir, "nothing"))(new Request("https://ilov3u.love/"))).status, 503);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("The daily cron: POST /api/jobs/daily with the secret in a header; prints the status only", async () => {
  const seen = [];
  let status = 200;
  const server = http.createServer((req, res) => {
    seen.push({ method: req.method, url: req.url, auth: req.headers.authorization });
    res.writeHead(status, { "content-type": "application/json" }).end('{"ok":true,"result":{"spaces":3}}');
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const secret = "a-cron-secret-for-this-test-only-0123456789";
  const env = { PATH: process.env.PATH, SITE_URL: `http://127.0.0.1:${server.address().port}`, CRON_SECRET: secret };
  try {
    const ok = await run(process.execPath, ["scripts/cron-daily.mjs"], { cwd: ROOT, env });
    assert.deepEqual(seen, [{ method: "POST", url: "/api/jobs/daily", auth: `Bearer ${secret}` }]);
    assert.equal(ok.stdout.trim(), "[cron] daily job: 200");
    assert(!ok.stdout.includes(secret) && !ok.stderr.includes(secret), "the secret is never printed");
    status = 401;
    const refused = await run(process.execPath, ["scripts/cron-daily.mjs"], { cwd: ROOT, env }).catch((error) => error);
    assert.equal(refused.code, 1);
    assert.match(refused.stdout, /daily job: 401/);
    const unset = await run(process.execPath, ["scripts/cron-daily.mjs"], { cwd: ROOT, env: { PATH: process.env.PATH } }).catch((error) => error);
    assert.equal(unset.code, 2);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("Railway's config: build, migrate before each deploy, serve, the health route; the daily cron runs the trigger", async () => {
  const pkg = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8"));
  const server = JSON.parse(await readFile(path.join(ROOT, "railway.json"), "utf8"));
  // Setup 2a (U1): Railway builds without the dist leak step (its words file never leaves the iMac,
  // and the check fails closed without it); this iMac's check-leaks on the export, before every push,
  // is the gate. `npm run build` here keeps the step, after the very same build.
  assert.match(server.build.buildCommand, /npm run build:deploy$/);
  assert.doesNotMatch(pkg.scripts["build:deploy"], /check-leaks/);
  assert.equal(pkg.scripts.build, "npm run build:deploy && node scripts/check-leaks.mjs --dist-only");
  assert.deepEqual(server.deploy.preDeployCommand, ["npm run db:migrate"]);
  assert.equal(server.deploy.startCommand, "npm run serve");
  for (const script of ["build", "build:deploy", "db:migrate", "serve"]) assert.ok(pkg.scripts[script], `package.json has ${script}`);
  // The signing Mac's dry run rebuilds a commit exactly as the web host does.
  assert.match(await readFile(path.join(ROOT, "scripts/sign-app-bundle.mjs"), "utf8"), /run\(npm, \["run", "build:deploy"\]/);
  assert.equal(server.deploy.healthcheckPath, "/api/health");
  // One instance (phase 6d): the in-process timers and rate limits assume it (deploy.md "One instance").
  assert.equal(server.deploy.numReplicas, 1);
  const { default: app } = await import("../server/app.js");
  assert.deepEqual(await (await app.request("/api/health")).json(), { ok: true });
  const cron = JSON.parse(await readFile(path.join(ROOT, "railway.cron.json"), "utf8"));
  assert.equal(cron.deploy.startCommand, "node scripts/cron-daily.mjs");
  assert.match(cron.deploy.cronSchedule, /^\d+ \d+ \* \* \*$/, "once a day");
});

test("Railpack's cache mounts (setup 2f): no build, install or lifecycle step deletes node_modules; the cron builds nothing", async () => {
  // Railpack 0.46.1 mounts build caches inside node_modules (/app/node_modules/.cache and .vite);
  // `npm ci` in the build step tried to delete them: EBUSY, exit 240. The build runs on Railpack's
  // own install (`npm install` with NPM_CONFIG_PRODUCTION=false, so the dev dependencies are there).
  const pkg = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8"));
  const server = JSON.parse(await readFile(path.join(ROOT, "railway.json"), "utf8"));
  const cron = JSON.parse(await readFile(path.join(ROOT, "railway.cron.json"), "utf8"));
  assert.equal(server.build.builder, "RAILPACK");
  assert.equal(server.build.buildCommand, "npm run build:deploy");
  const wipes = /npm ci\b|npm clean-install|rm -rf?\b[^&|;]*node_modules|rimraf|rmSync\([^)]*node_modules/;
  const steps = ["preinstall", "install", "postinstall", "preprepare", "prepare", "postprepare", "prebuild:deploy", "build:deploy", "postbuild:deploy", "build", "predb:migrate", "db:migrate", "preserve", "serve"];
  for (const command of [server.build.buildCommand, ...server.deploy.preDeployCommand, server.deploy.startCommand, cron.build.buildCommand, cron.deploy.startCommand, ...steps.map((s) => pkg.scripts[s]).filter(Boolean)])
    assert.doesNotMatch(command, wipes, command);
  // The scripts those steps run don't remove node_modules either.
  for (const file of ["vite.config.js", "scripts/build-licences.mjs", "scripts/build-app-bundle.mjs", "scripts/git-hooks.mjs", "scripts/serve.mjs", "scripts/migrate.mjs", "scripts/cron-daily.mjs"])
    assert.doesNotMatch(await readFile(path.join(ROOT, file), "utf8"), /node_modules["'`]?\s*\)?\s*,\s*\{\s*recursive|rm -rf[^\n]*node_modules/, file);
  // The cron service: Node and scripts/cron-daily.mjs only; it builds nothing, runs at 04:00 UTC and never restarts.
  assert.equal(cron.build.builder, "RAILPACK");
  assert.equal(cron.build.buildCommand, "node --version");
  assert.equal(cron.deploy.cronSchedule, "0 4 * * *");
  assert.equal(cron.deploy.restartPolicyType, "NEVER");
  assert.equal(cron.deploy.preDeployCommand, undefined, "no migrations from the cron");
  assert.equal(cron.deploy.healthcheckPath, undefined, "a cron job has no health route");
});
