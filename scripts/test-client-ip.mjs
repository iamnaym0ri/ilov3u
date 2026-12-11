// The IP limits count the address our own edge saw (QC F4): the right-most X-Forwarded-For entry,
// TRUST_PROXY_HOPS from the right (default 1, Railway's edge). What a client writes to the left of
// it, or in X-Real-IP, changes nothing.
import assert from "node:assert/strict";
import { test } from "node:test";
import { testDb } from "./test-support/db.mjs";

process.env.ILOV3U_ENV = "test";
process.env.DATABASE_URL = "";
await testDb({ seed: false });
const { env } = await import("../server/env.js");
const { clientIpFrom, resetLimits } = await import("../server/auth/rateLimit.js");
const { default: app } = await import("../server/app.js");

const nonce = (headers) => app.fetch(new Request("https://ilov3u.love/api/auth/apple/nonce", { method: "POST", headers: { "x-ilov3u": "1", ...headers } }));
const statuses = async (count, headersOf) => {
  const out = [];
  for (let i = 0; i < count; i++) out.push((await nonce(headersOf(i))).status);
  return out;
};

await test("clientIpFrom: the entry our edge appended, never the client's own", () => {
  assert.equal(env.trustProxyHops, 1, "default 1");
  assert.equal(clientIpFrom("203.0.113.9", "10.0.0.2", 1), "203.0.113.9");
  assert.equal(clientIpFrom("6.6.6.6, 203.0.113.9", "10.0.0.2", 1), "203.0.113.9");
  assert.equal(clientIpFrom("1.1.1.1,2.2.2.2 , 203.0.113.9", "10.0.0.2", 1), "203.0.113.9");
  // Two proxies (a CDN in front of the edge): the second entry from the right.
  assert.equal(clientIpFrom("6.6.6.6, 203.0.113.9, 198.51.100.1", "10.0.0.2", 2), "203.0.113.9");
  // No header, a short one, an empty entry or no trusted proxy: the socket's peer.
  assert.equal(clientIpFrom(undefined, "10.0.0.2", 1), "10.0.0.2");
  assert.equal(clientIpFrom("203.0.113.9", "10.0.0.2", 2), "10.0.0.2");
  assert.equal(clientIpFrom("6.6.6.6, ", "10.0.0.2", 1), "10.0.0.2");
  assert.equal(clientIpFrom("203.0.113.9", "10.0.0.2", 0), "10.0.0.2");
  assert.equal(clientIpFrom(undefined, undefined, 1), "unknown");
});

await test("A spoofed X-Forwarded-For prefix or X-Real-IP doesn't escape the sign-in limit (10 a minute)", async () => {
  resetLimits();
  // Eleven tries, each claiming a new address on the left and in X-Real-IP: the 11th is refused.
  const spoofed = await statuses(11, (i) => ({ "x-forwarded-for": `198.18.0.${i}, 203.0.113.50`, "x-real-ip": `198.19.0.${i}` }));
  assert.deepEqual(spoofed, [...Array(10).fill(200), 429]);
  // The same caller with no prefix at all is the same address, still limited.
  assert.equal((await nonce({ "x-forwarded-for": "203.0.113.50" })).status, 429);
  // Another real address (what our edge appended) has its own count.
  assert.equal((await nonce({ "x-forwarded-for": "198.18.0.1, 203.0.113.51" })).status, 200);
});

await test("X-Real-IP alone is never trusted", async () => {
  resetLimits();
  const tries = await statuses(11, (i) => ({ "x-forwarded-for": "203.0.113.60", "x-real-ip": `192.0.2.${i}` }));
  assert.equal(tries.at(-1), 429);
});

await test("TRUST_PROXY_HOPS=2: the entry before the last one counts", async () => {
  resetLimits();
  env.trustProxyHops = 2;
  try {
    const tries = await statuses(11, (i) => ({ "x-forwarded-for": `198.18.1.${i}, 203.0.113.70, 198.51.100.${i}` }));
    assert.equal(tries.at(-1), 429, "the CDN's own address (right-most) changing doesn't help");
  } finally {
    env.trustProxyHops = 1;
  }
});

await test("The ops check of TRUST_PROXY_HOPS: the address taken and the entries that came, for the ops key only (phase 6a)", async () => {
  const { createHash } = await import("node:crypto");
  const key = "an-ops-key-for-this-test-only-0123456789";
  const saved = env.opsKeySha256;
  env.opsKeySha256 = createHash("sha256").update(key, "utf8").digest("hex");
  try {
    const ask = (headers) => app.fetch(new Request("https://ilov3u.love/api/admin/client-address", { headers: { "x-ilov3u": "1", ...headers } }));
    const seen = await (await ask({ authorization: `Bearer ${key}`, "x-forwarded-for": "198.18.0.1, 203.0.113.80" })).json();
    assert.deepEqual(seen, { address: "203.0.113.80", forwardedEntries: 2, trustProxyHops: 1 });
    assert.equal((await ask({ "x-forwarded-for": "203.0.113.80" })).status, 401, "no key, no answer");
    assert.equal((await ask({ authorization: "Bearer not-the-key" })).status, 401);
  } finally {
    env.opsKeySha256 = saved;
  }
});
