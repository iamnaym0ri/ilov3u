// Plus (lists/83, #408): the paywall's words from the store, who has plus, and RevenueCat's webhook
// (auth, replay, out of order), the partner unlocking, the 7 days after leaving, expiry keeping
// everything, sandbox purchases in production, and the trial reminder.
import assert from "node:assert/strict";
import { test } from "node:test";
import { eq } from "drizzle-orm";
import { SEEDED_USERS, testDb } from "./test-support/db.mjs";

globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};
const { db } = await testDb({ tz: "UTC" });
const { schema } = await import("../server/db/client.js");
const plus = await import("../shared/plus.js");
const server = await import("../server/lib/plus.js");
const { default: app } = await import("../server/app.js");
const { bearer } = await import("./test-support/session.mjs");

const VARS = { REVENUECAT_WEBHOOK_SECRET: "a-long-webhook-secret-for-tests", REVENUECAT_SECRET_KEY: "sk_test_x" };
const A = SEEDED_USERS.a;
const B = SEEDED_USERS.b;
const DAY = 86_400_000;
const now = new Date("2026-12-14T12:00:00Z");

const pack = (type, id, price, intro = null) => ({ packageType: type, product: { identifier: id, price, priceString: `$${price}`, currencyCode: "USD", introPrice: intro } });
const WEEK_FREE = { price: 0, periodUnit: "WEEK", periodNumberOfUnits: 1, cycles: 1 };

test("the paywall's words come from the store: billed price first, a month and save worked out, trial only when eligible", () => {
  const packages = [pack("MONTHLY", plus.PRODUCTS.monthly, 5.99, WEEK_FREE), pack("ANNUAL", plus.PRODUCTS.yearly, 29.99, WEEK_FREE)];
  const eligible = { [plus.PRODUCTS.yearly]: { status: 2 }, [plus.PRODUCTS.monthly]: { status: 2 } };
  const [year, month] = plus.planCards(packages, eligible, "en-US");
  assert.deepEqual([year.period, year.price, year.perMonth, year.save, year.trialDays], ["year", "$29.99", "$2.50 a month", "save 58%", 7]);
  assert.deepEqual([month.period, month.price, month.save, month.trialDays], ["month", "$5.99", null, 7]);
  assert.match(plus.smallPrint(year), /^7 days free, then \$29\.99 a year, renewing automatically\. cancel at least 24 hours before the trial ends/);
  assert.deepEqual(plus.timeline(year).map((s) => s.when), ["today", "day 5", "day 7"]);
  // Unknown (0), ineligible (1) or no offer: no trial words anywhere.
  for (const status of [0, 1, 3, undefined]) {
    const [card] = plus.planCards(packages, { [plus.PRODUCTS.yearly]: { status } }, "en-US");
    assert.equal(card.trialDays, 0, `status ${status}`);
    assert.doesNotMatch(plus.smallPrint(card), /free/);
    assert.deepEqual(plus.timeline(card), []);
  }
});

const subscriber = ({ expires, period = "normal", sandbox = false, unsub = null, billing = null, grace = null }) => ({
  entitlements: { plus: { product_identifier: plus.PRODUCTS.yearly, expires_date: expires, grace_period_expires_date: grace } },
  subscriptions: { [plus.PRODUCTS.yearly]: { store: "app_store", is_sandbox: sandbox, period_type: period, unsubscribe_detected_at: unsub, billing_issues_detected_at: billing } },
});

