// QC phase 5, F1 (phase 5d): on real PostgreSQL, with several connections, a change can never be
// skipped by a reader paging by seq. `npm run test:pg` (ILOV3U_PG_BIN: scripts/pg/cluster.mjs).
//
// Each case holds a first transaction just after it took its seq (a row lock its next statement
// needs is held by another connection: no hook in the server's code), starts a second one that
// takes a later seq, reads the way the phones do, lets the first commit, and reads again from where
// the first read stopped. Nothing may be missing, and nothing may come in below the seq a reader
// already passed (the core remembers the last seq it saw). Without the space's seq lock
// (lib/delivery.js lockSeq) the second commits first and the first is skipped for good.
import "../test-support/test-env.mjs";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import { eq } from "drizzle-orm";
import { startCluster } from "./cluster.mjs";
import { migrationsFolder, postgresDb, schema } from "../../server/db/client.js";
import { forSpace } from "../../server/db/space.js";
import { SEEDED_SPACE_ID, seedSpace } from "../../server/db/seed.js";
import * as ds from "../../server/lib/delivery.js";
import { seatPeople } from "../test-support/db.mjs";
import { makeDue } from "../test-support/due.mjs";

const { migrate } = await import("drizzle-orm/postgres-js/migrator");

let cluster;
const clients = [];
let setup, first, second, reader, watch;
const people = seatPeople();

/** A connection of its own (one each, so the transactions really overlap). */
async function connection() {
  const { db, client } = await postgresDb(cluster.url, { max: 1 });
  clients.push(client);
  return db;
}

/** Holds row locks in a transaction of its own until `release()`. */
function holdRows(query) {
  const sql = postgres(cluster.url, { max: 1, prepare: false, onnotice: () => {} });
  clients.push(sql);
  let release;
  const released = new Promise((resolve) => (release = resolve));
  let held;
  const holding = new Promise((resolve) => (held = resolve));
  const done = sql.begin(async (tx) => {
    const rows = await query(tx);
    assert(rows.length > 0, "the rows to hold are there");
    held();
    await released;
  });
  return { holding, release, done };
}

