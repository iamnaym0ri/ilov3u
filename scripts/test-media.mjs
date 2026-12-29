// Phase 4b on the server: sealed files (ENCRYPTION.md section 3, "Media"; lib/storage.js,
// lib/mediaObjects.js, routes/media.js). The storage adapter's contract on local disk, the Supabase
// adapter's requests (configured, not exercised: a stand-in fetch), links that expire and open for
// the space's members only, files that go with their item, and every deletion path (an item, an
// edit, view-once, a feature letting go, a closed space, an account, the daily sweep). The plain
// upload routes and the plain widget routes are gone.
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
process.env.SUB_HASH_SECRET = randomBytes(32).toString("base64url");
process.env.DATABASE_URL = "postgresql://test:test@db.example.invalid/ilov3u";
process.env.VERCEL_ENV = "production";
process.env.SITE_URL = "https://ilov3u.love";
process.env.SESSION_SECRET = randomBytes(32).toString("base64url");
Object.assign(process.env, productionBootVars());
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
const media = await import("../server/lib/mediaObjects.js");
const { SMALL_FILE, STORAGE_LIMITS } = await import("../shared/limits.js");
const { dropMediaRefs, isMediaRef, refsIn } = await import("../server/lib/mediaRefs.js");
const { deleteClosedSpaces } = await import("../server/lib/spaceLife.js");
const { deleteAccount, finishDueDeletions } = await import("../server/lib/account.js");
const { readEnv, productionConfigurationIssues } = await import("../server/configuration.js");
const { resetLimits } = await import("../server/auth/rateLimit.js");
const { signIn } = await import("./test-support/session.mjs");
app.onError((error) => {
  throw error;
});

// The server's store for these tests: local disk in a temp folder, on a clock the tests move.
const dir = mkdtempSync(join(tmpdir(), "ilov3u-media-"));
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

/** Starts an upload and sends `bytes` through its signed link. */
async function upload(who, bytes, { size = bytes.length } = {}) {
  const started = await answer(await who.call("media", { method: "POST", body: { size } }));
  assert.match(started.id, /^[A-Za-z0-9_-]{22}$/);
  assert.equal(started.upload.method, "PUT");
  const put = await app.request(started.upload.url, { method: "PUT", headers: started.upload.headers, body: bytes });
  return { id: started.id, upload: started.upload, status: put.status };
}
const stored = (space, id) => disk.stat(storageLib.objectPath(space, id));
const rowOf = async (space, id) => (await forSpace(space).select().from(schema.mediaObjects).where(eq(schema.mediaObjects.id, id)))[0] ?? null;

