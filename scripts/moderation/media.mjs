// Sealed files (ENCRYPTION.md section 3, "Media"; the same format as ilov3u-crypto's media.rs,
// checked against core/vectors/media.json by scripts/test-moderation-files.mjs). Node's built-ins
// only, file to file in flat memory (a 200 MB video never sits in memory):
//
//   HKDF-SHA256(ikm = file key, empty salt) -> enc key ("ilov3u/media/v1 key", 32) and nonce prefix
//   ("ilov3u/media/v1 nonce", 7). The file is padded to padme(n + 1) bytes (the bytes, 0x80, zeros),
//   cut into 64 KiB chunks; chunk i is AES-256-GCM under prefix || i (u32 BE) || 1 for the final
//   chunk else 0, additional data "ilov3u/media/v1". The blob is the sealed chunks in order, and an
//   item names each file by its key and the SHA-256 of its blob.
//
// A report carries each reported file sealed again by the reporter's phone, under a key of its own
// (phase 6a): openBlob opens that copy, and sealedHash seals the opened file again under the key the
// sender's item gave it and returns the blob's SHA-256: when it equals the hash in the sender's item
// (checked against its sealed copy on the server), the file is the one the sender sent.
import { createCipheriv, createDecipheriv, createHash, hkdfSync } from "node:crypto";
import { closeSync, fstatSync, ftruncateSync, openSync, readSync, writeSync } from "node:fs";

export const CHUNK = 64 * 1024;
const TAG = 16;
const SEALED_CHUNK = CHUNK + TAG;
const AD = Buffer.from("ilov3u/media/v1");

/** Padmé: `len` rounded up so at most O(log log len) of its bits show. */
export function padme(len) {
  if (len < 2) return len;
  const e = len.toString(2).length - 1; // floor(log2 len)
  const s = e.toString(2).length; // floor(log2 e) + 1
  const bits = e - Math.min(s, e);
  const unit = 2 ** bits;
  return Math.ceil(len / unit) * unit;
}
export const paddedLen = (n) => padme(n + 1);

export function derive(fileKey) {
  const key = Buffer.from(fileKey);
  if (key.length !== 32) throw Object.assign(new Error("a file key is 32 bytes"), { code: "key" });
  return {
    encKey: Buffer.from(hkdfSync("sha256", key, Buffer.alloc(0), Buffer.from("ilov3u/media/v1 key"), 32)),
    prefix: Buffer.from(hkdfSync("sha256", key, Buffer.alloc(0), Buffer.from("ilov3u/media/v1 nonce"), 7)),
  };
}

function nonce(prefix, index, last) {
  const n = Buffer.alloc(12);
  prefix.copy(n, 0);
  n.writeUInt32BE(index, 7);
  n[11] = last ? 1 : 0;
  return n;
}

function sealChunk(keys, index, last, chunk) {
  const cipher = createCipheriv("aes-256-gcm", keys.encKey, nonce(keys.prefix, index, last));
  cipher.setAAD(AD);
  return Buffer.concat([cipher.update(chunk), cipher.final(), cipher.getAuthTag()]);
}

function openChunk(keys, index, last, sealed) {
  if (sealed.length <= TAG || sealed.length > SEALED_CHUNK || (!last && sealed.length !== SEALED_CHUNK)) throw Object.assign(new Error("format"), { code: "format" });
  try {
    const decipher = createDecipheriv("aes-256-gcm", keys.encKey, nonce(keys.prefix, index, last));
    decipher.setAAD(AD);
    decipher.setAuthTag(sealed.subarray(sealed.length - TAG));
    return Buffer.concat([decipher.update(sealed.subarray(0, sealed.length - TAG)), decipher.final()]);
  } catch {
    throw Object.assign(new Error("decrypt"), { code: "decrypt" });
  }
}

/** How many chunks a blob of `length` bytes holds (or throws "format"). */
export function chunkCount(length) {
  const full = Math.floor(length / SEALED_CHUNK);
  const rest = length % SEALED_CHUNK;
  if (rest === 0 && full > 0) return full;
  if (rest > TAG) return full + 1;
  throw Object.assign(new Error("format"), { code: "format" });
}

