// Request 470, on real PostgreSQL with several connections (PGlite has one): two people sending at
// the same moment, over the API. Every message arrives once, in one order for both, and each event
// names the one before it, so a phone that takes them in order never misses one. `npm run test:pg`.
import "../test-support/test-env.mjs";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { startCluster } from "./cluster.mjs";
import { migrationsFolder, postgresDb, schema } from "../../server/db/client.js";
import { forSpace } from "../../server/db/space.js";
import { SEEDED_SPACE_ID, seedSpace } from "../../server/db/seed.js";
import { createApi } from "../test-support/fast-api.mjs";
import { signIn } from "../test-support/session.mjs";

const { migrate } = await import("drizzle-orm/postgres-js/migrator");
let cluster, client, db, a, b, api;

before(async () => {
  cluster = await startCluster();
  ({ db, client } = await postgresDb(cluster.url));
  await migrate(db, { migrationsFolder });
  await seedSpace(db);
  globalThis.__appDb = Promise.resolve({ db, driver: "postgres" });
  api = await createApi();
  [a, b] = [await signIn("a"), await signIn("b")];
  await db.update(schema.devices).set({ mlsCertificate: "AAAA", mlsSignatureKey: "AAAA" });
});
after(async () => {
  await client?.end();
  await cluster?.stop();
});

const b64 = (text) => Buffer.from(text).toString("base64");
const send = (who, id) =>
  api.call("mls/send", "POST", who.auth, { id, item: { version: 1, ciphertext: b64(id), commitment: Buffer.alloc(32, id).toString("base64"), paddedSize: 32 }, message: b64(id), inline: true, push: true, backup: b64("r") });

test("sixty messages from both at once: each once, in one order, and every event names the one before", async () => {
  const ids = Array.from({ length: 60 }, () => randomUUID());
  // Each again right away too, as a phone that lost the answer would.
  const answers = await Promise.all(ids.flatMap((id, i) => [send(i % 2 ? a : b, id), send(i % 2 ? a : b, id)]));
  assert(answers.every((r) => r.status === 200), JSON.stringify(answers.find((r) => r.status !== 200)));
  assert.equal(answers.filter((r) => r.body.again).length, 60);
  assert.equal(api.said.length, 60, "one event each");
  const changes = api.said.map((e) => e.data.change).sort((x, y) => x[0] - y[0]);
  changes.forEach(([, prev], i) => i && assert.equal(prev, changes[i - 1][0]));
  for (const who of [a, b]) {
    const { body } = await api.call("mls/sync", "POST", who.auth, { since: 0 });
    const inbox = body.inbox.messages;
    assert.equal(inbox.length, 30, "the other one's thirty");
    const heard = api.said.map((e) => e.data.to[who.deviceId]).filter(Boolean).sort((x, y) => x[0] - y[0]);
    assert.deepEqual(heard.map(([seq]) => seq), inbox.map((m) => m.seq));
    heard.forEach(([, prev], i) => assert.equal(prev, i ? heard[i - 1][0] : 0));
    assert.equal(body.changes.items.length, 60);
    assert(body.changes.items.every((item) => !Number.isNaN(Date.parse(item.createdAt))));
  }
  const rows = await forSpace(db, SEEDED_SPACE_ID).select({ state: schema.sealedItems.pushState }).from(schema.sealedItems);
  assert(rows.every((row) => row.state === "sent"));
});
