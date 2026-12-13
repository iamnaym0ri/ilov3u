// Phase 4c, the phase 4 QC's F1: a partner could delete the other's sealed items by naming them in
// a chat message's media and deleting the message (the plain chat is gone since phase 5a; the probe
// now goes through what still names files: the chat's look, and an item claiming stored files). Now a `media:` reference on a feature write must
// name one of the writer's own file items (server/lib/mediaRefs.js requireOwnMedia), a chat drop
// passes whose files they are, and dropItem
// takes only its author's file items (items with stored objects). The QC's probe, both ways.
import { productionBootVars } from "./test-support/production-vars.mjs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eq } from "drizzle-orm";
import { SEEDED_SPACE_ID, SEEDED_USERS, testDb } from "./test-support/db.mjs";

for (const name of ["DATABASE_URL", "BLOB_READ_WRITE_TOKEN", "QSTASH_TOKEN", "VAPID_PUBLIC_KEY", "VITE_VAPID_PUBLIC_KEY", "VAPID_PRIVATE_KEY", "CRON_SECRET", "OPENAI_API_KEY", "APNS_KEY", "ABLY_API_KEY"])
  process.env[name] = "";
process.env.NODE_ENV = "production";
process.env.ILOV3U_ENV = "production";
// Production refuses to start without these (QC6 F2); a test that sets one itself keeps its own.
for (const [name, value] of Object.entries(productionBootVars())) if (!process.env[name]) process.env[name] = value;
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
globalThis.fetch = () => {
  throw new Error("External network is disabled in these tests");
};

