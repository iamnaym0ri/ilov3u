// The demo partner's two routes (server/routes/demo.js): off without the key's hash, 404 for a
// wrong key, demo accounts only (marked, never anyone else's), a cap on how many are open (and that mochi's
// own limits stay under it), and its own deletion. What mochi says and does is in test-mochi.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { SEEDED_USERS, testDb } from "./test-support/db.mjs";

globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};
const { db } = await testDb({ tz: "UTC" });
const { schema } = await import("../server/db/client.js");
const { env } = await import("../server/env.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { DEMO_ACCOUNTS_MAX } = await import("../server/routes/demo.js");
const { default: app } = await import("../server/app.js");
const { LIMITS } = await import("../tools/demo-partner/house.mjs");

const KEY = "a-demo-partner-key-for-the-tests-only-0123456789";
const call = (path, body, key = KEY) => {
  resetLimits();
  return app.request(`/api/demo/${path}`, { method: "POST", headers: { "x-ilov3u": "1", "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) }, body: JSON.stringify(body) });
};
const device = { platform: "web", label: "mochi" };

test("without the key's hash, or with a wrong key, nothing lives there", async () => {
  env.demoPartnerKeySha256 = undefined;
  assert.equal((await call("sign-in", { device })).status, 404);
  env.demoPartnerKeySha256 = createHash("sha256").update(KEY).digest("hex");
  assert.equal((await call("sign-in", { device }, "not-the-key-but-long-enough-to-try-it")).status, 404);
  assert.equal((await call("sign-in", { device }, null)).status, 404);
});

test("it makes demo accounts only, marked as such, and signs only those in again", async () => {
  env.demoPartnerKeySha256 = createHash("sha256").update(KEY).digest("hex");
  const made = await call("sign-in", { device });
  assert.equal(made.status, 201);
  const answer = await made.json();
  assert.equal(answer.demo, true);
  assert.ok(answer.accessToken && answer.refreshToken && answer.deviceId);
  const marks = await db.select().from(schema.userIdentities).where(and(eq(schema.userIdentities.userId, answer.userId), eq(schema.userIdentities.method, "demo")));
  assert.equal(marks.length, 1, "marked by a demo identity");
  const again = await call("sign-in", { userId: answer.userId, device });
  assert.equal(again.status, 200);
  // A real person's account (the seeded ones) is never opened, nor deleted, with the key.
  assert.equal((await call("sign-in", { userId: SEEDED_USERS.a, device })).status, 404);
  assert.equal((await call("delete", { userId: SEEDED_USERS.a })).status, 404);
  const [a] = await db.select({ status: schema.users.status }).from(schema.users).where(eq(schema.users.id, SEEDED_USERS.a));
  assert.equal(a.status, "active");
  // Its own deletion: the account closes, and it can't sign in again.
  assert.equal((await call("delete", { userId: answer.userId })).status, 200);
  assert.notEqual((await call("sign-in", { userId: answer.userId, device })).status, 200);
});

test("at most DEMO_ACCOUNTS_MAX demo accounts are open at once", async () => {
  env.demoPartnerKeySha256 = createHash("sha256").update(KEY).digest("hex");
  assert.ok(LIMITS.spaces + LIMITS.waiting + 2 <= DEMO_ACCOUNTS_MAX, "mochi's spaces, waiting invites and its own pair for checking itself");
  const open = [];
  for (;;) {
    const res = await call("sign-in", { device });
    if (res.status === 429) break;
    assert.equal(res.status, 201);
    open.push((await res.json()).userId);
    assert.ok(open.length <= DEMO_ACCOUNTS_MAX);
  }
  assert.equal(open.length, DEMO_ACCOUNTS_MAX);
  assert.equal((await call("delete", { userId: open[0] })).status, 200);
  assert.equal((await call("sign-in", { device })).status, 201, "one closed, one more may open");
  env.demoPartnerKeySha256 = undefined;
});