test("who has plus: the payer and their partner, through the grace period, never a sandbox purchase in production unless listed", () => {
  const row = plus.entitlementFrom(subscriber({ expires: new Date(now.getTime() + 10 * DAY).toISOString() }));
  assert.equal(plus.isActive(row, now), true);
  assert.equal(plus.isActive({ ...row, expiresAt: new Date(now.getTime() - DAY) }, now), false, "expired");
  assert.equal(plus.isActive({ ...row, expiresAt: new Date(now.getTime() - DAY), graceUntil: new Date(now.getTime() + DAY) }, now), true, "Apple's grace period");
  assert.equal(plus.isActive({ ...row, sandbox: true }, now), false, "sandbox, not listed");
  assert.equal(plus.isActive({ ...row, sandbox: true }, now, { sandboxOk: true }), true);
  assert.equal(plus.isActive(plus.entitlementFrom({ entitlements: {} }), now), false, "no entitlement");
  const theirs = plus.plusFor({ mine: null, theirs: row, now });
  assert.deepEqual([theirs.on, theirs.by, theirs.billingIssue], [true, "partner", false]);
  const both = plus.plusFor({ mine: row, theirs: row, now });
  assert.deepEqual([both.by, both.both], ["me", true]);
  const billing = plus.plusFor({ mine: null, theirs: { ...row, billingIssueAt: now }, now });
  assert.equal(billing.billingIssue, false, "the partner never sees payment trouble");
  assert.equal(server.sandboxAllowed(A, { vars: { PLUS_SANDBOX_USERS: ` ${A.toUpperCase()} ` }, isProd: true }), true);
  assert.equal(server.sandboxAllowed(B, { vars: { PLUS_SANDBOX_USERS: A }, isProd: true }), false);
  assert.equal(server.sandboxAllowed(B, { vars: {}, isProd: false }), true, "outside production, sandbox is all there is");
});

