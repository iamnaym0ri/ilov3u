// QC6 F7 (phase 6d): on real PostgreSQL, the moderation role (server/db/roles/moderator.sql) reads
// only the sealed items a report names, never the rest of any space's. `npm run test:pg`
// (ILOV3U_PG_BIN: scripts/pg/cluster.mjs).
import "../test-support/test-env.mjs";
import { after, before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import postgres from "postgres";
import { startCluster } from "./cluster.mjs";
import { migrationsFolder, postgresDb } from "../../server/db/client.js";
import { checkModeratorPolicy } from "../test-support/moderator-policy.mjs";

const { migrate } = await import("drizzle-orm/postgres-js/migrator");

let cluster;
let sql;

before(async () => {
  cluster = await startCluster();
  const { db, client } = await postgresDb(cluster.url, { max: 1 });
  await migrate(db, { migrationsFolder });
  await client.end();
  sql = postgres(cluster.url, { max: 1, prepare: false, onnotice: () => {} });
  await sql.unsafe(readFileSync(new URL("../../server/db/roles/moderator.sql", import.meta.url), "utf8"));
});

after(async () => {
  await sql?.end();
  await cluster?.stop();
});

test(`The moderator role reads only reported sealed items (${"PostgreSQL"})`, async () => {
  assert.match(cluster.version, /PostgreSQL/);
  await checkModeratorPolicy((text) => sql.unsafe(text));
});
