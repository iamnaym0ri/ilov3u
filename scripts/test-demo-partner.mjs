// The demo partner's two routes (#433, server/routes/demo.js): off without the key's hash, 404 for a
// wrong key, demo accounts only (marked, never anyone else's), a cap on how many are open, and its
// own deletion. Plus the brain's pure parts (tools/demo-partner/brain.mjs): one answer per action,
// never to its own items, and the lines' rules.
import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { SEEDED_USERS, testDb } from "./test-support/db.mjs";

globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};
const { db } = await testDb({ tz: "UTC" });
const { schema } = await import("../server/db/client.js");
const { env } = await import("../server/env.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { DEMO_ACCOUNTS_MAX } = await import("../server/routes/demo.js");
const { default: app } = await import("../server/app.js");
const brain = await import("../tools/demo-partner/brain.mjs");

const KEY = "a-demo-partner-key-for-the-tests-only-0123456789";
const call = (path, body, key = KEY) => {
  resetLimits();
  return app.request(`/api/demo/${path}`, { method: "POST", headers: { "x-ilov3u": "1", "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) }, body: JSON.stringify(body) });
};
const device = { platform: "web", label: "mochi" };

test("without the key's hash, or with a wrong key, nothing lives there", async () => {
  env.demoPartnerKeySha256 = undefined;
  assert.equal((await call("sign-in", { device })).status, 404);
  env.demoPartnerKeySha256 = createHash("sha256").update(KEY).digest("hex");
  assert.equal((await call("sign-in", { device }, "not-the-key-but-long-enough-to-try-it")).status, 404);
  assert.equal((await call("sign-in", { device }, null)).status, 404);
});

test("it makes demo accounts only, marked as such, and signs only those in again", async () => {
  env.demoPartnerKeySha256 = createHash("sha256").update(KEY).digest("hex");
  const made = await call("sign-in", { device });
  assert.equal(made.status, 201);
  const answer = await made.json();
  assert.equal(answer.demo, true);
  assert.ok(answer.accessToken && answer.refreshToken && answer.deviceId);
  const marks = await db.select().from(schema.userIdentities).where(and(eq(schema.userIdentities.userId, answer.userId), eq(schema.userIdentities.method, "demo")));
  assert.equal(marks.length, 1, "marked by a demo identity");
  const again = await call("sign-in", { userId: answer.userId, device });
  assert.equal(again.status, 200);
  // A real person's account (the seeded ones) is never opened, nor deleted, with the key.
  assert.equal((await call("sign-in", { userId: SEEDED_USERS.a, device })).status, 404);
  assert.equal((await call("delete", { userId: SEEDED_USERS.a })).status, 404);
  const [a] = await db.select({ status: schema.users.status }).from(schema.users).where(eq(schema.users.id, SEEDED_USERS.a));
  assert.equal(a.status, "active");
  // Its own deletion: the account closes, and it can't sign in again.
  assert.equal((await call("delete", { userId: answer.userId })).status, 200);
  assert.notEqual((await call("sign-in", { userId: answer.userId, device })).status, 200);
});

test("at most DEMO_ACCOUNTS_MAX demo accounts are open at once", async () => {
  env.demoPartnerKeySha256 = createHash("sha256").update(KEY).digest("hex");
  const open = [];
  for (;;) {
    const res = await call("sign-in", { device });
    if (res.status === 429) break;
    assert.equal(res.status, 201);
    open.push((await res.json()).userId);
    assert.ok(open.length <= DEMO_ACCOUNTS_MAX);
  }
  assert.equal(open.length, DEMO_ACCOUNTS_MAX);
  assert.equal((await call("delete", { userId: open[0] })).status, 200);
  assert.equal((await call("sign-in", { device })).status, 201, "one closed, one more may open");
  env.demoPartnerKeySha256 = undefined;
});

test("the brain answers each of the person's actions once, never its own, and its lines are short and clean", () => {
  const theirs = (id, kind, body, extra = {}) => ({ id, kind, body, mine: false, state: "open", ...extra });
  const seen = new Set();
  const items = [theirs("1", "chat", { type: "text", text: "hi mochi" }), { id: "2", kind: "chat", body: { type: "text", text: "hi" }, mine: true, state: "open" }, theirs("3", "read", { through: "2" })];
  const first = brain.newActions(items, seen);
  assert.deepEqual(first.map((a) => a.item.id), ["1"]);
  first.forEach((a) => seen.add(a.key));
  assert.equal(brain.newActions(items, seen).length, 0, "at most one answer per action");
  // An edit is a new version: one answer for it too.
  const edited = [{ ...items[0], version: 2 }];
  assert.equal(brain.newActions(edited, seen).length, 1);
  for (const line of brain.allLines()) {
    assert.ok(line.length <= 90, `short: ${line}`);
    assert.equal(line, line.toLowerCase(), `lowercase: ${line}`);
    assert.doesNotMatch(line, /\b(damn|hell|sexy|hot)\b/i);
  }
  assert.equal(brain.FIRST_LINE, "hi, i'm mochi, ilov3u's demo partner. i answer by myself, so try anything");
  assert.match(brain.chatAnswer("i love you so much"), /love/);
  assert.match(brain.chatAnswer("goodnight!"), /night|sleep|dream/);
  assert.ok(brain.chatAnswer("what's your favourite colour?").length > 0);
});

test("each kind of answer has 4 or more lines and never says the same one twice in a row (#439)", () => {
  for (const [kind, set] of Object.entries(brain.lines)) if (kind !== "welcome") assert.ok(set.length >= 4, `${kind}: ${set.length} lines`);
  const counters = {};
  for (const kind of Object.keys(brain.lines).filter((k) => k !== "welcome")) {
    let last = null;
    for (let i = 0; i < 12; i++) {
      const said = brain.line(kind, counters);
      assert.notEqual(said, last, `${kind} twice in a row`);
      last = said;
    }
  }
});

test("the gentle limits: the same kind within a minute gets a heart, a flood a heart, never a queue (#439)", () => {
  const act = (id, kind, body, at, extra = {}) => ({ key: `${id}:1`, item: { id, kind, body, mine: false, state: "open", createdAt: at }, ...extra });
  const say = (action) => brain.answer(action, { counters: {}, mineIds: new Set() });
  const memo = {};
  const t = 1_800_000_000; // seconds, as the core gives them
  // Two jar notes 20 s apart: the first answered in full, the second only hearted.
  const jar1 = act("j1", "jar", { text: "a" }, t);
  const jar2 = act("j2", "jar", { text: "b" }, t + 20);
  assert.equal(brain.gentle(jar1, say(jar1), memo, { written: 0 }).held, null);
  const second = brain.gentle(jar2, say(jar2), memo, { written: 0 });
  assert.equal(second.held, "again");
  assert.deepEqual(second.doings, [{ do: "react", parent: "j2", reaction: "heart" }]);
  // The app fills a jar note in a moment after writing it (version 2): one note, one answer.
  const jar2v2 = { ...act("j2", "jar", { text: "b" }, t + 20), edited: true };
  jar2v2.item.version = 2;
  jar2v2.item.updatedAt = t + 28;
  assert.deepEqual(brain.gentle(jar2v2, say(jar2v2), memo, { written: 0 }).doings, []);
  // So is a new chat look (colour, then bubbles): one line.
  const look1 = act("l1", "look", { theme: "cream" }, t + 30);
  assert.equal(brain.gentle(look1, say(look1), memo, { written: 0 }).held, null);
  const look2 = { ...act("l1", "look", { theme: "cream", bubble: "paper" }, t + 30), edited: true };
  look2.item.updatedAt = t + 44;
  assert.deepEqual(brain.gentle(look2, say(look2), memo, { written: 0 }).doings, []);
  // A minute and more later the same kind is answered again.
  assert.equal(brain.gentle(act("j3", "jar", {}, t + 90), say(act("j3", "jar", {}, t + 90)), memo, { written: 0 }).held, null);
  // Typed messages are talk, never "the same again"; but within 3 s of a written answer it's a flood.
  const m1 = act("m1", "chat", { type: "text", text: "hi" }, t + 200);
  const m2 = act("m2", "chat", { type: "text", text: "hello?" }, t + 201);
  const m3 = act("m3", "chat", { type: "text", text: "still there" }, t + 210);
  assert.equal(brain.gentle(m1, say(m1), memo, { written: 0 }).held, null);
  const flooded = brain.gentle(m2, say(m2), memo, { written: 0 });
  assert.equal(flooded.held, "flood");
  assert.ok(flooded.doings.every((d) => d.do === "read" || d.do === "react"), "a flood gets a receipt and a heart, no words");
  assert.equal(brain.gentle(m3, say(m3), memo, { written: 0 }).held, null);
  // A pile after a nap: at most 3 written answers in one look, the rest hearts.
  const look = { written: 0 };
  const held = Array.from({ length: 8 }, (_, i) => act(`p${i}`, "chat", { type: "text", text: `n${i}` }, t + 1000 + i * 60)).map((a) => brain.gentle(a, say(a), memo, look).held);
  assert.equal(held.filter((h) => h === null).length, 3);
  // Their distance is followed even when the words are held; an unsend gets no heart.
  const d1 = act("d1", "distance", { on: true }, t + 2000);
  brain.gentle(d1, say(d1), memo, { written: 0 });
  const d2 = act("d2", "distance", { on: false }, t + 2010);
  assert.deepEqual(brain.gentle(d2, say(d2), memo, { written: 0 }).doings, [{ do: "distanceOff" }]);
  const u = act("u1", "chat", { type: "text" }, t + 2011, { unsent: true });
  assert.ok(brain.gentle(u, say(u), memo, { written: 0 }).doings.every((d) => d.do !== "react"));
});
