// The legal re-check on 8052e14 (#344, ilov3u-legal-v4.zip LEGAL-AUDIT.md) and lists/111, through the
// real API with Sign in with Apple tokens (a local Apple), not the development sign-in:
// - B2 (findings 2 and 6): an Apple account is found whatever its state; sign-in decides. A suspended
//   person reads the suspension's words; Apple's "account deleted" for a suspended one deletes it.
// - B3 (finding 3): an account moderation closes keeps its Apple code scrambled; that Apple account
//   can't start a new one and is told why, with how to appeal. A person's own deletion never blocks.
// - B4: a breach notice reaches suspended accounts (finding 7); the suspended phone is told so
//   itself (finding 8); "info" for one person (16); words required under a hold (17).
// - B5 (finding 9): removal takes all 50 ids a report can name.
// - B6 (finding 5): the website's footer and the "Consumer health data" page.
// - B7 (findings 11 and 12): the address and number are a tap to write or call, with "copy"; no line
//   break after a comma.
// - lists/111 fix 2: a notice to everyone is one INSERT … SELECT whose parameters don't grow with
//   the number of people, in one transaction with its log row. Fix 3: leftover export folders go.
//   Fix 4: act.mjs and the moderation guide say what suspending does to the phone.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash, generateKeyPairSync, randomBytes, randomUUID, sign } from "node:crypto";
import { readFileSync } from "node:fs";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "REPORT_ALERT_URL", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY", "APPLE_CLIENT_IDS"])
  process.env[name] = "";
