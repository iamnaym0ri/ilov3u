import { Hono } from "hono";
import { desc, notInArray } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "../db/client.js";
import { env } from "../env.js";
import { SIGNATURE_FORMAT, verifyBundle } from "../../shared/appBundleSignature.js";

// Signed app updates (docs/phase-0.md, "Signed web-bundle updates"). The signing Mac signs each
// deploy's /app-bundle/latest.json with a key only it has (scripts/sign-app-bundle.mjs) and stores
// the signature here; the app fetches it before taking an update and checks it against the public
// key in its own code (BRAND.updates.publicKey). The server only keeps and hands out signatures: it
// can't make one, so a hijacked server can hold an update back but can't change the app's code.
// Behind APP_UPDATES=1 (server/env.js); off, every route here answers 404.
export const appBundleRoutes = new Hono();
export const appBundleAdminRoutes = new Hono();

const off = (c) => c.json({ error: "not_found", message: "Nothing lives at this address." }, 404);
for (const routes of [appBundleRoutes, appBundleAdminRoutes]) routes.use("*", (c, next) => (env.appUpdates ? next() : off(c)));

const KEEP = 20;
// The keys a stored signature must verify with: null means the app's own (BRAND.updates.publicKey;
// none while it is empty, so nothing is stored). The tests swap in their own key; they never see
// the signing Mac's private key. This check only catches mistakes early: the phones check every
// signature themselves.
export const trustedKeys = { list: null };
const VERSION = /^\d{1,9}\.\d{1,9}\.\d{1,9}$/;

const recordBody = z.object({
  v: z.literal(SIGNATURE_FORMAT),
  version: z.string().regex(VERSION),
  keyId: z.string().regex(/^[0-9a-f]{16}$/),
  digest: z.string().regex(/^[0-9a-f]{64}$/),
  signature: z.string().regex(/^[A-Za-z0-9_-]{80,100}$/),
  commit: z.string().regex(/^[0-9a-f]{40}$/).nullable().optional(),
  signedAt: z.string().max(40).optional(),
});
const putBody = z.object({
  record: recordBody,
  // The manifest it signs (from the live latest.json), so a signature that doesn't verify is refused.
  bundle: z.object({
    version: z.string().regex(VERSION),
    minBuild: z.number().int().nonnegative().nullable(),
    appBuild: z.number().int().nonnegative().nullable(),
    manifest: z.array(z.object({ file_name: z.string().min(1).max(512), file_hash: z.string().regex(/^[0-9a-f]{64}$/) })).min(1).max(20000),
  }),
});

// App-wide (the app_bundle_signatures table), not any space's.
async function readRecords(db) {
  const rows = await db.select({ record: schema.appBundleSignatures.record }).from(schema.appBundleSignatures).orderBy(desc(schema.appBundleSignatures.createdAt)).limit(KEEP);
  return rows.map((row) => row.record);
}

// Public: the app asks before it has signed in, the same as for latest.json. Signatures aren't secret.
appBundleRoutes.get("/signature", async (c) => {
  c.header("Cache-Control", "no-store");
  const version = c.req.query("version") ?? "";
  if (!VERSION.test(version)) return c.json({ error: "bad_request", message: "Which version?" }, 400);
  const record = (await readRecords(await getDb())).find((item) => item.version === version);
  if (!record) return c.json({ error: "not_signed", message: "That version isn't signed yet." }, 404);
  return c.json(record);
});

// Storing one needs no login: a record is kept only if its signature verifies with the app's own
// key over the manifest it names, so only the signing Mac can make one that's accepted, and the
// phones check every signature themselves anyway. Replaying a real one only re-stores what the
// signing Mac already approved.
appBundleRoutes.put("/signature", async (c) => {
  c.header("Cache-Control", "private, no-store");
  const parsed = putBody.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "bad_request", message: "That isn't a signature record." }, 400);
  const { record, bundle } = parsed.data;
  const check = await verifyBundle(bundle, record, { keys: trustedKeys.list ?? undefined });
  if (!check.ok || check.digest !== record.digest) {
    return c.json({ error: "bad_signature", message: `The signature doesn't verify with the app's key (${check.ok ? "digest" : check.reason}).` }, 422);
  }
  const db = await getDb();
  const now = new Date();
  const kept = { v: record.v, version: record.version, keyId: record.keyId, digest: record.digest, signature: record.signature, commit: record.commit ?? null, signedAt: record.signedAt ?? now.toISOString() };
  const table = schema.appBundleSignatures;
  await db.insert(table).values({ version: kept.version, record: kept, createdAt: now }).onConflictDoUpdate({ target: table.version, set: { record: kept, createdAt: now } });
  const records = await readRecords(db);
  await db.delete(table).where(notInArray(table.version, records.map((item) => item.version)));
  return c.json({ ok: true, version: record.version, keyId: record.keyId, kept: records.length });
});

appBundleAdminRoutes.get("/signatures", async (c) => {
  c.header("Cache-Control", "private, no-store");
  const records = await readRecords(await getDb());
  return c.json({ records: records.map(({ version, keyId, digest, commit, signedAt }) => ({ version, keyId, digest, commit, signedAt })) });
});
