// Request 498: presence in three states. The server keeps a phone's last word in memory only, an hour at
// most, and tells only the partner; the phones let it age the same way.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { ACTIVE_FOR_MS, IDLE_FOR_MS, changesIn, newerWord, partnerState, presenceAt } from "../shared/presence.js";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { signIn } from "./test-support/session.mjs";

const { client, raw } = await testDb();
const { default: app } = await import("../server/app.js");
const realtime = await import("../server/lib/realtime.js");
const presence = await import("../server/lib/presence.js");
const { schema } = await import("../server/db/client.js");
const { settlePushes } = await import("../server/push/content.js");
const said = [];
realtime.setRealtimeClient({ channels: { get: (channel) => ({ publish: async (name, data) => said.push({ channel, name, data }) }) } });
const { a, b } = SEEDED_USERS;
const MIN = 60_000;
const post = async (auth, state, route = "space/presence") => {
  const response = await app.request(`/api/${route}`, { method: "POST", headers: { "x-ilov3u": "1", authorization: auth, "content-type": "application/json" }, body: JSON.stringify({ state }) });
  await settlePushes();
  return { status: response.status, body: await response.json().catch(() => null) };
};

test("Idle becomes inactive by itself after 60 minutes; an open app that went quiet becomes idle first", () => {
  assert.equal(presenceAt({ state: "idle", at: 0 }, 59 * MIN), "idle");
  assert.equal(presenceAt({ state: "idle", at: 0 }, 60 * MIN), "inactive");
  assert.equal(presenceAt({ state: "active", at: 0 }, 5 * MIN), "active");
  assert.equal(presenceAt({ state: "active", at: 0 }, 7 * MIN), "idle");
  assert.equal(presenceAt({ state: "inactive", at: 0 }, 0), "inactive");
  assert.equal(changesIn({ state: "active", at: 0 }, MIN), ACTIVE_FOR_MS - MIN);
  assert.equal(changesIn({ state: "idle", at: 0 }, MIN), IDLE_FOR_MS - MIN);
  assert.equal(changesIn({ state: "inactive", at: 0 }, 0), null);
});

test("What the partner's phone shows: typing first, then the last word; on the channel keeps active true", () => {
  const word = { state: "active", at: 0 };
  assert.equal(partnerState({ typing: true, word: null }, 0), "typing");
  assert.equal(partnerState({ word, here: true }, 30 * MIN), "active", "still on the channel, no new word needed");
  assert.equal(partnerState({ word: { state: "idle", at: 0 }, here: true }, 1000), "idle", "left the app: at once, though the connection lingers");
  assert.equal(partnerState({ word: { state: "inactive", at: 0 }, here: true }, 1000), "inactive");
  assert.equal(partnerState({ word: null, here: true }, 0), "active", "an app from before this");
  assert.equal(partnerState({ word: null }, 0), "inactive");
  // By the server's clock, whatever this phone's says; an older word (said again on joining) changes nothing.
  const kept = newerWord(null, { state: "idle", at: 1000, now: 61_000 }, 500_000);
  assert.equal(kept.at, 440_000);
  assert.equal(newerWord(kept, { state: "active", at: 900, now: 900 }, 500_000), kept);
  assert.equal(newerWord(kept, null), kept);
});

test("Said to the partner on their space's channel when it changes; the answer has theirs, so a chat opened later is right", async () => {
  presence.forgetPresence();
  const phoneA = await signIn(a, { db: raw, platform: "ios" });
  const phoneB = await signIn(b, { db: raw, platform: "ios" });
  assert.equal((await post(phoneA.auth, "active")).body.partner, null, "nothing known of B yet");
  await post(phoneA.auth, "active");
  assert.equal(said.length, 1, "the same again isn't news");
  assert.deepEqual([said[0].channel, said[0].name, said[0].data.from, said[0].data.state], [`space:${SEEDED_SPACE_ID}`, "presence", a, "active"]);
  await post(phoneA.auth, "idle");
  assert.equal(said.at(-1).data.state, "idle");
  assert.equal((await post(phoneB.auth, "active")).body.partner.state, "idle", "B opens later and hears A's");
  assert.equal((await post(phoneA.auth, "asleep")).status, 400);
});

test("Two phones of one person: in front on either is active; closed as iOS ends it, with the extension key; a late idle doesn't undo it", async () => {
  presence.forgetPresence();
  const phone = await signIn(a, { db: raw, platform: "ios" });
  const pad = await signIn(a, { db: raw, platform: "ios" });
  await post(phone.auth, "active");
  await post(pad.auth, "active");
  await post(phone.auth, "idle");
  assert.equal(presence.presenceOf(a).state, "active");
  await post(pad.auth, "inactive");
  assert.equal(presence.presenceOf(a).state, "idle", "the phone is still in the background");
  await post(phone.auth, "inactive");
  await post(phone.auth, "idle");
  assert.equal(presence.presenceOf(a).state, "inactive");
  assert.match(await readFile(new URL("../server/auth/session.js", import.meta.url), "utf8"), /widget\\\/presence\$/, "the extension key may say it");
  await post(phone.auth, "active");
  assert.equal(presence.presenceOf(a).state, "active", "opened again");
});

test("Nothing is kept past an hour, and nothing is written down", async () => {
  presence.forgetPresence();
  presence.saidPresence({ userId: a, deviceId: "d", state: "idle" }, 0);
  assert.equal(presence.presenceOf(a, 59 * MIN).state, "idle");
  assert.equal(presence.presenceOf(a, 60 * MIN), null);
  const code = await readFile(new URL("../server/lib/presence.js", import.meta.url), "utf8");
  assert.doesNotMatch(code, /schema|getDb|console\./);
  assert.ok(!Object.keys(schema).some((name) => /presence/i.test(name)));
  await client.close?.();
});
