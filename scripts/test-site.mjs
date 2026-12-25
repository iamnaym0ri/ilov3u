// Production serves the site and the API from Railway's one replica (docs/deploy.md): the site's
// files go with the right headers (scripts/site.mjs), every response with the security headers
// (setup 2g), and the daily cron script calls the daily job with the secret in a header and prints
// only the status (scripts/cron-daily.mjs). Railway's settings live on its services (setup 2g):
// docs/deploy.md lists them, and these tests hold the scripts they name to it.
import assert from "node:assert/strict";
import { test } from "node:test";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import "./test-support/test-env.mjs";
import { API_POLICY, HSTS, PERMISSIONS, SITE_POLICY, looksLikeAFile, siteHandler } from "./site.mjs";
import { serveApp } from "./serve-app.mjs";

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
    // The app reads it from capacitor://localhost: without this WebKit hides the answer (request 487).
    assert.equal(latest.headers.get("access-control-allow-origin"), "*");
    const asset = await get("/assets/index-abc123.js");
    assert.equal(asset.headers.get("cache-control"), "public, max-age=31536000, immutable");
    assert.equal(asset.headers.get("x-content-type-options"), "nosniff");
    assert.equal(asset.headers.get("access-control-allow-origin"), null);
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

test("#366: an address that looks like a file and isn't ours answers 404 in plain text; the app's addresses, invites, pages and /.well-known/ as before", async () => {
  const dir = await mkdtemp(path.join(os.tmpdir(), "ilov3u-scan-"));
  try {
    const dist = path.join(dir, "dist");
    await mkdir(path.join(dist, ".well-known"), { recursive: true });
    await mkdir(path.join(dist, "app-bundle"), { recursive: true });
    await mkdir(path.join(dist, "assets"), { recursive: true });
    await writeFile(path.join(dist, "index.html"), "<!doctype html><title>ilov3u</title>");
    await writeFile(path.join(dist, ".well-known", "apple-app-site-association"), '{"applinks":{}}');
    await writeFile(path.join(dist, "app-bundle", "latest.json"), '{"version":"1"}');
    await writeFile(path.join(dist, "assets", "index-abc123.js"), "export {}");
    await writeFile(path.join(dist, "favicon.ico"), "ico");
    await writeFile(path.join(dist, "licences.txt"), "licences");
    const app = serveApp({ root: dist, production: true });
    const get = (p, init) => app.request(`https://ilov3u.love${p}`, init);
    // What scanners tried on ilov3u.love (the coordinator's 19, by kind), and the like.
    const scans = ["/.env", "/.env.production", "/.git/config", "/.git/HEAD", "/.aws/credentials", "/.DS_Store", "/.htaccess", "/.vscode/sftp.json", "/admin/.env", "/api.env", "/wp-login.php", "/wp-admin/install.php", "/config.php", "/phpinfo.php", "/backup.zip", "/db.sql", "/server-status.json", "/%2Eenv", "/%2egit/config", "/robots.txt", "/sitemap.xml", "/privacy.html", "/assets/index-old999.js"];
    for (const p of scans) {
      const response = await get(p);
      assert.equal(response.status, 404, p);
      assert.equal(response.headers.get("content-type"), "text/plain; charset=utf-8", p);
      assert.equal(response.headers.get("cache-control"), "no-store", p);
      assert.equal(await response.text(), "Not found\n", p);
      assert.equal(response.headers.get("content-security-policy"), SITE_POLICY, `${p}: the security headers too`);
    }
    const head = await get("/.env", { method: "HEAD" });
    assert.equal(head.status, 404);
    assert.equal(await head.text(), "");
    // The app's own addresses and an invite link (its secret is after the #, never sent): the page.
    for (const p of ["/", "/pair", "/pair/", "/pair#abcdefghijklmnop-0123456789", "/world", "/world/chat", "/world/me", "/world/me/legal", "/world/me/report", "/world/pair", "/index.html"]) {
      const response = await get(p);
      assert.equal(response.status, 200, p);
      assert.equal(response.headers.get("content-type"), "text/html; charset=utf-8", p);
      assert.match(await response.text(), /<title>ilov3u/, p);
    }
    // Our files, as before.
    for (const [p, body] of [["/favicon.ico", "ico"], ["/licences.txt", "licences"], ["/app-bundle/latest.json", '{"version":"1"}'], ["/assets/index-abc123.js", "export {}"], ["/.well-known/apple-app-site-association", '{"applinks":{}}']]) {
      const response = await get(p);
      assert.equal(response.status, 200, p);
      assert.equal(await response.text(), body, p);
    }
    // /.well-known/ stays as it was: an unknown one there still gets the page, never a 404.
    for (const p of ["/.well-known/webauthn", "/.well-known/assetlinks.json"]) assert.equal((await get(p)).status, 200, p);
    // The pages: their own answer (unpublished here: 503), never the scanners' 404; the API as before.
    for (const p of ["/privacy", "/terms", "/support", "/privacy/"]) {
      const response = await get(p);
      assert.notEqual(response.status, 404, p);
      assert.match(response.headers.get("content-type"), /^text\/html/, p);
    }
    assert.deepEqual(await (await get("/api/health")).json(), { ok: true });
    assert.equal((await get("/api/nothing.php")).headers.get("content-type")?.startsWith("application/json"), true, "the API answers its own 404s");
    // The rule alone.
    assert.equal(looksLikeAFile("/pair"), false);
    assert.equal(looksLikeAFile("/world/me/legal"), false);
    assert.equal(looksLikeAFile("/.well-known/apple-app-site-association"), false);
    assert.equal(looksLikeAFile("/a.b/c"), false, "a dot inside a folder's name isn't an extension");
    assert.equal(looksLikeAFile("/x/.y/z"), true);
    assert.equal(looksLikeAFile("/notes.txt"), true);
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

// Railway's settings per service (setup 2g), as set on the services and listed in docs/deploy.md
// step 7. Railway's Config as Code is deprecated: no file in the repository sets them.
const SERVICES = {
  server: { build: "npm run build:deploy", preDeploy: "npm run db:migrate", start: "npm run serve", health: "/api/health" },
  cron: { build: "node --version", start: "node scripts/cron-daily.mjs", schedule: "0 4 * * *" },
};

test("Railway's settings live on its services (setup 2g): no config file in the repository, and deploy.md lists each", async () => {
  // A root railway.json applied to every service from the repository (the cron service built the
  // whole app to start npm run serve), and Railway's API refuses a config-file path: "Config as
  // Code is deprecated".
  const configFiles = (await readdir(ROOT)).filter((name) => /^railway\b.*\.(json|toml)$/i.test(name) || /^railpack\.json$/i.test(name));
  assert.deepEqual(configFiles, [], "Railway's settings are on the services, not in the repository");
  const deploy = await readFile(path.join(ROOT, "docs/deploy.md"), "utf8");
  const row = (setting, server, cron) => new RegExp(`^ *\\| ${setting} \\| ${server.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")} \\| ${cron.replace(/[.*+?^${}()|[\]\\/]/g, "\\$&")} \\|$`, "m");
  assert.match(deploy, row("Build command", `\`${SERVICES.server.build}\``, `\`${SERVICES.cron.build}\``));
  assert.match(deploy, row("Pre-deploy command", `\`["${SERVICES.server.preDeploy}"]\``, "none"));
  assert.match(deploy, row("Start command", `\`${SERVICES.server.start}\``, `\`${SERVICES.cron.start}\``));
  assert.match(deploy, row("Cron schedule", "none", `\`${SERVICES.cron.schedule}\``));
  assert.match(deploy, row("Health check path", `\`${SERVICES.server.health}\``, "none"));
  assert.match(deploy, row("Restart policy", "On failure, 5 retries", "Never"));
  assert.match(deploy, row("Replicas", "1 (us-west2)", "none: it runs once a day"));
  // Setup 2a (U1): Railway builds without the dist leak step (its words file never leaves the iMac,
  // and the check fails closed without it); this iMac's check-leaks on the export, before every push,
  // is the gate. `npm run build` here keeps the step, after the very same build.
  const pkg = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8"));
  assert.doesNotMatch(pkg.scripts["build:deploy"], /check-leaks/);
  assert.equal(pkg.scripts.build, "npm run build:deploy && node scripts/check-leaks.mjs --dist-only");
  for (const command of [SERVICES.server.build, SERVICES.server.preDeploy, SERVICES.server.start]) {
    const script = /^npm run (\S+)$/.exec(command)?.[1];
    assert.ok(script && pkg.scripts[script], `package.json has the script for ${command}`);
  }
  // The cron's start is a file here, and the signing Mac's dry run rebuilds a commit exactly as Railway does.
  assert.ok((await readdir(path.join(ROOT, "scripts"))).includes("cron-daily.mjs"));
  // The cron installs nothing (setup 2h): it imports nothing, and Railpack's deploy step still copies
  // /app/node_modules, so the install command makes the folder (a bare `node --version` failed).
  assert.doesNotMatch(await readFile(path.join(ROOT, "scripts/cron-daily.mjs"), "utf8"), /^\s*import\b|\brequire\(|\bimport\(/m);
  assert.match(deploy, /^\| `RAILPACK_INSTALL_CMD` \| `mkdir -p \/app\/node_modules && node --version`/m);
  assert.match(deploy, /After renaming a service, re-check every `\$\{\{service\.VAR\}\}` reference to it/);
  assert.match(await readFile(path.join(ROOT, "scripts/sign-app-bundle.mjs"), "utf8"), /run\(npm, \["run", "build:deploy"\]/);
  // The health route answers without a database or a login.
  const { default: app } = await import("../server/app.js");
  assert.deepEqual(await (await app.request(SERVICES.server.health)).json(), { ok: true });
});

test("Railpack's cache mounts (setup 2f): no build, install or lifecycle step deletes node_modules; the cron builds nothing", async () => {
  // Railpack 0.46.1 mounts build caches inside node_modules (/app/node_modules/.cache and .vite);
  // `npm ci` in the build step tried to delete them: EBUSY, exit 240. The build runs on Railpack's
  // own install (`npm install` with NPM_CONFIG_PRODUCTION=false, so the dev dependencies are there).
  const pkg = JSON.parse(await readFile(path.join(ROOT, "package.json"), "utf8"));
  const wipes = /npm ci\b|npm clean-install|rm -rf?\b[^&|;]*node_modules|rimraf|rmSync\([^)]*node_modules/;
  const steps = ["preinstall", "install", "postinstall", "preprepare", "prepare", "postprepare", "prebuild:deploy", "build:deploy", "postbuild:deploy", "build", "predb:migrate", "db:migrate", "preserve", "serve"];
  for (const command of [SERVICES.server.build, SERVICES.server.preDeploy, SERVICES.server.start, SERVICES.cron.build, SERVICES.cron.start, ...steps.map((s) => pkg.scripts[s]).filter(Boolean)])
    assert.doesNotMatch(command, wipes, command);
  // The scripts those steps run don't remove node_modules either.
  for (const file of ["vite.config.js", "scripts/build-licences.mjs", "scripts/build-app-bundle.mjs", "scripts/git-hooks.mjs", "scripts/serve.mjs", "scripts/serve-app.mjs", "scripts/migrate.mjs", "scripts/cron-daily.mjs"])
    assert.doesNotMatch(await readFile(path.join(ROOT, file), "utf8"), /node_modules["'`]?\s*\)?\s*,\s*\{\s*recursive|rm -rf[^\n]*node_modules/, file);
  // The cron service: Node and scripts/cron-daily.mjs only; it builds nothing.
  assert.equal(SERVICES.cron.build, "node --version");
});

test("The security headers (setup 2g): every response, the API's too; HSTS in production only; a page's own policy stays", async () => {
  // Live before 2g: / had only nosniff and /api/health nothing (serve.mjs never set them; nothing
  // was dropped by Railway's edge). A meta Content-Security-Policy can't say frame-ancestors.
  const dir = await mkdtemp(path.join(os.tmpdir(), "ilov3u-headers-"));
  try {
    const dist = path.join(dir, "dist");
    await mkdir(path.join(dist, "assets"), { recursive: true });
    await mkdir(path.join(dist, ".well-known"), { recursive: true });
    await writeFile(path.join(dist, "index.html"), "<!doctype html><title>ilov3u</title>");
    await writeFile(path.join(dist, "assets", "index-abc123.js"), "export {}");
    await writeFile(path.join(dist, ".well-known", "apple-app-site-association"), '{"applinks":{}}');
    const production = serveApp({ root: dist, production: true });
    const development = serveApp({ root: dist, production: false });
    const get = (app, p, init) => app.request(`https://ilov3u.love${p}`, init);
    const common = {
      "x-content-type-options": "nosniff",
      "x-frame-options": "DENY",
      "referrer-policy": "no-referrer",
      "permissions-policy": "camera=(), geolocation=(), microphone=(self), payment=(), usb=(), browsing-topics=()",
    };
    assert.equal(PERMISSIONS, common["permissions-policy"]);
    for (const p of ["/", "/pair", "/assets/index-abc123.js", "/.well-known/apple-app-site-association", "/api/health", "/api/nothing-here"]) {
      const response = await get(production, p);
      for (const [name, value] of Object.entries(common)) assert.equal(response.headers.get(name), value, `${p} ${name}`);
      assert.equal(response.headers.get("strict-transport-security"), "max-age=31536000; includeSubDomains", `${p} HSTS`);
      const policy = response.headers.get("content-security-policy");
      assert.equal(policy, p.startsWith("/api/") ? API_POLICY : SITE_POLICY, p);
      assert.match(policy, /(^|; )frame-ancestors 'none'(;|$)/, p);
      const local = await get(development, p);
      assert.equal(local.headers.get("strict-transport-security"), null, `${p}: no HSTS outside production`);
      assert.equal(local.headers.get("content-security-policy"), policy, `${p}: the same policy everywhere`);
    }
    assert.equal(HSTS, "max-age=31536000; includeSubDomains");
    assert.equal(SITE_POLICY, "base-uri 'self'; object-src 'none'; form-action 'self'; frame-ancestors 'none'");
    assert.equal(API_POLICY, "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    // The site's own headers stay: the page uncached, the AASA as JSON, the API's JSON as JSON.
    assert.equal((await get(production, "/")).headers.get("cache-control"), "no-cache");
    assert.equal((await get(production, "/.well-known/apple-app-site-association")).headers.get("content-type"), "application/json");
    const health = await get(production, "/api/health");
    assert.deepEqual(await health.json(), { ok: true });
    assert.match(health.headers.get("content-type"), /^application\/json/);
    // The privacy, terms and support pages keep their own, stricter policy and Referrer-Policy.
    const privacy = await get(production, "/privacy");
    assert.match(privacy.headers.get("content-security-policy"), /^default-src 'none'; style-src 'unsafe-inline';.*frame-ancestors 'none'$/);
    assert.equal(privacy.headers.get("strict-transport-security"), HSTS);
    assert.equal(privacy.headers.get("x-frame-options"), "DENY");
    // HEAD and a refused POST carry them too.
    const head = await get(production, "/", { method: "HEAD" });
    assert.equal(head.headers.get("content-security-policy"), SITE_POLICY);
    const refused = await get(production, "/api/session", { method: "POST" });
    assert.equal(refused.status, 400, "missing x-ilov3u");
    assert.equal(refused.headers.get("content-security-policy"), API_POLICY);
    assert.equal(refused.headers.get("strict-transport-security"), HSTS);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
  // serve.mjs runs this app, with HSTS when ILOV3U_ENV is production.
  assert.match(await readFile(path.join(ROOT, "scripts/serve.mjs"), "utf8"), /serveApp\(\{ root, production: env\.isProd \}\)/);
});
