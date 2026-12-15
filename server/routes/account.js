import { Hono } from "hono";
import { z } from "zod";
import { getDb } from "../db/client.js";
import { accountOf } from "../auth/session.js";
import { AuthError } from "../auth/tokens.js";
import { authenticationOptions } from "../auth/passkeys.js";
import { freshSignIn, freshSignInBody, grantStartOver } from "../auth/reauth.js";
import { accountView, agreeToTerms, appleSubsOf, confirmAge, deleteAccount, exportAccount, updateAccount } from "../lib/account.js";
import { noticeSeen, unseenNotices } from "../lib/moderation.js";
import { uuidParam } from "../lib/ids.js";

// Your account (ACCOUNTS.md sections 5, 7 and 8), behind requireAccount({ adult: false }) (app.js):
// the age question comes before anything else, and deleting or exporting never waits for it.
//
//   GET   /account                        id, time zone, quiet hours, how you sign in
//   PATCH /account                        { tz?, quietHours?: { start, end } | null,
//                                           lockedNotifications?, appLock? }
//   POST  /account/age                    { birthYear, birthdayPassed? } | { declared | affirmed: "adult" | "minor" }
//   POST  /account/delete/options         a passkey challenge for deletion's fresh sign-in
//   POST  /account/delete                 { apple: { identityToken, authorizationCode } } | { passkey }
//   POST  /account/start-over/options     a passkey challenge for starting over's fresh sign-in
//   POST  /account/start-over             the same proof: this device may start over (PUT
//                                         /mls/account-key { startOver }) once, within 5 minutes
//   GET   /account/export                 the account's own records, as JSON
export const accountRoutes = new Hono();

const bad = (c) => c.json({ error: "bad_request", message: "That didn’t look right." }, 400);

accountRoutes.get("/", async (c) => {
  const db = await getDb();
  const { userId } = accountOf(c);
  // "a message from ilov3u" (lists/100 A4, gap 9): the notices not seen yet, oldest first.
  return c.json({ ...(await accountView(db, userId)), notices: await unseenNotices(db, userId) });
});

/** A notice was shown: it isn't sent again (lists/100 A4). */
accountRoutes.post(`/notices/${uuidParam("id")}/seen`, async (c) => {
  const seen = await noticeSeen(await getDb(), accountOf(c).userId, c.req.param("id"));
  return seen ? c.json({ seen: true }) : c.json({ error: "not_found" }, 404);
});

/** The person agreed to the terms in the app's sheet (lists/109 rule 2): stored once, with the time. */
accountRoutes.post("/terms", async (c) => {
  const body = z.object({ version: z.string().min(1).max(80) }).strict().safeParse(await c.req.json().catch(() => null));
  if (!body.success) return bad(c);
  const db = await getDb();
  const result = await agreeToTerms(db, accountOf(c).userId, body.data.version);
  if (result.error === "unpublished") return c.json({ error: "unpublished", message: "This page isn’t published yet." }, 409);
  if (result.error) return c.json({ error: "stale_version", message: "The terms changed a moment ago. Have a look at the new ones." }, 409);
  return c.json(await accountView(db, accountOf(c).userId));
});

const HHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const patchBody = z
  .object({
    tz: z.string().min(1).max(64).optional(),
    quietHours: z.object({ start: HHMM, end: HHMM }).strict().nullable().optional(),
    lockedNotifications: z.boolean().optional(),
    appLock: z.boolean().optional(),
  })
  .strict();
accountRoutes.patch("/", async (c) => {
  const body = patchBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return bad(c);
  const result = await updateAccount(await getDb(), accountOf(c).userId, body.data);
  if (result.error) return c.json({ error: result.error, message: result.error === "bad_tz" ? "That time zone isn’t one we know." : "Quiet hours need a different start and end." }, 400);
  return c.json(await accountView(await getDb(), accountOf(c).userId));
});

