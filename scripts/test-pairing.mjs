// Pairing and a space's life through the real API (ACCOUNTS.md sections 3, 5, 6 and 11): invites
// and their limits, blocks, one space per person, leaving and its 7 days, reopening, the daily
// delete, sealed reports and the moderation tools, quiet hours, and per-device realtime tokens.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createCipheriv, randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { eq } from "drizzle-orm";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "MODERATION_PUBLIC_KEY"])
  process.env[name] = "";
process.env.NODE_ENV = "test";
process.env.ILOV3U_ENV = "test";
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { raw } = await testDb();
const schema = await import("../server/db/schema.js");
const { env } = await import("../server/env.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { runAccountsDaily } = await import("../server/routes/jobs.js");
const { afterQuietHours, inQuietHours, releaseFor } = await import("../server/lib/quietHours.js");
const { apnsNotification } = await import("../server/push/apns.js");
const { buildPayload } = await import("../server/push/webpush.js");
const { setRealtimeClient, spaceChannel } = await import("../server/lib/realtime.js");
const { moderationKeyPair, openReport, sealReport } = await import("./moderation/report-seal.mjs");
const { checkItem, deriveItem, itemAdditionalData } = await import("./moderation/items.mjs");
const { signIn } = await import("./test-support/session.mjs");
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});

