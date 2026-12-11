// A report's files (phase 6a; ACCOUNTS.md section 6, ENCRYPTION.md section 8): the moderation
// folder's media.mjs opens and seals files exactly as the core does (core/vectors/media.json and
// padme.json), refuses every broken blob the vectors name, and read.mjs opens a fetched report's
// files and checks each against the hash in the sender's item. A copy sealed from a different
// picture under the claimed reference is caught.
import assert from "node:assert/strict";
import { test } from "node:test";
import { execFile } from "node:child_process";
import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const media = await import("./moderation/media.mjs");
const { moderationKeyPair, sealReport } = await import("./moderation/report-seal.mjs");
const { deriveItem, itemAdditionalData } = await import("./moderation/items.mjs");
const vectors = JSON.parse(await readFile(path.join(ROOT, "core/vectors/media.json"), "utf8"));
const padme = JSON.parse(await readFile(path.join(ROOT, "core/vectors/padme.json"), "utf8"));

const hex = (s) => Buffer.from(s, "hex");
const sha256 = (b) => createHash("sha256").update(b).digest();
function det({ label, len }) {
  const parts = [];
  for (let i = 0, have = 0; have < len; i += 1, have += 32) parts.push(sha256(Buffer.from(`ilov3u-vectors/${label}/${i}`)));
  return Buffer.concat(parts).subarray(0, len);
}
const plaintextOf = (c) => (c.plaintext !== undefined ? hex(c.plaintext) : det(c.plaintext_det));

