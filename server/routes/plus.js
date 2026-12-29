// Plus (lists/83): the RevenueCat webhook (its own secret; no session) and what plus looks like for the
// person asking (GET /plus, any signed-in account, paired or not: the app's settings and paywall read it).
import { Hono } from "hono";
import { getDb } from "../db/client.js";
import { handleWebhook, keepEntitlement, plusConfigured, plusOf, publicKey, readAgain } from "../lib/plus.js";
import { currentSpaceOf } from "../db/members.js";
import { publish } from "../lib/realtime.js";
import { env } from "../env.js";
import { PRODUCTS } from "../../shared/plus.js";
import { eq } from "drizzle-orm";
import { entitlements } from "../db/schema.js";
import { errorLabel } from "../lib/logSafe.js";
import { limited } from "../auth/rateLimit.js";

export const plusRoutes = new Hono();
// The app's public RevenueCat key comes with it, so a key typed in later needs no new build.
const answer = async (c, db, me) => {
  const status = await plusOf(db, me.userId);
  return c.json({ ...status, paired: Boolean(status.spaceId), spaceId: undefined, storeKey: publicKey() });
};
plusRoutes.get("/", async (c) => answer(c, await getDb(), c.get("account")));

// After buying or restoring, while RevenueCat's webhook hasn't come: the server asks RevenueCat itself
// (every ten seconds at most, per person), then answers as GET does.
plusRoutes.post("/sync", async (c) => {
  const me = c.get("account");
  const db = await getDb();
  if (plusConfigured() && !limited(`plus-sync:${me.userId}`, 1, 10_000)) await readAgain(db, me.userId).catch((error) => console.warn("[plus] sync", errorLabel(error)));
  return answer(c, db, me);
});

// Development and the simulator's plus run only (404 in production): what RevenueCat's webhook would
// keep after the app's purchases stand-in buys, restores or lets plus end, so both phones see it.
plusRoutes.post("/dev", async (c) => {
  if (!env.devTools) return c.json({ error: "not_found", message: "Nothing lives at this address." }, 404);
  const { action = "buy", period = "year" } = (await c.req.json().catch(() => ({}))) ?? {};
  const me = c.get("account");
  const db = await getDb();
  const now = new Date();
  let kept = null;
  if (action === "restore") {
    // What the store would find on this Apple ID: a purchase made before (any row with a product).
    [kept] = await db.select().from(entitlements).where(eq(entitlements.userId, me.userId));
    if (!kept?.product) return c.json({ ...(await plusOf(db, me.userId, now)), restored: false });
  }
  const product = kept?.product ?? (period === "month" ? PRODUCTS.monthly : PRODUCTS.yearly);
  const until = action === "end" ? new Date(now.getTime() - 1000) : new Date(now.getTime() + 7 * 86_400_000);
  await keepEntitlement(db, me.userId, {
    entitlements: { plus: { product_identifier: product, expires_date: until.toISOString() } },
    subscriptions: { [product]: { store: "app_store", is_sandbox: true, period_type: action === "end" ? "normal" : "trial" } },
  }, now);
  const space = await currentSpaceOf(db, me.userId, now);
  if (space?.spaceId) await publish(space.spaceId, "plus", { changed: true }).catch(() => {});
  return c.json({ ...(await plusOf(db, me.userId, now)), restored: action === "restore" });
});

export const revenuecatRoutes = new Hono();
revenuecatRoutes.post("/", async (c) => {
  let event = null;
  try {
    event = (await c.req.json())?.event ?? null;
  } catch {
    return c.json({ error: "bad_request" }, 400);
  }
  try {
    const out = await handleWebhook(await getDb(), { header: c.req.header("authorization"), event });
    return c.json(out.body, out.status);
  } catch (error) {
    console.warn("[plus] webhook", errorLabel(error));
    return c.json({ error: "try_again" }, 500);
  }
});