process.env.NODE_ENV = "test";
process.env.ILOV3U_ENV = "test";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
const OPS_KEY = randomBytes(32).toString("base64url");
process.env.OPS_KEY_SHA256 = createHash("sha256").update(OPS_KEY, "utf8").digest("hex");
const { moderationKeyPair } = await import("./moderation/report-seal.mjs");
process.env.MODERATION_PUBLIC_KEY = moderationKeyPair().publicKey;
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { raw, client } = await testDb();
const schema = await import("../server/db/schema.js");
const { env } = await import("../server/env.js");
const { APPLE_ISSUER, setAppleIo, subHash } = await import("../server/auth/apple.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { BRAND } = await import("../shared/brand.js");
const { CLOSED_BY_US_UNPUBLISHED, CLOSED_BY_US_WORDS, closedByUsWords } = await import("../server/lib/account.js");
const { SUSPENDED_WORDS, SUSPENDED_WORDS_UNPUBLISHED, everyoneNoticeInsert, noticeEveryone, suspendedWords } = await import("../server/lib/moderation.js");
const { FOOTER_LINKS, pageResponse, pageText, renderPage } = await import("../server/pages.js");
const { readEnv } = await import("../server/configuration.js");
const { blocks, withContacts, spans } = await import("../src/lib/legalText.js");
const { REPORT_ITEMS_MAX } = await import("../server/lib/reports.js");
const { actRequest, beforeSending, SUSPEND_WARNING } = await import("./moderation/act.mjs");
const { default: app } = await import("../server/app.js");
app.onError((error) => {
  throw error;
});
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

const call = (route, { method = "GET", auth, body } = {}) => {
  resetLimits();
  return app.request(`/api/${route}`, {
    method,
    headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
};
const answer = async (response, status = 200) => {
  const text = await response.text();
  assert.equal(response.status, status, text);
  return text ? JSON.parse(text) : null;
};
const ops = `Bearer ${OPS_KEY}`;
const act = (route, body = {}) => call(`admin/${route}`, { method: "POST", auth: ops, body });
const PHONE = { platform: "ios", label: "iPhone" };

// A local Apple: its keys, identity tokens for the app, and its server-to-server notifications.
const b64url = (value) => Buffer.from(value).toString("base64url");
const sha256hex = (value) => createHash("sha256").update(value).digest("hex");
const APPLE = generateKeyPairSync("rsa", { modulusLength: 2048 });
const KID = "local-apple-key";
setAppleIo({
  fetch: async (url) => {
    if (url === "https://appleid.apple.com/auth/keys") return Response.json({ keys: [{ ...APPLE.publicKey.export({ format: "jwk" }), kid: KID, alg: "RS256", use: "sig" }] });
    return new Response(null, { status: 404 });
  },
});
const seconds = () => Math.floor(Date.now() / 1000);
const jwt = (claims) => {
  const signed = `${b64url(JSON.stringify({ alg: "RS256", kid: KID }))}.${b64url(JSON.stringify(claims))}`;
  return `${signed}.${sign("RSA-SHA256", Buffer.from(signed), APPLE.privateKey).toString("base64url")}`;
};
async function apple(sub) {
  const { nonce } = await answer(await call("auth/apple/nonce", { method: "POST", body: {} }));
  const identityToken = jwt({ iss: APPLE_ISSUER, aud: BRAND.bundleId, sub, nonce: sha256hex(nonce), iat: seconds(), exp: seconds() + 600 });
  return call("auth/apple", { method: "POST", body: { identityToken, device: PHONE } });
}
const appleEvent = (sub, type) => call("auth/apple/notifications", { method: "POST", body: { payload: jwt({ iss: APPLE_ISSUER, aud: BRAND.bundleId, iat: seconds(), exp: seconds() + 600, events: JSON.stringify({ type, sub, event_time: Date.now() }) }) } });
/** A new person by Apple: { sub, userId, auth, refreshToken }. */
async function applePerson() {
  const sub = `001234.${randomBytes(12).toString("hex")}.0101`;
  const made = await answer(await apple(sub), 201);
  const auth = `Bearer ${made.accessToken}`;
  await answer(await call("account/age", { method: "POST", auth, body: { declared: "adult" } }));
  return { sub, ...made, auth };
}
async function couple() {
  const a = await applePerson();
  const b = await applePerson();
  const id = randomBytes(16).toString("hex");
  const blob = (text) => Buffer.from(text).toString("base64");
  await answer(await call("invites", { method: "POST", auth: a.auth, body: { id, card: blob("card"), offer: blob("offer") } }), 201);
  const { spaceId } = await answer(await call(`invites/${id}/accept`, { method: "POST", auth: b.auth, body: { reply: blob("reply") } }));
  return { a, b, spaceId };
}
const fileReport = (who, about, itemIds = [], reason = "harassment") =>
  call("reports", { method: "POST", auth: who.auth, body: { reportedId: about.userId, reason, itemIds, files: [], sealed: Buffer.concat([Buffer.from([1]), randomBytes(200)]).toString("base64") } });
const userRow = async (id) => (await raw.select().from(schema.users).where(eq(schema.users.id, id)))[0] ?? null;
const count = async (table) => (await raw.select().from(table)).length;

test("B2 (findings 2 and 6): a suspended Apple account reads its suspension's words, not 'closed'", async () => {
  const { a, b } = await couple();
  await answer(await act(`accounts/${b.userId}/suspend`, {}));
  const refused = await answer(await apple(b.sub), 403);
  assert.deepEqual([refused.error, refused.message], ["account_suspended", SUSPENDED_WORDS]);
  assert.deepEqual(refused.notices, []);
  // Nothing new was made for it: the same account, no second one.
  assert.equal((await raw.select().from(schema.userIdentities).where(eq(schema.userIdentities.appleSub, b.sub))).length, 1);
  // Lifted: the same Apple account signs in to the same account.
  await answer(await act(`accounts/${b.userId}/unsuspend`, {}));
  const back = await answer(await apple(b.sub));
  assert.equal(back.userId, b.userId);
  assert.equal(back.newAccount, false);
  // Finding 6: Apple's "account deleted" for a suspended account deletes it, and its space closes.
  await answer(await act(`accounts/${a.userId}/suspend`, {}));
  await answer(await appleEvent(a.sub, "account-delete"));
  assert.ok(["deleting", undefined].includes((await userRow(a.userId))?.status), "deleting or gone");
  const { space } = await answer(await call("space", { auth: `Bearer ${back.accessToken}` }));
  assert.equal(space.status, "closing", "the suspended person's space closed with the deletion");
  // Consent revoked for a suspended account: found too (its devices are already signed out).
  const c = await applePerson();
  await answer(await act(`accounts/${c.userId}/suspend`, {}));
  await answer(await appleEvent(c.sub, "consent-revoked"));
});

test("B4 (finding 8): a suspended phone is told so itself; its refresh says suspended", async () => {
  // #352: a plain suspension waits (403, the token untouched: test-suspend-waits.mjs); an erase
  // signs the phone out, saying it's suspended.
  const w = await applePerson();
  await answer(await act(`accounts/${w.userId}/suspend`, {}));
  const waiting = await answer(await call("auth/refresh", { method: "POST", body: { refreshToken: w.refreshToken } }), 403);
  assert.deepEqual([waiting.error, waiting.suspended, waiting.revoked], ["account_suspended", true, undefined]);
  const p = await applePerson();
  await answer(await act(`accounts/${p.userId}/suspend`, { erase: true }));
  const refused = await answer(await call("auth/refresh", { method: "POST", body: { refreshToken: p.refreshToken } }), 401);
  assert.deepEqual([refused.error, refused.revoked, refused.suspended], ["signed_out", true, true]);
  // Any other revoked device: no suspended flag.
  const q = await applePerson();
  await answer(await call("auth/signout", { method: "POST", auth: q.auth, body: {} }));
  const other = await answer(await call("auth/refresh", { method: "POST", body: { refreshToken: q.refreshToken } }), 401);
  assert.equal(other.suspended, undefined);
  // The app maps an erase to its own words (lib/api.js), and erases what the phone kept (fix 4).
  // #359 2a: the decision is lib/keptSession.js refusalOf now, only for our own answer.
  assert.match(read("src/lib/keptSession.js"), /return data\.expired \? "expired" : data\.revoked && data\.suspended \? "suspended" : "revoked";/);
  assert.match(read("src/lib/api.js"), /const reason = refusal;\s*setSessionTokens\(null, \{ reason \}\);/);
  assert.match(read("src/lib/session.js"), /if \(reason === "revoked" \|\| reason === "suspended"\) await wipeThisPhone\(user, \{ coreStore: !\(await storeKeptForSomeoneElse\(user\)\) \}\);/);
  const signIn = read("src/shared/opening/AppSignIn.jsx");
  assert.match(signIn, /suspended: \{\s*title: "your account is paused",\s*line: "ilov3u paused this account after a report, so this phone was signed out and what it kept here was removed\. sign in to read our message\.",/);
});

test("B3 (finding 3): an account moderation closes can't come straight back; one's own deletion can", async () => {
  const { a, b } = await couple();
  const closed = await answer(await act(`accounts/${b.userId}/close`, {}));
  assert.equal(closed.appleSignIns, 1);
  const [kept] = await raw.select().from(schema.closedAppleAccounts).where(eq(schema.closedAppleAccounts.subHash, subHash(b.sub)));
  assert.ok(kept, "the scrambled Apple code is kept");
  assert.equal(JSON.stringify(await raw.select().from(schema.closedAppleAccounts)).includes(b.sub), false, "never the code itself");
  const users = await count(schema.users);
  const identities = await count(schema.userIdentities);
  const refused = await answer(await apple(b.sub), 403);
  assert.deepEqual([refused.error, refused.message], ["account_closed_by_us", CLOSED_BY_US_WORDS]);
  assert.match(refused.message, /closed for breaking our terms/);
  assert.match(refused.message, /if you think we got it wrong, write to us/, "how to appeal");
  assert.deepEqual([await count(schema.users), await count(schema.userIdentities)], [users, identities], "nothing written");
  // With the contact address set, the words carry it.
  const saved = env.legal;
  env.legal = { ...(saved ?? {}), contactEmail: "hello@example.invalid" };
  assert.match(closedByUsWords(), /write to us and we’ll look again: hello@example\.invalid\.$/);
  env.legal = saved;
  // #359: without an address, the help & contact page is named only once it's published, in the app's name for it.
  assert.match(closedByUsWords(env, { published: true }), /the address is on the help & contact page\.$/);
  assert.equal(closedByUsWords({ ...env, legal: {} }, { published: false }), CLOSED_BY_US_UNPUBLISHED);
  assert.doesNotMatch(CLOSED_BY_US_UNPUBLISHED, /help|contact|page/);
  const fallback = read("src/shared/opening/AppSignIn.jsx").match(/export const CLOSED_BY_US = "([^"]+)";/)[1];
  assert.doesNotMatch(fallback, /help|page/, "the app's own fallback can't know, so it names no page");
  // A person's own deletion never blocks: the same Apple account starts again.
  const { deleteAccount } = await import("../server/lib/account.js");
  await deleteAccount(raw, a.userId, { reason: "requested" });
  const again = await answer(await apple(a.sub), 201);
  assert.equal(again.newAccount, true);
  assert.notEqual(again.userId, a.userId);
  assert.equal((await raw.select().from(schema.closedAppleAccounts).where(eq(schema.closedAppleAccounts.subHash, subHash(a.sub)))).length, 0);
  // The app says it in the server's words.
  assert.match(read("src/shared/opening/AppSignIn.jsx"), /if \(error\.code === "account_closed_by_us"\) return error\.message \|\| CLOSED_BY_US;/);
});

test("B4 (finding 7): a breach notice reaches suspended accounts, at sign-in and after the lift; an update doesn't", async () => {
  const p = await applePerson();
  await answer(await act(`accounts/${p.userId}/suspend`, {}));
  await answer(await act("notices", { kind: "update", text: "from 1 march our terms change." }));
  const sent = await answer(await act("notices", { kind: "breach", text: "we found a problem with our server and fixed it." }));
  const mine = await raw.select().from(schema.accountNotices).where(eq(schema.accountNotices.userId, p.userId));
  assert.deepEqual(mine.filter((n) => n.kind !== "suspension").map((n) => n.kind), ["breach"]);
  assert.ok(sent.people >= 1);
  const refused = await answer(await apple(p.sub), 403);
  assert.equal(refused.error, "account_suspended");
  assert.deepEqual(refused.notices.map((n) => [n.kind, n.text]), [["breach", "we found a problem with our server and fixed it."]]);
  await answer(await act(`accounts/${p.userId}/unsuspend`, {}));
  const back = await answer(await apple(p.sub));
  const view = await answer(await call("account", { auth: `Bearer ${back.accessToken}` }));
  assert.deepEqual(view.notices.map((n) => n.kind), ["breach"], "still unseen: the app shows it once lifted");
  assert.match(read("src/shared/opening/AppSignIn.jsx"), /problem\?\.code === "account_suspended" && Array\.isArray\(problem\.body\?\.notices\)/);
});

test("B4 (finding 16): 'info' for one person is its own notice, logged as one, never as a warning", async () => {
  const { a, b } = await couple();
  const report = await answer(await fileReport(a, b), 201);
  await answer(await act(`accounts/${a.userId}/notice`, { text: "" }), 400);
  const sent = await answer(await act(`accounts/${a.userId}/notice`, { reportId: report.id, text: "thank you for your report. we’ve acted on it." }));
  const view = await answer(await call("account", { auth: a.auth }));
  assert.deepEqual(view.notices.map((n) => [n.id, n.kind]), [[sent.notice, "info"]]);
  const actions = await raw.select().from(schema.moderationActions).where(eq(schema.moderationActions.reportId, report.id));
  assert.deepEqual(actions.map((r) => [r.action, r.userId]), [["notice_info", a.userId]]);
  assert.deepEqual(actRequest(["info", a.userId, "--text", "thanks"]), { route: `accounts/${a.userId}/notice`, body: { text: "thanks" }, yes: false });
  assert.throws(() => actRequest(["info", a.userId]), /info needs --text/);
});

test("B4 (finding 17): under a legal hold, a suspension needs the operator's own words", async () => {
  const { a, b, spaceId } = await couple();
  const report = await answer(await fileReport(a, b, [], "minor_safety"), 201);
  await answer(await call("admin/holds", { method: "POST", auth: ops, body: { reportId: report.id, reason: "ncmec" } }), 201);
  assert.equal((await answer(await act(`accounts/${b.userId}/suspend`, { reportId: report.id }), 400)).error, "words_needed");
  assert.equal((await userRow(b.userId)).status, "active", "nothing happened");
  // A hold on the person or their space counts too, with or without the report named.
  assert.equal((await answer(await act(`accounts/${b.userId}/suspend`, {}), 400)).error, "words_needed");
  await answer(await act(`accounts/${b.userId}/suspend`, { reportId: report.id, text: "your account is paused while we look into something." }));
  const refused = await answer(await apple(b.sub), 403);
  assert.equal(refused.message, "your account is paused while we look into something.");
  // Without a hold the default words still do.
  const c = await couple();
  await answer(await act(`accounts/${c.b.userId}/suspend`, {}));
  assert.ok(spaceId);
  // The tool says what suspending does to the phone (lists/111 fix 4; #352: nothing is lost) before
  // it sends.
  const said = [];
  await beforeSending(actRequest(["suspend", c.a.userId]), { say: (line) => said.push(line) });
  assert.deepEqual(said, [SUSPEND_WARNING]);
  assert.match(SUSPEND_WARNING, /suspending revokes nothing/);
});

test("B5 (finding 9): removal takes all the ids a report can name in one call", async () => {
  const { a, b } = await couple();
  const ids = Array.from({ length: REPORT_ITEMS_MAX }, () => randomUUID());
  const report = await answer(await fileReport(a, b, ids), 201);
  const removed = await answer(await act(`reports/${report.id}/remove`, { itemIds: ids }));
  assert.equal(removed.missing.length + removed.removed.length + removed.already.length, REPORT_ITEMS_MAX);
  assert.equal(REPORT_ITEMS_MAX, 50);
  await answer(await act(`reports/${report.id}/remove`, { itemIds: [...ids, randomUUID()] }), 400);
  assert.match(read("server/routes/safety.js"), /itemIds: z\.array\(z\.string\(\)\.uuid\(\)\)\.max\(REPORT_ITEMS_MAX\)/);
});

test("lists/111 fix 2: a notice to everyone is one INSERT … SELECT; its parameters don't grow with the people", async () => {
  const statements = [];
  const watched = drizzle({ client, schema, logger: { logQuery: (query, params) => statements.push({ query, params }) } });
  const insertsFor = async (n) => {
    const extra = Array.from({ length: n }, () => ({ id: randomUUID() }));
    await raw.insert(schema.users).values(extra);
    statements.length = 0;
    const result = await noticeEveryone(watched, { kind: "update", text: "our pages changed." });
    const inserts = statements.filter((s) => /^insert into "account_notices"/i.test(s.query));
    assert.equal(inserts.length, 1, "one statement");
    assert.match(inserts[0].query, /insert into "account_notices" \("id", "user_id", "kind", "text", "created_at", "seen_at"\) select/i);
    const logged = statements.findIndex((s) => /^insert into "moderation_actions"/i.test(s.query));
    assert.ok(logged > statements.indexOf(inserts[0]), "its log row in the same transaction");
    return { params: inserts[0].params.length, people: result.people };
  };
  const few = await insertsFor(2);
  const many = await insertsFor(300);
  assert.equal(few.params, many.params, "the same parameters for 2 or 300 more people");
  assert.ok(few.params <= 5, `${few.params} parameters`);
  assert.equal(many.people - few.people, 300);
  // The builder itself: kind, text, time and statuses only.
  const built = everyoneNoticeInsert(raw, { kind: "breach", text: "x", now: new Date() }).toSQL();
  assert.deepEqual(built.params.slice(0, 2), ["breach", "x"]);
  assert.ok(built.params.includes("suspended"), "a breach reaches suspended accounts");
  assert.ok(!everyoneNoticeInsert(raw, { kind: "update", text: "x", now: new Date() }).toSQL().params.includes("suspended"));
  // Bad kinds and words are still refused.
  await answer(await act("notices", { kind: "warning", text: "x" }), 400);
  await answer(await act("notices", { kind: "breach", text: 'we said "sorry"' }), 400);
});

test("B6 (finding 5): every website page's footer has the two links; the health page is LEGAL-IN-APP.md 7.4", async () => {
  const VALUES = { LEGAL_OWNER_NAME: "Rowan Example", LEGAL_POSTAL_ADDRESS: "1 Test Lane", LEGAL_CONTACT_EMAIL: "hello@example.invalid", LEGAL_CONTACT_PHONE: "+1 555 0100", LEGAL_US_STATE: "Delaware", LEGAL_EFFECTIVE_DATE: "1 January 2027", LEGAL_BACKUP_RETENTION: "7 days" };
  const config = { ...readEnv({ ILOV3U_ENV: "production", NODE_ENV: "production", ...VALUES }), isProd: true };
  assert.deepEqual(FOOTER_LINKS.map((l) => [l.href, l.label]), [["/terms#7", "Remove an intimate picture"], ["/health-data", "Consumer health data"]]);
  for (const name of ["privacy", "terms", "support", "health-data"]) {
    const html = renderPage(name, { config });
    assert.match(html, /<footer><nav aria-label="more from ilov3u"><a href="\/terms#7">Remove an intimate picture<\/a><a href="\/health-data"( aria-current="page")?>Consumer health data<\/a><\/nav><p>ilov3u\.love<\/p><\/footer>/, name);
  }
  assert.match(renderPage("terms", { config }), /<h2 id="7">7\. /, "terms section 7 has its address");
  // The health page: its own, word for word, filled, never in the top row.
  const health = renderPage("health-data", { config });
  assert.match(health, /<h1>Consumer health data<\/h1>/);
  assert.match(health, /<a href="mailto:hello@example\.invalid">hello@example\.invalid<\/a>/);
  assert.doesNotMatch(health, /&lt;app contact/);
  assert.doesNotMatch(health.split("<footer>")[0].split("</nav>")[0], /health-data/, "not in the top row");
  assert.equal(pageResponse("/health-data", { config }).status, 200);
  assert.equal(pageResponse("/health-data", { config: { ...config, legal: { ...config.legal, contactPhone: "" } } }).status, 503);
  const audit = read("server/content/pages/health-data.md");
  assert.equal(createHash("sha256").update(audit).digest("hex"), "7413bedfce6fb5fdfd088d60733ff43ec89ff4993aeb881db24fdd5f50744f40", "LEGAL-IN-APP.md 7.4's text, as copied");
  assert.match(audit, /^# Consumer health data\n\nThis page is for people in Washington, and in other US states with similar laws\.\n/);
  assert.match(audit, /You can also complain to the Washington State Attorney General at atg\.wa\.gov\.\n$/);
});

test("B7 (findings 11 and 12): the address and number are a tap to write or call, with copy; a comma never breaks a line", () => {
  const config = { ...readEnv({ ILOV3U_ENV: "development", NODE_ENV: "development", LEGAL_CONTACT_EMAIL: "hello@example.invalid", LEGAL_CONTACT_PHONE: "+1 555 0100" }) };
  const page = pageText("support", { config });
  assert.deepEqual(page.contact, { email: "hello@example.invalid", phone: "+1 555 0100" });
  assert.deepEqual(pageText("support", { config: { ...config, legal: { ...config.legal, contactEmail: "not an address", contactPhone: "" } } }).contact, {}, "only well-formed values");
  const marked = withContacts(spans("**Email:** hello@example.invalid. We reply."), page.contact);
  assert.deepEqual(marked.map((s) => [s.text, s.contact ?? null, s.href ?? null]), [
    ["Email:", null, null],
    [" ", null, null],
    ["hello@example.invalid", "email", "mailto:hello@example.invalid"],
    [". We reply.", null, null],
  ]);
  assert.deepEqual(withContacts(spans("Phone: +1 555 0100"), page.contact).at(-1), { text: "+1 555 0100", bold: false, contact: "phone", href: "tel:+15550100" });
  assert.deepEqual(withContacts(spans("nothing here"), {}), spans("nothing here"));
  const sheet = read("src/world/legal/LegalSheet.jsx");
  assert.match(sheet, /<a className="legal__contact-link" href=\{span\.href\}/);
  assert.match(sheet, /navigator\.clipboard\.writeText\(span\.text\)/);
  assert.match(sheet, /\{copied \? "copied ♡" : "copy"\}/);
  // Finding 12: a paragraph's line that ends with a comma joins the next one.
  const [p] = blocks("We keep your data safe,\nand we never sell it.\nEmail: x\n");
  assert.deepEqual(p.lines.map((l) => l.map((s) => s.text).join("")), ["We keep your data safe, and we never sell it.", "Email: x"]);
});

test("lists/111 fix 3: every leftover export folder goes at launch, sign-out and wipe; the zip is protected", () => {
  const swift = read("ios/App/App/CorePlugin.swift");
  assert.match(swift, /override public func load\(\) \{\s*CorePlugin\.current = self\s*\/\/[^\n]*\n\s*exportQueue\.async \{ CorePlugin\.forgetExports\(\) \}/);
  assert.match(swift, /try host\.signOut\(\)\s*PartnerAvatarStore\.shared\?\.forget\(\)\s*CorePlugin\.forgetExports\(\)/);
  assert.match(swift, /CoreHost\.eraseStore\(config: \.app\(apiBase: apiBase\), accountId: accountId\)\s*MediaScheme\.forgetAll\(\)\s*CorePlugin\.forgetExports\(\)/);
  assert.match(swift, /static let exportPrefix = "export-"/);
  assert.match(swift, /for name in names where name\.hasPrefix\(exportPrefix\) \{\s*try\? fm\.removeItem/);
  assert.match(swift, /try fm\.setAttributes\(protected, ofItemAtPath: zip\.path\)/);
  assert.match(swift, /try fm\.createDirectory\(at: root, withIntermediateDirectories: true, attributes: protected\)/);
});

test("lists/111 fix 4: act.mjs's help and the moderation guide say what suspending does to the phone, and the way back", () => {
  const help = read("scripts/moderation/act.mjs");
  assert.match(help, /WHAT SUSPENDING DOES TO THE PHONE \(lists\/111 fix 4, #352\)/);
  for (const words of ["their recovery code", "another of their own phones", "their partner: \"start over\""]) assert.ok(help.includes(words), words);
  const guide = read("scripts/moderation/README.md");
  assert.match(guide, /## Suspending/);
  assert.match(guide, /each phone erases what it kept when it next connects/);
  assert.match(guide, /With none of these, they see only what's new from then on\. Their partner keeps the history\./);
});

test("#359 (lists/113): the suspension words name help & contact only once it's published; the help rows wait for it too", () => {
  assert.equal(suspendedWords({ published: true }), SUSPENDED_WORDS);
  assert.match(SUSPENDED_WORDS, /the address is on the help & contact page\.$/);
  assert.equal(suspendedWords({ published: false }), SUSPENDED_WORDS_UNPUBLISHED);
  assert.doesNotMatch(SUSPENDED_WORDS_UNPUBLISHED, /page|support|help|address/);
  assert.ok(SUSPENDED_WORDS.startsWith(SUSPENDED_WORDS_UNPUBLISHED), "the same words, the page added");
  // Read when shown, so a suspension from before the page was published names it afterwards.
  const moderation = read("server/lib/moderation.js");
  assert.match(moderation, /return !row\?\.text \|\| DEFAULT_SUSPENDED\.has\(row\.text\) \? suspendedWords\(\) : row\.text;/);
  assert.doesNotMatch(moderation.replace(/const SUSPENDED_WORDS_BUILD7 = .*$/m, ""), /the support page/);
  // The app's help rows: none while help is unpublished (PageRows, the legal screen, the steps' list).
  const screens = read("src/world/me/AccountScreens.jsx");
  assert.match(screens, /const shown = links\.filter\(\(l\) => pages\[l\.name\]\);/);
  assert.match(screens, /\{pages\.support && <Row onClick=\{\(\) => setPage\("support"\)\}/);
  assert.match(read("src/world/onboarding/StepLinks.jsx"), /\.\.\.\(pages\.support \? \[\{ name: "support", hint: "contact us, and how things work" \}\] : \[\]\),/);
});
