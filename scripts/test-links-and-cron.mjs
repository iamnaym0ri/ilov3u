// Two locks with a clock and a secret: sealed files' links stop working after five minutes and
// open one file each (server/lib/storage.js; the full contract is test-media.mjs), and the
// scheduled jobs open only with the cron secret (server/routes/jobs.js cronHeaderOk).
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SEEDED_SPACE_ID, testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY"])
  process.env[name] = "";
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
// Production refuses to start without these (QC6 F2); a test that sets one itself keeps its own.
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
// Production needs a database address to start (server/env.js); never connected: testDb() hands the server its own.
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { client } = await testDb();
const { env } = await import("../server/env.js");
const storageLib = await import("../server/lib/storage.js");
const { cronHeaderOk } = await import("../server/routes/jobs.js");
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});

function request(route, { method = "GET", headers = {} } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](new Request(rewritten, { method, headers }));
}

const path = storageLib.objectPath(SEEDED_SPACE_ID, storageLib.newObjectId());
const other = storageLib.objectPath(SEEDED_SPACE_ID, storageLib.newObjectId());
const dir = mkdtempSync(join(tmpdir(), "ilov3u-links-"));
let clock = Date.now();
const disk = storageLib.diskStorage({ dir, secret: randomBytes(32).toString("base64url"), now: () => clock });
const queryOf = (url) => new URL(url).search.slice(1);

try {
  await test("Production has no local file route: a local link is nothing at all", async () => {
    const link = await disk.signDownload(path, { origin: "https://ilov3u.love" });
    assert.equal((await request(`media/local?${queryOf(link.url)}`)).status, 404);
  });

  await test("Through the API: a fresh link opens its file without a session; an expired one or another file's doesn't", async () => {
    storageLib.useStorage(disk);
    try {
      await disk.put(path, [randomBytes(100)], 100);
      await disk.put(other, [randomBytes(50)], 50);
      const link = await disk.signDownload(path, { origin: "https://ilov3u.love" });
      const fresh = await request(`media/local?${queryOf(link.url)}`);
      assert.equal(fresh.status, 200);
      assert.equal((await fresh.arrayBuffer()).byteLength, 100);
      const forOther = new URLSearchParams(queryOf(link.url));
      forOther.set("p", other);
      assert.equal((await request(`media/local?${forOther}`)).status, 403, "signed for another file");
      clock += storageLib.LINK_SECONDS * 1000 + 1000;
      assert.equal((await request(`media/local?${queryOf(link.url)}`)).status, 403, "expired, and no session opens it");
      // A session's route (no signed link) asks for a session.
      assert.equal((await request(`media/${path.split("/")[2]}`)).status, 401);
    } finally {
      storageLib.useStorage(null);
    }
  });

  await test("The cron check: only the configured secret, as a bearer token", () => {
    assert.equal(cronHeaderOk("Bearer ", ""), false, "no secret configured: nothing opens");
    assert.equal(cronHeaderOk("Bearer undefined", undefined), false);
    const secret = randomBytes(24).toString("base64url");
    assert.equal(cronHeaderOk(`Bearer ${secret}`, secret), true);
    for (const header of [undefined, "", secret, `bearer ${secret}`, `Basic ${secret}`, `Bearer ${secret} `, `Bearer ${secret.slice(1)}`, `Bearer ${secret}x`, "Bearer "])
      assert.equal(cronHeaderOk(header, secret), false, String(header));
  });

  await test("The scheduled jobs refuse a missing or wrong secret, and run with the right one", async () => {
    const secret = randomBytes(24).toString("base64url");
    env.cronSecret = secret;
    try {
      for (const [method, route] of [["POST", "jobs/daily"], ["GET", "jobs/backstop"], ["POST", "jobs/send-push"]]) {
        assert.equal((await request(route, { method })).status, 401, `${route}: no secret`);
        assert.equal((await request(route, { method, headers: { authorization: "Bearer wrong-secret" } })).status, 401, `${route}: wrong secret`);
        assert.equal((await request(route, { method, headers: { authorization: secret } })).status, 401, `${route}: not a bearer token`);
      }
      const run = await request("jobs/backstop", { headers: { authorization: `Bearer ${secret}` } });
      assert.equal(run.status, 200);
      assert.equal((await run.json()).via, "cron");
    } finally {
      env.cronSecret = undefined;
    }
    assert.equal((await request("jobs/backstop", { headers: { authorization: "Bearer " } })).status, 401, "unset again: nothing opens");
  });
} finally {
  await client.close();
  rmSync(dir, { recursive: true, force: true });
}
