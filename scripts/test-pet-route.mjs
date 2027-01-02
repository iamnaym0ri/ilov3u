// The pet's words through the real API (POST /space/pet), with a stand-in for Ably's client: who may say them, what the space's channel
// hears, and that nothing is kept. The rules are in test-pet-two.mjs.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { signIn } from "./test-support/session.mjs";

const { raw } = await testDb();
const { default: app } = await import("../server/app.js");
const realtime = await import("../server/lib/realtime.js");
const { settlePushes } = await import("../server/push/content.js");
const said = [];
realtime.setRealtimeClient({ channels: { get: (channel) => ({ publish: async (name, data) => said.push({ channel, name, data }) }) } });
const { a, b } = SEEDED_USERS;
const post = async (auth, body) => {
  const response = await app.request("/api/space/pet", { method: "POST", headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), "content-type": "application/json" }, body: JSON.stringify(body) });
  await settlePushes();
  return { status: response.status, body: await response.json().catch(() => null) };
};

test("a call, a stroll, a stroke and a mark go to this space's channel, with who and the server's clock", async () => {
  const phone = await signIn(a, { db: raw, platform: "ios" });
  const words = [{ what: "at", mark: "aB3_-aB3_-xy" }, { what: "at", mark: null, ask: true }, { what: "call", x: 0.25, y: 0.5 }, { what: "stay" }, { what: "goes", x: 1, act: "walk" }];
  for (const word of words) {
    said.length = 0;
    const answer = await post(phone.auth, word);
    assert.deepEqual([answer.status, answer.body.sent, Number.isFinite(answer.body.now)], [200, true, true]);
    assert.deepEqual(said, [{ channel: `space:${SEEDED_SPACE_ID}`, name: "pet", data: { from: a, ...word, now: answer.body.now } }]);
  }
});

test("only from somebody of the two, nothing else in it, and not endlessly", async () => {
  const phone = await signIn(b, { db: raw, platform: "ios" });
  assert.equal((await post(null, { what: "stay" })).status, 401);
  for (const wrong of [{}, { what: "call" }, { what: "call", x: 2, y: 0 }, { what: "at", mark: "the shrine" }, { what: "stay", words: "hi" }, { what: "goes", x: 0, act: "fly" }]) assert.equal((await post(phone.auth, wrong)).status, 400);
  const answers = [];
  for (let i = 0; i < 40; i++) answers.push((await post(phone.auth, { what: "stay" })).status);
  assert.ok(answers.includes(200) && answers.includes(429));
});

test("nothing is written down", async () => {
  const route = (await readFile(new URL("../server/routes/space.js", import.meta.url), "utf8")).match(/spaceRoutes\.post\("\/pet"[\s\S]*?\n\}\);/)[0];
  assert.doesNotMatch(route, /getDb|console\.|new Map/);
});