/** The SHA-256 of a file on disk, read in chunks. */
export function fileHash(path) {
  const fd = openSync(path, "r");
  const hash = createHash("sha256");
  const buf = Buffer.alloc(SEALED_CHUNK);
  try {
    for (let n; (n = readSync(fd, buf, 0, buf.length, null)) > 0; ) hash.update(buf.subarray(0, n));
  } finally {
    closeSync(fd);
  }
  return hash.digest();
}

/**
 * Opens the blob at `blobPath` with `fileKey` into `outPath` (created 0600), chunk by chunk; checks
 * every tag, the final-chunk flag and the padding. Returns the opened file's size. On a failure the
 * output is emptied and the error's `code` says why ("format", "decrypt", "padding").
 */
export function openBlob(fileKey, blobPath, outPath) {
  const keys = derive(fileKey);
  const input = openSync(blobPath, "r");
  const output = openSync(outPath, "w+", 0o600); // read back for the padding
  try {
    const count = chunkCount(fstatSync(input).size);
    const buf = Buffer.alloc(SEALED_CHUNK);
    let written = 0;
    for (let i = 0; i < count; i += 1) {
      const n = readSync(input, buf, 0, SEALED_CHUNK, null);
      const plain = openChunk(keys, i, i === count - 1, buf.subarray(0, n));
      writeSync(output, plain);
      written += plain.length;
    }
    // The padding: the last byte that isn't zero is 0x80, and the padded length is exactly
    // padme(n + 1) for the n it leaves (one padded form per file). Read back from the end.
    let at = written;
    let marker = -1;
    const back = Buffer.alloc(CHUNK);
    while (at > 0 && marker < 0) {
      const from = Math.max(0, at - CHUNK);
      readSync(output, back, 0, at - from, from);
      for (let j = at - from - 1; j >= 0; j -= 1) {
        if (back[j] !== 0) {
          marker = back[j] === 0x80 ? from + j : -2;
          break;
        }
      }
      at = from;
    }
    if (marker < 0 || paddedLen(marker) !== written) throw Object.assign(new Error("padding"), { code: "padding" });
    ftruncateSync(output, marker);
    return marker;
  } catch (error) {
    ftruncateSync(output, 0);
    throw error;
  } finally {
    closeSync(input);
    closeSync(output);
  }
}

/** The sealed chunks of the file at `plainPath` under `fileKey`, as the phone seals it, one at a time. */
function* sealedChunks(fileKey, plainPath) {
  const keys = derive(fileKey);
  const fd = openSync(plainPath, "r");
  try {
    const size = fstatSync(fd).size;
    const padded = paddedLen(size);
    const count = Math.ceil(padded / CHUNK);
    const chunk = Buffer.alloc(CHUNK);
    for (let i = 0; i < count; i += 1) {
      const start = i * CHUNK;
      const len = Math.min(CHUNK, padded - start);
      chunk.fill(0, 0, len);
      const fromFile = Math.max(0, Math.min(len, size - start));
      if (fromFile > 0) readSync(fd, chunk, 0, fromFile, start);
      if (size >= start && size < start + len) chunk[size - start] = 0x80;
      yield sealChunk(keys, i, i === count - 1, chunk.subarray(0, len));
    }
  } finally {
    closeSync(fd);
  }
}

/** Seals the file at `plainPath` under `fileKey` as the phone does and returns the blob's SHA-256 (nothing is written). */
export function sealedHash(fileKey, plainPath) {
  const hash = createHash("sha256");
  for (const sealed of sealedChunks(fileKey, plainPath)) hash.update(sealed);
  return hash.digest();
}

/** Seals the file at `plainPath` under `fileKey` into `blobPath` (0600); returns the blob's SHA-256. */
export function sealBlob(fileKey, plainPath, blobPath) {
  const hash = createHash("sha256");
  const out = openSync(blobPath, "w", 0o600);
  try {
    for (const sealed of sealedChunks(fileKey, plainPath)) {
      writeSync(out, sealed);
      hash.update(sealed);
    }
  } finally {
    closeSync(out);
  }
  return hash.digest();
}
