// server/db/space.js: db.forSpace(spaceId) keeps every query inside one space, and the guard fails
// any statement on a space table that doesn't name space_id. Two spaces in one in-memory database.
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomUUID } from "node:crypto";
import { eq, getTableColumns, getTableName, is, sql } from "drizzle-orm";
import { PgTable } from "drizzle-orm/pg-core";
import * as schema from "../server/db/schema.js";
import { SPACE_TABLES, UnscopedQueryError, isSpaceHandle, unscopedTables } from "../server/db/space.js";
import { SEEDED_SPACE_ID, testDb } from "./test-support/db.mjs";

const { client, raw, db: one, seedSpace, forSpace } = await testDb();
const OTHER = randomUUID();
await seedSpace({ spaceId: OTHER, users: { a: randomUUID(), b: randomUUID() } });
const two = forSpace(OTHER);
const unscoped = (error) => error instanceof UnscopedQueryError || error?.cause instanceof UnscopedQueryError || /Unscoped query/.test(String(error?.message));

try {
  await test("Every table of a space's data carries space_id; only the account and app-wide tables don't", () => {
    const tables = Object.values(schema).filter((value) => is(value, PgTable));
    const global = tables.filter((table) => !("spaceId" in getTableColumns(table))).map(getTableName).sort();
    assert.deepEqual(global, [
      "account_notices", "app_bundle_signatures", "auth_challenges", "blocks", "closed_apple_accounts", "deletion_requests", "devices", "entitlements", "extension_keys", "game_stats", "invite_attempts",
      "key_packages", "link_channels", "push_subscriptions", "report_files", "revenuecat_events", "sessions", "spaces", "user_identities", "users", "vaults",
    ]);
    // Plus belongs to the payer (lists/83): a space is plus while one of its members is.
    assert(!SPACE_TABLES.has("entitlements"));
    // The delivery service: a device's key packages and a person's vault belong to them, not a space.
    // game_stats is app-wide on purpose (decision M7): a game, a week and a count, never a space.
    assert(!SPACE_TABLES.has("game_stats"));
    // Moderation's log names a space but outlives it (lists/100, lib/moderation.js).
    assert(!SPACE_TABLES.has("moderation_actions"));
    for (const name of ["kv", "settings", "jars", "jar_pulls", "duo_matches", "game_progress", "mls_commits", "mls_inbox", "sealed_items", "key_backups", "locations"])
      assert(SPACE_TABLES.has(name), `${name} is a space's data`);
    // Membership, reports and invites name a space without being its data: an invite's space is the
    // one it made, a report outlives the space it's about.
    for (const name of ["space_members", "reports", "report_files", "invites", "legal_holds", "held_items"]) assert(!SPACE_TABLES.has(name), `${name} isn't a space's data`);
  });

  await test("Selects, updates and deletes see only their own space, with or without .where()", async () => {
    await one.insert(schema.kv).values({ key: "shared-key", value: "one" });
    await two.insert(schema.kv).values({ key: "shared-key", value: "two" });
    assert.deepEqual((await one.select().from(schema.kv).where(eq(schema.kv.key, "shared-key"))).map((r) => r.value), ["one"]);
    assert.deepEqual((await two.select().from(schema.kv)).map((r) => [r.spaceId, r.value]), [[OTHER, "two"]]);
    await one.update(schema.kv).set({ value: "one, changed" });
    assert.equal((await two.select().from(schema.kv))[0].value, "two", "an update without .where() stays in its space");
    await one.delete(schema.kv);
    assert.equal((await two.select().from(schema.kv)).length, 1, "a delete without .where() stays in its space");
    assert.equal((await one.select().from(schema.kv)).length, 0);
    assert(isSpaceHandle(one) && !isSpaceHandle(raw));
  });

  await test("Inserts are stamped with the space, upserts conflict only inside it, and rows can't move", async () => {
    const [row] = await one.insert(schema.settings).values({ key: "theme", value: "a" }).returning();
    assert.equal(row.spaceId, SEEDED_SPACE_ID);
    await two.insert(schema.settings).values({ key: "theme", value: "b" })
      .onConflictDoUpdate({ target: schema.settings.key, set: { value: "b, again" } });
    await two.insert(schema.settings).values({ key: "theme", value: "b" })
      .onConflictDoUpdate({ target: schema.settings.key, set: { value: "b, again" } });
    assert.equal((await one.select().from(schema.settings).where(eq(schema.settings.key, "theme")))[0].value, "a");
    assert.equal((await two.select().from(schema.settings).where(eq(schema.settings.key, "theme")))[0].value, "b, again");
    await assert.rejects(async () => one.insert(schema.settings).values({ key: "x", value: 1, spaceId: OTHER }), /can't move/);
    await assert.rejects(async () => one.update(schema.settings).set({ spaceId: OTHER }), /can't move/);
  });

  await test("A joined space table is scoped in its ON too", async () => {
    await two.insert(schema.settings).values({ key: "joined", value: 1 });
    await two.insert(schema.kv).values({ key: "joined", value: 2 });
    const joined = await one.select({ key: schema.kv.key }).from(schema.kv).innerJoin(schema.settings, eq(schema.settings.key, schema.kv.key));
    assert.equal(joined.length, 0);
    assert.equal((await two.select({ key: schema.kv.key }).from(schema.kv).innerJoin(schema.settings, eq(schema.settings.key, schema.kv.key))).length, 1);
  });

  await test("Transactions keep the space", async () => {
    await two.transaction(async (tx) => {
      assert.equal(tx.spaceId, OTHER);
      await tx.insert(schema.kv).values({ key: "in-tx", value: true });
    });
    assert.equal((await one.select().from(schema.kv).where(eq(schema.kv.key, "in-tx"))).length, 0);
    assert.equal((await two.select().from(schema.kv).where(eq(schema.kv.key, "in-tx"))).length, 1);
  });

  await test("The guard fails an unscoped query on a space table, through drizzle or raw SQL", async () => {
    await assert.rejects(async () => raw.select().from(schema.kv), unscoped);
    await assert.rejects(async () => raw.update(schema.jars).set({ announcedAt: new Date() }), unscoped);
    await assert.rejects(async () => raw.delete(schema.jarPulls), unscoped);
    await assert.rejects(async () => one.execute(sql`SELECT count(*) FROM kv`), unscoped);
    // Naming the space is enough for raw SQL; tables outside a space pass.
    assert.ok(await one.execute(sql`SELECT count(*) FROM kv WHERE space_id = ${one.spaceId}`));
    assert.ok(await raw.select().from(schema.users));
    assert.ok(await raw.select().from(schema.spaces).where(eq(schema.spaces.id, OTHER)));
  });

  await test("Only conditions count: space_id in a select list, SET or RETURNING scopes nothing", () => {
    assert.deepEqual(unscopedTables("select space_id, key from kv"), ["kv"]);
    assert.deepEqual(unscopedTables("update kv set space_id = $1 where key = $2"), ["kv"]);
    assert.deepEqual(unscopedTables("delete from kv where key = $1 returning space_id"), ["kv"]);
    assert.deepEqual(unscopedTables(`select * from "kv" where "kv"."space_id" = $1`), []);
    assert.deepEqual(unscopedTables("insert into kv (space_id, key, value) values ($1, $2, $3)"), []);
    // Two tables: each must be named with its own space_id.
    assert.deepEqual(unscopedTables("select * from jars join kv on kv.key = jars.owner_id where jars.space_id = $1"), ["kv"]);
    // A RETURNING inside a WITH part ends there: the next part's conditions still count.
    const cte = `WITH a AS (UPDATE kv SET value=$1 WHERE kv.space_id=$2 RETURNING key), b AS (UPDATE jar_pulls SET x=1 WHERE jar_pulls.space_id=$3 RETURNING item_id) INSERT INTO kv(space_id,key,value) SELECT $4,$5,$6 FROM a RETURNING value`;
    assert.deepEqual(unscopedTables(cte), []);
    assert.deepEqual(unscopedTables(cte.replace("jar_pulls.space_id=$3", "item_id=$3")), ["jar_pulls"]);
  });
} finally {
  await client.close();
}
