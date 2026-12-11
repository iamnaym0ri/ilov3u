// test-apns.mjs's restart: one server process stores a held item and stops before it is due; a
// second boots on the same database (PGlite in a folder) and must push it from its first sweep.
//   node held-restart-child.mjs setup <dir> <apns origin>   -> { itemId, visibleAt, token }
//   node held-restart-child.mjs boot <dir> <apns origin>    -> { pushed }
// The parent passes a throwaway APNS_KEY in the environment.
import { productionBootVars } from "./production-vars.mjs";
import { randomBytes, randomUUID } from "node:crypto";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";

const [phase, dir, origin] = process.argv.slice(2);
for (const name of ["DATABASE_URL", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "ABLY_API_KEY"]) process.env[name] = "";
// Production (server/env.js): every check must pass to start. The database address is never
// connected: the PGlite folder below is handed to the server instead.
Object.assign(process.env, { ILOV3U_ENV: "production", NODE_ENV: "production", VERCEL_ENV: "production", SITE_URL: "https://ilov3u.love", SESSION_SECRET: randomBytes(32).toString("base64url"), SUB_HASH_SECRET: randomBytes(32).toString("base64url"), DATABASE_URL: "postgresql://test:test@db.example.invalid/ilov3u", APNS_KEY_ID: "KEYID12345", APNS_TEAM_ID: "TEAMID1234", ...productionBootVars() });

const schema = await import("../../server/db/schema.js");
const { forSpace, spaceGuard } = await import("../../server/db/space.js");
const { SEEDED_SPACE_ID, SEEDED_USERS, seedSpace } = await import("../../server/db/seed.js");
const client = new PGlite(path.join(dir, "pglite"));
const raw = drizzle({ client, schema, logger: spaceGuard() });
await migrate(raw, { migrationsFolder: new URL("../../server/db/migrations", import.meta.url).pathname });
globalThis.__appDb = Promise.resolve({ db: raw, driver: "pglite" });

if (phase === "setup") {
  await seedSpace(raw);
  const token = `ok-restart-${randomBytes(4).toString("hex")}`;
  const [author] = await raw.insert(schema.devices).values({ userId: SEEDED_USERS.a, platform: "ios", mlsCertificate: "c2VlZA==" }).returning();
  await raw.insert(schema.devices).values({ userId: SEEDED_USERS.b, platform: "ios", pushToken: token, pushEnv: "production", mlsCertificate: "c2VlZA==" });
  const itemId = randomUUID();
  const visibleAt = new Date(Date.now() + 1200);
  await forSpace(raw, SEEDED_SPACE_ID).insert(schema.sealedItems).values({
    id: itemId, version: 1, authorUserId: SEEDED_USERS.a, authorDeviceId: author.id, paddedSize: 64,
    ciphertext: randomBytes(64).toString("base64"), commitment: randomBytes(32).toString("base64"), visibleAt, pushState: "waiting",
  });
  // The first run's own sweep: nothing is due yet.
  const { pushDueItems } = await import("../../server/push/held.js");
  const early = await pushDueItems(forSpace(raw, SEEDED_SPACE_ID));
  await client.close();
  console.log(JSON.stringify({ itemId, visibleAt: visibleAt.getTime(), token, early: early.length }));
} else if (phase === "boot") {
  const apns = await import("../../server/push/apns.js");
  apns.apnsTransport.origins = { production: origin, development: origin };
  const { startHeldPushes } = await import("../../server/push/held.js");
  const sweeper = startHeldPushes({ intervalMs: 60_000 });
  await sweeper.first;
  sweeper.stop();
  const [row] = await forSpace(raw, SEEDED_SPACE_ID).select({ pushState: schema.sealedItems.pushState }).from(schema.sealedItems);
  apns.resetApns();
  await client.close();
  console.log(JSON.stringify({ pushed: row?.pushState === "sent" ? 1 : 0 }));
} else {
  process.exit(2);
}
