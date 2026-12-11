// Quizzes for each other, through the real API and the rules in
// server/lib/quizzes.js: both directions, both modes, scores, streaks across local days, and app
// test mode never reaching Partner A.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createECDH, randomBytes, randomUUID } from "node:crypto";
import { drizzle } from "drizzle-orm/pglite";
import webpush from "web-push";
import * as schema from "../server/db/schema.js";
import { PEOPLE, SEEDED_SPACE_ID, SEEDED_USERS, seatPeople, testDb } from "./test-support/db.mjs";
import { bearer } from "./test-support/session.mjs";
import { ownFiles, ref, refsOf } from "./test-support/media.mjs";
const ME = seatPeople();
const A = PEOPLE.partnerA;
const B = PEOPLE.partnerB;
// The tests still say who by the passphrase each of them signs in with.
const P = { partnerA: ME.a, partnerB: ME.b };
const ROLE_OF = { [A]: "partnerA", [B]: "partnerB" };

for (const name of ["DATABASE_URL", "kData_DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VITE_VAPID_PUBLIC_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY", "KLIPY_APP_KEY"])
  process.env[name] = "";
const phrases = { partnerA: randomBytes(12).toString("hex"), partnerB: randomBytes(12).toString("hex") };
// Real web push keys, so the API's own notifications are attempted (to subscriptions on a closed
// local port) and each subscription records whether anything was sent its way.
const vapid = webpush.generateVAPIDKeys();
process.env.VAPID_PUBLIC_KEY = vapid.publicKey;
process.env.VAPID_PRIVATE_KEY = vapid.privateKey;
process.env.VAPID_SUBJECT = "mailto:test@ilov3u.love";
// These tests check delivery to partner A's phone, which is paused while the website is closed (shared/siteClosed.js).
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
// Production refuses to start without these (QC6 F2); a test that sets one itself keeps its own.
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
// Production needs a database address to start (server/env.js); never connected: testDb() hands the server its own.
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { client, raw, db } = await testDb();
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
const quizzes = await import("../server/lib/quizzes.js");
const { setTestMode } = await import("../server/lib/appTestMode.js");
const { signIn } = await import("./test-support/session.mjs");
const { env } = await import("../server/env.js");
const stock = await import("../shared/stockPhotos.js");
app.onError((error) => {
  throw error;
});

// Whose each session is: a phone stores a file's sealed item (with its stored objects) before a
// feature names it (phase 4c: the server takes only the writer's own file items; test-media-refs).
const owners = new Map();
async function request(route, { method = "GET", auth, body, headers = {} } = {}) {
  if (method !== "GET" && owners.has(auth)) await ownFiles(db, owners.get(auth), refsOf(body));
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](
    new Request(rewritten, {
      method,
      headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }), ...headers },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};
const unlock = async (role) => {
  const auth = await bearer(role);
  owners.set(auth, PEOPLE[role]);
  return auth;
};

const ramen = {
  mode: "me",
  question: "  what's my   comfort food? ",
  choices: [
    { emoji: "🍜", text: "ramen" },
    { emoji: "🍣", text: "sushi" },
    { emoji: "🍓", text: "" },
  ],
  answer: 0,
};
const quiz = (overrides = {}) => ({ clientId: randomUUID(), ...ramen, ...overrides });
const post = (auth, body, status = 201) => request("me/quizzes", { method: "POST", auth, body }).then((r) => json(r, status));
const answer = (auth, id, choice, status = 200) => request(`me/quizzes/${id}/answer`, { method: "POST", auth, body: { choice } }).then((r) => json(r, status));
const at = (iso) => new Date(iso);

// Notifications the rules hand to the push service, captured instead of sent.
function recorder() {
  const sent = [];
  const send = async (_db, message, options) => {
    sent.push({ message, role: ROLE_OF[options.userId] });
    return { sent: 1, targets: 1 };
  };
  return { sent, send };
}

async function clearQuizzes() {
  await client.query("DELETE FROM kv WHERE key LIKE 'quiz:item:%'");
}

