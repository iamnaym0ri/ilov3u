// App Review invites (phase 6b; lib/invites.js makeReviewInvite, routes/admin.js,
// scripts/moderation/review-invite.mjs). The owner makes an ordinary invite in the app as the demo
// account; the ops key keeps it open 14 days. It stays single use, a fresh account pairs with it, and
// the link's secret never reaches the server (the tool works out the id on the laptop).
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "MODERATION_PUBLIC_KEY"])
  process.env[name] = "";
process.env.NODE_ENV = "test";
process.env.ILOV3U_ENV = "test";
const OPS_KEY = randomBytes(32).toString("base64url");
process.env.OPS_KEY_SHA256 = createHash("sha256").update(OPS_KEY, "utf8").digest("hex");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { raw } = await testDb();
const schema = await import("../server/db/schema.js");
const { acceptInvite, REVIEW_INVITE_DAYS } = await import("../server/lib/invites.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { inviteIdOf } = await import("./moderation/review-invite.mjs");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});

const DAY = 86_400_000;
const call = (route, { method = "GET", auth, body } = {}) =>
  app.request(`/api/${route}`, {
    method,
    headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
const answer = async (response, status = 200) => {
  const text = await response.text();
  assert.equal(response.status, status, text);
  return text ? JSON.parse(text) : null;
};
const ops = `Bearer ${OPS_KEY}`;
async function person(label) {
  resetLimits();
  const made = await answer(await call("auth/dev/sign-in", { method: "POST", body: { device: { platform: "ios", label } } }), 201);
  return { ...made, auth: `Bearer ${made.accessToken}` };
}
const blob = (text) => Buffer.from(text).toString("base64");
const invite = (who, id) => call("invites", { method: "POST", auth: who.auth, body: { id, card: blob("card"), offer: blob("offer") } });
const promote = (id, auth = ops) => call("admin/review-invites", { method: "POST", auth, body: { id } });
const row = async (id) => (await raw.select().from(schema.invites).where(eq(schema.invites.id, id)))[0];

await test("The tool works out an invite's id from its link exactly as the core does (core/vectors/pairing.json)", () => {
  const vectors = JSON.parse(readFileSync(new URL("../core/vectors/pairing.json", import.meta.url), "utf8"));
  assert.ok(vectors.cases.length >= 1);
  for (const c of vectors.cases) {
    const secret = Buffer.from(c.secret, "hex").toString("base64url");
    assert.equal(inviteIdOf(`https://ilov3u.love/pair#${secret}`), c.invite_id);
    assert.equal(inviteIdOf(`ilov3u://pair#${secret}`), c.invite_id);
  }
  for (const wrong of ["", "https://ilov3u.love/pair", "https://ilov3u.love/other#AAAAAAAAAAAAAAAAAAAAAA", "https://ilov3u.love/pair#short", "not a link"]) assert.equal(inviteIdOf(wrong), null, wrong);
});

await test("Only the ops key makes a review invite: 14 days instead of 24 hours, still single use", async () => {
  const demo = await person("the demo phone");
  const id = randomBytes(16).toString("hex");
  const made = await answer(await invite(demo, id), 201);
  assert(Math.abs(new Date(made.expiresAt) - Date.now() - DAY) < 10_000, "an ordinary invite: 24 hours");
  await answer(await promote(id, null), 401);
  await answer(await promote(id, demo.auth), 401, "a person's session isn't the ops key");
  await answer(await promote("nothex"), 400);
  await answer(await promote(randomBytes(16).toString("hex")), 404);
  const review = await answer(await promote(id), 201);
  assert(Math.abs(new Date(review.expiresAt) - Date.now() - REVIEW_INVITE_DAYS * DAY) < 10_000, "14 days");
  assert.equal(REVIEW_INVITE_DAYS, 14);
  assert.equal((await row(id)).review, true);

  // On day 13 a fresh account (the reviewer, just signed up) accepts it and pairs with the demo account.
  const reviewer = await person("the reviewer's phone");
  const day13 = new Date(Date.now() + 13 * DAY);
  const joined = await acceptInvite(raw, { userId: reviewer.userId }, id, { reply: blob("reply") }, { ipHash: "test", now: day13 });
  assert.equal(joined.partnerId, demo.userId);
  // Single use: anyone after finds it gone, and it can't be made a review invite again.
  const late = await person("someone else");
  await assert.rejects(acceptInvite(raw, { userId: late.userId }, id, { reply: blob("reply") }, { ipHash: "test", now: day13 }), /invite_gone/);
  await answer(await promote(id), 404);
});

await test("A review invite not used in its 14 days expires like any other", async () => {
  const demo = await person("the demo phone");
  const id = randomBytes(16).toString("hex");
  await answer(await invite(demo, id), 201);
  await answer(await promote(id), 201);
  const reviewer = await person("the reviewer's phone");
  await assert.rejects(acceptInvite(raw, { userId: reviewer.userId }, id, { reply: blob("reply") }, { ipHash: "test", now: new Date(Date.now() + 15 * DAY) }), /invite_gone/);
  // A cancelled invite can't be made a review invite.
  const other = randomBytes(16).toString("hex");
  await answer(await invite(demo, other), 201);
  await answer(await call(`invites/${other}`, { method: "DELETE", auth: demo.auth }));
  await answer(await promote(other), 404);
});
