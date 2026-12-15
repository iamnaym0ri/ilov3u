import { Hono } from "hono";
import { z } from "zod";
import { and, count, eq } from "drizzle-orm";
import { getDb, schema } from "../db/client.js";
import { env } from "../env.js";
import { opsKeyOk } from "../auth/opsKey.js";
import { AuthError, deviceForSignIn, startSession } from "../auth/tokens.js";
import { clientIpHash, limited, tooMany } from "../auth/rateLimit.js";
import { agreedTerms, deleteAccount } from "../lib/account.js";

// The demo partner for App Review (#433, tools/demo-partner/README.md): "mochi", a scripted account
// that pairs with the reviewer through an ordinary invite and answers what they do. It is just
// another person with its own keys on its own machine; nothing about the space or its encryption is
// different. These two routes are the only thing it has that a person doesn't: production refuses
// sign-ins it doesn't know, so mochi makes and signs in its own accounts here, with its own key.
//
//   POST /demo/sign-in   { userId?, device }   a new demo account, or one of the demo accounts again
//   POST /demo/delete    { userId }            a demo account deleted (its space closed, as any deletion)
//
// - Only with the key: `Authorization: Bearer <key>`, whose SHA-256 is DEMO_PARTNER_KEY_SHA256,
//   compared in constant time (auth/opsKey.js). Unset, or a wrong key: 404, as if nothing lived here.
// - Demo accounts only: each is marked by a `demo` identity (never Apple, never a passkey), and
//   neither route touches an account without that mark. So the key can't open anyone's account.
// - At most DEMO_ACCOUNTS_MAX of them at once (mochi keeps 5 spaces open, plus invites waiting).
export const demoRoutes = new Hono();

export const DEMO_ACCOUNTS_MAX = 12;
const PER_MINUTE = 30;
const { users, userIdentities } = schema;

const gone = (c) => c.json({ error: "not_found", message: "Nothing lives at this address." }, 404);
const bad = (c) => c.json({ error: "bad_request", message: "That didn’t look right." }, 400);
const deviceInput = z.object({ platform: z.enum(["ios", "web"]).optional(), label: z.string().trim().max(40).optional() }).strict().default({});
const signInBody = z.object({ userId: z.string().uuid().optional(), device: deviceInput }).strict();
const deleteBody = z.object({ userId: z.string().uuid() }).strict();

demoRoutes.use("*", async (c, next) => {
  c.header("Cache-Control", "private, no-store");
  if (!env.demoPartnerKeySha256 || !opsKeyOk(c.req.header("authorization"), env.demoPartnerKeySha256)) return gone(c);
  if (limited(`demo:${clientIpHash(c)}`, PER_MINUTE, 60_000)) return tooMany(c);
  await next();
});

/** Whether `userId` is a demo account (and, with `active`, still open). */
async function isDemo(db, userId, { active = true } = {}) {
  const [row] = await db
    .select({ status: users.status })
    .from(userIdentities)
    .innerJoin(users, eq(users.id, userIdentities.userId))
    .where(and(eq(userIdentities.userId, userId), eq(userIdentities.method, "demo")));
  return Boolean(row) && (!active || row.status === "active");
}

/** The demo accounts still open. */
async function openDemoAccounts(db) {
  const [row] = await db
    .select({ n: count() })
    .from(userIdentities)
    .innerJoin(users, eq(users.id, userIdentities.userId))
    .where(and(eq(userIdentities.method, "demo"), eq(users.status, "active")));
  return Number(row?.n ?? 0);
}

demoRoutes.post("/sign-in", async (c) => {
  const input = signInBody.safeParse(await c.req.json().catch(() => null));
  if (!input.success) return bad(c);
  const db = await getDb();
  let userId = input.data.userId ?? null;
  const newAccount = !userId;
  if (userId) {
    if (!(await isDemo(db, userId))) return gone(c);
  } else {
    if ((await openDemoAccounts(db)) >= DEMO_ACCOUNTS_MAX) return c.json({ error: "slow_down", message: "Enough demo accounts are open." }, 429);
    userId = await db.transaction(async (tx) => {
      const [made] = await tx.insert(users).values({ ageConfirmedAt: new Date(), ...agreedTerms() }).returning({ id: users.id });
      await tx.insert(userIdentities).values({ userId: made.id, method: "demo", credentialId: `demo:${made.id}`, lastUsedAt: new Date() });
      return made.id;
    });
  }
  try {
    const deviceId = await deviceForSignIn(db, userId, input.data.device);
    const session = await startSession(db, userId, deviceId);
    return c.json({ userId, newAccount, demo: true, deviceId, ...session }, newAccount ? 201 : 200);
  } catch (error) {
    if (error instanceof AuthError) return c.json({ error: error.code }, error.status);
    throw error;
  }
});

demoRoutes.post("/delete", async (c) => {
  const input = deleteBody.safeParse(await c.req.json().catch(() => null));
  if (!input.success) return bad(c);
  const db = await getDb();
  if (!(await isDemo(db, input.data.userId, { active: false }))) return gone(c);
  return c.json(await deleteAccount(db, input.data.userId, { reason: "demo" }));
});