const IP = "203.0.113.20";
function request(route, { method = "GET", auth, body, headers = {}, ip = IP } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](
    new Request(rewritten, {
      method,
      headers: { "x-ilov3u": "1", "x-forwarded-for": ip, ...(auth ? { authorization: auth } : {}), ...headers, ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
const refused = async (response, status, error) => {
  const data = await json(response, status);
  if (error) assert.equal(data.error, error);
  return data;
};
/** Seals an item version as the core does (ENCRYPTION.md Appendix A): padded, AES-256-GCM, with its commitment. */
function sealItem({ key, plaintext, paddedLength = plaintext.length + 1, ...context }) {
  const { encKey, nonce, commitment } = deriveItem(key, context.itemId);
  const padded = Buffer.concat([plaintext, Buffer.from([0x80]), Buffer.alloc(paddedLength - plaintext.length - 1)]);
  const cipher = createCipheriv("aes-256-gcm", encKey, nonce);
  cipher.setAAD(itemAdditionalData(context));
  return { ciphertext: Buffer.concat([cipher.update(padded), cipher.final(), cipher.getAuthTag()]), commitment };
}
const userRow = async (id) => (await raw.select().from(schema.users).where(eq(schema.users.id, id)))[0] ?? null;
const spaceRow = async (id) => (await raw.select().from(schema.spaces).where(eq(schema.spaces.id, id)))[0] ?? null;

/** A brand-new grown-up on a phone, through the development sign-in. */
async function person(label = "iPhone") {
  resetLimits();
  const made = await json(await request("auth/dev/sign-in", { method: "POST", body: { device: { platform: "ios", label } } }), 201);
  return { ...made, auth: `Bearer ${made.accessToken}` };
}
const inviteId = () => randomBytes(16).toString("hex");
const CARD = Buffer.from("a sealed card").toString("base64");
const OFFER = Buffer.from("an offer: account key and MAC").toString("base64");
const REPLY = Buffer.from("a reply: account key and MAC").toString("base64");
const invite = (who, id = inviteId()) => request("invites", { method: "POST", auth: who.auth, body: { id, card: CARD, offer: OFFER } });
const accept = (who, id, ip) => request(`invites/${id}/accept`, { method: "POST", auth: who.auth, body: { reply: REPLY }, ip });
/** Two new people, paired through an invite. */
async function couple(names = ["A", "B"]) {
  const a = await person(`${names[0]}'s phone`);
  const b = await person(`${names[1]}'s phone`);
  const id = inviteId();
  await json(await invite(a, id), 201);
  const { spaceId } = await json(await accept(b, id));
  return { a, b, spaceId, inviteId: id };
}

await test("An invite: the joiner reads its sealed card and offer, accepts once, and the inviter gets the reply", async () => {
  const a = await person("Inviter");
  const b = await person("Joiner");
  const id = inviteId();
  const made = await json(await invite(a, id), 201);
  assert(Math.abs(new Date(made.expiresAt) - Date.now() - 24 * 3600_000) < 10_000, "24 hours");
  await refused(await invite(a, "NOT-HEX"), 400, "bad_request");
  await refused(await invite(a, id), 409, "invite_exists");
  assert.deepEqual((await json(await request("invites", { auth: a.auth }))).invites.map((i) => i.id), [id]);

  const seen = await json(await request(`invites/${id}`, { auth: b.auth }));
  assert.deepEqual([seen.mine, seen.card, seen.offer], [false, CARD, OFFER]);
  await refused(await accept(a, id), 409, "own_invite");
  const joined = await json(await accept(b, id));
  assert.equal(joined.partnerId, a.userId);
  // Single use: a second person (or the same one) finds it gone.
  const c = await person("Latecomer");
  await refused(await accept(c, id), 404, "invite_gone");
  await refused(await request(`invites/${id}`, { auth: c.auth }), 404, "invite_gone");

  // The inviter's device finishes pairing from GET /space (the reply), the joiner's from the Welcome.
  const mine = await json(await request(`invites/${id}`, { auth: a.auth }));
  assert.deepEqual([mine.accepted, mine.reply, mine.spaceId, mine.partnerId], [true, REPLY, joined.spaceId, b.userId]);
  const inviter = await json(await request("space", { auth: a.auth }));
  assert.equal(inviter.space.id, joined.spaceId);
  assert.deepEqual(inviter.pairing, { inviteId: id, reply: REPLY });
  assert.deepEqual([inviter.space.me.seat, inviter.space.partner.id], ["a", b.userId]);
  const joiner = await json(await request("space", { auth: b.auth }));
  assert.equal(joiner.pairing, null);
  assert.equal(joiner.space.me.seat, "b");
});

await test("Invites expire after 24 hours, can be cancelled, and any unusable one answers exactly like an unknown one", async () => {
  const a = await person("Inviter");
  const b = await person("Joiner");
  const unknown = await refused(await request(`invites/${inviteId()}`, { auth: b.auth }), 404, "invite_gone");
  const expired = inviteId();
  await json(await invite(a, expired), 201);
  await raw.update(schema.invites).set({ expiresAt: new Date(Date.now() - 1000) }).where(eq(schema.invites.id, expired));
  assert.deepEqual(await refused(await request(`invites/${expired}`, { auth: b.auth }), 404), unknown);
  assert.deepEqual(await refused(await accept(b, expired), 404), unknown);
  const canceled = inviteId();
  await json(await invite(a, canceled), 201);
  await json(await request(`invites/${canceled}`, { method: "DELETE", auth: a.auth }));
  assert.deepEqual(await refused(await request(`invites/${canceled}`, { auth: b.auth }), 404), unknown);
  await refused(await request(`invites/${canceled}`, { method: "DELETE", auth: a.auth }), 404, "invite_gone");
  assert.deepEqual(await refused(await request("invites/not-an-id", { auth: b.auth }), 404), unknown);
  // Someone else's invite can't be cancelled by the joiner.
  const live = inviteId();
  await json(await invite(a, live), 201);
  await refused(await request(`invites/${live}`, { method: "DELETE", auth: b.auth }), 404, "invite_gone");
  await json(await request(`invites/${live}`, { auth: b.auth }));
});

await test("Invite limits: three open, ten a day; accepting ten tries an hour per account and thirty per address", async () => {
  const a = await person("Busy inviter");
  const ids = [];
  for (let n = 0; n < 3; n += 1) {
    ids.push(inviteId());
    await json(await invite(a, ids[n]), 201);
  }
  await refused(await invite(a), 429, "too_many_open");
  for (let n = 0; n < 7; n += 1) {
    await json(await request(`invites/${ids.shift()}`, { method: "DELETE", auth: a.auth }));
    const id = inviteId();
    ids.push(id);
    await json(await invite(a, id), 201);
  }
  await json(await request(`invites/${ids.shift()}`, { method: "DELETE", auth: a.auth }));
  await refused(await invite(a), 429, "too_many_today");

  // Ten wrong guesses an hour for one account, then even a right one waits.
  const guesser = await person("Guesser");
  const real = inviteId();
  const other = await person("Real inviter");
  await json(await invite(other, real), 201);
  for (let n = 0; n < 10; n += 1) await refused(await accept(guesser, inviteId(), "198.51.100.1"), 404, "invite_gone");
  await refused(await accept(guesser, real, "198.51.100.2"), 429, "rate_limited");
  // Thirty an hour from one address, across accounts.
  const address = "198.51.100.3";
  for (let n = 0; n < 3; n += 1) {
    const someone = await person(`Guesser ${n}`);
    for (let k = 0; k < 10; k += 1) await refused(await accept(someone, inviteId(), address), 404, "invite_gone");
  }
  const fresh = await person("Same address");
  await refused(await accept(fresh, real, address), 429, "rate_limited");
  await json(await accept(fresh, real, "198.51.100.4"));
});

await test("One space per person: someone in a space can't invite or accept, and their open invites end on pairing", async () => {
  const a = await person("A");
  const b = await person("B");
  const spare = inviteId();
  await json(await invite(a, spare), 201);
  const theirs = inviteId();
  await json(await invite(b, theirs), 201);
  const id = inviteId();
  await json(await invite(a, id), 201);
  await json(await accept(b, id));
  await refused(await invite(a), 409, "in_space");
  await refused(await invite(b), 409, "in_space");
  const c = await person("C");
  assert.deepEqual((await refused(await request(`invites/${spare}`, { auth: c.auth }), 404)).error, "invite_gone", "the inviter's other invites end");
  await refused(await request(`invites/${theirs}`, { auth: c.auth }), 404, "invite_gone");
  const cs = inviteId();
  await json(await invite(c, cs), 201);
  await refused(await accept(a, cs), 409, "in_space");
  // The seeded couple are in a space too.
  const seeded = await signIn("partnerA", { db: raw });
  await refused(await accept(seeded, cs), 409, "in_space");
});

await test("Blocks: an invite between blocked people answers as gone, both ways; only someone shared or the inviter can be blocked", async () => {
  const a = await person("Sender");
  const b = await person("Receiver");
  const id = inviteId();
  await json(await invite(a, id), 201);
  await json(await request(`invites/${id}`, { auth: b.auth }));
  // The receiver blocks whoever sent the invite they were given.
  await json(await request("blocks", { method: "POST", auth: b.auth, body: { inviteId: id } }));
  await refused(await request(`invites/${id}`, { auth: b.auth }), 404, "invite_gone");
  await refused(await accept(b, id), 404, "invite_gone");
  const back = inviteId();
  await json(await invite(b, back), 201);
  await refused(await accept(a, back), 404, "invite_gone", "the blocked person can't reach them either");
  assert.deepEqual((await json(await request("blocks", { auth: b.auth }))).blocked.map((x) => x.userId), [a.userId]);
  // A stranger (no shared space) can't be blocked by id, and nobody blocks themselves.
  const stranger = await person("Stranger");
  await refused(await request("blocks", { method: "POST", auth: b.auth, body: { userId: stranger.userId } }), 404, "not_found");
  await refused(await request("blocks", { method: "POST", auth: b.auth, body: { userId: stranger.userId, inviteId: id } }), 400, "bad_request");
  // Lifting it lets the invite work again (while it's still open).
  await json(await request(`blocks/${a.userId}`, { method: "DELETE", auth: b.auth }));
  await json(await accept(b, id));
});

await test("Leaving closes the space for both: 7 read-only days, then the daily job deletes it", async () => {
  const { a, b, spaceId } = await couple();
  await refused(await request("space/reopen", { method: "POST", auth: a.auth }), 409, "not_closed");
  const left = await json(await request("space/leave", { method: "POST", auth: a.auth, body: {} }));
  assert.equal(left.status, "closing");
  assert(Math.abs(new Date(left.deleteAfter) - Date.now() - 7 * 86_400_000) < 10_000);
  for (const [who, leftByMe] of [[a, true], [b, false]]) {
    const view = await json(await request("space", { auth: who.auth }));
    assert.deepEqual([view.space.id, view.space.status, view.space.readOnly, view.space.leftByMe, view.space.canReopen], [spaceId, "closing", true, leftByMe, leftByMe]);
  }
  // Reading still works; changing anything is refused.
  await json(await request("me/glance", { auth: b.auth }));
  await refused(await request("me/drawer", { method: "POST", auth: b.auth }), 409, "space_closed");
  await refused(await request("space/leave", { method: "POST", auth: b.auth, body: {} }), 409, "not_in_space");
  // Either may pair with someone new in the meantime.
  await json(await invite(b), 201);

  assert.equal((await runAccountsDaily(raw, new Date(Date.now() + 6 * 86_400_000))).spacesDeleted, 0);
  assert.ok(await spaceRow(spaceId));
  assert.equal((await runAccountsDaily(raw, new Date(Date.now() + 7 * 86_400_000 + 60_000))).spacesDeleted, 1);
  assert.equal(await spaceRow(spaceId), null);
  assert.equal((await raw.select().from(schema.spaceMembers).where(eq(schema.spaceMembers.spaceId, spaceId))).length, 0);
  assert.deepEqual(await json(await request("space", { auth: a.auth })), { space: null });
  assert.ok(await userRow(a.userId), "the people stay");
});

await test("Reopening: only whoever left asks, only the partner answers, and accepting starts a new group", async () => {
  const { a, b, spaceId } = await couple();
  // The group was founded and had a commit before leaving.
  await raw.update(schema.spaces).set({ mlsGroupId: "old-group", epoch: 4 }).where(eq(schema.spaces.id, spaceId));
  await json(await request("space/leave", { method: "POST", auth: b.auth, body: {} }));
  await refused(await request("space/reopen", { method: "POST", auth: a.auth }), 403, "not_yours");
  await refused(await request("space/reopen/accept", { method: "POST", auth: a.auth }), 409, "no_request");
  await json(await request("space/reopen", { method: "POST", auth: b.auth }));
  await refused(await request("space/reopen/accept", { method: "POST", auth: b.auth }), 403, "not_yours");
  assert.equal((await json(await request("space", { auth: a.auth }))).space.reopenRequested, true);
  assert.deepEqual(await json(await request("space/reopen/decline", { method: "POST", auth: a.auth })), { reopenRequested: false });
  await refused(await request("space/reopen/accept", { method: "POST", auth: a.auth }), 409, "no_request");

  await json(await request("space/reopen", { method: "POST", auth: b.auth }));
  assert.deepEqual(await json(await request("space/reopen/accept", { method: "POST", auth: a.auth })), { status: "active" });
  const view = await json(await request("space", { auth: a.auth }));
  assert.deepEqual([view.space.status, view.space.readOnly, view.space.group.founded, view.space.group.epoch], ["active", false, false, 0]);
  const row = await spaceRow(spaceId);
  assert.deepEqual([row.deleteAfter, row.closedBy, row.mlsGroupId], [null, null, null]);
  await json(await request("me/drawer", { method: "POST", auth: b.auth }));

  // Not once someone is in another space, not after a block, and not after the 7 days.
  await json(await request("space/leave", { method: "POST", auth: a.auth, body: {} }));
  const c = await person("C");
  const id = inviteId();
  await json(await invite(c, id), 201);
  await json(await accept(b, id));
  await json(await request("space/reopen", { method: "POST", auth: a.auth }));
  assert.equal((await json(await request("space", { auth: b.auth }))).space.partner.id, c.userId, "b's current space is the new one");

  const blocked = await couple(["D", "E"]);
  await json(await request("space/leave", { method: "POST", auth: blocked.a.auth, body: { block: true } }));
  await refused(await request("space/reopen", { method: "POST", auth: blocked.a.auth }), 409, "blocked");
  await refused(await invite(blocked.b, blocked.inviteId), 409, "invite_exists");
  const again = inviteId();
  await json(await invite(blocked.a, again), 201);
  await refused(await accept(blocked.b, again), 404, "invite_gone");

  const late = await couple(["F", "G"]);
  await json(await request("space/leave", { method: "POST", auth: late.a.auth, body: {} }));
  await raw.update(schema.spaces).set({ deleteAfter: new Date(Date.now() - 1000) }).where(eq(schema.spaces.id, late.spaceId));
  // Past its 7 days the space is nobody's any more, even before the job deletes it.
  await refused(await request("space/reopen", { method: "POST", auth: late.a.auth }), 409, "not_in_space");
  assert.deepEqual(await json(await request("space", { auth: late.b.auth })), { space: null });
});

await test("Reports: 'not available yet' without the moderation key; with it, stored sealed and checked against the item's commitment", async () => {
  const { a, b, spaceId } = await couple();
  const stranger = await person("Stranger");
  const unavailable = await json(await request("reports/key", { auth: a.auth }));
  assert.deepEqual(unavailable, { available: false, publicKey: null });
  const said = await refused(await request("reports", { method: "POST", auth: a.auth, body: { reportedId: b.userId, reason: "harassment", sealed: "AQ==" } }), 503, "reports_unavailable");
  assert.equal(said.message, "Reporting isn’t available yet.");

  const keys = moderationKeyPair();
  env.moderationPublicKey = keys.publicKey;
  try {
    assert.deepEqual(await json(await request("reports/key", { auth: a.auth })), { available: true, publicKey: keys.publicKey });
    // The moderation tools open what the core seals: every vector in core/vectors/item.json.
    const vectors = JSON.parse(await readFile(new URL("../core/vectors/item.json", import.meta.url), "utf8"));
    for (const v of vectors.cases.filter((c) => c.ciphertext)) {
      const item = { id: v.item_id, version: v.version, key: Buffer.from(v.item_key, "hex").toString("base64"), authorAccount: v.author_account, authorDevice: v.author_device, plaintext: Buffer.from(v.plaintext, "hex").toString("base64") };
      const copy = { version: v.version, ciphertext: Buffer.from(v.ciphertext, "hex").toString("base64"), commitment: Buffer.from(v.commitment, "hex").toString("base64"), author_user_id: v.author_account, author_device_id: v.author_device };
      assert.equal(checkItem({ spaceId: v.space_id, item, sealed: copy }).ok, true, v.name);
      assert.deepEqual(sealItem({ key: Buffer.from(v.item_key, "hex"), plaintext: Buffer.from(v.plaintext, "hex"), paddedLength: v.padded_len, spaceId: v.space_id, itemId: v.item_id, version: v.version, authorAccount: v.author_account, authorDevice: v.author_device }).ciphertext.toString("hex"), v.ciphertext, v.name);
    }
    // An item b sent in this space.
    const itemId = randomUUID();
    const plaintext = Buffer.from("something b sent");
    const itemKey = randomBytes(32);
    const sealed = sealItem({ key: itemKey, plaintext, spaceId, itemId, version: 1, authorAccount: b.userId, authorDevice: b.deviceId });
    const report = {
      v: 1,
      reason: "harassment",
      note: "what they sent",
      reporterId: a.userId,
      reportedId: b.userId,
      spaceId,
      items: [{ id: itemId, version: 1, key: itemKey.toString("base64"), authorAccount: b.userId, authorDevice: b.deviceId, plaintext: plaintext.toString("base64") }],
    };
    const bytes = sealReport(keys.publicKey, report);
    const filed = await json(await request("reports", { method: "POST", auth: a.auth, body: { reportedId: b.userId, reason: "harassment", itemIds: [itemId], sealed: bytes.toString("base64") } }), 201);
    const [row] = await raw.select().from(schema.reports).where(eq(schema.reports.id, filed.id));
    assert.deepEqual([row.reporterId, row.reportedId, row.spaceId, row.reason, row.itemIds], [a.userId, b.userId, spaceId, "harassment", [itemId]]);
    assert(!row.sealed.includes(Buffer.from("what they sent").toString("base64")), "the server holds only the sealed bytes");

    // The owner's tools: open it with the private key, and check each item against its sealed copy.
    const opened = openReport(keys.privateKey, Buffer.from(row.sealed, "base64"));
    assert.deepEqual(opened, report);
    const copy = { version: 1, ciphertext: sealed.ciphertext.toString("base64"), commitment: sealed.commitment.toString("base64"), author_user_id: b.userId, author_device_id: b.deviceId };
    assert.deepEqual(checkItem({ spaceId, item: opened.items[0], sealed: copy }), { ok: true, text: plaintext.toString("utf8") });
    assert.equal(checkItem({ spaceId, item: { ...opened.items[0], plaintext: Buffer.from("made up").toString("base64") }, sealed: copy }).code, "content_differs");
    assert.equal(checkItem({ spaceId, item: { ...opened.items[0], key: randomBytes(32).toString("base64") }, sealed: copy }).code, "commitment");
    assert.equal(checkItem({ spaceId, item: opened.items[0], sealed: { ...copy, author_device_id: a.deviceId } }).code, "wrong_author");
    assert.equal(checkItem({ spaceId, item: opened.items[0], sealed: null }).code, "gone");
    assert.throws(() => openReport(moderationKeyPair().privateKey, Buffer.from(row.sealed, "base64")));

    // Only about someone one shares (or shared) a space with; only sealed bytes; and in the 7 days too.
    await refused(await request("reports", { method: "POST", auth: a.auth, body: { reportedId: stranger.userId, reason: "spam", sealed: bytes.toString("base64") } }), 404, "not_found");
    await refused(await request("reports", { method: "POST", auth: a.auth, body: { reportedId: b.userId, reason: "spam", sealed: Buffer.from("plain words, not sealed at all, long enough to pass a length check").toString("base64") } }), 400, "bad_report");
    await refused(await request("reports", { method: "POST", auth: a.auth, body: { reportedId: b.userId, reason: "boredom", sealed: bytes.toString("base64") } }), 400, "bad_request");
    await json(await request("space/leave", { method: "POST", auth: a.auth, body: { block: true } }));
    await json(await request("reports", { method: "POST", auth: a.auth, body: { reportedId: b.userId, reason: "threats", sealed: bytes.toString("base64") } }), 201);
    // Reports outlive the space.
    await runAccountsDaily(raw, new Date(Date.now() + 8 * 86_400_000));
    assert.equal((await raw.select().from(schema.reports).where(eq(schema.reports.reporterId, a.userId))).length, 2);
  } finally {
    env.moderationPublicKey = undefined;
  }
});

await test("Quiet hours: pushes still arrive, passive and silent; scheduled releases move to their end", async () => {
  const london = { tz: "Europe/London", quietStart: "22:00", quietEnd: "08:00" };
  assert.equal(inQuietHours(london, new Date("2026-06-10T21:30:00Z")), true, "22:30 summer time");
  assert.equal(inQuietHours(london, new Date("2026-06-10T20:30:00Z")), false);
  assert.equal(inQuietHours(london, new Date("2026-06-11T06:59:00Z")), true, "07:59");
  assert.equal(inQuietHours(london, new Date("2026-06-11T07:00:00Z")), false, "08:00 is the end");
  assert.equal(inQuietHours({ ...london, quietStart: null, quietEnd: null }, new Date("2026-06-10T23:00:00Z")), false, "off");
  const afternoon = { tz: "UTC", quietStart: "13:00", quietEnd: "15:00" };
  assert.equal(inQuietHours(afternoon, new Date("2026-06-10T14:00:00Z")), true);
  assert.equal(inQuietHours(afternoon, new Date("2026-06-10T16:00:00Z")), false);

  assert.equal(afterQuietHours(london, new Date("2026-06-10T22:15:30Z")).toISOString(), "2026-06-11T07:00:00.000Z");
  assert.equal(afterQuietHours(london, new Date("2026-06-10T12:00:00Z")).toISOString(), "2026-06-10T12:00:00.000Z", "outside: unchanged");
  // The night the clocks go forward (01:00 GMT becomes 02:00 BST): 08:00 BST is 07:00 UTC.
  assert.equal(afterQuietHours(london, new Date("2026-03-29T00:30:00Z")).toISOString(), "2026-03-29T07:00:00.000Z");
  // And back (02:00 BST becomes 01:00 GMT): 08:00 GMT is 08:00 UTC.
  assert.equal(afterQuietHours(london, new Date("2026-10-25T00:30:00Z")).toISOString(), "2026-10-25T08:00:00.000Z");

  // The stored settings, by person.
  const someone = await person("Quiet phone");
  await json(await request("account", { method: "PATCH", auth: someone.auth, body: { tz: "Asia/Tokyo", quietHours: { start: "23:00", end: "07:30" } } }));
  assert.equal((await releaseFor(raw, someone.userId, new Date("2026-06-10T15:00:00Z"))).toISOString(), "2026-06-10T22:30:00.000Z", "00:00 Tokyo moves to 07:30");
  assert.equal((await releaseFor(raw, someone.userId, new Date("2026-06-10T05:00:00Z"))).toISOString(), "2026-06-10T05:00:00.000Z");

  const loud = apnsNotification({ title: "A little note", body: "♡", kind: "note" }, { quiet: false });
  const hushed = apnsNotification({ title: "A little note", body: "♡", kind: "note" }, { quiet: true });
  assert.ok(loud.aps.sound);
  assert.equal(loud.aps["interruption-level"], undefined);
  assert.equal(hushed.aps.sound, undefined);
  assert.equal(hushed.aps["interruption-level"], "passive");
  assert.deepEqual(hushed.aps.alert, loud.aps.alert, "it still arrives");
  assert.equal(JSON.parse(buildPayload({ title: "Hi", body: "♡" }, { quiet: true })).notification.silent, true);
  assert.equal(JSON.parse(buildPayload({ title: "Hi", body: "♡" })).notification.silent, undefined);
});

await test("Realtime: one token per device, listening on its own space's channel only", async () => {
  const requests = [];
  setRealtimeClient({
    auth: { createTokenRequest: async (params) => (requests.push(params), { ...params, keyName: "test.key", mac: "test" }) },
    channels: { get: () => ({ publish: async () => {} }) },
  });
  try {
    const { a, b, spaceId } = await couple();
    const laptop = await signIn(a.userId, { db: raw, platform: "web", label: "Laptop" });
    const phone = await json(await request("realtime/token", { auth: a.auth }));
    const other = await json(await request("realtime/token", { auth: laptop.auth }));
    assert.equal(phone.channel, spaceChannel(spaceId));
    assert.deepEqual(requests.map((r) => r.clientId), [a.deviceId, laptop.deviceId], "one client id per device");
    for (const params of requests) {
      assert.deepEqual(params.capability, { [spaceChannel(spaceId)]: ["subscribe", "presence"] });
      assert.equal(params.ttl, 15 * 60_000, "15 minutes (QC F7)");
    }
    assert.deepEqual(phone.people, { [a.deviceId]: a.userId, [b.deviceId]: b.userId, [laptop.deviceId]: a.userId });
    assert.deepEqual(other.people, phone.people);
    // Nobody outside the space, and nobody between spaces, gets one.
    assert(!Object.values(phone.people).some((id) => Object.values(SEEDED_USERS).includes(id)));
    const loner = await person("Loner");
    assert.equal((await request("realtime/token", { auth: loner.auth })).status, 403);
    const seeded = await json(await request("realtime/token", { auth: (await signIn("partnerB", { db: raw })).auth }));
    assert.equal(seeded.channel, spaceChannel(SEEDED_SPACE_ID));
    // A signed-out device's token request is refused.
    await json(await request("auth/signout", { method: "POST", auth: laptop.auth, body: {} }));
    assert.equal((await request("realtime/token", { auth: laptop.auth })).status, 401);
  } finally {
    setRealtimeClient(null);
  }
});

await test("Two spaces made by invites stay apart: each person's session, space and settings are their own", async () => {
  const one = await couple(["One A", "One B"]);
  const two = await couple(["Two A", "Two B"]);
  // The drawer's sticker joins the space's own collection (a plain row of that space).
  await json(await request("me/drawer", { method: "POST", auth: one.a.auth }));
  const session = await json(await request("session", { auth: two.b.auth }));
  assert.equal(session.space.id, two.spaceId);
  assert.deepEqual([session.me.id, session.partner.id], [two.b.userId, two.a.userId]);
  assert.equal((await json(await request("me/glance", { auth: two.a.auth }))).counts.stickers, 0);
  assert.equal((await json(await request("me/glance", { auth: one.b.auth }))).counts.stickers, 1);
  await refused(await request(`invites/${one.inviteId}`, { auth: two.a.auth }), 404, "invite_gone");
  // Blocking needs a shared space: the other couple's people can't be blocked or reported by id.
  await refused(await request("blocks", { method: "POST", auth: two.a.auth, body: { userId: one.a.userId } }), 404, "not_found");
});