async function withDir(fn) {
  const dir = await mkdtemp(path.join(os.tmpdir(), "ilov3u-moderation-files-"));
  try {
    return await fn(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test("media.mjs pads, seals and opens files exactly as the core's vectors say", async () => {
  for (const c of padme.cases) {
    assert.equal(media.padme(c.len), c.padme, `padme(${c.len})`);
    assert.equal(media.paddedLen(c.len), c.padded_len, `paddedLen(${c.len})`);
  }
  await withDir(async (dir) => {
    for (const c of [...vectors.small, ...vectors.large]) {
      const plain = plaintextOf(c);
      const keys = media.derive(hex(c.file_key));
      assert.deepEqual([keys.encKey.toString("hex"), keys.prefix.toString("hex")], [c.enc_key, c.nonce_prefix], c.name);
      const plainPath = path.join(dir, "plain");
      const blobPath = path.join(dir, "blob");
      const outPath = path.join(dir, "out");
      await writeFile(plainPath, plain);
      assert.equal(media.sealedHash(hex(c.file_key), plainPath).toString("hex"), c.blob_sha256, `${c.name}: sealedHash`);
      assert.equal(media.sealBlob(hex(c.file_key), plainPath, blobPath).toString("hex"), c.blob_sha256, `${c.name}: sealBlob`);
      const blob = await readFile(blobPath);
      assert.equal(blob.length, c.blob_len, c.name);
      if (c.blob) assert.equal(blob.toString("hex"), c.blob, c.name);
      assert.equal(media.chunkCount(blob.length), c.chunk_count, c.name);
      assert.equal(media.fileHash(blobPath).toString("hex"), c.blob_sha256);
      assert.equal(media.openBlob(hex(c.file_key), blobPath, outPath), plain.length, c.name);
      assert.ok((await readFile(outPath)).equals(plain), `${c.name}: opened byte for byte`);
      assert.equal((await stat(outPath)).mode & 0o777, 0o600);
    }
  });
});

/** A chunk of a vector's blob opened (its padded plaintext), for re-sealing with the other flag. */
function chunkPlain(keys, blob, index, last) {
  const SEALED = vectors.chunk_len + 16;
  const sealed = blob.subarray(index * SEALED, Math.min(blob.length, (index + 1) * SEALED));
  const nonce = Buffer.concat([keys.prefix, Buffer.alloc(5)]);
  nonce.writeUInt32BE(index, 7);
  nonce[11] = last ? 1 : 0;
  const d = createDecipheriv("aes-256-gcm", keys.encKey, nonce);
  d.setAAD(Buffer.from("ilov3u/media/v1"));
  d.setAuthTag(sealed.subarray(sealed.length - 16));
  return Buffer.concat([d.update(sealed.subarray(0, sealed.length - 16)), d.final()]);
}

function sealChunk(keys, index, last, plain) {
  const nonce = Buffer.concat([keys.prefix, Buffer.alloc(5)]);
  nonce.writeUInt32BE(index, 7);
  nonce[11] = last ? 1 : 0;
  const c = createCipheriv("aes-256-gcm", keys.encKey, nonce);
  c.setAAD(Buffer.from("ilov3u/media/v1"));
  return Buffer.concat([c.update(plain), c.final(), c.getAuthTag()]);
}

test("media.mjs refuses every broken blob the vectors name, and a bad padding, leaving nothing behind", async () => {
  await withDir(async (dir) => {
    const SEALED = vectors.chunk_len + 16;
    for (const bad of vectors.invalid) {
      const c = vectors.large.find((v) => v.name === bad.case) ?? vectors.small.find((v) => v.name === bad.case);
      const key = hex(c.file_key);
      const keys = media.derive(key);
      const plainPath = path.join(dir, "plain");
      await writeFile(plainPath, plaintextOf(c));
      media.sealBlob(key, plainPath, path.join(dir, "blob"));
      const blob = await readFile(path.join(dir, "blob"));
      const chunks = [];
      for (let at = 0; at < blob.length; at += SEALED) chunks.push(blob.subarray(at, at + SEALED));
      const op = bad.op;
      let broken;
      if (op.swap) [chunks[op.swap[0]], chunks[op.swap[1]]] = [chunks[op.swap[1]], chunks[op.swap[0]]];
      if (op.drop !== undefined) chunks.splice(op.drop, 1);
      if (op.duplicate !== undefined) chunks.splice(op.duplicate, 0, chunks[op.duplicate]);
      if (op.reseal) chunks[op.reseal.index] = sealChunk(keys, op.reseal.index, op.reseal.last, chunkPlain(keys, blob, op.reseal.index, op.reseal.index === chunks.length - 1));
      broken = Buffer.concat(chunks);
      if (op.flip !== undefined) broken[op.flip] ^= 1;
      if (op.truncate !== undefined) broken = blob.subarray(0, op.truncate);
      const blobPath = path.join(dir, "broken");
      const outPath = path.join(dir, "out");
      await writeFile(blobPath, broken);
      assert.throws(() => media.openBlob(key, blobPath, outPath), (e) => e.code === bad.expect.toLowerCase(), bad.name);
      assert.equal((await stat(outPath)).size, 0, `${bad.name}: nothing left of the file`);
    }
    // Padding: all zeros (no 0x80), and a 0x80 at a length padme doesn't give.
    const key = randomBytes(32);
    const keys = media.derive(key);
    for (const padded of [Buffer.alloc(100), Buffer.concat([Buffer.from("abc"), Buffer.from([0x80]), Buffer.alloc(6)])]) {
      await writeFile(path.join(dir, "badpad"), sealChunk(keys, 0, true, padded));
      assert.throws(() => media.openBlob(key, path.join(dir, "badpad"), path.join(dir, "out")), (e) => e.code === "padding");
    }
  });
});

/** One sealed item version, as the core seals it (items.mjs is the opening side). */
function sealItem({ key, spaceId, itemId, version, authorAccount, authorDevice, plaintext }) {
  const d = deriveItem(key, itemId);
  const cipher = createCipheriv("aes-256-gcm", d.encKey, d.nonce);
  cipher.setAAD(itemAdditionalData({ spaceId, itemId, version, authorAccount, authorDevice }));
  const pad = media.paddedLen(plaintext.length) - plaintext.length;
  const padded = Buffer.concat([plaintext, Buffer.from([0x80]), Buffer.alloc(pad - 1)]);
  return { ciphertext: Buffer.concat([cipher.update(padded), cipher.final(), cipher.getAuthTag()]), commitment: d.commitment };
}

test("read.mjs opens a fetched report's files and checks each against the sender's item; a swapped picture is caught", async () => {
  await withDir(async (dir) => {
    const tools = path.join(ROOT, "scripts/moderation");
    const keys = moderationKeyPair();
    const keyFile = path.join(dir, "moderation.key");
    await writeFile(keyFile, `${keys.privateKey}\n`, { mode: 0o600 });
    const [spaceId, reportId, itemId, reporter, reported, device] = [randomUUID(), randomUUID(), randomUUID(), randomUUID(), randomUUID(), randomUUID()];
    const objects = { sent: "AAAAAAAAAAAAAAAAAAAAAA", copy: "BBBBBBBBBBBBBBBBBBBBBB", other: "CCCCCCCCCCCCCCCCCCCCCC" };

    // The sender's photo, sealed under the key in their item.
    const photo = randomBytes(150_000);
    const other = randomBytes(150_000);
    await writeFile(path.join(dir, "photo"), photo);
    await writeFile(path.join(dir, "other"), other);
    const senderKey = randomBytes(32);
    const senderHash = media.sealedHash(senderKey, path.join(dir, "photo"));
    const body = { kind: "media", body: { caption: "hi" }, media: { files: [{ object: objects.sent, role: "full", part: 0, mime: "image/jpeg", ref: { key: senderKey.toString("base64"), hash: senderHash.toString("base64"), size: photo.length } }] } };
    const plaintext = Buffer.from(JSON.stringify(body));
    const itemKey = randomBytes(32);
    const sealedItem = sealItem({ key: itemKey, spaceId, itemId, version: 1, authorAccount: reported, authorDevice: device, plaintext });

    // The reporter's copies: the photo, and (a lie) another picture claiming to be it.
    const fetched = path.join(dir, "fetched");
    await mkdir(path.join(fetched, "files"), { recursive: true });
    const copy = (object, from) => {
      const key = randomBytes(32);
      const hash = media.sealBlob(key, path.join(dir, from), path.join(fetched, "files", object));
      return { item: itemId, part: 0, role: "full", mime: "image/jpeg", object, key: key.toString("base64"), hash: hash.toString("base64"), size: 150_000, original: objects.sent };
    };
    const write = async (files, extra = {}) => {
      const report = { v: 1, reason: "harassment", reporterId: reporter, reportedId: reported, spaceId, items: [{ id: itemId, version: 1, key: itemKey.toString("base64"), authorAccount: reported, authorDevice: device, plaintext: plaintext.toString("base64") }], files, ...extra };
      const row = { id: reportId, reporter_id: reporter, reported_id: reported, space_id: spaceId, reason: "harassment", item_ids: [itemId], sealed: sealReport(keys.publicKey, report).toString("base64"), created_at: "2026-12-10 10:00:00+00", status: "open" };
      const item = { id: itemId, version: 1, author_user_id: reported, author_device_id: device, ciphertext: sealedItem.ciphertext.toString("base64"), commitment: sealedItem.commitment.toString("base64"), deleted_at: null, viewed_at: null };
      await writeFile(path.join(fetched, "report.json"), JSON.stringify({ report: row, items: [item], files: files.map((f) => ({ id: f.object, size: 0 })) }));
    };
    const read = () => run(process.execPath, ["read.mjs", fetched, keyFile], { cwd: tools }).then((r) => ({ ...r, code: 0 }), (e) => e);

    const good = copy(objects.copy, "photo");
    await write([good], { missingFiles: 1 });
    let out = await read();
    assert.equal(out.code, 0, out.stdout + out.stderr);
    assert.match(out.stdout, new RegExp(`- item ${itemId} v1: VERIFIED`));
    assert.match(out.stdout, /OPENED opened\/.*-0-full\.jpg \(150000 bytes\); MATCHES the sender's file/);
    assert.match(out.stdout, /couldn't get 1 of the items' file\(s\)/);
    assert.ok((await readFile(path.join(fetched, "opened", `${itemId}-0-full.jpg`))).equals(photo));

    // Another picture, sealed honestly under the report's own key but claiming to be the sender's.
    await write([copy(objects.other, "other")]);
    out = await read();
    assert.equal(out.code, 1);
    assert.match(out.stdout, /DIFFERS from the sender's file/);

    // The fetched blob changed after the report was sealed: its hash is wrong; and one not fetched.
    await write([good, { ...good, object: "DDDDDDDDDDDDDDDDDDDDDD" }]);
    const blob = await readFile(path.join(fetched, "files", objects.copy));
    blob[10] ^= 1;
    await writeFile(path.join(fetched, "files", objects.copy), blob);
    out = await read();
    assert.equal(out.code, 1);
    assert.match(out.stdout, /full \(image\/jpeg\): didn't open \(hash\)/);
    assert.match(out.stdout, /missing \(not fetched\)/);

    // A report.json alone (no folder): the files can't be opened, and it says how to get them.
    await writeFile(path.join(fetched, "files", objects.copy), Buffer.from(blob.map((b, i) => (i === 10 ? b ^ 1 : b))));
    await write([good]);
    out = await run(process.execPath, ["read.mjs", path.join(fetched, "report.json"), keyFile], { cwd: tools }).catch((e) => e);
    assert.equal(out.code, 1);
    assert.match(out.stdout, /fetch it with fetch\.mjs --out <folder>/);
  });
});
