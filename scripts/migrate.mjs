// Applies database migrations: on the production host (Railway) over DATABASE_URL, or over
// DATABASE_MIGRATE_URL when the host pools transactions. ILOV3U_ENV must be set as for the server:
// importing server/env.js refuses to go on without it, or with any production issue. Locally,
// PGlite migrates itself on first use, so this is only needed against a real database.
import { migrationsFolder, postgresDb } from "../server/db/client.js";
import { databaseVariable, env } from "../server/env.js";

const url = env.databaseUrl;
if (!url) {
  if (env.isProd) {
    // The build stops here, so the deployment already live keeps serving (safe if a variable was forgotten).
    console.error(`Database connection missing: set ${databaseVariable()} in this project's environment variables.`);
    process.exit(1);
  }
  console.log(
    "No production database configured; development uses PGlite, which migrates on start.",
  );
  process.exit(0);
}

// Migrations run over DATABASE_MIGRATE_URL when set (a session-mode connection if the host pools
// transactions), else over DATABASE_URL.
const migrateUrl = env.migrateUrl || url;
try {
  const { migrate } = await import("drizzle-orm/postgres-js/migrator");
  const { db, client } = await postgresDb(migrateUrl, { max: 1 });
  try {
    await migrate(db, { migrationsFolder });
  } finally {
    await client.end({ timeout: 5 });
  }
  console.log("✓ Migrations applied.");
} catch (error) {
  // Provider errors may include connection strings or query values. Keep build logs secret-free:
  // only the error's kind and code.
  console.error(`Database migration failed (${error?.name ?? "Error"}${error?.code ? ` ${error.code}` : ""}). Check the database connection and migration state before retrying.`);
  process.exitCode = 1;
}
