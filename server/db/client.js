import path from "node:path";
import { fileURLToPath } from "node:url";
import { databaseVariable, env } from "../env.js";
import * as schema from "./schema.js";
import { forSpace, spaceGuard } from "./space.js";
import { seedDevSpace } from "./seed.js";
import { errorLabel } from "../lib/logSafe.js";

const here = path.dirname(fileURLToPath(import.meta.url));
export const migrationsFolder = path.join(here, "migrations");


// How long a connection lives (seconds). It stays open while it's idle (request 470): a new one costs
// four trips and the pooler's log-in lookup, and postgres-js asks about each statement's types again
// on it (one more trip per statement). The old 20 idle seconds threw all that away between two
// messages. A serverless instance still lets go.
const LIVES_SECONDS = 3 * 60 * 60;

/**
 * Plain Postgres, possibly through a pooler: a few connections that stay open, no prepared
 * statements (the transaction pooler can't keep them), and a time limit on connecting so a request
 * can never hang forever.
 */
export async function postgresDb(url, { max = process.env.VERCEL ? 1 : 4 } = {}) {
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const local = /^(localhost|127\.0\.0\.1)$/.test(new URL(url).hostname);
  // max_pipeline 1: one query at a time per connection; the rest wait their turn. Transaction
  // poolers can hang on pipelined queries (several sent before the first answers),
  // which postgres-js does by default whenever more queries run at once than it has connections
  // (the source app learned this from a stalled worker).
  const client = postgres(url, { prepare: false, max, max_pipeline: 1, ...(process.env.VERCEL ? { idle_timeout: 20 } : { max_lifetime: LIVES_SECONDS }), connect_timeout: 10, ssl: local ? false : "require", onnotice: () => {} });
  // Development fails loudly on a query that reaches a space's data without db.forSpace (space.js).
  return { db: drizzle({ client, schema, ...(env.devTools ? { logger: spaceGuard() } : {}) }), client };
}

// Production talks to Postgres over DATABASE_URL. Development and the tests (no DATABASE_URL, or
// one on localhost) use PGlite, a real Postgres compiled to WASM that keeps its files in
// `.data/pglite`, so nothing needs installing or running.
async function connect() {
  if (env.databaseUrl) {
    const { db } = await postgresDb(env.databaseUrl);
    // The development space for the dev test sign-in (routes/auth.js), in development and the tests
    // only (and then only on a database on this machine: server/configuration.js startupIssues).
    if (env.devTools) await seedDevSpace(db);
    return { db, driver: "postgres" };
  }

  if (!env.devTools) throw new Error(`${databaseVariable()} is required in production`);

  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const { mkdir, rename, rm } = await import("node:fs/promises");
  const dataDir = path.resolve(here, "../../.data/pglite");
  await mkdir(path.dirname(dataDir), { recursive: true });

  const open = async () => {
    // A dev server killed mid-flight leaves a stale lock; only one dev server uses this folder.
    await rm(path.join(dataDir, "postmaster.pid"), { force: true });
    const client = new PGlite(dataDir);
    const db = drizzle({ client, schema, logger: spaceGuard() });
    await migrate(db, { migrationsFolder });
    await seedDevSpace(db);
    const close = () => client.close().catch(() => {});
    process.once("SIGINT", close);
    process.once("SIGTERM", close);
    return db;
  };

  try {
    return { db: await open(), driver: "pglite" };
  } catch (error) {
    // PGlite can't always recover files from a killed process. Development data is disposable:
    // set the broken copy aside and start fresh rather than leaving the dev server dead.
    const aside = `${dataDir}-broken-${Date.now()}`;
    console.warn(`[db] local database wouldn't open (${errorLabel(error)}); moved it to ${aside} and started a fresh one.`);
    await rename(dataDir, aside).catch(() => {});
    return { db: await open(), driver: "pglite" };
  }
}

// One connection per process. The dev server reloads modules on change, so the handle lives on globalThis.
export function getDb() {
  globalThis.__appDb ??= connect().catch((error) => {
    // Don't cache a failed connection; the next request tries again.
    globalThis.__appDb = undefined;
    throw error;
  });
  return globalThis.__appDb.then((c) => c.db);
}

/** A database handle for one space's data (server/db/space.js). */
export async function getSpaceDb(spaceId) {
  return forSpace(await getDb(), spaceId);
}

export { schema };