try {
  await test("The local adapter: signed links for one path and one operation, until they expire", async () => {
    const path = storageLib.objectPath(SEEDED_SPACE_ID, storageLib.newObjectId());
    const up = await disk.signUpload(path, { bytes: 100, origin: "http://local" });
    const query = Object.fromEntries(new URL(up.url).searchParams);
    assert.deepEqual(disk.verify(query, "put"), { path, maxBytes: 100 });
    assert.equal(disk.verify(query, "get"), null, "an upload link doesn't download");
    assert.equal(disk.verify({ ...query, p: storageLib.objectPath(SEEDED_SPACE_ID, storageLib.newObjectId()) }, "put"), null, "nor write elsewhere");
    assert.equal(disk.verify({ ...query, n: "1000" }, "put"), null, "nor carry more");
    assert.equal(disk.verify({ ...query, s: query.s.replace(/^./, (c) => (c === "A" ? "B" : "A")) }, "put"), null, "a changed signature");
    clock += storageLib.LINK_SECONDS * 1000 + 1000;
    assert.equal(disk.verify(query, "put"), null, "expired");
    clock = Date.now();
    // Paths outside spaces/<space id>/<object id> are refused outright.
    for (const bad of ["spaces/x/y", `spaces/${SEEDED_SPACE_ID}/../etc`, `${SEEDED_SPACE_ID}/abc`, `spaces/${SEEDED_SPACE_ID}/short`]) {
      await assert.rejects(disk.signUpload(bad, { bytes: 1, origin: "http://local" }), /object path/, bad);
    }
    await assert.rejects(disk.removePrefix("spaces/"), /prefix/);
  });

  await test("The local adapter: an upload is written once, never past its size, read whole or by range, removed", async () => {
    const bytes = randomBytes(70_000);
    const sent = await upload(a, bytes);
    assert.equal(sent.status, 200);
    assert.deepEqual(await stored(SEEDED_SPACE_ID, sent.id), { size: bytes.length });
    // The same link again: the object is never overwritten.
    assert.equal((await app.request(sent.upload.url, { method: "PUT", body: randomBytes(10) })).status, 409);
    // More bytes than declared: refused, and nothing is stored.
    const small = await upload(a, randomBytes(5000), { size: 4000 });
    assert.equal(small.status, 413);
    assert.equal(await stored(SEEDED_SPACE_ID, small.id), null);
    // Downloading: whole, and a range (videos seek). Before an item names it, only its uploader may.
    const link = await answer(await a.call(`media/${sent.id}`));
    assert.equal(link.size, bytes.length);
    const whole = await app.request(link.url);
    assert.equal(whole.status, 200);
    assert.deepEqual(Buffer.from(await whole.arrayBuffer()), bytes);
    const part = await app.request(link.url, { headers: { range: "bytes=65536-65545" } });
    assert.equal(part.status, 206);
    assert.deepEqual(Buffer.from(await part.arrayBuffer()), bytes.subarray(65536, 65546));
    // A session alone doesn't open the local link route: only a signed link does.
    assert.equal((await a.call(`media/local?op=get&p=${encodeURIComponent(storageLib.objectPath(SEEDED_SPACE_ID, sent.id))}`)).status, 403);
    // Listing and removal.
    assert.ok((await disk.list(storageLib.spacePrefix(SEEDED_SPACE_ID))).includes(storageLib.objectPath(SEEDED_SPACE_ID, sent.id)));
    assert.equal(await disk.remove([storageLib.objectPath(SEEDED_SPACE_ID, sent.id)]), 1);
    assert.equal(await stored(SEEDED_SPACE_ID, sent.id), null);
    assert.equal(await disk.remove([storageLib.objectPath(SEEDED_SPACE_ID, sent.id)]), 0, "already gone");
  });

  await test("Supabase Storage (configured, not exercised): the requests the adapter makes", async () => {
    const calls = [];
    const answers = [];
    const fakeFetch = async (url, init) => {
      calls.push({ url, method: init.method, headers: init.headers, body: init.body ? JSON.parse(init.body) : undefined });
      const [status, body] = answers.shift() ?? [200, null];
      return new Response(body === null ? "" : JSON.stringify(body), { status });
    };
    const key = "service-role-key-for-the-test-only";
    const s = storageLib.supabaseStorage({ url: "https://project.supabase.co/", key, bucket: "media", fetch: fakeFetch, now: () => 0 });
    const path = storageLib.objectPath(SEEDED_SPACE_ID, storageLib.newObjectId());
    answers.push([200, { url: `/object/upload/sign/media/${path}?token=t1` }]);
    const up = await s.signUpload(path, { bytes: 10 });
    assert.equal(calls[0].url, `https://project.supabase.co/storage/v1/object/upload/sign/media/${path}`);
    assert.equal(calls[0].method, "POST");
    assert.equal(calls[0].headers.Authorization, `Bearer ${key}`);
    assert.equal(calls[0].headers.apikey, key);
    assert.equal(up.url, `https://project.supabase.co/storage/v1/object/upload/sign/media/${path}?token=t1`);
    assert.deepEqual([up.method, up.headers["x-upsert"]], ["PUT", "false"]);
    answers.push([200, { signedURL: `/object/sign/media/${path}?token=t2` }]);
    const down = await s.signDownload(path);
    assert.deepEqual(calls[1].body, { expiresIn: storageLib.LINK_SECONDS });
    assert.equal(down.url, `https://project.supabase.co/storage/v1/object/sign/media/${path}?token=t2`);
    answers.push([200, [{ name: path.split("/")[2], metadata: { size: 1234 } }]]);
    assert.deepEqual(await s.stat(path), { size: 1234 });
    assert.deepEqual(calls[2].body.prefix, `spaces/${SEEDED_SPACE_ID}`);
    answers.push([200, [{ name: "x" }]]);
    assert.equal(await s.remove([path]), 1);
    assert.deepEqual([calls[3].method, calls[3].url, calls[3].body], ["DELETE", "https://project.supabase.co/storage/v1/object/media", { prefixes: [path] }]);
    // A space's folder: listed, deleted, listed again until empty.
    const prefix = storageLib.spacePrefix(OTHER);
    answers.push([200, [{ name: "aaaaaaaaaaaaaaaaaaaaaa" }, { name: "bbbbbbbbbbbbbbbbbbbbbb" }]], [200, [{}, {}]], [200, []]);
    assert.equal(await s.removePrefix(prefix), 2);
    assert.deepEqual(calls[5].body.prefixes, [`spaces/${OTHER}/aaaaaaaaaaaaaaaaaaaaaa`, `spaces/${OTHER}/bbbbbbbbbbbbbbbbbbbbbb`]);
    // A refusal says its status only (an answer may echo the request).
    answers.push([400, { message: "secret detail" }]);
    await assert.rejects(s.signDownload(path), (error) => error.status === 400 && !error.message.includes("secret"));
    // #445: the log names the refusal (its status and the storage's error name), never its message.
    answers.push([400, { statusCode: "404", error: "Bucket not found", message: `the bucket for ${path}` }]);
    await assert.rejects(s.signUpload(path, { bytes: 10 }), (error) => error.code === "storage-400-Bucket_not_found" && !String(error.code).includes(SEEDED_SPACE_ID));
    const { errorLabel } = await import("../server/lib/logSafe.js");
    assert.equal(errorLabel(Object.assign(new Error("x"), { code: storageLib.storageCode(500, { error: "x".repeat(80) }) })), `Error ${`storage-500-${"x".repeat(80)}`.slice(0, 40)}`);
  });

  await test("Uploads: members only, an expiring download link, the extension key may read, the uploader takes back", async () => {
    resetLimits();
    const bytes = randomBytes(2048);
    const sent = await upload(a, bytes);
    // Before an item names it, only the uploader fetches it (phase 4c); then the partner may too.
    await answer(await b.call(`media/${sent.id}`), 404);
    await answer(await a.call(`media/${sent.id}`));
    await answer(await a.call(`items/${randomUUID()}`, { method: "PUT", body: item(1, { media: [sent.id] }) }));
    // The partner may fetch it; another space's person finds nothing; no session, nothing at all.
    const link = await answer(await b.call(`media/${sent.id}`));
    assert.ok(Date.parse(link.expiresAt) - clock <= storageLib.LINK_SECONDS * 1000 + 1000);
    await answer(await stranger.call(`media/${sent.id}`), 404);
    assert.equal((await a.call(`media/${sent.id}`, { auth: null })).status, 401);
    assert.equal((await answer(await stranger.call("media", { method: "POST", body: { size: 100 } }))).id.length, 22, "they upload into their own space");
    // The phone's extension key (the notification cards' thumbnails) may fetch links, not upload.
    const ext = (await answer(await a.call(`devices/${a.deviceId}/extension-key`, { method: "POST" }), 201)).key;
    await answer(await a.call(`media/${sent.id}`, { auth: `Bearer ${ext}` }));
    assert.equal((await a.call("media", { method: "POST", auth: `Bearer ${ext}`, body: { size: 100 } })).status, 401, "an extension key doesn't upload");
    // The link expires.
    clock += storageLib.LINK_SECONDS * 1000 + 2000;
    assert.equal((await app.request(link.url)).status, 403);
    clock = Date.now();
    // Sizes out of bounds.
    await answer(await a.call("media", { method: "POST", body: { size: storageLib.OBJECT_MAX_BYTES + 1 } }), 413);
    await answer(await a.call("media", { method: "POST", body: { size: 3 } }), 413);
    // Only the uploader takes it back, and only while no item has it.
    const loose = await upload(a, randomBytes(100));
    await answer(await b.call(`media/${loose.id}`, { method: "DELETE" }), 403);
    await answer(await a.call(`media/${sent.id}`, { method: "DELETE" }), 409);
    await answer(await a.call(`media/${loose.id}`, { method: "DELETE" }));
    assert.equal(await stored(SEEDED_SPACE_ID, loose.id), null);
    assert.equal(await rowOf(SEEDED_SPACE_ID, loose.id), null);
    await answer(await a.call(`media/${loose.id}`), 404);
  });

  await test("An item's files: claimed by it, only its author's own, and they go with the item", async () => {
    const full = await upload(a, randomBytes(4096));
    const thumb = await upload(a, randomBytes(512));
    const id = randomUUID();
    await answer(await a.call(`items/${id}`, { method: "PUT", body: item(1, { media: [full.id, thumb.id] }) }));
    for (const file of [full, thumb]) assert.equal((await rowOf(SEEDED_SPACE_ID, file.id)).itemId, id);
    // Attached: the uploader can't take it back alone; no other item may claim it.
    await answer(await a.call(`media/${full.id}`, { method: "DELETE" }), 409);
    await answer(await a.call(`items/${randomUUID()}`, { method: "PUT", body: item(1, { media: [full.id] }) }), 409);
    // The partner can't put A's file in their own item; an upload with no bytes, or another space's id, isn't there.
    const theirs = await upload(b, randomBytes(100));
    await answer(await b.call(`items/${randomUUID()}`, { method: "PUT", body: item(1, { media: [full.id] }) }), 403);
    const empty = await answer(await a.call("media", { method: "POST", body: { size: 100 } }));
    await answer(await a.call(`items/${randomUUID()}`, { method: "PUT", body: item(1, { media: [empty.id] }) }), 400);
    const elsewhere = await upload(stranger, randomBytes(100));
    await answer(await a.call(`items/${randomUUID()}`, { method: "PUT", body: item(1, { media: [elsewhere.id] }) }), 400);
    await answer(await b.call(`items/${randomUUID()}`, { method: "PUT", body: item(1, { media: [theirs.id] }) }));
    // An edit that drops the thumbnail: it's removed from storage; the full size stays.
    await answer(await a.call(`items/${id}`, { method: "PUT", body: item(2, { media: [full.id] }) }));
    assert.equal(await stored(SEEDED_SPACE_ID, thumb.id), null);
    assert.equal(await rowOf(SEEDED_SPACE_ID, thumb.id), null);
    assert.ok(await stored(SEEDED_SPACE_ID, full.id));
    // The author deletes the item: its file goes, and its link is gone.
    await answer(await a.call(`items/${id}`, { method: "DELETE" }));
    assert.equal(await stored(SEEDED_SPACE_ID, full.id), null);
    await answer(await b.call(`media/${full.id}`), 404);
  });

  await test("A view-once photo's file goes when it's viewed", async () => {
    const photo = await upload(a, randomBytes(3000));
    const id = randomUUID();
    await answer(await a.call(`items/${id}`, { method: "PUT", body: item(1, { media: [photo.id], viewOnce: true }) }));
    assert.ok(await stored(SEEDED_SPACE_ID, photo.id));
    await answer(await b.call(`items/${id}/viewed`, { method: "POST" }));
    assert.equal(await stored(SEEDED_SPACE_ID, photo.id), null);
  });

  await test("A feature letting go of a file deletes its media item and the stored file (only its author's)", async () => {
    const drawing = await upload(a, randomBytes(1000));
    const itemId = randomUUID();
    await answer(await a.call(`items/${itemId}`, { method: "PUT", body: item(1, { media: [drawing.id] }) }));
    const ref = `media:${itemId}`;
    assert.ok(isMediaRef(ref) && !isMediaRef("/api/uploads/media?path=x") && !isMediaRef(`media:${itemId}x`));
    assert.deepEqual(refsIn({ items: [{ url: ref }, { poster: { url: ref } }] }), [ref]);
    // Doodles are drawing pins since phase 5b (their phone deletes the media item itself); the
    // features still on the server let go the same way. Only its owner's deletion lets go of it.
    assert.equal(await dropMediaRefs(forSpace(SEEDED_SPACE_ID), [ref], { authorId: SEEDED_USERS.b }), 0);
    assert.equal(await dropMediaRefs(forSpace(SEEDED_SPACE_ID), [ref], { authorId: SEEDED_USERS.a }), 1);
    assert.equal(await stored(SEEDED_SPACE_ID, drawing.id), null);
    const [row] = await forSpace(SEEDED_SPACE_ID).select().from(schema.sealedItems).where(eq(schema.sealedItems.id, itemId));
    assert.ok(row.deletedAt, "a tombstone, so both phones drop it");
  });

  await test("QC F9: a download link only while its item may be read: not held from the partner, not once viewed or deleted", async () => {
    resetLimits();
    const held = await upload(a, randomBytes(300));
    const heldItem = randomUUID();
    await answer(await a.call(`items/${heldItem}`, { method: "PUT", body: item(1, { media: [held.id], visibleAt: new Date(Date.now() + 3 * 86400_000).toISOString() }) }));
    assert.equal((await answer(await b.call(`media/${held.id}`), 403)).error, "held", "the partner waits for its time");
    await answer(await a.call(`media/${held.id}`), 200, "its author may");
    const once = await upload(a, randomBytes(300));
    const onceItem = randomUUID();
    await answer(await a.call(`items/${onceItem}`, { method: "PUT", body: item(1, { media: [once.id], viewOnce: true }) }));
    await answer(await b.call(`media/${once.id}`));
    await answer(await b.call(`items/${onceItem}/viewed`, { method: "POST" }));
    await answer(await b.call(`media/${once.id}`), 404);
    await answer(await a.call(`media/${once.id}`), 404, "viewed: gone for its author too");
  });

  await test("QC F9: the extension key only creates items; a new version of one is the app's", async () => {
    resetLimits();
    const ext = (await answer(await a.call(`devices/${a.deviceId}/extension-key`, { method: "POST" }), 201)).key;
    const id = randomUUID();
    await answer(await a.call(`items/${id}`, { method: "PUT", auth: `Bearer ${ext}`, body: item(1) }));
    assert.equal((await answer(await a.call(`items/${id}`, { method: "PUT", auth: `Bearer ${ext}`, body: item(1) }), 409)).error, "stale_version", "a retried create");
    assert.equal((await answer(await a.call(`items/${id}`, { method: "PUT", auth: `Bearer ${ext}`, body: item(2) }), 403)).error, "create_only");
    const letter = randomUUID();
    await answer(await a.call(`items/${letter}`, { method: "PUT", body: item(1) }));
    assert.equal((await answer(await a.call(`items/${letter}`, { method: "PUT", auth: `Bearer ${ext}`, body: item(2) }), 403)).error, "create_only");
    await answer(await a.call(`items/${letter}`, { method: "PUT", body: item(2) }), 200, "the app's session may");
  });

  await test("QC F7: a storage delete that fails keeps its row removing, and the daily job tries again", async () => {
    resetLimits();
    const photo = await upload(a, randomBytes(400));
    const itemId = randomUUID();
    await answer(await a.call(`items/${itemId}`, { method: "PUT", body: item(1, { media: [photo.id] }) }));
    // The storage refuses removals for a while.
    storageLib.useStorage({ ...disk, remove: async () => { throw new Error("storage unavailable"); } });
    await answer(await a.call(`items/${itemId}`, { method: "DELETE" }));
    const kept = await rowOf(SEEDED_SPACE_ID, photo.id);
    assert.ok(kept?.removingAt, "the row stays, marked removing");
    assert.equal(kept.itemId, null);
    assert.ok(await stored(SEEDED_SPACE_ID, photo.id), "the bytes are still there");
    await answer(await b.call(`media/${photo.id}`), 404, "and no link opens it");
    assert.equal(await media.retryRemovals(raw, new Date(Date.now() + 11 * 60_000)), 0, "still refused: still kept");
    assert.ok(await rowOf(SEEDED_SPACE_ID, photo.id));
    // The storage is back: the daily job takes it.
    storageLib.useStorage(disk);
    assert.equal(await media.retryRemovals(raw, new Date()), 0, "not before ten minutes (one may still be in flight)");
    assert.ok((await media.retryRemovals(raw, new Date(Date.now() + 11 * 60_000))) >= 1);
    assert.equal(await stored(SEEDED_SPACE_ID, photo.id), null);
    assert.equal(await rowOf(SEEDED_SPACE_ID, photo.id), null);
  });

  await test("QC F8: the bytes each space stores are counted against its plan, never gated (LIMITS_ON off)", async () => {
    resetLimits();
    const rows = async (space) => (await forSpace(space).select().from(schema.mediaObjects)).filter((r) => !r.removingAt);
    const use = await answer(await a.call("media/usage"));
    assert.equal(use.bytes, (await rows(SEEDED_SPACE_ID)).reduce((n, r) => n + r.size, 0));
    assert.deepEqual([use.limit, use.over, use.blocked], [STORAGE_LIMITS.free, false, false]);
    assert.equal(STORAGE_LIMITS.free, 1024 ** 3);
    assert.equal(STORAGE_LIMITS.paid, 20 * 1024 ** 3);
    const more = await upload(b, randomBytes(1000));
    assert.equal((await answer(await b.call("media/usage"))).bytes, use.bytes + 1000, "both people's files, one count");
    // Another space counts its own.
    assert.equal((await answer(await stranger.call("media/usage"))).bytes, (await rows(OTHER)).reduce((n, r) => n + r.size, 0));
    // Over the free limit: counted as over, still nothing blocked.
    await forSpace(SEEDED_SPACE_ID).update(schema.mediaObjects).set({ size: STORAGE_LIMITS.free + 1 }).where(eq(schema.mediaObjects.id, more.id));
    const over = await answer(await a.call("media/usage"));
    assert.deepEqual([over.over, over.blocked], [true, false]);
    await answer(await b.call("media", { method: "POST", body: { size: 100 } }), 200, "uploads still go");
    await answer(await b.call("media", { method: "POST", body: { size: 50 * 1024 ** 2 } }), 200, "big ones too");
    // The same with the switch on (round 7): a big file waits, once what fills the room is ten minutes old.
    const start = (size, more = {}) => media.createUpload(forSpace(SEEDED_SPACE_ID), { userId: SEEDED_USERS.a }, { size }, { origin: "http://local", on: true, ...more });
    const film = 50 * 1024 ** 2;
    assert.ok((await start(film)).id, "just now: what's under way may finish");
    await forSpace(SEEDED_SPACE_ID).update(schema.mediaObjects).set({ createdAt: new Date(Date.now() - 11 * 60_000) }).where(eq(schema.mediaObjects.id, more.id));
    await assert.rejects(start(film), (error) => error.status === 402 && error.code === "no_room");
    assert.ok((await start(SMALL_FILE)).id, "a small one always goes");
    assert.ok((await start(film, { paid: async () => true })).id, "with plus there's room");
    await answer(await b.call(`media/${more.id}`), 200, "and everything there still opens");
    await answer(await b.call(`media/${more.id}`, { method: "DELETE" }));
  });

  await test("Unclaimed uploads are swept after a day; an account's go when it's deleted", async () => {
    const old = await upload(a, randomBytes(100));
    const fresh = await upload(a, randomBytes(100));
    await forSpace(SEEDED_SPACE_ID).update(schema.mediaObjects).set({ createdAt: new Date(Date.now() - 25 * 3600 * 1000) }).where(eq(schema.mediaObjects.id, old.id));
    assert.ok((await media.sweepUnclaimed(raw)) >= 1);
    assert.equal(await stored(SEEDED_SPACE_ID, old.id), null);
    assert.ok(await stored(SEEDED_SPACE_ID, fresh.id), "a fresh upload stays");
    // B's account: their unclaimed upload goes at once, their item's file stays for A's 7 days.
    const loose = await upload(b, randomBytes(100));
    const kept = await upload(b, randomBytes(100));
    await answer(await b.call(`items/${randomUUID()}`, { method: "PUT", body: item(1, { media: [kept.id] }) }));
    const outcome = await deleteAccount(raw, SEEDED_USERS.b, { reason: "requested" });
    assert.equal(outcome.done, false, "waits for the closed space's 7 days");
    assert.equal(await stored(SEEDED_SPACE_ID, loose.id), null);
    assert.ok(await stored(SEEDED_SPACE_ID, kept.id));
  });

  await test("A closed space's files all go with it (deleteClosedSpaces), and the account finishes", async () => {
    // Space one closed when B's deletion began; its 7 days are over.
    const before = await disk.list(storageLib.spacePrefix(SEEDED_SPACE_ID));
    assert.ok(before.length > 0, "files were stored");
    await raw.update(schema.spaces).set({ deleteAfter: new Date(Date.now() - 1000) }).where(eq(schema.spaces.id, SEEDED_SPACE_ID));
    const deleted = await deleteClosedSpaces(raw);
    assert.ok(deleted >= 1);
    assert.deepEqual(await disk.list(storageLib.spacePrefix(SEEDED_SPACE_ID)), []);
    assert.equal((await raw.select().from(schema.spaces).where(eq(schema.spaces.id, SEEDED_SPACE_ID))).length, 0);
    // The other space's files are untouched.
    assert.ok((await disk.list(storageLib.spacePrefix(OTHER))).length > 0);
    // B's deletion finishes now that the space is gone.
    assert.ok((await finishDueDeletions(raw, new Date(Date.now() + 8 * 86400 * 1000))) >= 1, "its day comes");
    assert.equal((await raw.select().from(schema.users).where(eq(schema.users.id, SEEDED_USERS.b))).length, 0);
  });

  await test("The plain upload and widget routes are gone, the Shortcut check-in's too (phase 5c)", async () => {
    resetLimits();
    const c = await phone(OTHER_USERS.b, { space: OTHER });
    for (const [method, route] of [
      ["GET", "uploads/config"],
      ["POST", "uploads/local?folder=art"],
      ["POST", "uploads/blob"],
      ["GET", `uploads/media?path=spaces%2F${OTHER}%2Fart%2Fx.png`],
      ["GET", "uploads/resolve?path=x"],
      ["GET", "widget/app"],
      ["POST", "widget/tap"],
      ["POST", "widget/reply"],
      ["GET", "me/widgets"],
      ["GET", "widget"],
      ["GET", "widget/menu"],
      ["PUT", "widget/status"],
    ]) {
      const response = await c.call(route, { method, ...(["POST", "PUT"].includes(method) ? { body: {} } : {}) });
      assert.equal(response.status, 404, `${method} ${route}`);
    }
  });

  await test("Production keeps files in Supabase Storage, and says which setting is missing", async () => {
    // This server is in production mode with no Supabase project connected: uploads say so.
    const c = await phone(OTHER_USERS.b, { space: OTHER });
    storageLib.useStorage(null);
    try {
      assert.equal((await answer(await c.call("media", { method: "POST", body: { size: 100 } }), 503)).error, "not_configured");
    } finally {
      storageLib.useStorage(disk);
    }
    const base = { ILOV3U_ENV: "production", SESSION_SECRET: "x".repeat(40), SUB_HASH_SECRET: "y".repeat(40), DATABASE_URL: "postgresql://u:p@db.example/ilov3u", SITE_URL: "https://ilov3u.love/" };
    const issues = (extra) => productionConfigurationIssues(readEnv({ ...base, ...extra })).filter((issue) => /MEDIA|SUPABASE/.test(issue));
    assert.deepEqual(issues({ SUPABASE_URL: "https://p.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "k".repeat(40) }), []);
    // Not connected yet: the server starts, and uploads say so (below).
    assert.deepEqual(issues({}), []);
    assert.deepEqual(issues({ SUPABASE_URL: "https://p.supabase.co" }).map((i) => i.split(":")[0]), ["SUPABASE_SERVICE_ROLE_KEY"]);
    assert.deepEqual(issues({ MEDIA_STORAGE: "local" }).map((i) => i.split(":")[0]), ["MEDIA_STORAGE"]);
    assert.deepEqual(issues({ SUPABASE_URL: "http://p.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "k".repeat(40) }).map((i) => i.split(":")[0]), ["SUPABASE_URL"]);
    // Development and the tests use the local folder.
    assert.equal(readEnv({ ILOV3U_ENV: "development" }).mediaStorage, "local");
  });
} finally {
  storageLib.useStorage(null);
  rmSync(dir, { recursive: true, force: true });
}