accountRoutes.post("/age", async (c) => {
  // A birth year, or (phase 6b) the phone's word from Apple's Declared Age Range: nothing else.
  const body = z
    .union([
      z.object({ birthYear: z.number().int(), birthdayPassed: z.boolean().optional() }).strict(),
      z.object({ declared: z.enum(["adult", "minor"]) }).strict(),
      // #445 A2: the invite's path asks in one tap ("are you 18 or over?"), answered the same way.
      z.object({ affirmed: z.enum(["adult", "minor"]) }).strict().transform(({ affirmed }) => ({ declared: affirmed })),
    ])
    .safeParse(await c.req.json().catch(() => null));
  if (!body.success) return bad(c);
  const result = await confirmAge(await getDb(), accountOf(c).userId, body.data);
  if (result.error) return c.json({ error: result.error, message: "That year doesn’t look right." }, 400);
  if (result.ask) return c.json({ ask: "birthday", message: "Has your birthday this year already passed?" }, 409);
  if (result.underAge) return c.json({ error: "under_age", message: "ilov3u is for people 18 and over, so we can’t make an account for you. Nothing you entered was kept." }, 403);
  return c.json({ ok: true });
});

accountRoutes.post("/delete/options", async (c) => c.json(await authenticationOptions(await getDb(), { userId: accountOf(c).userId })));

accountRoutes.post("/delete", async (c) => {
  const body = freshSignInBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return bad(c);
  const me = accountOf(c);
  const db = await getDb();
  try {
    // QC6 F6: an account that signs in with Apple deletes only after Sign in with Apple again. Its
    // fresh authorization code is what Apple's token revoke takes (App Review 5.1.1(v)); a passkey
    // alone would leave that token unrevoked. Checked before any proof is used up.
    if (body.data.passkey && !body.data.apple && (await appleSubsOf(db, me.userId)).length) {
      return c.json({ error: "apple_reauth_required", message: "Sign in with Apple again to delete your account, so Apple stops ilov3u’s access too." }, 401);
    }
    // A fresh sign-in first: the same Apple ID, or one of this account's passkeys (auth/reauth.js).
    const { appleCode } = await freshSignIn(db, me.userId, body.data);
    return c.json(await deleteAccount(db, me.userId, { appleCode }));
  } catch (error) {
    if (error?.code === "reauth_required") return c.json({ error: "reauth_required", message: "Sign in again to delete your account." }, 401);
    if (error instanceof AuthError) return c.json({ error: error.code }, error.status);
    throw error;
  }
});

// Starting over without the recovery key (ENCRYPTION.md section 4) replaces the account's key and
// signs its other devices out, so it asks for the same fresh sign-in as deletion (owner, phase 3e).
// The proof lets this device start over once, within 5 minutes (a single-use challenge); the core's
// PUT /mls/account-key { startOver } uses it up (routes/delivery.js).
accountRoutes.post("/start-over/options", async (c) => c.json(await authenticationOptions(await getDb(), { userId: accountOf(c).userId })));

accountRoutes.post("/start-over", async (c) => {
  const body = freshSignInBody.safeParse(await c.req.json().catch(() => null));
  if (!body.success) return bad(c);
  const me = accountOf(c);
  if (!me.deviceId) return c.json({ error: "device_required" }, 400);
  const db = await getDb();
  try {
    await freshSignIn(db, me.userId, body.data);
    await grantStartOver(db, me.userId, me.deviceId);
    return c.json({ ok: true, minutes: 5 });
  } catch (error) {
    if (error?.code === "reauth_required") return c.json({ error: "reauth_required", message: "Sign in again to start over." }, 401);
    if (error instanceof AuthError) return c.json({ error: error.code }, error.status);
    throw error;
  }
});

accountRoutes.get("/export", async (c) => {
  c.header("Content-Disposition", 'attachment; filename="ilov3u-account.json"');
  return c.json(await exportAccount(await getDb(), accountOf(c).userId));
});
