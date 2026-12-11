import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { eq } from "drizzle-orm";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";
import { ownFiles, ref } from "./test-support/media.mjs";

// ACCOUNTS.md section 4's symmetric paths, with both accounts (phase 2e): whatever one of them can do,
// the other can too, and neither sees into what's the other's. Each test runs the same steps from
// both sides. (The chat's look has its own two-account test: test-looks.mjs.)
for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "QSTASH_CURRENT_SIGNING_KEY", "QSTASH_NEXT_SIGNING_KEY", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY"])
  process.env[name] = "";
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

const { client, forSpace } = await testDb({ tz: "UTC" });
const space = forSpace(SEEDED_SPACE_ID);
const handlers = await import("../api/index.js");
const { default: app } = await import("../server/app.js");
const { bearer } = await import("./test-support/session.mjs");
const { schema } = await import("../server/db/client.js");
app.onError((error) => {
  throw error;
});

function request(route, { method = "GET", auth, body } = {}) {
  const original = new URL(`/api/${route}`, "https://ilov3u.love");
  const rewritten = new URL("/api", original);
  rewritten.search = original.search;
  rewritten.searchParams.set("__route", original.pathname.slice(5));
  return handlers[method](
    new Request(rewritten, {
      method,
      headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    }),
  );
}
const json = async (response, status = 200) => {
  const data = await response.json();
  assert.equal(response.status, status, JSON.stringify(data));
  return data;
};

// Two people; neither has a role. `one` and `other` swap places in every test.
const people = { a: await bearer("a"), b: await bearer("b") };
const sides = [
  ["a", "b"],
  ["b", "a"],
];

