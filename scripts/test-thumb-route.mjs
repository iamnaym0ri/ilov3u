// The thumb kiss through the real API, with a stand-in for Ably's client (as test-presence.mjs): who may say it, what the
// space's channel hears, and that nothing is kept. The rules and the phones' part are in test-thumbs.mjs.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { AHEAD_MS } from "../shared/thumbs.js";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { signIn } from "./test-support/session.mjs";

const { raw } = await testDb();
const { default: app } = await import("../server/app.js");
const realtime = await import("../server/lib/realtime.js");
const thumbs = await import("../server/lib/thumbs.js");
const { settlePushes } = await import("../server/push/content.js");
const said = [];
realtime.setRealtimeClient({ channels: { get: (channel) => ({ publish: async (name, data) => said.push({ channel, name, data }) }) } });
const { a, b } = SEEDED_USERS;
const post = async (auth, body) => {
  const response = await app.request("/api/space/thumb", { method: "POST", headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), "content-type": "application/json" }, body: JSON.stringify(body) });
  await settlePushes();
  return { status: response.status, body: await response.json().catch(() => null) };
};

test("One thumb is said to the space, with its id and the server's clock; two are given the same moment", async () => {
  thumbs.forgetThumbs();
  said.length = 0;
  const phoneA = await signIn(a, { db: raw, platform: "ios" });
  const phoneB = await signIn(b, { db: raw, platform: "ios" });
  const one = await post(phoneA.auth, { down: true });
  assert.deepEqual([one.status, one.body.at, one.body.theirs], [200, null, false]);
  assert.deepEqual(said.map((s) => [s.channel, s.name, s.data.from, s.data.down]), [[`space:${SEEDED_SPACE_ID}`, "thumb", a, true]]);
  const two = await post(phoneB.auth, { down: true });
  assert.equal(two.body.theirs, true);
  assert.equal(two.body.at, two.body.now + AHEAD_MS);
  assert.deepEqual(said.slice(1).map((s) => s.name), ["thumb", "thumbs"]);
  assert.equal(said.at(-1).data.at, two.body.at);
  assert.deepEqual(Object.keys(said.at(-1).data).sort(), ["at", "now"], "nothing else in it");
  assert.equal((await post(phoneA.auth, { down: true })).body.at, two.body.at, "held on: the same moment, and no new one");
  assert.equal(said.filter((s) => s.name === "thumbs").length, 1);
});

test("Only someone signed in, only yes or no, and not endlessly", async () => {
  thumbs.forgetThumbs();
  const phone = await signIn(a, { db: raw, platform: "ios" });
  assert.equal((await post(null, { down: true })).status, 401);
  assert.equal((await post(phone.auth, {})).status, 400);
  assert.equal((await post(phone.auth, { down: "yes" })).status, 400);
  assert.equal((await post(phone.auth, { down: true, x: 12 })).status, 400, "not even where on the screen");
  const answers = [];
  for (let i = 0; i < 30; i++) answers.push((await post(phone.auth, { down: i % 2 === 0 })).status);
  assert.ok(answers.includes(429));
});

test("Nothing is written down", async () => {
  thumbs.forgetThumbs();
  assert.equal(thumbs.thumbsKept(), 0);
  assert.doesNotMatch(await readFile(new URL("../server/lib/thumbs.js", import.meta.url), "utf8"), /schema|getDb|console\./);
});

test("the thumb kiss's host takes this person's card as it is: useCard() is the card itself, and null before they have a name", async () => {
  const host = await readFile(new URL("../src/world/me/us/thumb/ThumbHost.jsx", import.meta.url), "utf8");
  assert.match(host, /const my = useCard\(\);/);
  assert.doesNotMatch(host, /useCard\(\)\.data/);
});