const event = (id, type = "INITIAL_PURCHASE", user = A) => ({ id, type, app_user_id: `$RCAnonymousID:abc`, aliases: [user] });
const fetcherFor = (state) => async (url, init) => {
  assert.match(url, /^https:\/\/api\.revenuecat\.com\/v1\/subscribers\//);
  assert.equal(init.headers.Authorization, `Bearer ${VARS.REVENUECAT_SECRET_KEY}`);
  return { ok: true, json: async () => ({ subscriber: state.current }) };
};

test("the webhook: its secret in constant time, each event once, the customer fetched again (so order doesn't matter)", async () => {
  const state = { current: subscriber({ expires: new Date(now.getTime() + 365 * DAY).toISOString() }) };
  const run = (header, ev) => server.handleWebhook(db, { header, event: ev }, { fetcher: fetcherFor(state), vars: VARS, now });
  assert.equal((await server.handleWebhook(db, { header: "x", event: event("e0") }, { vars: {}, now })).status, 503, "keys missing: plus stays off");
  assert.equal((await run("Bearer wrong", event("e1"))).status, 401);
  assert.equal((await run(undefined, event("e1"))).status, 401);
  assert.equal((await run(`Bearer ${VARS.REVENUECAT_WEBHOOK_SECRET}`, { type: "RENEWAL" })).status, 400, "no event id");
  assert.equal((await run(`Bearer ${VARS.REVENUECAT_WEBHOOK_SECRET}`, event("e1"))).status, 200);
  const replay = await run(`Bearer ${VARS.REVENUECAT_WEBHOOK_SECRET}`, event("e1"));
  assert.equal(replay.body.repeat, true, "the same event again changes nothing");
  // Out of order: the cancellation arrives before the renewal it follows; both re-fetch the customer,
  // who is now cancelled, so the row ends cancelled either way.
  state.current = subscriber({ expires: new Date(now.getTime() + 365 * DAY).toISOString(), unsub: now.toISOString() });
  await run(`Bearer ${VARS.REVENUECAT_WEBHOOK_SECRET}`, event("e3", "CANCELLATION"));
  await run(`Bearer ${VARS.REVENUECAT_WEBHOOK_SECRET}`, event("e2", "RENEWAL"));
  const [row] = await db.select().from(schema.entitlements).where(eq(schema.entitlements.userId, A));
  assert.equal(row.willRenew, false);
  assert.equal(plus.isActive(row, now), true, "cancelled still runs to its end");
  // Through the app's route too, with the custom-header check exempted.
  for (const [k, v] of Object.entries(VARS)) process.env[k] = v;
  const res = await app.request("/api/webhooks/revenuecat", { method: "POST", headers: { Authorization: "Bearer nope", "Content-Type": "application/json" }, body: JSON.stringify({ event: event("e9") }) });
  assert.equal(res.status, 401);
  for (const k of Object.keys(VARS)) delete process.env[k];
});

test("restored under another account (TRANSFER names no user): both are read again, strangers aren't", async () => {
  const event = { id: "t1", type: "TRANSFER", transferred_from: [A.toUpperCase(), "$RCAnonymousID:x"], transferred_to: [B, "00000000-0000-4000-8000-00000000dead"] };
  assert.deepEqual(server.userIdsOf(event), [A, B, "00000000-0000-4000-8000-00000000dead"]);
  await db.delete(schema.entitlements);
  await db.insert(schema.entitlements).values({ userId: A, ...plus.entitlementFrom(subscriber({ expires: new Date(now.getTime() + 30 * DAY).toISOString() })) });
  const has = subscriber({ expires: new Date(now.getTime() + 30 * DAY).toISOString() });
  const fetcher = async (url) => ({ ok: true, json: async () => ({ subscriber: url.endsWith(B) ? has : { entitlements: {}, subscriptions: {} } }) });
  assert.equal((await server.handleWebhook(db, { header: `Bearer ${VARS.REVENUECAT_WEBHOOK_SECRET}`, event }, { fetcher, vars: VARS, now })).status, 200);
  const rows = await db.select().from(schema.entitlements);
  const active = (id) => plus.isActive(rows.find((r) => r.userId === id) ?? null, now);
  assert.deepEqual([rows.length, active(A), active(B)], [2, false, true]);
});

test("the partner unlocks with the payer (currentSpaceOf covers the 7 read-only days after leaving); expiry deletes nothing", async () => {
  await db.delete(schema.entitlements);
  await db.insert(schema.entitlements).values({ userId: A, ...plus.entitlementFrom(subscriber({ expires: new Date(now.getTime() + 30 * DAY).toISOString() })) });
  const forB = await server.plusOf(db, B, now, { vars: {}, isProd: false });
  assert.deepEqual([forB.on, forB.by], [true, "partner"]);
  const res = await app.request("/api/plus", { headers: { Authorization: await bearer("b") } });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual([body.on, body.by, body.storeKey], [true, "partner", null]);
  // Expired: off for both, and the row (and everything in the space) is still there.
  const items = (await db.select().from(schema.sealedItems)).length;
  const later = new Date(now.getTime() + 31 * DAY);
  assert.equal((await server.plusOf(db, B, later, { vars: {}, isProd: false })).on, false);
  assert.equal((await db.select().from(schema.entitlements)).length, 1);
  assert.equal((await db.select().from(schema.sealedItems)).length, items);
});

test("the trial reminder: 2 days before a trial ends, to the payer only, once", async () => {
  await db.delete(schema.entitlements);
  const ends = new Date(now.getTime() + 2 * DAY - 60_000);
  await db.insert(schema.entitlements).values({ userId: A, ...plus.entitlementFrom(subscriber({ expires: ends.toISOString(), period: "trial" })) });
  const sent = [];
  const send = async (_db, note, { userIds }) => sent.push({ note, userIds });
  assert.equal(await server.sweepTrialReminders(db, new Date(now.getTime() - DAY), { send }), 0, "day 4: not yet");
  assert.equal(await server.sweepTrialReminders(db, now, { send }), 1);
  assert.equal(await server.sweepTrialReminders(db, now, { send }), 0, "once");
  assert.deepEqual(sent.map((s) => s.userIds), [[A]]);
  assert.match(sent[0].note.body, /^your free week of plus ends [a-z]+day\./);
  // Locked notifications: the payer still knows what it is about; nobody else learns what the app is for.
  await db.update(schema.users).set({ lockedNotifications: true }).where(eq(schema.users.id, A));
  await db.update(schema.entitlements).set({ trialRemindedAt: null }).where(eq(schema.entitlements.userId, A));
  assert.equal(await server.sweepTrialReminders(db, now, { send }), 1);
  await db.update(schema.users).set({ lockedNotifications: false }).where(eq(schema.users.id, A));
  assert.match(sent[1].note.body, /^your free week ends [a-z]+day, then it renews\. tap to change that\.$/);
});