const { raw, seedSpace, forSpace } = await testDb();
const OTHER = randomUUID();
const OTHER_USERS = { a: randomUUID(), b: randomUUID() };
await seedSpace({ spaceId: OTHER, users: OTHER_USERS });
const { default: app } = await import("../server/app.js");
const { schema } = await import("../server/db/client.js");
const storageLib = await import("../server/lib/storage.js");
const { dropMediaRefs, requireOwnMedia } = await import("../server/lib/mediaRefs.js");
const { dropItem } = await import("../server/lib/delivery.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { signIn } = await import("./test-support/session.mjs");
app.onError((error) => {
  throw error;
});

// The server's store for these tests: local disk in a temp folder, on a clock the tests move.
const dir = mkdtempSync(join(tmpdir(), "ilov3u-media-refs-"));
let clock = Date.now();
const disk = storageLib.diskStorage({ dir, secret: randomBytes(32).toString("base64url"), now: () => clock });
storageLib.useStorage(disk);

async function phone(user, { space = SEEDED_SPACE_ID } = {}) {
  const session = await signIn(user, { db: raw, platform: "ios" });
  const call = (route, { method = "GET", body, auth = session.auth } = {}) =>
    app.request(`/api/${route}`, {
      method,
      headers: { "x-ilov3u": "1", ...(auth ? { authorization: auth } : {}), ...(body === undefined ? {} : { "content-type": "application/json" }) },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  return { ...session, space, call };
}
const answer = async (response, status = 200) => {
  const text = await response.text();
  assert.equal(response.status, status, text);
  return text ? JSON.parse(text) : null;
};
const b64 = (n) => randomBytes(n).toString("base64");
const item = (version, extra = {}) => ({ version, ciphertext: b64(64), commitment: b64(32), paddedSize: 64, ...extra });
const a = await phone(SEEDED_USERS.a);
const b = await phone(SEEDED_USERS.b);
const stranger = await phone(OTHER_USERS.a, { space: OTHER });

/** Starts an upload, sends the bytes and stores the file item that names it: its reference. */
async function fileItem(who) {
  const started = await answer(await who.call("media", { method: "POST", body: { size: 100 } }));
  assert.equal((await app.request(started.upload.url, { method: "PUT", headers: started.upload.headers, body: randomBytes(100) })).status, 200);
  const id = randomUUID();
  await answer(await who.call(`items/${id}`, { method: "PUT", body: item(1, { media: [started.id] }) }));
  return { id, object: started.id, ref: `media:${id}` };
}
/** A letter, note or any other item: no files. */
async function plainItem(who) {
  const id = randomUUID();
  await answer(await who.call(`items/${id}`, { method: "PUT", body: item(1) }));
  return { id, ref: `media:${id}` };
}
const stored = (id) => disk.stat(storageLib.objectPath(SEEDED_SPACE_ID, id));
const itemOf = async (id) => (await forSpace(SEEDED_SPACE_ID).select().from(schema.sealedItems).where(eq(schema.sealedItems.id, id)))[0];
// Chat messages are sealed items since phase 5a, and each claims its own files (lib/mediaObjects.js
// attachObjects). The slide puzzle's photo list named files by reference until phase 7b took it off
// the server (a photo puzzle is a sealed item now): its route is gone.
const nameIt = (who, ref) => who.call("me/games/pastime/slide-photos", { method: "PUT", body: { photos: [{ url: ref, caption: "" }] } });
const intact = async (who, thing, label) => {
  assert.equal((await who.call(`items/${thing.id}`)).status, 200, `${label}: still there`);
  assert.equal((await itemOf(thing.id)).deletedAt, null, `${label}: no tombstone`);
  if (thing.object) assert.ok(await stored(thing.object), `${label}: its file is still stored`);
};

/** The QC's probe: `taker` tries to take or delete `owner`'s items through a feature that names files. */
async function probe(owner, taker) {
  const letter = await plainItem(owner);
  const photo = await fileItem(owner);
  // The direct way was always refused.
  assert.equal((await taker.call(`items/${letter.id}`, { method: "DELETE" })).status, 403);
  // The slide puzzle's photo list (gone in 7b): nothing there to name them in.
  for (const thing of [letter, photo]) assert.equal((await nameIt(taker, thing.ref)).status, 404);
  // Claiming the owner's stored file for one of the taker's own items (a chat photo, phase 5a): refused.
  const claimed = await taker.call(`items/${randomUUID()}`, { method: "PUT", body: item(1, { media: [photo.object] }) });
  assert.ok([403, 409].includes(claimed.status), `claimed: ${claimed.status}`);
  await intact(owner, letter, "the letter");
  await intact(owner, photo, "the photo");
  // The taker's own photo, deleted: its file item goes, and its file with it.
  const own = await fileItem(taker);
  await answer(await taker.call(`items/${own.id}`, { method: "DELETE" }));
  assert.ok((await itemOf(own.id)).deletedAt, "the sender's own file item is tombstoned");
  assert.equal(await stored(own.object), null, "and its file removed");
  return { letter, photo };
}

try {
  await test("F1 probe, partner B against partner A: 403, and partner A's letter and photo are intact", async () => {
    await probe(a, b);
  });

  await test("F1 probe, partner A against partner B: 403, and partner B's letter and photo are intact", async () => {
    await probe(b, a);
  });

  await test("dropItem takes only its author's file items; dropMediaRefs needs whose files they are", async () => {
    const db = forSpace(SEEDED_SPACE_ID);
    const letter = await plainItem(a);
    const photo = await fileItem(a);
    assert.equal(await dropItem(db, letter.id, { authorId: SEEDED_USERS.a }), 0, "not a file item, even for its author");
    assert.equal(await dropItem(db, photo.id, { authorId: SEEDED_USERS.b }), 0, "not the other's");
    assert.equal(await dropItem(db, photo.id), 0, "never without an author");
    assert.equal(await dropMediaRefs(db, [letter.ref, photo.ref]), 0, "never without an author");
    assert.equal(await dropMediaRefs(db, [letter.ref, photo.ref], { authorId: SEEDED_USERS.b }), 0);
    await intact(a, letter, "the letter");
    await intact(a, photo, "the photo");
    assert.equal(await dropMediaRefs(db, [letter.ref, photo.ref], { authorId: SEEDED_USERS.a }), 1, "the author's file item only");
    await intact(a, letter, "the letter");
    assert.ok((await itemOf(photo.id)).deletedAt);
    assert.equal(await stored(photo.object), null);
  });

  await test("A reference must be the writer's own live file item: not deleted, not viewed, not someone else's", async () => {
    const gone = await fileItem(b);
    await answer(await b.call(`items/${gone.id}`, { method: "DELETE" }));
    // (No route names files by reference since 7b; the check itself stays, for the next one that does.)
    const check = (space, userId, ref) => requireOwnMedia(forSpace(space), { photos: [{ url: ref }] }, userId).then(() => 200, (error) => error.status);
    assert.equal(await check(SEEDED_SPACE_ID, SEEDED_USERS.b, gone.ref), 403, "a deleted item");
    assert.equal(await check(SEEDED_SPACE_ID, SEEDED_USERS.b, `media:${randomUUID()}`), 403, "no such item");
    assert.equal(await check(OTHER, OTHER_USERS.a, (await fileItem(a)).ref), 403, "another space's");
    assert.equal(await check(SEEDED_SPACE_ID, SEEDED_USERS.a, (await fileItem(b)).ref), 403, "the partner's");
    const fine = await fileItem(b);
    assert.equal(await check(SEEDED_SPACE_ID, SEEDED_USERS.b, fine.ref), 200);
  });
} finally {
  rmSync(dir, { recursive: true, force: true });
}
