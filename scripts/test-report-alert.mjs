// The owner's new-report alert (phase 6b; server/lib/reportAlert.js): one plain line to
// REPORT_ALERT_URL (an ntfy topic) after a report is stored. No ids, names or content; a child-safety
// report is urgent; no address set, nothing goes; a failing alert never fails the report.
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes } from "node:crypto";
import { testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "REPORT_ALERT_URL"])
  process.env[name] = "";
process.env.NODE_ENV = "test";
process.env.ILOV3U_ENV = "test";
const { moderationKeyPair } = await import("./moderation/report-seal.mjs");
process.env.MODERATION_PUBLIC_KEY = moderationKeyPair().publicKey;
process.env.REPORT_ALERT_URL = "https://ntfy.example/a-long-random-topic";
const sent = [];
let failing = false;
globalThis.fetch = async (url, init) => {
  sent.push({ url: String(url), init });
  if (failing) throw new Error("the alert service is down");
  return new Response("{}", { status: 200 });
};

const { raw } = await testDb();
const { alertLine, alertNewReport } = await import("../server/lib/reportAlert.js");
const { readEnv, startupIssues } = await import("../server/configuration.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});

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
async function person(label) {
  resetLimits();
  const made = await answer(await call("auth/dev/sign-in", { method: "POST", body: { device: { platform: "ios", label } } }), 201);
  return { ...made, auth: `Bearer ${made.accessToken}` };
}
const blob = (text) => Buffer.from(text).toString("base64");
const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

const a = await person("A's phone");
const b = await person("B's phone");
const inviteId = randomBytes(16).toString("hex");
await answer(await call("invites", { method: "POST", auth: a.auth, body: { id: inviteId, card: blob("card"), offer: blob("offer") } }), 201);
await answer(await call(`invites/${inviteId}/accept`, { method: "POST", auth: b.auth, body: { reply: blob("reply") } }));
const report = (reason) => call("reports", { method: "POST", auth: a.auth, body: { reportedId: b.userId, reason, itemIds: [], files: [], sealed: Buffer.concat([Buffer.from([1]), randomBytes(200)]).toString("base64") } });

await test("A stored report sends the owner one plain line: the reason and the open count, no ids or names", async () => {
  sent.length = 0;
  const filed = await answer(await report("harassment"), 201);
  await settle();
  assert.equal(sent.length, 1);
  const [{ url, init }] = sent;
  assert.equal(url, "https://ntfy.example/a-long-random-topic");
  assert.equal(init.method, "POST");
  assert.equal(init.body, "A new report is waiting (harassment). Open reports: 1.");
  assert.deepEqual([init.headers.Title, init.headers.Priority], ["ilov3u: new report", "default"]);
  const everything = JSON.stringify(init.headers) + init.body;
  for (const id of [filed.id, a.userId, b.userId]) assert(!everything.includes(id), "no ids in the alert");
});

await test("A child-safety report is urgent", async () => {
  sent.length = 0;
  await answer(await report("minor_safety"), 201);
  await settle();
  assert.equal(sent[0].init.headers.Priority, "urgent");
  assert.equal(sent[0].init.body, "A new report is waiting (a minor's safety). Open reports: 2.");
  assert.deepEqual(alertLine("other", 0).priority, "default");
});

await test("An alert that fails never fails the report, and without an address nothing is sent", async () => {
  failing = true;
  sent.length = 0;
  await answer(await report("spam"), 201);
  await settle();
  assert.equal(sent.length, 1, "tried once");
  failing = false;
  sent.length = 0;
  assert.deepEqual(await alertNewReport(raw, "spam", { url: "" }), { sent: false });
  assert.equal(sent.length, 0);
});

await test("Production refuses an alert address that isn't https", () => {
  const base = { ...process.env, ILOV3U_ENV: "production" };
  const issues = (url) => startupIssues(readEnv({ ...base, REPORT_ALERT_URL: url }), { ...base, REPORT_ALERT_URL: url }).filter((i) => i.startsWith("REPORT_ALERT_URL"));
  assert.equal(issues("http://ntfy.example/topic").length, 1);
  assert.equal(issues("https://user:pw@ntfy.example/topic").length, 1);
  assert.equal(issues("https://ntfy.example/topic").length, 0);
});
