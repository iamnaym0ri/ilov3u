// The delivery service (server/lib/delivery.js, routes/delivery.js), through the real API: devices
// (each a signed-in session, registered with a certificate the server verifies), key packages, one
// commit per epoch, inbox order and acks, items (edits, deletes, view-once, the visible_at hold),
// key backups, vaults, locations, and two spaces kept apart.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";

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
globalThis.fetch = () => { throw new Error("External network is disabled in these tests"); };

const { client, raw, seedSpace } = await testDb();
const OTHER = randomUUID();
const OTHER_USERS = { a: randomUUID(), b: randomUUID() };
await seedSpace({ spaceId: OTHER, users: OTHER_USERS });
const { default: app } = await import("../server/app.js");
const { signIn } = await import("./test-support/session.mjs");
const { account } = await import("./test-support/certificates.mjs");
const { grantStartOver } = await import("../server/auth/reauth.js");
const schema = await import("../server/db/schema.js");
app.onError((error) => { throw error; });

const USERS = { a: SEEDED_USERS.a, b: SEEDED_USERS.b, x: OTHER_USERS.a };
// Each person's account key, which signs their devices' certificates.
const ACCOUNTS = { a: account(USERS.a), b: account(USERS.b), x: account(USERS.x) };

/** One device: signed in as its person, with its id, and requests as it (its session names it). */
async function device(person) {
  const { deviceId: id, auth } = await signIn(USERS[person], { db: raw, platform: "ios" });
  const call = (route, { method = "GET", body, headers = {} } = {}) =>
    app.request(`/api/${route}`, {
      method,
      headers: { "x-ilov3u": "1", authorization: auth, ...headers, ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return { id, person, auth, call };
}
const answer = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
const bytes = (n = 48) => randomBytes(n).toString("base64");
const register = async (d) => answer(await d.call("mls/devices", { method: "POST", body: { deviceId: d.id, ...ACCOUNTS[d.person].certify(d.id) } }));

const a1 = await device("a");
const a2 = await device("a");
const b1 = await device("b");
const x1 = await device("x");

try {
  await test("A device registers only with a certificate its account key signed, for itself", async () => {
    // Before the account key is set, nothing can be checked.
    assert.equal((await answer(await a1.call("mls/devices", { method: "POST", body: { deviceId: a1.id, ...ACCOUNTS.a.certify(a1.id) } }), 400)).reason, "no_account_key");
    for (const person of ["a", "b", "x"]) {
      const d = { a: a1, b: b1, x: x1 }[person];
      await answer(await d.call("mls/account-key", { method: "PUT", body: { accountKey: ACCOUNTS[person].accountKey } }));
    }
    const refused = async (d, body, reason, status = 400) => assert.equal((await answer(await d.call("mls/devices", { method: "POST", body }), status))[status === 400 ? "reason" : "error"], reason);
    const other = account(USERS.a);
    // Signed by some other key, though it names a's key: the signature doesn't verify.
    await refused(a1, { deviceId: a1.id, ...other.certify(a1.id, { accountKey: Buffer.from(ACCOUNTS.a.accountKey, "base64") }) }, "signature");
    // A good certificate under a key that isn't a's registered one.
    await refused(a1, { deviceId: a1.id, ...other.certify(a1.id) }, "wrong_account_key");
    // For a's other device, or for b.
    await refused(a1, { deviceId: a1.id, ...ACCOUNTS.a.certify(a2.id) }, "wrong_device");
    await refused(a1, { deviceId: a1.id, ...ACCOUNTS.a.certify(a1.id, { forAccount: USERS.b }) }, "wrong_device");
    // A signature key other than the one it registers with.
    await refused(a1, { deviceId: a1.id, ...ACCOUNTS.a.certify(a1.id), signatureKey: bytes(32) }, "wrong_signature_key");
    await refused(a1, { deviceId: a1.id, certificate: bytes(120), signatureKey: bytes(32) }, "format");
    // Another device's id: a session registers only its own device.
    await refused(a1, { deviceId: a2.id, ...ACCOUNTS.a.certify(a2.id) }, "wrong_device", 403);
    for (const d of [a1, a2, b1, x1]) await register(d);
    // A device names itself by its session; a header naming another is refused.
    const spoof = await b1.call("mls/inbox", { headers: { "x-ilov3u-device": a1.id } });
    assert.equal(spoof.status, 403);
  });

  await test("A device signed out elsewhere is refused at once", async () => {
    const extra = await device("a");
    await register(extra);
    await answer(await a1.call(`mls/devices/${extra.id}`, { method: "DELETE" }));
    assert.equal((await extra.call("mls/inbox")).status, 401, "its session ended with it");
  });

  await test("The account key is set once per login; the space lists both people's keys and live devices", async () => {
    const key = ACCOUNTS.a.accountKey;
    await answer(await a2.call("mls/account-key", { method: "PUT", body: { accountKey: key } }));
    assert.equal((await answer(await a1.call("mls/account-key", { method: "PUT", body: { accountKey: bytes(32) } }), 409)).error, "account_key_set");
    const state = await answer(await b1.call("mls/space"));
    assert.equal(state.spaceId, SEEDED_SPACE_ID);
    assert.equal(state.accountKeys[SEEDED_USERS.a], key);
    assert.deepEqual(state.devices.map((d) => d.id).sort(), [a1.id, a2.id, b1.id].sort());
    assert.equal(state.epoch, 0);
  });

  await test("Key packages: one-time ones go as they're claimed; then the last-resort one, which stays", async () => {
    const oneTime = Array.from({ length: 10 }, () => bytes(200));
    const lastResort = bytes(200);
    assert.equal((await answer(await b1.call("mls/key-packages", { method: "POST", body: { keyPackages: oneTime, lastResort } }))).count, 10);
    const first = await answer(await a1.call("mls/key-packages/claim", { method: "POST", body: { deviceId: b1.id } }));
    assert.deepEqual([first.keyPackage, first.lastResort], [oneTime[0], false]);
    assert.equal((await answer(await b1.call("mls/key-packages/count"))).count, 9);
    for (let i = 1; i < 10; i++) await answer(await a1.call("mls/key-packages/claim", { method: "POST", body: { deviceId: b1.id } }));
    for (let i = 0; i < 2; i++) {
      const last = await answer(await a1.call("mls/key-packages/claim", { method: "POST", body: { deviceId: b1.id } }));
      assert.deepEqual([last.keyPackage, last.lastResort], [lastResort, true]);
    }
    // Topping up: only up to 10 are kept.
    assert.equal((await answer(await b1.call("mls/key-packages", { method: "POST", body: { keyPackages: Array.from({ length: 10 }, () => bytes(50)) } }))).count, 10);
    assert.equal((await answer(await b1.call("mls/key-packages", { method: "POST", body: { keyPackages: [bytes(50)] } }))).count, 10);
  });

  const groupId = bytes(32);
  await test("One commit per epoch: the first wins, the rest get a 409 with the current epoch", async () => {
    // The founding commit (epoch 0) names the group and welcomes the others.
    const founding = { epoch: 0, commit: bytes(), groupInfo: bytes(), groupId, welcome: bytes(), welcomeFor: [a2.id, b1.id] };
    assert.equal((await answer(await a1.call("mls/commits", { method: "POST", body: founding }))).epoch, 1);
    assert.equal((await answer(await b1.call("mls/commits", { method: "POST", body: { ...founding, groupId: bytes(32), welcomeFor: [a1.id] } }), 409)).epoch, 1);
    // Two commits made in epoch 1, at once: exactly one wins.
    const race = await Promise.all([a2, b1].map((d) => d.call("mls/commits", { method: "POST", body: { epoch: 1, commit: bytes(), groupInfo: bytes() } })));
    assert.deepEqual(race.map((r) => r.status).sort(), [200, 409]);
    const loser = race.findIndex((r) => r.status === 409);
    assert.equal((await race[loser].json()).epoch, 2);
    // The loser retries in epoch 2.
    assert.equal((await answer(await [a2, b1][loser].call("mls/commits", { method: "POST", body: { epoch: 2, commit: bytes(), groupInfo: bytes() } }))).epoch, 3);
    // A commit from an older epoch is refused.
    assert.equal((await answer(await a1.call("mls/commits", { method: "POST", body: { epoch: 1, commit: bytes(), groupInfo: bytes() } }), 409)).error, "stale_epoch");
    const info = await answer(await a1.call("mls/group-info"));
    assert.deepEqual([info.groupId, info.epoch], [groupId, 3]);
  });

  await test("Inboxes: in order, the Welcome only to the added devices, deleted on ack, dropped after 30 days", async () => {
    const inbox = async (d) => (await answer(await d.call("mls/inbox"))).messages;
    const forB = await inbox(b1);
    // b1 was welcomed (no founding commit), then got the winner of the race (if it wasn't b1) and the retry.
    assert.equal(forB[0].kind, "welcome");
    assert(forB.slice(1).every((m) => m.kind === "commit"));
    assert(forB.every((m, i) => i === 0 || m.seq > forB[i - 1].seq));
    assert(!(await inbox(a1)).some((m) => m.kind === "welcome"));
    // Messages come after the commits, in the order sent.
    const sent = [bytes(), bytes(), bytes()];
    for (const message of sent) await answer(await a1.call("mls/messages", { method: "POST", body: { message } }));
    const after = await inbox(b1);
    assert.deepEqual(after.slice(-3).map((m) => m.body), sent);
    assert(!(await inbox(a1)).some((m) => sent.includes(m.body)), "a sender doesn't get its own message");
    // The ack names the exact entries read (phase 5d, QC F1): all but the last here, so only the
    // last stays. "Everything up to" is refused: it would delete an entry committed late, unseen.
    assert.equal((await answer(await b1.call("mls/inbox/ack", { method: "POST", body: { through: after.at(-2).seq } }), 400)).error, "bad_request");
    const skipped = after.at(-2);
    const acked = after.filter((m) => m.seq !== skipped.seq && m !== after.at(-1)).map((m) => m.seq);
    assert.equal((await answer(await b1.call("mls/inbox/ack", { method: "POST", body: { seqs: acked } }))).deleted, after.length - 2);
    // An entry between the acked ones that wasn't named (as if it committed after the read) stays.
    assert.deepEqual((await inbox(b1)).map((m) => m.body), [sent[1], sent[2]]);
    assert.equal((await answer(await b1.call("mls/inbox/ack", { method: "POST", body: { seqs: [skipped.seq] } }))).deleted, 1);
    assert.deepEqual((await inbox(b1)).map((m) => m.body), [sent[2]]);
    // Another device's seqs are never this one's to ack.
    assert.equal((await answer(await a1.call("mls/inbox/ack", { method: "POST", body: { seqs: [after.at(-1).seq] } }))).deleted, 0);
    assert.deepEqual((await inbox(b1)).map((m) => m.body), [sent[2]]);
    // 30 days unacked: gone.
    await raw.execute(sql`UPDATE mls_inbox SET created_at = now() - interval '31 days' WHERE space_id = ${SEEDED_SPACE_ID}`);
    assert.deepEqual(await inbox(b1), []);
  });

  await test("A commit can revoke only its own account's devices, at the moment it's accepted", async () => {
    const info = await answer(await a1.call("mls/group-info"));
    assert.equal((await answer(await a1.call("mls/commits", { method: "POST", body: { epoch: info.epoch, commit: bytes(), groupInfo: bytes(), removed: [b1.id] } }), 400)).error, "bad_removal");
    const a3 = await device("a");
    await register(a3);
    await answer(await a1.call("mls/commits", { method: "POST", body: { epoch: info.epoch, commit: bytes(), groupInfo: bytes(), removed: [a3.id] } }));
    assert.equal((await a3.call("mls/inbox")).status, 401, "a removed device is signed out");
    assert.equal((await a3.call("items/changes")).status, 401);
  });

  const itemId = randomUUID();
  const item = (version, extra = {}) => ({ version, ciphertext: bytes(64), commitment: bytes(32), paddedSize: 64, ...extra });
  await test("Items: the latest version only, edits by the author's devices only, in change order", async () => {
    const v1 = item(1);
    await answer(await a1.call(`items/${itemId}`, { method: "PUT", body: v1 }));
    const seen = await answer(await b1.call(`items/${itemId}`));
    assert.deepEqual([seen.version, seen.ciphertext, seen.commitment, seen.author.userId, seen.author.deviceId], [1, v1.ciphertext, v1.commitment, SEEDED_USERS.a, a1.id]);
    const v2 = item(2);
    await answer(await a2.call(`items/${itemId}`, { method: "PUT", body: v2 }));
    assert.equal((await answer(await b1.call(`items/${itemId}`))).ciphertext, v2.ciphertext);
    assert.equal((await answer(await a1.call(`items/${itemId}`, { method: "PUT", body: item(2) }), 409)).version, 2);
    assert.equal((await answer(await b1.call(`items/${itemId}`, { method: "PUT", body: item(3) }), 403)).error, "not_author");
    const changes = await answer(await b1.call("items/changes?since=0"));
    assert.deepEqual(changes.items.map((i) => [i.id, i.version]), [[itemId, 2]]);
    assert.deepEqual((await answer(await b1.call(`items/changes?since=${changes.cursor}`))).items, []);
  });

  await test("Key backups are each person's own; a vault per person", async () => {
    const record = bytes(81);
    await answer(await a1.call(`items/backups/${itemId}`, { method: "PUT", body: { version: 2, record } }));
    assert.equal((await answer(await a1.call(`items/backups/${itemId}`, { method: "PUT", body: { version: 1, record } }), 409)).error, "stale_version");
    await answer(await b1.call(`items/backups/${itemId}`, { method: "PUT", body: { version: 2, record: bytes(81) } }));
    assert.deepEqual((await answer(await a2.call("items/backups"))).backups, [{ itemId, version: 2, record }]);
    assert.equal((await answer(await b1.call("items/backups"))).backups.length, 1);
    const sealed = bytes(147);
    await answer(await a1.call("mls/vault", { method: "PUT", body: { sealed } }));
    assert.equal((await answer(await a2.call("mls/vault"))).sealed, sealed);
    assert.equal((await answer(await b1.call("mls/vault"), 404)).error, "no_vault");
  });

  await test("Deletes: the author only; the ciphertext and every backup record go, a tombstone stays", async () => {
    assert.equal((await answer(await b1.call(`items/${itemId}`, { method: "DELETE" }), 403)).error, "not_author");
    const before = (await answer(await b1.call("items/changes?since=0"))).cursor;
    await answer(await a2.call(`items/${itemId}`, { method: "DELETE" }));
    assert.equal((await answer(await b1.call(`items/${itemId}`), 410)).error, "deleted");
    const changes = await answer(await b1.call(`items/changes?since=${before}`));
    assert.equal(changes.items.length, 1);
    assert.equal(changes.items[0].deleted, true);
    assert.equal(changes.items[0].ciphertext, undefined);
    assert.deepEqual((await answer(await a1.call("items/backups"))).backups, []);
    assert.deepEqual((await answer(await b1.call("items/backups"))).backups, []);
    assert.equal((await answer(await a1.call(`items/${itemId}`, { method: "PUT", body: item(3) }), 410)).error, "deleted");
  });

  await test("View-once: never backed up; the recipient's 'viewed' deletes the ciphertext", async () => {
    const id = randomUUID();
    await answer(await a1.call(`items/${id}`, { method: "PUT", body: item(1, { viewOnce: true }) }));
    assert.equal((await answer(await a1.call(`items/backups/${id}`, { method: "PUT", body: { version: 1, record: bytes(81) } }), 400)).error, "view_once");
    assert.equal((await answer(await a1.call(`items/${id}/viewed`, { method: "POST" }), 403)).error, "own_item");
    assert((await answer(await b1.call(`items/${id}`))).ciphertext);
    await answer(await b1.call(`items/${id}/viewed`, { method: "POST" }));
    assert.equal((await answer(await b1.call(`items/${id}`), 410)).error, "viewed");
    const [row] = (await raw.execute(sql`SELECT ciphertext FROM sealed_items WHERE space_id = ${SEEDED_SPACE_ID} AND id = ${id}`)).rows;
    assert.equal(row.ciphertext, null);
  });

  await test("visible_at holds an item back from the partner's devices until then; the author's devices see it", async () => {
    // The partner's quiet hours would move the time to their end (lib/quietHours.js, tested in
    // test-pairing.mjs); off here, so the test doesn't depend on the time of day.
    await raw.execute(sql`UPDATE users SET quiet_start = NULL, quiet_end = NULL WHERE id = ${SEEDED_USERS.b}`);
    const id = randomUUID();
    const visibleAt = new Date(Date.now() + 60_000).toISOString();
    await answer(await a1.call(`items/${id}`, { method: "PUT", body: item(1, { visibleAt }) }));
    assert((await answer(await a2.call(`items/${id}`))).ciphertext);
    const held = await answer(await b1.call(`items/${id}`), 403);
    assert.equal(held.error, "held");
    assert.equal(new Date(held.visibleAt).toISOString(), visibleAt);
    const stub = (await answer(await b1.call("items/changes?since=0"))).items.find((i) => i.id === id);
    assert.equal(stub.held, true);
    assert.equal(stub.ciphertext, undefined);
    assert.equal(stub.commitment, undefined);
    assert.equal((await answer(await b1.call(`items/${id}/viewed`, { method: "POST" }), 400)).error, "not_view_once");
    // The time comes.
    await raw.execute(sql`UPDATE sealed_items SET visible_at = now() - interval '1 second' WHERE space_id = ${SEEDED_SPACE_ID} AND id = ${id}`);
    assert((await answer(await b1.call(`items/${id}`))).ciphertext);
  });

  await test("Batches (phase 5b): up to 100 items per fetch, each answered or refused; up to 100 backups per request", async () => {
    const ids = Array.from({ length: 3 }, () => randomUUID());
    for (const id of ids) await answer(await a1.call(`items/${id}`, { method: "PUT", body: item(1) }));
    const later = randomUUID();
    await answer(await a1.call(`items/${later}`, { method: "PUT", body: item(1, { visibleAt: new Date(Date.now() + 3_600_000).toISOString() }) }));
    const gone = randomUUID();
    await answer(await a1.call(`items/${gone}`, { method: "PUT", body: item(1) }));
    await answer(await a1.call(`items/${gone}`, { method: "DELETE" }));
    const missing = randomUUID();
    const got = await answer(await b1.call("items/fetch", { method: "POST", body: { ids: [...ids, later, gone, missing] } }));
    assert.deepEqual(got.items.map((i) => i.id).sort(), [...ids].sort());
    assert(got.items.every((i) => i.ciphertext && i.commitment && i.author.userId === SEEDED_USERS.a));
    const refused = Object.fromEntries(got.refused.map((r) => [r.id, r.error]));
    assert.deepEqual(refused, { [later]: "held", [gone]: "deleted", [missing]: "not_found" });
    assert(got.refused.find((r) => r.id === later).visibleAt, "a held one says when");
    // The author's own devices see their held item.
    assert.equal((await answer(await a2.call("items/fetch", { method: "POST", body: { ids: [later] } }))).items.length, 1);
    // At most 100, all ids.
    await answer(await b1.call("items/fetch", { method: "POST", body: { ids: Array.from({ length: 101 }, () => randomUUID()) } }), 400);
    await answer(await b1.call("items/fetch", { method: "POST", body: { ids: ["not-an-id"] } }), 400);
    // Another space's items are never found from this one.
    assert.equal((await answer(await x1.call("items/fetch", { method: "POST", body: { ids } }))).items.length, 0);
    // Backups: each answered on its own.
    const records = [...ids.map((id) => ({ id, version: 1, record: bytes(81) })), { id: gone, version: 1, record: bytes(81) }, { id: ids[0], version: 9, record: bytes(81) }];
    const put = await answer(await b1.call("items/backups", { method: "PUT", body: { records } }));
    assert.deepEqual(put.results.map((r) => r.status), [200, 200, 200, 404, 409]);
    const mine = (await answer(await b1.call("items/backups"))).backups.filter((b) => ids.includes(b.itemId));
    assert.equal(mine.length, 3);
    await answer(await b1.call("items/backups", { method: "PUT", body: { records: Array.from({ length: 101 }, () => ({ id: randomUUID(), version: 1, record: bytes(81) })) } }), 400);
  });

  await test("Locations: the latest per device, for the others, gone after 24 hours", async () => {
    await answer(await a1.call("items/locations", { method: "PUT", body: { ciphertext: bytes(40), commitment: bytes(32), paddedSize: 40 } }));
    const latest = { ciphertext: bytes(40), commitment: bytes(32), paddedSize: 40 };
    await answer(await a1.call("items/locations", { method: "PUT", body: latest }));
    const seen = (await answer(await b1.call("items/locations"))).locations;
    assert.deepEqual(seen.map((l) => [l.deviceId, l.ciphertext]), [[a1.id, latest.ciphertext]]);
    assert.deepEqual((await answer(await a1.call("items/locations"))).locations, []);
    await raw.execute(sql`UPDATE locations SET updated_at = now() - interval '25 hours' WHERE space_id = ${SEEDED_SPACE_ID}`);
    assert.deepEqual((await answer(await b1.call("items/locations"))).locations, []);
  });

  await test("Two spaces stay apart: devices, key packages, items, commits and inboxes", async () => {
    await answer(await x1.call("mls/key-packages", { method: "POST", body: { keyPackages: [bytes()], lastResort: bytes() } }));
    // Space two can't claim space one's key packages, nor space one space two's.
    assert.equal((await answer(await x1.call("mls/key-packages/claim", { method: "POST", body: { deviceId: b1.id } }), 404)).error, "not_found");
    assert.equal((await answer(await a1.call("mls/key-packages/claim", { method: "POST", body: { deviceId: x1.id } }), 404)).error, "not_found");
    // Its own space state shows only its own device and no group.
    const state = await answer(await x1.call("mls/space"));
    assert.deepEqual([state.spaceId, state.devices.map((d) => d.id), state.epoch, state.groupId], [OTHER, [x1.id], 0, null]);
    // Items in space one don't open from space two; the same id is a separate item there.
    const id = randomUUID();
    await answer(await a1.call(`items/${id}`, { method: "PUT", body: item(1) }));
    assert.equal((await answer(await x1.call(`items/${id}`), 404)).error, "not_found");
    assert.deepEqual((await answer(await x1.call("items/changes?since=0"))).items, []);
    await answer(await x1.call(`items/${id}`, { method: "PUT", body: item(1) }));
    assert.equal((await answer(await a1.call(`items/${id}`))).author.userId, SEEDED_USERS.a);
    // Space two's founding is its own epoch 0; its messages reach no one in space one.
    await answer(await x1.call("mls/commits", { method: "POST", body: { epoch: 0, commit: bytes(), groupInfo: bytes(), groupId: bytes(32) } }));
    const message = bytes();
    await answer(await x1.call("mls/messages", { method: "POST", body: { message } }));
    for (const d of [a1, a2, b1]) assert(!(await answer(await d.call("mls/inbox"))).messages.some((m) => m.body === message));
    // Backups and the vault are per person.
    assert.deepEqual((await answer(await x1.call("items/backups"))).backups, []);
    assert.equal((await answer(await x1.call("mls/vault"), 404)).error, "no_vault");
    // A device of space one's can't be named from space two's session.
    const spoof = await x1.call("items/changes", { headers: { "x-ilov3u-device": a1.id } });
    assert.equal(spoof.status, 403);
  });

  await test("Phase 6c: a commit marks either account's device away; it gets nothing of it, the list says so, and its own commit clears it", async () => {
    const a4 = await device("a");
    await register(a4);
    let info = await answer(await a1.call("mls/group-info"));
    const commit = (by, away) => by.call("mls/commits", { method: "POST", body: { epoch: info.epoch, commit: bytes(), groupInfo: bytes(), away } });
    // Never the committer itself, a stranger's device or one that isn't there.
    assert.equal((await answer(await commit(a4, [a4.id]), 400)).error, "bad_away");
    assert.equal((await answer(await commit(b1, [x1.id]), 400)).error, "bad_away");
    assert.equal((await answer(await commit(b1, [randomUUID()]), 400)).error, "bad_away");
    // QC6 F10: not a device its app was seen from in the last 28 days (the phones' 30, less their 2
    // days' margin): a member can't name a live device to have a commit withheld from it.
    assert.equal((await answer(await commit(b1, [a4.id]), 400)).error, "away_recently_seen");
    const seenDaysAgo = (days) => raw.execute(sql`UPDATE devices SET last_seen_at = now() - make_interval(secs => ${days * 86_400}) WHERE id = ${a4.id}`);
    await seenDaysAgo(27);
    assert.equal((await answer(await commit(b1, [a4.id]), 400)).error, "away_recently_seen");
    // The partner's phone takes a's device out for being away (seen 29 days ago: the inbox read
    // just below touches it, so it's aged after).
    const before = (await answer(await a4.call("mls/inbox"))).messages.length;
    await seenDaysAgo(29);
    await answer(await commit(b1, [a4.id]));
    assert.equal((await answer(await a4.call("mls/inbox"))).messages.length, before, "the away device isn't handed the commit that removes it");
    assert.equal((await a4.call("mls/inbox")).status, 200, "and it stays signed in, to rejoin");
    const listed = (await answer(await a1.call("devices"))).devices.find((d) => d.id === a4.id);
    assert.ok(listed?.awayAt && Date.now() - Date.parse(listed.awayAt) < 60_000, JSON.stringify(listed));
    assert.equal((await answer(await a1.call("devices"))).devices.find((d) => d.id === a1.id).awayAt, undefined);
    // Back as itself (self-heal's external commit): no longer away.
    info = await answer(await a4.call("mls/group-info"));
    await answer(await commit(a4, []));
    assert.equal((await answer(await a1.call("devices"))).devices.find((d) => d.id === a4.id).awayAt, undefined);
  });

  await test("Starting over: a new account key, the old devices signed out, backups and vault gone; the partner's commit removes them", async () => {
    const id = randomUUID();
    await answer(await a1.call(`items/${id}`, { method: "PUT", body: item(1) }));
    await answer(await b1.call(`items/backups/${id}`, { method: "PUT", body: { version: 1, record: bytes(81) } }));
    await answer(await b1.call("mls/vault", { method: "PUT", body: { sealed: bytes(147) } }));
    // b lost their phone and their recovery key: a new phone, a new account key.
    const b2 = await device("b");
    const fresh = account(USERS.b);
    assert.equal((await answer(await b2.call("mls/account-key", { method: "PUT", body: { accountKey: fresh.accountKey } }), 409)).error, "account_key_set");
    assert.equal((await answer(await b2.call("mls/account-key", { method: "PUT", body: { accountKey: fresh.accountKey, startOver: "yes" } }), 400)).error, "bad_request");
    // Starting over needs this device's fresh sign-in from the last 5 minutes (QC 10). In
    // production the dev stand-in isn't one; an expired one, or another device's, doesn't count.
    const startOver = (accountKey = fresh.accountKey) => b2.call("mls/account-key", { method: "PUT", body: { accountKey, startOver: true } });
    assert.equal((await answer(await startOver(), 401)).error, "reauth_required");
    assert.equal((await answer(await b2.call("account/start-over", { method: "POST", body: { dev: true } }), 401)).error, "reauth_required");
    for (const [userId, deviceId, now] of [[USERS.b, b2.id, new Date(Date.now() - 6 * 60_000)], [USERS.b, b1.id], [USERS.a, b2.id]]) {
      await grantStartOver(raw, userId, deviceId, { now });
      assert.equal((await answer(await startOver(), 401)).error, "reauth_required");
    }
    assert.equal((await raw.select().from(schema.users).where(eq(schema.users.id, USERS.b)))[0].accountKey, ACCOUNTS.b.accountKey, "nothing changed");
    await grantStartOver(raw, USERS.b, b2.id);
    await grantStartOver(raw, USERS.b, b2.id); // signing in twice is fine: the later one stands
    assert.equal((await answer(await startOver())).signedOut, 1);
    assert.deepEqual(await answer(await startOver()), { ok: true }, "a retry changes nothing");
    assert.equal((await answer(await startOver(account(USERS.b).accountKey), 401)).error, "reauth_required", "the sign-in served once");
    assert.equal((await b1.call("mls/inbox")).status, 401, "the old phone is signed out");
    await answer(await b2.call("mls/devices", { method: "POST", body: { deviceId: b2.id, ...fresh.certify(b2.id) } }));
    assert.deepEqual((await answer(await b2.call("items/backups"))).backups, [], "backups wrapped under the old backup key are gone");
    assert.equal((await answer(await b2.call("mls/vault"), 404)).error, "no_vault");
    // The partner sees the new key (their phones show the safety-code change).
    const state = await answer(await a1.call("mls/space"));
    assert.equal(state.accountKeys[SEEDED_USERS.b], fresh.accountKey);
    assert(state.devices.some((d) => d.id === b2.id) && !state.devices.some((d) => d.id === b1.id));
    // A's restore commit welcomes b2 and removes the signed-out b1; nothing else of b's or a stranger's.
    const x2 = await device("x");
    await answer(await x1.call(`mls/devices/${x2.id}`, { method: "DELETE" }));
    let info = await answer(await a1.call("mls/group-info"));
    const commit = (removed) => a1.call("mls/commits", { method: "POST", body: { epoch: info.epoch, commit: bytes(), groupInfo: bytes(), welcome: bytes(), welcomeFor: [b2.id], removed } });
    assert.equal((await answer(await commit([b2.id]), 400)).error, "bad_removal", "the partner's live device");
    assert.equal((await answer(await commit([x2.id]), 400)).error, "bad_removal", "a signed-out device of someone outside the space");
    await answer(await commit([b1.id]));
    const forB2 = (await answer(await b2.call("mls/inbox"))).messages;
    assert.deepEqual(forB2.map((m) => m.kind), ["welcome"]);
    info = await answer(await a1.call("mls/group-info"));
    assert.equal(info.epoch, (await answer(await a2.call("mls/group-info"))).epoch);
  });

  await test("Without a session nothing opens", async () => {
    assert.equal((await app.request("/api/mls/space")).status, 401);
    assert.equal((await app.request(`/api/items/${randomUUID()}`)).status, 401);
    assert.equal((await app.request("/api/mls/inbox", { headers: { authorization: "Bearer a1.forged" } })).status, 401);
  });
} finally {
  await client.close();
}