try {
  const her = await unlock("partnerA");
  const partnerB = await unlock("partnerB");

  await test("Only the two of them can open quizzes", async () => {
    assert.equal((await request("me/quizzes")).status, 401);
    assert.equal((await request("me/quizzes", { method: "POST", body: quiz() })).status, 401);
    const empty = await json(await request("me/quizzes", { auth: her }));
    assert.deepEqual([empty.me, empty.waiting, empty.sent, empty.history, empty.testMode], [A, [], [], [], false]);
    assert.deepEqual(empty.names, { [B]: "your partner", [A]: "your partner" });
  });

  await test("Only well-formed quizzes get through, with a friendly reason", async () => {
    const reject = async (body, pattern) => {
      const error = await post(partnerB, body, 400);
      assert.match(error.message, pattern);
    };
    await reject(quiz({ question: "   " }), /Write a question/);
    await reject(quiz({ question: "x".repeat(161) }), /up to 160/);
    await reject(quiz({ choices: [{ emoji: "🍜", text: "ramen" }] }), /2 to 4 answers/);
    await reject(quiz({ choices: Array.from({ length: 5 }, (_, i) => ({ emoji: "🍜", text: `r${i}` })) }), /2 to 4 answers/);
    await reject(quiz({ choices: [{ emoji: "ab", text: "ramen" }, { emoji: "🍣", text: "sushi" }] }), /one emoji/);
    await reject(quiz({ choices: [{ emoji: "🍜🍣", text: "both" }, { emoji: "🍣", text: "sushi" }] }), /one emoji/);
    await reject(quiz({ choices: [{ emoji: "🍜", text: "Ramen" }, { emoji: "🍜", text: "ramen " }] }), /the same/);
    await reject(quiz({ answer: 3 }), /right answer/);
    await reject(quiz({ choices: [{ emoji: "🍜", text: "x".repeat(41) }, { emoji: "🍣" }] }), /up to 40/);
    await reject(quiz({ image: { kind: "upload", url: "https://evil.example/x.png" } }), /picture/);
    await reject(quiz({ image: { kind: "upload", url: "/api/uploads/media?path=spaces%2F5eed0000-0000-4000-8000-000000000000%2Fchat%2Fx.webp" } }), /picture/);
    await reject(quiz({ mode: "them" }), /couldn’t be sent/);
    // Flags, keycaps, skin tones and ZWJ families are one emoji each.
    for (const emoji of ["🇸🇬", "1️⃣", "👍🏽", "👩‍❤️‍👨", "❤️"]) assert.equal(quizzes.isOneEmoji(emoji), true, emoji);
    for (const emoji of ["", "a", "🍜🍜", "♡♡"]) assert.equal(quizzes.isOneEmoji(emoji), false, emoji);
  });

  await test("Stock photos: only licences that allow commercial use and changes; no NC, no ND", async () => {
    const credit = (license) => ({
      id: randomUUID(),
      title: "Two cups",
      creator: "A photographer",
      creatorUrl: "https://example.org/someone",
      license,
      licenseVersion: license === "cc0" || license === "pdm" ? "1.0" : "2.0",
      licenseUrl: null,
      source: "Flickr",
      landingUrl: "https://example.org/photo",
    });
    const stockQuiz = (license) => quiz({ image: { kind: "stock", url: ref("quizzes/2.webp"), width: 1200, height: 800, credit: credit(license) } });
    assert.deepEqual(quizzes.LICENSES, ["cc0", "pdm", "by", "by-sa"]);
    for (const license of ["by-nc", "by-nc-sa", "by-nd", "by-nc-nd", "nc", "nd", "sampling+"]) {
      const error = await post(partnerB, stockQuiz(license), 400);
      assert.match(error.message, /picture/, license);
    }
    for (const license of ["cc0", "pdm", "by", "by-sa"]) {
      const sent = await post(partnerB, stockQuiz(license));
      // The credit BY asks for reaches the card: title, creator, licence and source.
      assert.deepEqual([sent.image.credit.license, sent.image.credit.creator, sent.image.credit.title, sent.image.credit.source], [license, "A photographer", "Two cups", "Flickr"], license);
      await request(`me/quizzes/${sent.id}`, { method: "DELETE", auth: partnerB });
    }
    // The phone asks Openverse for the same four licences, and drops anything else it's sent.
    const params = stock.openverseParams("cats", { source: "flickr", page: 2, pageSize: 20 });
    assert.equal(params.get("license_type"), "commercial,modification");
    assert.equal(params.get("license"), null);
    for (const license of ["by-nc", "by-nc-sa", "by-nd", "by-nc-nd"]) assert.equal(stock.isStockLicense(license), false, license);
    const phone = readFileSync(new URL("../src/world/play/quizzes/openverse.js", import.meta.url), "utf8");
    assert.match(phone, /openverseParams\(/);
    assert.match(phone, /isStockLicense\(item\.license\)/);
    assert.doesNotMatch(phone, /by-nc|by-nd/);
    // The credit links to the licence's deed.
    assert.equal(stock.licenseLink(credit("by")), "https://creativecommons.org/licenses/by/2.0/");
    assert.equal(stock.licenseLink(credit("cc0")), "https://creativecommons.org/publicdomain/zero/1.0/");
    assert.equal(stock.licenseLink({ ...credit("by-sa"), licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/" }), "https://creativecommons.org/licenses/by-sa/3.0/");
    assert.equal(stock.licenseLink(credit("by-nc")), null);
    await clearQuizzes();
  });

  await test("Partner B → Partner A, about me: partner A guesses without ever being sent the answer", async () => {
    await clearQuizzes();
    const sent = await post(partnerB, quiz({ image: { kind: "upload", url: ref("quizzes/1.webp"), width: 900, height: 1200 } }));
    assert.equal(sent.question, "what's my comfort food?");
    assert.deepEqual(sent.choices.map((c) => c.id), ["a", "b", "c"]);
    assert.deepEqual([sent.answer, sent.mine, sent.canAnswer, sent.to], ["a", true, false, A]);

    const mine = await json(await request("me/quizzes", { auth: her }));
    assert.equal(mine.waiting.length, 1);
    const waiting = mine.waiting[0];
    assert.deepEqual([waiting.answer, waiting.canAnswer, waiting.mine], [null, true, false]);
    assert(!JSON.stringify(mine).includes('"answer":"a"'), "the right answer never reaches her before she answers");
    const one = await json(await request(`me/quizzes/${sent.id}`, { auth: her }));
    assert.equal(one.answer, null);
    assert.equal((await json(await request("me/quizzes", { auth: partnerB }))).sent.length, 1);

    // Partner B can't answer partner B's own (real) quiz; a wrong letter is refused.
    await answer(partnerB, sent.id, "a", 403);
    await answer(her, sent.id, "z", 400);

    const revealed = await answer(her, sent.id, "a");
    assert.deepEqual([revealed.result, revealed.answer, revealed.reply.choice], ["right", "a", "a"]);
    // A retry of the same answer is fine; changing it afterwards isn't.
    assert.equal((await answer(her, sent.id, "a")).result, "right");
    await answer(her, sent.id, "b", 409);

    const after = await json(await request("me/quizzes", { auth: partnerB }));
    assert.deepEqual([after.sent.length, after.results.length, after.history.length], [0, 1, 1]);
    await json(await request(`me/quizzes/${sent.id}/seen`, { method: "POST", auth: partnerB, body: {} }));
    assert.equal((await json(await request("me/quizzes", { auth: partnerB }))).results.length, 0);
    assert.equal((await json(await request(`me/quizzes/${sent.id}`, { method: "DELETE", auth: partnerB }), 409)).error, "conflict", "answered quizzes stay in the history");
  });

  await test("Partner A → Partner B, about us: the same pick means they're in sync", async () => {
    await clearQuizzes();
    const us = await post(her, quiz({ mode: "us", question: "where should our next date be?", answer: 1, choices: [{ emoji: "🏖️", text: "beach" }, { emoji: "🎡", text: "fair" }] }));
    assert.equal(us.to, B);
    const waiting = (await json(await request("me/quizzes", { auth: partnerB }))).waiting;
    assert.deepEqual([waiting.length, waiting[0].answer], [1, null], "her own pick stays hidden until he answers");
    assert.equal((await answer(partnerB, us.id, "b")).result, "match");

    const differ = await post(her, quiz({ mode: "us", question: "cats or dogs?", answer: 0, choices: [{ emoji: "🐱" }, { emoji: "🐶" }] }));
    assert.equal((await answer(partnerB, differ.id, "b")).result, "differ");

    const stats = (await json(await request("me/quizzes", { auth: her }))).stats;
    assert.equal(stats.sync, 1);
    assert.equal(stats[A].points, 1, "being in sync counts for both of them");
    assert.equal(stats[B].points, 1);
  });

  await test("Notifications: the other one hears about a new quiz, the sender about the answer", async () => {
    await clearQuizzes();
    const { sent, send } = recorder();
    const made = await quizzes.createQuiz(db, P.partnerA, quiz({ question: "what's my favourite colour?", choices: [{ emoji: "💜", text: "lilac" }, { emoji: "🩷", text: "pink" }] }), { send });
    assert.deepEqual(sent.at(-1), {
      role: "partnerB",
      message: { title: "your partner sent you a quiz question ♡", body: "“what's my favourite colour?”  💜 🩷", navigate: `/world/play/quizzes?open=${made.id}`, kind: "quiz", threadId: "quizzes" },
    });
    await quizzes.answerQuiz(db, P.partnerB, made.id, { choice: "b" }, { send });
    assert.equal(sent.at(-1).role, "partnerA");
    assert.equal(sent.at(-1).message.title, "your partner answered your quiz ♡");
    assert.match(sent.at(-1).message.body, /guessed 🩷, so close ♡$/);

    const back = await quizzes.createQuiz(db, P.partnerB, quiz(), { send });
    assert.equal(sent.at(-1).role, "partnerA");
    assert.equal(sent.at(-1).message.title, "your partner sent you a quiz question ♡");
    await quizzes.answerQuiz(db, P.partnerA, back.id, { choice: "a" }, { send });
    assert.deepEqual([sent.at(-1).role, sent.at(-1).message.title], ["partnerB", "your partner answered your quiz ♡"]);
    assert.match(sent.at(-1).message.body, /got it right ✨$/);
    assert.equal(sent.length, 4);
  });

  // App test mode is a development-only flag on one install of the iPhone app (lib/appTestMode.js).
  env.mode = "test";
  const phoneSession = await signIn(P.partnerB.userId, { db: raw, platform: "ios", label: "an iPhone" });
  const phoneB = { ...P.partnerB, deviceId: phoneSession.deviceId };
  await test("Test mode: Partner B's quizzes and answers never reach Partner A", async () => {
    await clearQuizzes();
    const { sent, send } = recorder();
    const now = at("2026-11-26T04:00:00Z");
    // One of partner A's, waiting for partner B, from before partner B started testing.
    const hers = await quizzes.createQuiz(db, P.partnerA, quiz({ question: "do you know my shoe size?" }), { send, now: at("2026-11-26T03:00:00Z") });
    sent.length = 0;
    assert.equal(await setTestMode(db, P.partnerB, true, now), null, "a browser has no test mode");
    await setTestMode(db, phoneB, true, now);
    // From partner B's browser (no install), quizzes go out as usual.
    assert.equal((await quizzes.overview(db, P.partnerB, { now })).testMode, false);

    const trial = await quizzes.createQuiz(db, phoneB, quiz({ question: "a test one" }), { send, now });
    assert.equal(trial.test, true);
    assert.deepEqual(sent.map((s) => s.role), ["partnerB"], "the notification goes to his own phones");
    assert.equal(sent[0].message.title, "your partner sent you a quiz question ♡", "worded exactly as she'd see it");
    assert.match(sent[0].message.body, /^test: /);

    // Partner A never sees it, anywhere.
    const hersView = await quizzes.overview(db, P.partnerA, { now });
    assert.equal(JSON.stringify(hersView).includes("a test one"), false);
    assert.equal(await quizzes.getQuiz(db, P.partnerA, trial.id), null);
    await assert.rejects(quizzes.answerQuiz(db, P.partnerA, trial.id, { choice: "a" }, { send, now }), (e) => e.status === 404);
    assert.equal((await quizzes.summary(db, P.partnerA, { now })).waiting, 0, "his test quiz never waits for her");

    // Partner B can answer partner B's own test quiz to see what partner A would see; nothing goes anywhere.
    const his = await quizzes.overview(db, phoneB, { now });
    assert.equal(his.testMode, true);
    assert.deepEqual(his.waiting.map((q) => q.id), [hers.id, trial.id], "his test quiz waits for him to try, after hers");
    assert.equal(his.waiting[1].answer, null);
    assert.equal((await quizzes.answerQuiz(db, phoneB, trial.id, { choice: "a" }, { send, now })).result, "right");

    // Answering one of partner A's is a dry run: partner B sees the reveal, partner A sees nothing.
    const dry = await quizzes.answerQuiz(db, phoneB, hers.id, { choice: "b" }, { send, now });
    assert.deepEqual([dry.dryRun, dry.result], [true, "wrong"]);
    assert.equal((await quizzes.readQuiz(db, hers.id)).reply, null, "not saved");
    assert.deepEqual(sent.map((s) => s.role), ["partnerB"], "and nothing was sent");

    // Test quizzes never count, and stay out of partner A's history.
    const stats = await quizzes.quizStats(db, ME.a, { now });
    assert.deepEqual([stats[B].sent, stats[B].points, stats[B].answered], [0, 0, 0]);
    assert.equal((await quizzes.listHistory(db, P.partnerA)).items.length, 0);
    assert.equal((await quizzes.listHistory(db, P.partnerB)).items.length, 1);

    // After test mode, the same send reaches partner A.
    await setTestMode(db, phoneB, false, now);
    await quizzes.createQuiz(db, phoneB, quiz({ question: "a real one" }), { send, now });
    assert.equal(sent.at(-1).role, "partnerA");
    assert.equal((await quizzes.answerQuiz(db, phoneB, hers.id, { choice: "b" }, { send, now })).dryRun, undefined);
    assert.equal((await quizzes.readQuiz(db, hers.id)).reply.choice, "b");
  });

  await test("Test mode through the real push path: only the tester's own phone is ever tried", async () => {
    await clearQuizzes();
    const subscription = (role) => {
      const ecdh = createECDH("prime256v1");
      ecdh.generateKeys();
      return { userId: P[role].userId, endpoint: `https://127.0.0.1:9/push/${role}/${randomUUID()}`, keys: { p256dh: ecdh.getPublicKey("base64url"), auth: randomBytes(16).toString("base64url") } };
    };
    await db.delete(schema.pushSubscriptions);
    await db.insert(schema.pushSubscriptions).values([subscription("partnerA"), subscription("partnerB")]);
    const tried = async () => {
      const rows = await db.select().from(schema.pushSubscriptions);
      return Object.fromEntries(rows.map((r) => [ROLE_OF[r.userId], Boolean(r.lastError || r.lastSuccessAt)]));
    };
    const waitFor = async (check) => {
      for (let i = 0; i < 100 && !check(await tried()); i++) await new Promise((resolve) => setTimeout(resolve, 50));
      return tried();
    };

    await setTestMode(db, phoneB, true);
    // Signed in on that iPhone: its session names the device.
    const trial = await json(await request("me/quizzes", { method: "POST", auth: phoneSession.auth, body: quiz({ question: "test through the API" }) }), 201);
    assert.equal(trial.test, true);
    assert.deepEqual(await waitFor((t) => t.partnerB), { partnerB: true, partnerA: false });
    await json(await request(`me/quizzes/${trial.id}/answer`, { method: "POST", auth: phoneSession.auth, body: { choice: "a" } }));
    await new Promise((resolve) => setTimeout(resolve, 300));
    assert.equal((await tried()).partnerA, false, "her phone was never tried");
    assert.equal(JSON.stringify(await json(await request("me/quizzes", { auth: her }))).includes("test through the API"), false);

    await setTestMode(db, phoneB, false);
    await post(partnerB, quiz({ question: "real through the API" }));
    assert.equal((await waitFor((t) => t.partnerA)).partnerA, true, "with test mode off, it goes to her");
    await db.delete(schema.pushSubscriptions);
  });

  env.mode = "production";

  await test("Scores: right guesses, misses, and right answers in a row", async () => {
    await clearQuizzes();
    const day = (n, hour = 4) => at(`2026-11-${String(n).padStart(2, "0")}T${String(hour).padStart(2, "0")}:00:00Z`);
    const play = async (from, to, mode, pick, when) => {
      const made = await quizzes.createQuiz(db, P[from], quiz({ mode, answer: 0 }), { now: when, send: async () => ({}) });
      return quizzes.answerQuiz(db, P[to], made.id, { choice: pick }, { now: when, send: async () => ({}) });
    };
    await play("partnerB", "partnerA", "me", "a", day(10));
    await play("partnerB", "partnerA", "me", "b", day(10, 5));
    await play("partnerB", "partnerA", "me", "a", day(10, 6));
    await play("partnerB", "partnerA", "me", "a", day(10, 7));
    await play("partnerA", "partnerB", "me", "c", day(10, 8));
    await play("partnerA", "partnerB", "us", "a", day(10, 9));
    const stats = await quizzes.quizStats(db, ME.a, { now: day(10, 10) });
    assert.deepEqual(
      [stats[A].right, stats[A].guessed, stats[A].inARow, stats[A].points, stats[A].sent, stats[A].answered],
      [3, 4, 2, 4, 2, 4],
    );
    assert.deepEqual([stats[B].right, stats[B].guessed, stats[B].inARow, stats[B].points, stats.sync], [0, 1, 0, 1, 1]);
  });

  await test("Streaks count local days in a row, survive until a whole day is missed", async () => {
    await clearQuizzes();
    const noop = async () => ({});
    // 23:30 local on the 1st is still the 1st there (15:30 UTC), 00:30 on the 2nd is 16:30 UTC.
    const sg = (day, time) => new Date(`2026-12-${String(day).padStart(2, "0")}T${time}:00Z`);
    const make = (from, when) => quizzes.createQuiz(db, P[from], quiz(), { now: when, send: noop });
    const reply = (to, id, when) => quizzes.answerQuiz(db, P[to], id, { choice: "a" }, { now: when, send: noop });

    const first = await make("partnerB", sg(1, "23:30"));
    assert.equal((await quizzes.quizStats(db, ME.a, { now: sg(1, "23:45") }))[B].streak, 1);
    await reply("partnerA", first.id, sg(2, "00:30"));
    let stats = await quizzes.quizStats(db, ME.a, { now: sg(2, "09:00") });
    assert.deepEqual([stats[B].streak, stats[A].streak, stats[A].playedToday], [1, 1, true], "her answer counts on the 2nd");

    // Partner B plays three days running; on the fourth morning partner B's streak is still alive, not yet extended.
    await make("partnerB", sg(2, "12:00"));
    await make("partnerB", sg(3, "12:00"));
    stats = await quizzes.quizStats(db, ME.a, { now: sg(4, "08:00") });
    assert.deepEqual([stats[B].streak, stats[B].playedToday, stats[B].best], [3, false, 3]);
    // Missing the whole of the 4th breaks it on the 5th; the best stays.
    stats = await quizzes.quizStats(db, ME.a, { now: sg(5, "08:00") });
    assert.deepEqual([stats[B].streak, stats[B].best], [0, 3]);
    await make("partnerB", sg(5, "21:00"));
    stats = await quizzes.quizStats(db, ME.a, { now: sg(5, "22:00") });
    assert.deepEqual([stats[B].streak, stats[B].best, stats[B].playedToday], [1, 3, true]);
    // Partner A's own streak: partner A sends on the 3rd, missed, so partner A's streak from the 2nd ended on the 4th.
    await make("partnerA", sg(3, "10:00"));
    stats = await quizzes.quizStats(db, ME.a, { now: sg(4, "10:00") });
    assert.deepEqual([stats[A].streak, stats[A].best], [2, 2]);
  });

  await test("The summary says how many wait for each of them, and who they're from", async () => {
    await clearQuizzes();
    const empty = await json(await request("me/quizzes/summary", { auth: her }));
    assert.equal(empty.waiting, 0);
    assert.equal("from" in empty, false);
    await post(partnerB, quiz({ question: "first" }));
    await post(partnerB, quiz({ question: "second" }));
    const hers = await json(await request("me/quizzes/summary", { auth: her }));
    assert.deepEqual([hers.waiting, hers.from], [2, "your partner"]);
    const his = await json(await request("me/quizzes/summary", { auth: partnerB }));
    assert.deepEqual([his.waiting, his.from], [0, undefined]);
    await post(her, quiz({ question: "for him" }));
    const now = await json(await request("me/quizzes/summary", { auth: partnerB }));
    assert.deepEqual([now.waiting, now.from], [1, "your partner"]);
    assert.equal(typeof now.stats[B].streak, "number");
  });

  await test("Sends are idempotent and capped, history pages back, only the sender can take one back", async () => {
    await clearQuizzes();
    const clientId = randomUUID();
    const once = await post(her, quiz({ clientId }));
    const again = await post(her, quiz({ clientId }));
    assert.equal(again.id, once.id);
    await post(partnerB, quiz({ clientId }), 409);
    assert.equal((await request(`me/quizzes/${once.id}`, { method: "DELETE", auth: partnerB })).status, 404);
    await json(await request(`me/quizzes/${once.id}`, { method: "DELETE", auth: her }));
    assert.equal((await request(`me/quizzes/${once.id}`, { auth: partnerB })).status, 404);
    assert.equal((await request("me/quizzes/not-a-uuid", { auth: partnerB })).status, 404);

    const base = Date.parse("2026-11-20T00:00:00Z");
    for (let i = 0; i < 30; i++) await quizzes.createQuiz(db, P.partnerB, quiz({ question: `q${i}` }), { now: new Date(base + i * 1000), send: async () => ({}) });
    await assert.rejects(quizzes.createQuiz(db, P.partnerB, quiz(), { now: new Date(base + 40_000), send: async () => ({}) }), (e) => e.status === 429);

    const open = (await json(await request("me/quizzes", { auth: her }))).waiting;
    assert.equal(open.length, 30);
    assert.equal(open[0].question, "q0", "oldest first, like a queue");
    for (const [i, item] of open.entries()) await quizzes.answerQuiz(db, P.partnerA, item.id, { choice: "a" }, { now: new Date(base + 100_000 + i * 1000), send: async () => ({}) });
    const seen = [];
    let before = null;
    do {
      const page = await json(await request(`me/quizzes/history${before ? `?before=${encodeURIComponent(before)}` : ""}`, { auth: her }));
      seen.push(...page.items.map((q) => q.question));
      before = page.next;
    } while (before);
    assert.equal(seen.length, 30);
    assert.equal(new Set(seen).size, 30);
    assert.equal(seen[0], "q29", "newest answer first");
    const summary = await json(await request("me/quizzes/summary", { auth: partnerB }));
    assert.deepEqual([summary.waiting, summary.results], [0, 30]);
  });
} finally {
  await client.close();
}