try {
  await test("The jar: each fills the other's, and only the jar's owner records a first draw", async () => {
    // The notes are sealed items (phase 4a): their words never reach the server, and the draw
    // happens on the owner's phone. This is the plain side: which items are jar notes, and when
    // each was first drawn.
    for (const [one, other] of sides) {
      const id = randomUUID();
      await space.insert(schema.sealedItems).values({ id, version: 1, authorUserId: SEEDED_USERS[one], authorDeviceId: randomUUID(), paddedSize: 256, ciphertext: randomBytes(256).toString("base64"), commitment: randomBytes(32).toString("base64") });
      assert.equal((await request(`jars/notes/${id}`, { method: "PUT", auth: people[other] })).status, 403, `${other} can't put ${one}'s note anywhere`);
      await json(await request(`jars/notes/${id}`, { method: "PUT", auth: people[one] }));
      assert.equal((await request(`jars/pulls/${id}`, { method: "POST", auth: people[one] })).status, 403, `${one} never draws from the jar they filled`);
      const drawn = await json(await request(`jars/pulls/${id}`, { method: "POST", auth: people[other] }));
      assert.ok(drawn.pulledAt, `${other} draws from their own jar`);
      const release = await json(await request("release/jar", { auth: people[one] }));
      assert.ok(new Date(release.releaseAt) > new Date(), `${one} asks when a note for ${other} joins their jar`);
      assert.equal((await request("release/surprise", { auth: people[one] })).status, 404, `${one}'s phone picks a surprise's time for ${other} itself (phase 4c)`);
    }
    const [jarA, jarB] = await Promise.all(["a", "b"].map(async (who) => (await space.select().from(schema.jars).where(eq(schema.jars.ownerId, SEEDED_USERS[who]))).length));
    assert.deepEqual([jarA, jarB], [1, 1], "one jar each");
  });

  await test("Play rewards: both of them earn, into one collection, with no preview-only side", async () => {
    const reward = { sticker: "st-star", game: "petal-catch", reason: "a hundred petals" };
    for (const [one] of sides) {
      const earned = await json(await request("me/stickers", { method: "POST", auth: people[one], body: reward }), 201);
      assert.equal(earned.saved, true, `${one} earns it`);
      assert.equal(earned.preview, undefined);
      const again = await json(await request("me/stickers", { method: "POST", auth: people[one], body: reward }));
      assert.deepEqual([again.saved, again.already], [false, true], `${one} earns each moment once`);
    }
    for (const [one] of sides) {
      const state = await json(await request("me/play", { auth: people[one] }));
      assert.equal(state.collected.find((entry) => entry.id === "st-star").count, 2, `${one} sees both of theirs`);
    }
  });

  await test("Duo games: either starts and both play; neither sees the other's hidden board", async () => {
    for (const [one, other] of sides) {
      const look = (who) => request("me/duo/games/paper-boats", { auth: people[who] }).then((r) => json(r));
      const current = (await look(one)).match;
      if (current?.status === "active") await json(await request(`me/duo/matches/${current.id}/end`, { method: "POST", auth: people[one], body: {} }));
      const started = await json(await request("me/duo/games/paper-boats/start", { method: "POST", auth: people[one], body: { options: { pond: "little" } } }), 201);
      const mine = started.match;
      assert.equal(mine.preview, undefined);
      const theirs = (await look(other)).match;
      assert.equal(theirs.id, mine.id, `${other} plays the match ${one} started`);
      assert.equal(theirs.yourTurn, true, `${other} can move`);
      for (const [view, hidden] of [
        [mine.view, theirs.view.mine.boats],
        [theirs.view, mine.view.mine.boats],
      ]) {
        assert.ok(!("private" in view) && !("fleets" in view), "no fleets in a view");
        assert.notDeepEqual(view.mine.boats, hidden);
        assert.ok(!JSON.stringify(view).includes(JSON.stringify(hidden)), "the other's boats aren't anywhere in it");
      }
      // Both place their fleets; neither can move for the other.
      const fleet = [{ at: 0, dir: "h" }, { at: 12, dir: "h" }, { at: 24, dir: "h" }];
      const placed = await json(await request(`me/duo/matches/${mine.id}/move`, { method: "POST", auth: people[one], body: { version: mine.version, move: { type: "ready", boats: fleet } } }));
      const refused = await request(`me/duo/matches/${mine.id}/move`, { method: "POST", auth: people[one], body: { version: placed.version, move: { type: "ready", boats: fleet } } });
      assert.equal(refused.status, 400, `${one} can't ready again for ${other}`);
      await json(await request(`me/duo/matches/${mine.id}/move`, { method: "POST", auth: people[other], body: { version: placed.version, move: { type: "ready", boats: fleet } } }));
      await json(await request(`me/duo/matches/${mine.id}/end`, { method: "POST", auth: people[other], body: {} }));
    }
  });

  await test("Names and signatures: neither can keep one on the server (A1); they're in the sealed profile item", async () => {
    // Phase 4c (QC F2): the plain signature routes are gone, and today's data carries no name.
    for (const [one] of sides) {
      assert.equal((await request("write/signature", { method: "PUT", auth: people[one], body: { signature: `signed ${one}` } })).status, 404);
      assert.equal((await request("write/signature", { auth: people[one] })).status, 404);
      const today = await json(await request("me/today", { auth: people[one] }));
      assert.equal("signature" in today, false, `${one}'s day has no name in it`);
    }
    const rows = await space.select({ key: schema.settings.key }).from(schema.settings);
    assert.equal(rows.some((row) => row.key.startsWith("signature:")), false);
  });

  await test("Only the author edits or deletes, both ways: an item, and through every feature that names a file (QC F1)", async () => {
    const b64 = (n) => randomBytes(n).toString("base64");
    const sealed = (version) => ({ version, ciphertext: b64(64), commitment: b64(32), paddedSize: 64 });
    for (const [one, other] of sides) {
      const ownerId = SEEDED_USERS[one];
      // A letter (no files) and a photo (a file item) of `one`'s.
      const letter = randomUUID();
      await json(await request(`items/${letter}`, { method: "PUT", auth: people[one], body: sealed(1) }));
      const [photo] = await ownFiles(space, ownerId, [ref(`symmetric/${one}-photo`)]);
      // The other's phone can't make a new version of it, nor delete it.
      assert.equal((await json(await request(`items/${letter}`, { method: "PUT", auth: people[other], body: sealed(2) }), 403)).error, "not_author", `${other} can't edit ${one}'s item`);
      assert.equal((await json(await request(`items/${letter}`, { method: "DELETE", auth: people[other] }), 403)).error, "not_author", `${other} can't delete ${one}'s item`);
      // Nor name it (or the photo) as their own file in any feature, then let go of it.
      for (const target of [`media:${letter}`, photo]) {
        // (Chat messages are sealed items since phase 5a, and the shrine, the doodles and the chat's
        // look since 5b; each claims its own stored files.)
        const writes = [
          ["me/games/pastime/slide-photos", "PUT", { photos: [{ url: target }] }],
          ["me/quizzes", "POST", { clientId: randomUUID(), mode: "me", question: "which?", image: { kind: "upload", url: target, width: 10, height: 10 }, choices: [{ emoji: "🍓", text: "one" }, { emoji: "🍰", text: "two" }], answer: 0 }],
        ];
        for (const [route, method, body] of writes) {
          const answer = await request(route, { method, auth: people[other], body });
          assert.equal(answer.status, 403, `${route}: refused as not ${other}'s file`);
        }
      }
      // Still there, for both of them.
      for (const who of [one, other]) assert.equal((await request(`items/${letter}`, { auth: people[who] })).status, 200);
      const [kept] = await space.select().from(schema.sealedItems).where(eq(schema.sealedItems.id, photo.slice("media:".length)));
      assert.equal(kept.deletedAt, null);
      // The author can.
      await json(await request(`items/${letter}`, { method: "PUT", auth: people[one], body: sealed(2) }));
      await json(await request(`items/${letter}`, { method: "DELETE", auth: people[one] }));
    }
  });

} finally {
  await client.close();
}