/** Waits until a statement is waiting on a lock (`what`: its start, or "advisory"); or `settled`. */
async function waitForLock(what, settled = () => false) {
  for (let i = 0; i < 200; i++) {
    if (settled()) return "settled";
    const rows = await watch`select wait_event, query from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid() and wait_event_type = 'Lock'`;
    if (rows.some((r) => (what === "advisory" ? r.wait_event === "advisory" : r.query.trimStart().toLowerCase().startsWith(what)))) return "waiting";
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  const now = await watch`select wait_event_type, wait_event, state, left(query, 60) as query from pg_stat_activity where datname = current_database() and pid <> pg_backend_pid()`;
  throw new Error(`nothing waited on ${what}: ${JSON.stringify(now)}`);
}

/** A promise with a flag for whether it has settled. */
function track(promise) {
  const out = { settled: false, promise: promise.finally(() => (out.settled = true)) };
  return out;
}

const sealed = (n) => ({ version: 1, paddedSize: 32, ciphertext: Buffer.alloc(32, n).toString("base64"), commitment: Buffer.alloc(32, n + 1).toString("base64") });

before(async () => {
  cluster = await startCluster();
  console.log(`# ${cluster.version}`);
  setup = await connection();
  await migrate(setup, { migrationsFolder });
  await seedSpace(setup);
  first = forSpace(await connection(), SEEDED_SPACE_ID);
  second = forSpace(await connection(), SEEDED_SPACE_ID);
  reader = forSpace(await connection(), SEEDED_SPACE_ID);
  watch = postgres(cluster.url, { max: 1, prepare: false, onnotice: () => {} });
  clients.push(watch);
});

after(async () => {
  await Promise.all(clients.map((c) => c.end({ timeout: 2 }).catch(() => {})));
  await cluster?.stop();
});

test("Items: a change whose seq commits late is still read, after the one taken after it", async () => {
  const { a, b } = people;
  const device = randomUUID();
  const early = randomUUID();
  const later = randomUUID();
  const space = forSpace(setup, SEEDED_SPACE_ID);
  await ds.putItem(space, a, device, early, sealed(1));
  await ds.putBackup(space, a, early, { version: 1, record: "cmVjb3Jk" });
  const start = (await ds.itemChanges(reader, b, 0)).cursor;

  // The delete takes its seq, then waits on the key backup row (held here).
  const lock = holdRows((tx) => tx`select item_id from key_backups where space_id = ${SEEDED_SPACE_ID} and item_id = ${early} for update`);
  await lock.holding;
  let deleting, writing, one;
  try {
    deleting = track(ds.deleteItem(first, a, early));
    assert.equal(await waitForLock("delete from \"key_backups\""), "waiting");
    // A new item, started after: without the seq lock it takes a higher seq and commits first.
    writing = track(ds.putItem(second, a, device, later, sealed(3)));
    await waitForLock("advisory", () => writing.settled);
    one = await ds.itemChanges(reader, b, start);
  } finally {
    lock.release();
    await Promise.allSettled([lock.done, deleting?.promise, writing?.promise]);
  }
  await Promise.all([deleting.promise, writing.promise]);
  const two = await ds.itemChanges(reader, b, one.cursor);

  const seen = [...one.items, ...two.items];
  console.log(`# items: first read [${one.items.map((i) => `${i.seq}${i.deleted ? " deleted" : ""}`).join(", ")}], cursor ${one.cursor}; second read [${two.items.map((i) => `${i.seq}${i.deleted ? " deleted" : ""}`).join(", ")}]`);
  assert(seen.some((i) => i.id === early && i.deleted), "the delete is read");
  assert(seen.some((i) => i.id === later && !i.deleted), "the new item is read");
  assert(two.items.every((i) => i.seq > one.cursor));
});

test("Inbox: an entry whose seq commits late is still read, and the ack takes only what was read", async () => {
  const { a } = people;
  // a1 and b1 are live; b0 is B's old device, signed out (B started over): a1's commit takes it out
  // of the group (a partner-assisted restore, lib/delivery.js acceptCommit).
  const [a1, b0, b1] = [randomUUID(), randomUUID(), randomUUID()];
  for (const [id, userId] of [[a1, a.userId], [b0, a.partnerId], [b1, a.partnerId]]) await setup.insert(schema.devices).values({ id, userId, platform: "ios", mlsCertificate: "Y2VydA==", ...(id === b0 ? { revokedAt: new Date() } : {}) });
  await setup.insert(schema.keyPackages).values({ deviceId: b0, keyPackage: "a2V5" });
  // A group already founded (epoch 1): this commit moves the epoch on and changes no key column of
  // the space's row (an inbox row's foreign key would rightly wait on that).
  await setup.update(schema.spaces).set({ epoch: 1, mlsGroupId: "Z3JvdXA=" }).where(eq(schema.spaces.id, SEEDED_SPACE_ID));
  const me = { ...a, deviceId: a1 };

  // The commit takes its inbox seq for b1, then waits on b0's key package (removing a device
  // deletes them), a row nothing else here touches.
  const lock = holdRows((tx) => tx`select id from key_packages where device_id = ${b0} for update`);
  await lock.holding;
  let committing, sending, one;
  try {
    committing = track(ds.acceptCommit(first, me, a1, { epoch: 1, commit: "Y29tbWl0", groupInfo: "aW5mbw==", removed: [b0] }));
    assert.equal(await waitForLock("delete from \"key_packages\""), "waiting");
    // A message sent after: without the seq lock it reaches b1's inbox with a higher seq, first.
    sending = track(ds.relayMessage(second, a1, "bWVzc2FnZQ=="));
    await waitForLock("advisory", () => sending.settled);
    one = (await ds.readInbox(reader, b1)).messages;
  } finally {
    lock.release();
    await Promise.allSettled([lock.done, committing?.promise, sending?.promise]);
  }
  await Promise.all([committing.promise, sending.promise]);
  // The phone acks what it read (phase 5d: the exact seqs; before it, "everything up to" the last).
  if (one.length) await (ds.ACK_BATCH ? ds.ackInbox(reader, b1, one.map((m) => m.seq)) : ds.ackInbox(reader, b1, Math.max(...one.map((m) => m.seq))));
  const two = (await ds.readInbox(reader, b1)).messages;

  const seen = [...one, ...two];
  const last = Math.max(0, ...one.map((m) => m.seq));
  console.log(`# inbox: first read [${one.map((m) => `${m.seq} ${m.kind}`).join(", ")}]; second read [${two.map((m) => `${m.seq} ${m.kind}`).join(", ")}]`);
  assert(seen.some((m) => m.kind === "commit"), "the commit is read");
  assert(seen.some((m) => m.kind === "message"), "the message is read");
  // The core skips anything at or below the last seq it processed (lib.rs Purpose::Inbox).
  assert(two.every((m) => m.seq > last), "nothing arrives below a seq already read");
});

test("The test server's /__test/due takes its new seq under the space's seq lock (phase 6a)", async () => {
  const { a } = people;
  const item = randomUUID();
  const space = forSpace(setup, SEEDED_SPACE_ID);
  await ds.putItem(space, a, randomUUID(), item, { ...sealed(5), visibleAt: new Date(Date.now() + 86_400_000).toISOString() });
  // Another transaction holds the space's seq lock (as a putItem or a commit taking its seq would).
  const sql = postgres(cluster.url, { max: 1, prepare: false, onnotice: () => {} });
  clients.push(sql);
  let release;
  const released = new Promise((resolve) => (release = resolve));
  let held;
  const holding = new Promise((resolve) => (held = resolve));
  const done = sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(${0x11fe}, hashtext(${SEEDED_SPACE_ID}))`;
    held();
    await released;
  });
  await holding;
  let due;
  try {
    due = track(makeDue(await connection(), item));
    assert.equal(await waitForLock("advisory", () => due.settled), "waiting", "the due waits for the seq lock");
  } finally {
    release();
    await done;
  }
  const out = await due.promise;
  assert.equal(out.item, item);
  assert.ok(out.was, "it was held until tomorrow");
});
