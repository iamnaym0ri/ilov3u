#!/usr/bin/env node
// ilov3u's own test vectors (ENCRYPTION.md §3–§5), written by a second, independent implementation:
// this file uses only node:crypto, and shares no code with the Rust crate it checks.
//
//   node core/vectors/generate.mjs           rewrite core/vectors/*.json
//   node core/vectors/generate.mjs --check   fail if a committed file differs from what this writes
//
// `cargo test -p ilov3u-crypto` checks the same bytes, as will the XCTest on the simulator and,
// later, the wasm build. Every input is derived from fixed labels (`det`), so the output never
// changes unless a scheme does.

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const GENERATOR = "core/vectors/generate.mjs";

// ---------- helpers ----------

const hex = (b) => Buffer.from(b).toString("hex");
const utf8 = (s) => Buffer.from(s, "utf8");
const sha256 = (b) => crypto.createHash("sha256").update(b).digest();

/** Deterministic test bytes: SHA-256("ilov3u-vectors/<label>/<i>") for i = 0, 1, … concatenated. */
export function det(label, n) {
  const out = Buffer.alloc(n);
  for (let off = 0, i = 0; off < n; off += 32, i += 1) sha256(utf8(`ilov3u-vectors/${label}/${i}`)).copy(out, off);
  return out;
}

const hkdf = (ikm, salt, info, n) => Buffer.from(crypto.hkdfSync("sha256", ikm, salt, utf8(info), n));

function u16(n) {
  const b = Buffer.alloc(2);
  b.writeUInt16BE(n);
  return b;
}
function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}
function u64(n) {
  const b = Buffer.alloc(8);
  b.writeBigUInt64BE(BigInt(n));
  return b;
}
const lp = (id) => Buffer.concat([u16(utf8(id).length), utf8(id)]);

function gcmSeal(key, nonce, ad, msg) {
  const c = crypto.createCipheriv("aes-256-gcm", key, nonce);
  c.setAAD(ad);
  return Buffer.concat([c.update(msg), c.final(), c.getAuthTag()]);
}

function flip(buf, index) {
  const out = Buffer.from(buf);
  out[index] ^= 0x01;
  return out;
}

// ---------- Padmé ----------

export function padme(len) {
  let L = BigInt(len);
  if (L < 2n) return Number(L);
  const E = BigInt(L.toString(2).length - 1);
  const S = BigInt(E.toString(2).length);
  const mask = (1n << (E - S)) - 1n;
  return Number((L + mask) & ~mask);
}
const paddedLen = (n) => padme(n + 1);

function pad(data) {
  const out = Buffer.alloc(paddedLen(data.length));
  data.copy(out);
  out[data.length] = 0x80;
  return out;
}

function padmeVectors() {
  const lens = [0, 1, 2, 3, 4, 7, 8, 9, 15, 16, 17, 31, 32, 33, 63, 64, 65, 100, 255, 256, 257, 1000, 1023, 1024, 1025,
    4095, 4096, 4097, 65534, 65535, 65536, 65537, 200000, 1000000, 123456789];
  return {
    scheme: "padme",
    description: "Padmé lengths. padme(L) rounds L up so at most O(log log L) bits show; an item or file of n bytes is padded to padded_len = padme(n + 1): the bytes, 0x80, then zeros.",
    generator: GENERATOR,
    cases: lens.map((len) => ({ len, padme: padme(len), padded_len: paddedLen(len) })),
  };
}

// ---------- items and the key commitment ----------

function itemDerive(key, itemId) {
  const salt = utf8(itemId);
  return {
    enc_key: hkdf(key, salt, "ilov3u/item/v1 key", 32),
    nonce: hkdf(key, salt, "ilov3u/item/v1 nonce", 12),
    commitment: hkdf(key, salt, "ilov3u/item/v1 commitment", 32),
  };
}

const itemAd = (c) =>
  Buffer.concat([utf8("ilov3u/item/v1"), lp(c.space_id), lp(c.item_id), u32(c.version), lp(c.author_account), lp(c.author_device)]);

function sealItemRaw(key, ctx, padded) {
  const d = itemDerive(key, ctx.item_id);
  return gcmSeal(d.enc_key, d.nonce, itemAd(ctx), padded);
}

const ITEM_INPUTS = [
  ["empty", utf8("")],
  ["short text", utf8('{"kind":"chat","text":"see you soon"}')],
  ["one byte", Buffer.from([0x2a])],
  ["31 bytes", det("item/31", 31)],
  ["64 bytes", det("item/64", 64)],
  ["300 bytes", det("item/300", 300)],
  ["1000 bytes", det("item/1000", 1000)],
  ["non-ascii ids", utf8('{"kind":"note","text":"the kettle is on ☕"}')],
];

function itemCase(i, [name, plaintext]) {
  const ctx = {
    space_id: i === 7 ? "space-ü-0007" : `space-000${i % 3}`,
    item_id: i === 7 ? "item-ñ-☕-0007" : `item-${String(i).padStart(4, "0")}`,
    version: [1, 2, 7, 1, 4294967295, 3, 1, 9][i],
    author_account: i % 2 ? "account-b" : "account-a",
    author_device: i % 2 ? "device-b2" : "device-a1",
  };
  const item_key = det(`item-key/${i}`, 32);
  const d = itemDerive(item_key, ctx.item_id);
  const ciphertext = sealItemRaw(item_key, ctx, pad(plaintext));
  return {
    name,
    ...ctx,
    item_key: hex(item_key),
    plaintext: hex(plaintext),
    enc_key: hex(d.enc_key),
    nonce: hex(d.nonce),
    commitment: hex(d.commitment),
    additional_data: hex(itemAd(ctx)),
    padded_len: paddedLen(plaintext.length),
    ciphertext: hex(ciphertext),
    ciphertext_sha256: hex(sha256(ciphertext)),
  };
}

function itemVectors() {
  const cases = ITEM_INPUTS.map((input, i) => itemCase(i, input));
  const base = cases[1];
  const ctxOf = (c) => ({
    space_id: c.space_id, item_id: c.item_id, version: c.version, author_account: c.author_account, author_device: c.author_device,
  });
  const inputs = (over) => ({
    ...ctxOf(base), item_key: base.item_key, ciphertext: base.ciphertext, commitment: base.commitment, ...over,
  });
  const key = Buffer.from(base.item_key, "hex");
  const reseal = (padded) => hex(sealItemRaw(key, ctxOf(base), padded));
  const plain = Buffer.from(base.plaintext, "hex");
  const ct = Buffer.from(base.ciphertext, "hex");
  const invalid = [
    { name: "wrong space id in the additional data", ...inputs({ space_id: "space-9999" }), expect: "Decrypt" },
    { name: "wrong version in the additional data", ...inputs({ version: base.version + 1 }), expect: "Decrypt" },
    { name: "wrong author account in the additional data", ...inputs({ author_account: "account-c" }), expect: "Decrypt" },
    { name: "wrong author device in the additional data", ...inputs({ author_device: "device-a2" }), expect: "Decrypt" },
    { name: "wrong item id (it salts the keys, so the commitment fails first)", ...inputs({ item_id: "item-9999" }), expect: "Commitment" },
    { name: "flipped ciphertext byte", ...inputs({ ciphertext: hex(flip(ct, 3)) }), expect: "Decrypt" },
    { name: "flipped tag byte", ...inputs({ ciphertext: hex(flip(ct, ct.length - 1)) }), expect: "Decrypt" },
    { name: "truncated to less than a tag", ...inputs({ ciphertext: hex(ct.subarray(0, 15)) }), expect: "Decrypt" },
    { name: "wrong commitment", ...inputs({ commitment: hex(flip(Buffer.from(base.commitment, "hex"), 0)) }), expect: "Commitment" },
    { name: "wrong key against the stored commitment", ...inputs({ item_key: hex(det("item-key/wrong", 32)) }), expect: "Commitment" },
    { name: "padding: one zero too many", ...inputs({ ciphertext: reseal(Buffer.concat([pad(plain), Buffer.alloc(1)])) }), expect: "Padding" },
    { name: "padding: no 0x80 marker", ...inputs({ ciphertext: reseal(Buffer.alloc(pad(plain).length)) }), expect: "Padding" },
    {
      name: "padding: marker but not a Padmé length",
      ...inputs({ ciphertext: reseal(Buffer.concat([plain, Buffer.from([0x80])])) }),
      expect: plain.length + 1 === paddedLen(plain.length) ? "ok" : "Padding",
    },
  ];
  return {
    scheme: "item",
    description: "Sealing an item version. HKDF-SHA256(ikm = item key, salt = item id) gives enc_key (info 'ilov3u/item/v1 key', 32), nonce (info 'ilov3u/item/v1 nonce', 12) and commitment (info 'ilov3u/item/v1 commitment', 32). The plaintext is padded to padded_len and sealed with AES-256-GCM; the additional data is 'ilov3u/item/v1' || space id || item id || version (u32 BE) || author account || author device, each id as u16 BE length || UTF-8. Opening checks the commitment first. 'invalid' entries must fail with the named error.",
    generator: GENERATOR,
    cases,
    invalid,
  };
}

function commitmentVectors() {
  const ids = ["item-0000", "item-0001", "item-ñ-☕-0007", ""];
  const cases = ids.map((item_id, i) => {
    const item_key = det(`commitment-key/${i}`, 32);
    return { item_id, item_key: hex(item_key), commitment: hex(itemDerive(item_key, item_id).commitment) };
  });
  const k0 = Buffer.from(cases[0].item_key, "hex");
  const c0 = Buffer.from(cases[0].commitment, "hex");
  const checks = [
    { name: "matches", item_id: cases[0].item_id, item_key: cases[0].item_key, commitment: cases[0].commitment, expect: "ok" },
    { name: "one bit off", item_id: cases[0].item_id, item_key: cases[0].item_key, commitment: hex(flip(c0, 31)), expect: "Commitment" },
    { name: "another item's id", item_id: cases[1].item_id, item_key: cases[0].item_key, commitment: cases[0].commitment, expect: "Commitment" },
    { name: "another key", item_id: cases[0].item_id, item_key: hex(flip(k0, 0)), commitment: cases[0].commitment, expect: "Commitment" },
    { name: "too short", item_id: cases[0].item_id, item_key: cases[0].item_key, commitment: hex(c0.subarray(0, 31)), expect: "Commitment" },
  ];
  return {
    scheme: "commitment",
    description: "The key commitment: HKDF-SHA256(ikm = item key, salt = item id, info = 'ilov3u/item/v1 commitment'), 32 bytes. The server stores it beside the ciphertext; a device checks it, in constant time, before decrypting, which makes item sealing key-committing.",
    generator: GENERATOR,
    cases,
    checks,
  };
}

// ---------- media STREAM ----------

const CHUNK = 64 * 1024;

function mediaDerive(fileKey) {
  return {
    enc_key: hkdf(fileKey, Buffer.alloc(0), "ilov3u/media/v1 key", 32),
    nonce_prefix: hkdf(fileKey, Buffer.alloc(0), "ilov3u/media/v1 nonce", 7),
  };
}

function chunkNonce(prefix, index, last) {
  return Buffer.concat([prefix, u32(index), Buffer.from([last ? 1 : 0])]);
}

function sealChunk(d, index, last, chunk) {
  return gcmSeal(d.enc_key, chunkNonce(d.nonce_prefix, index, last), utf8("ilov3u/media/v1"), chunk);
}

function sealMedia(fileKey, data) {
  const d = mediaDerive(fileKey);
  const padded = pad(data);
  const count = Math.ceil(padded.length / CHUNK);
  const chunks = [];
  for (let i = 0; i < count; i += 1) chunks.push(sealChunk(d, i, i === count - 1, padded.subarray(i * CHUNK, (i + 1) * CHUNK)));
  return { d, padded, chunks, blob: Buffer.concat(chunks) };
}

function mediaVectors() {
  const small = [0, 1, 100, 1000].map((len, i) => {
    const file_key = det(`media-key/small/${i}`, 32);
    const plaintext = det(`media/small/${len}`, len);
    const { d, padded, chunks, blob } = sealMedia(file_key, plaintext);
    return {
      name: `${len} bytes`,
      file_key: hex(file_key),
      plaintext: hex(plaintext),
      enc_key: hex(d.enc_key),
      nonce_prefix: hex(d.nonce_prefix),
      padded_len: padded.length,
      chunk_count: chunks.length,
      blob_len: blob.length,
      blob: hex(blob),
      blob_sha256: hex(sha256(blob)),
    };
  });
  const large = [65534, 65535, 65536, 131071, 200000].map((len, i) => {
    const file_key = det(`media-key/large/${i}`, 32);
    const label = `media/large/${len}`;
    const plaintext = det(label, len);
    const { d, padded, chunks, blob } = sealMedia(file_key, plaintext);
    return {
      name: `${len} bytes`,
      file_key: hex(file_key),
      plaintext_det: { label, len },
      plaintext_sha256: hex(sha256(plaintext)),
      enc_key: hex(d.enc_key),
      nonce_prefix: hex(d.nonce_prefix),
      padded_len: padded.length,
      chunk_count: chunks.length,
      blob_len: blob.length,
      blob_sha256: hex(sha256(blob)),
      chunks: chunks.map((c, index) => ({
        index, last: index === chunks.length - 1, nonce: hex(chunkNonce(d.nonce_prefix, index, index === chunks.length - 1)),
        len: c.length, sha256: hex(sha256(c)),
      })),
    };
  });
  const target = large[large.length - 1];
  const invalid = [
    { name: "two chunks swapped", case: target.name, op: { swap: [0, 1] }, expect: "Decrypt" },
    { name: "last chunk dropped (cut at a chunk boundary)", case: target.name, op: { drop: 3 }, expect: "Decrypt" },
    { name: "first chunk dropped", case: target.name, op: { drop: 0 }, expect: "Decrypt" },
    { name: "a chunk repeated", case: target.name, op: { duplicate: 1 }, expect: "Decrypt" },
    { name: "one byte flipped in the second chunk", case: target.name, op: { flip: 70000 }, expect: "Decrypt" },
    { name: "one byte cut from the end", case: target.name, op: { truncate: target.blob_len - 1 }, expect: "Decrypt" },
    { name: "cut inside the final chunk's tag", case: target.name, op: { truncate: 3 * (CHUNK + 16) + 10 }, expect: "Format" },
    { name: "the final chunk re-sealed as not last", case: target.name, op: { reseal: { index: 3, last: false } }, expect: "Decrypt" },
    { name: "a middle chunk re-sealed as last", case: target.name, op: { reseal: { index: 1, last: true } }, expect: "Decrypt" },
    { name: "an empty blob", case: target.name, op: { truncate: 0 }, expect: "Format" },
  ];
  return {
    scheme: "media",
    description: "Media files, STREAM-style. HKDF-SHA256(ikm = file key, empty salt) gives enc_key (info 'ilov3u/media/v1 key', 32) and nonce_prefix (info 'ilov3u/media/v1 nonce', 7). The file is padded to padded_len (as items are), then cut into 65,536-byte chunks; chunk i is sealed with AES-256-GCM, nonce = nonce_prefix || i (u32 BE) || 1 if it is the final chunk else 0, additional data 'ilov3u/media/v1'. The blob is the sealed chunks in order. 'large' cases give the plaintext as det(label, len): SHA-256('ilov3u-vectors/' + label + '/' + i) for i = 0, 1, … concatenated and cut to len. 'invalid' entries apply op to that case's blob (swap two chunks, drop or duplicate a chunk, flip a byte, truncate to a length, or re-seal one chunk's padded plaintext with the other final-chunk flag) and must fail with the named error.",
    generator: GENERATOR,
    chunk_len: CHUNK,
    small,
    large,
    invalid,
  };
}

// ---------- backup wrapping ----------

const backupAd = (itemId, version) => Buffer.concat([utf8("ilov3u/backup/v1"), lp(itemId), u32(version)]);

function wrap(backupKey, salt, itemId, version, itemKey) {
  const key = hkdf(backupKey, salt, "ilov3u/backup/v1 key", 32);
  const nonce = hkdf(backupKey, salt, "ilov3u/backup/v1 nonce", 12);
  return { key, nonce, record: Buffer.concat([Buffer.from([1]), salt, gcmSeal(key, nonce, backupAd(itemId, version), itemKey)]) };
}

function backupVectors() {
  const cases = [["item-0000", 1], ["item-0001", 2], ["item-ñ-☕-0007", 4294967295]].map(([item_id, version], i) => {
    const backup_key = det(`backup-key/${i % 2}`, 32);
    const salt = det(`backup-salt/${i}`, 32);
    const item_key = det(`item-key/${i}`, 32);
    const w = wrap(backup_key, salt, item_id, version, item_key);
    return {
      backup_key: hex(backup_key), salt: hex(salt), item_id, version, item_key: hex(item_key),
      enc_key: hex(w.key), nonce: hex(w.nonce), additional_data: hex(backupAd(item_id, version)), record: hex(w.record),
    };
  });
  const b = cases[0];
  const rec = Buffer.from(b.record, "hex");
  const base = { backup_key: b.backup_key, item_id: b.item_id, version: b.version, record: b.record };
  const invalid = [
    { name: "another item id", ...base, item_id: "item-0002", expect: "Decrypt" },
    { name: "another version", ...base, version: 2, expect: "Decrypt" },
    { name: "another backup key", ...base, backup_key: hex(det("backup-key/wrong", 32)), expect: "Decrypt" },
    { name: "flipped ciphertext byte", ...base, record: hex(flip(rec, 40)), expect: "Decrypt" },
    { name: "flipped salt byte", ...base, record: hex(flip(rec, 5)), expect: "Decrypt" },
    { name: "unknown record version", ...base, record: hex(Buffer.concat([Buffer.from([2]), rec.subarray(1)])), expect: "Format" },
    { name: "truncated", ...base, record: hex(rec.subarray(0, 80)), expect: "Format" },
  ];
  return {
    scheme: "backup",
    description: "Wrapping an item key under the backup key. record = 0x01 || salt (32) || AES-256-GCM(item key) (48). HKDF-SHA256(ikm = backup key, salt = salt) gives enc_key (info 'ilov3u/backup/v1 key', 32) and nonce (info 'ilov3u/backup/v1 nonce', 12). The additional data is 'ilov3u/backup/v1' || item id (u16 BE length || UTF-8) || version (u32 BE).",
    generator: GENERATOR,
    cases,
    invalid,
  };
}

// ---------- recovery code ----------

const CROCKFORD = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

function recoveryChecksum(secret) {
  const h = sha256(Buffer.concat([utf8("ilov3u/recovery/v1"), secret]));
  return (h[0] << 4) | (h[1] >> 4);
}

function recoveryEncode(secret) {
  let bits = BigInt(`0x${hex(secret)}`) << 12n | BigInt(recoveryChecksum(secret));
  const chars = [];
  for (let i = 0; i < 28; i += 1) {
    chars.unshift(CROCKFORD[Number(bits & 31n)]);
    bits >>= 5n;
  }
  return chars.join("").match(/.{4}/g).join("-");
}

function recoveryDecode(code) {
  const clean = code.replace(/[\s-]/g, "").toUpperCase().replace(/O/g, "0").replace(/[IL]/g, "1");
  if (clean.length !== 28 || [...clean].some((c) => !CROCKFORD.includes(c))) return { error: "Format" };
  let bits = 0n;
  for (const c of clean) bits = (bits << 5n) | BigInt(CROCKFORD.indexOf(c));
  const secret = Buffer.from((bits >> 12n).toString(16).padStart(32, "0"), "hex");
  if (Number(bits & 0xfffn) !== recoveryChecksum(secret)) return { error: "Checksum" };
  return { secret };
}

function recoveryVectors() {
  const secrets = [Buffer.alloc(16), Buffer.alloc(16, 0xff), ...[0, 1, 2, 3, 4, 5].map((i) => det(`recovery/${i}`, 16))];
  const cases = secrets.map((s) => ({ secret: hex(s), checksum: recoveryChecksum(s), code: recoveryEncode(s) }));
  const parse = [];
  for (const c of cases.slice(2, 5)) {
    const variants = [
      ["as shown", c.code],
      ["lower case", c.code.toLowerCase()],
      ["no dashes", c.code.replace(/-/g, "")],
      ["spaces instead of dashes", c.code.replace(/-/g, " ")],
      ["O for 0, l and I for 1", c.code.replace(/0/g, "O").replace(/1/g, (_, i) => (i % 2 ? "l" : "I"))],
      ["surrounding whitespace", `  ${c.code}\n`],
    ];
    for (const [name, input] of variants) parse.push({ name, input, expect: "ok", secret: c.secret });
  }
  const code = cases[2].code;
  // One character changed to another valid one; pick a replacement the checksum catches.
  let typo;
  for (const pos of [0, 6, 33]) {
    for (const r of CROCKFORD) {
      const t = code.slice(0, pos) + r + code.slice(pos + 1);
      if (r !== code[pos] && recoveryDecode(t).error === "Checksum") { typo = t; break; }
    }
    if (typo) parse.push({ name: `a typo at position ${pos}`, input: typo, expect: "Checksum" });
    typo = undefined;
  }
  const swapped = code[0] === code[1] ? null : code[1] + code[0] + code.slice(2);
  if (swapped && recoveryDecode(swapped).error === "Checksum") parse.push({ name: "two characters swapped", input: swapped, expect: "Checksum" });
  parse.push(
    { name: "27 characters", input: code.slice(0, -1), expect: "Format" },
    { name: "29 characters", input: `${code}0`, expect: "Format" },
    { name: "a U, which no code has", input: `U${code.slice(1)}`, expect: "Format" },
    { name: "punctuation", input: `${code.slice(0, -1)}*`, expect: "Format" },
    { name: "empty", input: "", expect: "Format" },
  );
  for (const p of parse) {
    const got = recoveryDecode(p.input);
    const want = p.expect === "ok" ? hex(got.secret ?? Buffer.alloc(0)) === p.secret : got.error === p.expect;
    if (!want) throw new Error(`recovery parse vector "${p.name}" disagrees with this generator`);
  }
  return {
    scheme: "recovery-code",
    description: "The recovery code: 128 random bits and a 12-bit checksum (the first 12 bits of SHA-256('ilov3u/recovery/v1' || secret)), 140 bits written 5 at a time, most significant first, in Crockford's base 32 (0-9 A-Z without I L O U), as 7 groups of 4 joined by '-'. Reading ignores case, spaces and dashes, and reads O as 0 and I or L as 1. 'parse' entries give the secret, or the error: Checksum for a typo, Format for anything that can't be a code.",
    generator: GENERATOR,
    cases,
    parse,
  };
}

// ---------- Ed25519 (account keys, device certificates) ----------

const PKCS8_ED25519 = Buffer.from("302e020100300506032b657004220420", "hex");
const edPrivate = (seed) => crypto.createPrivateKey({ key: Buffer.concat([PKCS8_ED25519, seed]), format: "der", type: "pkcs8" });
const edPublic = (seed) => crypto.createPublicKey(edPrivate(seed)).export({ format: "der", type: "spki" }).subarray(-32);
const edSign = (seed, msg) => crypto.sign(null, msg, edPrivate(seed));

// ---------- the vault ----------

function vaultEncode(c, { flags } = {}) {
  const f = flags ?? ((c.partner_account_key ? 1 : 0) | (c.partner_verified ? 2 : 0));
  return Buffer.concat([
    Buffer.from([1, f]), c.account_key, c.backup_key, c.partner_account_key ?? Buffer.alloc(32),
  ]);
}

function vaultSeal(secret, salt, accountId, plaintext) {
  const key = hkdf(secret, salt, "ilov3u/vault/v1 key", 32);
  const nonce = hkdf(secret, salt, "ilov3u/vault/v1 nonce", 12);
  const ad = Buffer.concat([utf8("ilov3u/vault/v1"), lp(accountId)]);
  return { key, nonce, ad, sealed: Buffer.concat([Buffer.from([1]), salt, gcmSeal(key, nonce, ad, plaintext)]) };
}

function vaultVectors() {
  const kinds = [
    ["not paired yet", false, false],
    ["paired, not verified", true, false],
    ["paired and verified", true, true],
  ];
  const cases = kinds.map(([name, paired, verified], i) => {
    const recovery_secret = det(`vault-recovery/${i}`, 16);
    const salt = det(`vault-salt/${i}`, 32);
    const account_id = `account-${"abc"[i]}`;
    const contents = {
      account_key: det(`account-seed/${i}`, 32),
      backup_key: det(`backup-key/${i}`, 32),
      partner_account_key: paired ? edPublic(det(`account-seed/partner-${i}`, 32)) : null,
      partner_verified: verified,
    };
    const plaintext = vaultEncode(contents);
    const v = vaultSeal(recovery_secret, salt, account_id, plaintext);
    return {
      name, recovery_secret: hex(recovery_secret), recovery_code: recoveryEncode(recovery_secret), salt: hex(salt), account_id,
      contents: {
        account_key: hex(contents.account_key), backup_key: hex(contents.backup_key),
        partner_account_key: contents.partner_account_key ? hex(contents.partner_account_key) : null, partner_verified: verified,
      },
      encoded: hex(plaintext), enc_key: hex(v.key), nonce: hex(v.nonce), additional_data: hex(v.ad), sealed: hex(v.sealed),
    };
  });
  const c = cases[1];
  const sealed = Buffer.from(c.sealed, "hex");
  const secret = Buffer.from(c.recovery_secret, "hex");
  const salt = Buffer.from(c.salt, "hex");
  const raw = {
    account_key: Buffer.from(c.contents.account_key, "hex"), backup_key: Buffer.from(c.contents.backup_key, "hex"),
    partner_account_key: Buffer.from(c.contents.partner_account_key, "hex"), partner_verified: false,
  };
  const reseal = (plaintext) => hex(vaultSeal(secret, salt, c.account_id, plaintext).sealed);
  const base = { recovery_secret: c.recovery_secret, account_id: c.account_id, sealed: c.sealed };
  const invalid = [
    { name: "another account's id", ...base, account_id: "account-z", expect: "Decrypt" },
    { name: "another recovery secret", ...base, recovery_secret: hex(det("vault-recovery/wrong", 16)), expect: "Decrypt" },
    { name: "flipped ciphertext byte", ...base, sealed: hex(flip(sealed, 60)), expect: "Decrypt" },
    { name: "flipped salt byte", ...base, sealed: hex(flip(sealed, 1)), expect: "Decrypt" },
    { name: "unknown vault version", ...base, sealed: hex(Buffer.concat([Buffer.from([2]), sealed.subarray(1)])), expect: "Format" },
    { name: "truncated", ...base, sealed: hex(sealed.subarray(0, sealed.length - 1)), expect: "Format" },
    { name: "contents: verified without a partner", ...base, sealed: reseal(vaultEncode({ ...raw, partner_account_key: null }, { flags: 2 })), expect: "Format" },
    { name: "contents: an unknown flag", ...base, sealed: reseal(vaultEncode(raw, { flags: 1 | 4 })), expect: "Format" },
    { name: "contents: no partner but a non-zero partner key", ...base, sealed: reseal(vaultEncode(raw, { flags: 0 })), expect: "Format" },
  ];
  return {
    scheme: "vault",
    description: "The vault. encoded = 0x01 || flags (bit 0: partner pinned, bit 1: verified) || account key seed (32) || backup key (32) || partner account key (32, zeros if none). sealed = 0x01 || salt (32) || AES-256-GCM(encoded). HKDF-SHA256(ikm = the 16-byte recovery secret, salt = salt) gives enc_key (info 'ilov3u/vault/v1 key', 32) and nonce (info 'ilov3u/vault/v1 nonce', 12); the additional data is 'ilov3u/vault/v1' || account id (u16 BE length || UTF-8). recovery_code is the recovery secret written as in recovery-code.json.",
    generator: GENERATOR,
    cases,
    invalid,
  };
}

// ---------- the safety code ----------

function fingerprint(accountId, key) {
  let h = Buffer.concat([u16(0), key, utf8(accountId)]);
  for (let i = 0; i < 5200; i += 1) h = crypto.createHash("sha512").update(h).update(key).digest();
  let digits = "";
  for (let i = 0; i < 30; i += 5) digits += String(Number(h.readUIntBE(i, 5) % 100000)).padStart(5, "0");
  return digits;
}

function safetyVectors() {
  const pairs = [
    ["account-a", "account-b"],
    ["0b5f0c9e-6a1d-4c11-9a51-2f3c8d7e1a00", "f3e2d1c0-b9a8-4f7e-8d6c-5b4a39281706"],
    ["account-ñ", "account-☕"],
  ];
  const cases = pairs.map(([idA, idB], i) => {
    const keyA = edPublic(det(`safety-seed/${i}/a`, 32));
    const keyB = edPublic(det(`safety-seed/${i}/b`, 32));
    const fa = fingerprint(idA, keyA);
    const fb = fingerprint(idB, keyB);
    const code = fa <= fb ? fa + fb : fb + fa;
    return {
      account_a: { id: idA, key: hex(keyA), fingerprint: fa, qr: hex(Buffer.concat([Buffer.from([1]), keyA, keyB])) },
      account_b: { id: idB, key: hex(keyB), fingerprint: fb, qr: hex(Buffer.concat([Buffer.from([1]), keyB, keyA])) },
      code,
      formatted: code.match(/.{5}/g).join(" "),
    };
  });
  const c = cases[0];
  const ka = Buffer.from(c.account_a.key, "hex");
  const kb = Buffer.from(c.account_b.key, "hex");
  const other = edPublic(det("safety-seed/other", 32));
  const qr = (own, held) => hex(Buffer.concat([Buffer.from([1]), own, held]));
  const scans = [
    { name: "A scans B: both keys match", my_key: hex(ka), partner_key: hex(kb), payload: c.account_b.qr, expect: { result: "match" } },
    { name: "B scans A: both keys match", my_key: hex(kb), partner_key: hex(ka), payload: c.account_a.qr, expect: { result: "match" } },
    { name: "B's phone shows a key A doesn't hold for B", my_key: hex(ka), partner_key: hex(kb), payload: qr(other, ka), expect: { result: "mismatch", their_key: true, my_key: false } },
    { name: "B's phone holds a different key for A", my_key: hex(ka), partner_key: hex(kb), payload: qr(kb, other), expect: { result: "mismatch", their_key: false, my_key: true } },
    { name: "both differ", my_key: hex(ka), partner_key: hex(kb), payload: qr(other, other), expect: { result: "mismatch", their_key: true, my_key: true } },
    { name: "A scans its own code", my_key: hex(ka), partner_key: hex(kb), payload: c.account_a.qr, expect: { result: "mismatch", their_key: true, my_key: true } },
    { name: "unknown version", my_key: hex(ka), partner_key: hex(kb), payload: `02${c.account_b.qr.slice(2)}`, expect: { error: "Format" } },
    { name: "too short", my_key: hex(ka), partner_key: hex(kb), payload: c.account_b.qr.slice(0, -2), expect: { error: "Format" } },
  ];
  return {
    scheme: "safety-code",
    description: "The safety code (Signal's numeric fingerprint, adapted). Each half: h = 0x0000 || account key (32) || account id (UTF-8); 5,200 times h = SHA-512(h || account key); the first 30 bytes as six 5-byte big-endian numbers, each mod 100,000, written as 5 digits. code = the two halves, smaller string first; formatted = 12 groups of 5. qr = 0x01 || own account key || the partner account key this phone holds. 'scans' check a scanned payload against my_key and the partner_key this phone holds.",
    generator: GENERATOR,
    iterations: 5200,
    cases,
    scans,
  };
}

// ---------- device certificates ----------

function certBody(c) {
  return Buffer.concat([lp(c.account_id), lp(c.device_id), c.account_key, c.device_key, u64(c.issued_at)]);
}

function certVectors() {
  const inputs = [
    ["account-a", "device-a1", 1800000000],
    ["account-b", "device-b2", 0],
    ["0b5f0c9e-6a1d-4c11-9a51-2f3c8d7e1a00", "device-ñ-☕", 18446744073709551615n],
  ];
  const cases = inputs.map(([account_id, device_id, issued_at], i) => {
    const account_seed = det(`cert-account-seed/${i}`, 32);
    const device_seed = det(`cert-device-seed/${i}`, 32);
    const c = { account_id, device_id, account_key: edPublic(account_seed), device_key: edPublic(device_seed), issued_at };
    const tbs = Buffer.concat([utf8("ilov3u device v1"), certBody(c)]);
    const signature = edSign(account_seed, tbs);
    return {
      account_seed: hex(account_seed), account_id, account_key: hex(c.account_key), device_id, device_key: hex(c.device_key),
      issued_at: String(issued_at), to_be_signed: hex(tbs), signature: hex(signature),
      certificate: hex(Buffer.concat([Buffer.from([1]), certBody(c), signature])),
    };
  });
  const c = cases[0];
  const cert = Buffer.from(c.certificate, "hex");
  const parts = {
    account_id: c.account_id, device_id: c.device_id, account_key: Buffer.from(c.account_key, "hex"),
    device_key: Buffer.from(c.device_key, "hex"), issued_at: Number(c.issued_at),
  };
  const sig = cert.subarray(cert.length - 64);
  const rebuilt = (over, signature = sig) => hex(Buffer.concat([Buffer.from([1]), certBody({ ...parts, ...over }), signature]));
  const otherSeed = det("cert-account-seed/other", 32);
  const forged = { ...parts, account_key: Buffer.from(c.account_key, "hex") };
  const forgedSig = edSign(otherSeed, Buffer.concat([utf8("ilov3u device v1"), certBody(forged)]));
  const invalid = [
    { name: "flipped signature byte", certificate: hex(flip(cert, cert.length - 10)), expect: "Signature" },
    { name: "another device id under the same signature", certificate: rebuilt({ device_id: "device-a2" }), expect: "Signature" },
    { name: "another device key under the same signature", certificate: rebuilt({ device_key: Buffer.from(cases[1].device_key, "hex") }), expect: "Signature" },
    { name: "a later issue time under the same signature", certificate: rebuilt({ issued_at: parts.issued_at + 1 }), expect: "Signature" },
    { name: "signed by another account key", certificate: rebuilt({}, forgedSig), expect: "Signature" },
    { name: "unknown version", certificate: hex(Buffer.concat([Buffer.from([2]), cert.subarray(1)])), expect: "Format" },
    { name: "a trailing byte", certificate: hex(Buffer.concat([cert, Buffer.from([0])])), expect: "Format" },
    { name: "truncated", certificate: hex(cert.subarray(0, cert.length - 1)), expect: "Format" },
  ];
  return {
    scheme: "device-certificate",
    description: "Device certificates. body = account id || device id (each u16 BE length || UTF-8) || account key (32) || device signature key (32) || issued at (u64 BE, Unix seconds). The account key (Ed25519, RFC 8032, from account_seed) signs to_be_signed = 'ilov3u device v1' || body. certificate = 0x01 || body || signature (64). Verification is strict.",
    generator: GENERATOR,
    cases,
    invalid,
  };
}

// ---------- pairing ----------

const hmac = (key, msg) => crypto.createHmac("sha256", key).update(msg).digest();

function inviteKeys(secret) {
  return {
    invite_id: hkdf(secret, Buffer.alloc(0), "ilov3u/invite/v1 id", 16),
    mac_key: hkdf(secret, Buffer.alloc(0), "ilov3u/invite/v1 mac", 32),
    card_key: hkdf(secret, Buffer.alloc(0), "ilov3u/invite/v1 card", 32),
  };
}

const macInput = (inviteId, role, accountId, accountKey) =>
  Buffer.concat([utf8("ilov3u pairing v1"), utf8(role), inviteId, lp(accountId), accountKey]);
const cardAd = (inviteId) => Buffer.concat([utf8("ilov3u card v1"), inviteId]);
const sealCard = (k, nonce, card) => Buffer.concat([Buffer.from([1]), nonce, gcmSeal(k.card_key, nonce, cardAd(k.invite_id), pad(card))]);

function pairingVectors() {
  const people = [
    ["account-a", "account-b", '{"name":"Example Inviter","picture":null}'],
    ["0b5f0c9e-6a1d-4c11-9a51-2f3c8d7e1a00", "7c3e9a10-2b44-4f0e-8d21-5a6b7c8d9e0f", '{"name":"Ñandú ☕ Example","picture":"' + det("card-picture/1", 600).toString("base64") + '"}'],
    ["a", "b", ""],
  ];
  const cases = people.map(([inviter_id, joiner_id, card], i) => {
    const secret = det(`invite-secret/${i}`, 16);
    const k = inviteKeys(secret);
    const inviterKey = edPublic(det(`pairing-account-seed/a/${i}`, 32));
    const joinerKey = edPublic(det(`pairing-account-seed/b/${i}`, 32));
    const nonce = det(`card-nonce/${i}`, 12);
    const inA = macInput(k.invite_id, "a", inviter_id, inviterKey);
    const inB = macInput(k.invite_id, "b", joiner_id, joinerKey);
    return {
      secret: hex(secret), invite_id: hex(k.invite_id), mac_key: hex(k.mac_key), card_key: hex(k.card_key),
      inviter: { account_id: inviter_id, account_key: hex(inviterKey), mac_input: hex(inA), mac: hex(hmac(k.mac_key, inA)) },
      joiner: { account_id: joiner_id, account_key: hex(joinerKey), mac_input: hex(inB), mac: hex(hmac(k.mac_key, inB)) },
      card: hex(utf8(card)), card_nonce: hex(nonce), card_additional_data: hex(cardAd(k.invite_id)),
      padded_card_len: paddedLen(utf8(card).length), sealed_card: hex(sealCard(k, nonce, utf8(card))),
    };
  });
  const c = cases[0];
  const other = cases[1];
  const check = (name, over, expect = "Mac") => ({
    name, secret: c.secret, role: "b", account_id: c.joiner.account_id, account_key: c.joiner.account_key, mac: c.joiner.mac, ...over, expect,
  });
  const mac_checks = [
    check("the joiner's own MAC", {}, "ok"),
    check("the inviter's own MAC", { role: "a", account_id: c.inviter.account_id, account_key: c.inviter.account_key, mac: c.inviter.mac }, "ok"),
    check("a server swaps the joiner's account key", { account_key: other.joiner.account_key }),
    check("a server swaps the inviter's account key", { role: "a", account_id: c.inviter.account_id, account_key: other.inviter.account_key, mac: c.inviter.mac }),
    check("the inviter's MAC replayed as the joiner's", { account_id: c.inviter.account_id, account_key: c.inviter.account_key, mac: c.inviter.mac }),
    check("another account id", { account_id: "account-c" }),
    check("checked under another invite's secret", { secret: other.secret }),
    check("a flipped tag byte", { mac: hex(flip(Buffer.from(c.joiner.mac, "hex"), 7)) }),
    check("a truncated tag", { mac: c.joiner.mac.slice(0, 62) }),
  ];
  const sealed = Buffer.from(c.sealed_card, "hex");
  const card_invalid = [
    { name: "opened with another invite's secret", secret: other.secret, sealed_card: c.sealed_card, expect: "Decrypt" },
    { name: "a flipped ciphertext byte", secret: c.secret, sealed_card: hex(flip(sealed, 20)), expect: "Decrypt" },
    { name: "a flipped nonce byte", secret: c.secret, sealed_card: hex(flip(sealed, 3)), expect: "Decrypt" },
    { name: "unknown version", secret: c.secret, sealed_card: hex(Buffer.concat([Buffer.from([2]), sealed.subarray(1)])), expect: "Format" },
    { name: "truncated", secret: c.secret, sealed_card: hex(sealed.subarray(0, 28)), expect: "Format" },
  ];
  return {
    scheme: "pairing",
    description: "Pairing (ENCRYPTION.md §2, ACCOUNTS.md §3). HKDF-SHA256(empty salt, ikm = the 16-byte invite secret) gives invite_id (info 'ilov3u/invite/v1 id', 16), mac_key (info 'ilov3u/invite/v1 mac', 32) and card_key (info 'ilov3u/invite/v1 card', 32). Each side's MAC is HMAC-SHA256(mac_key, mac_input), mac_input = 'ilov3u pairing v1' || role ('a' inviter, 'b' joiner) || invite_id || account id (u16 BE length || UTF-8) || account key (32). sealed_card = 0x01 || nonce (12) || AES-256-GCM(card_key, nonce, Padmé(card)) with additional data 'ilov3u card v1' || invite_id. Account keys are Ed25519 public keys from det('pairing-account-seed/<a|b>/<i>').",
    generator: GENERATOR,
    cases,
    mac_checks,
    card_invalid,
  };
}

// ---------- linking ----------

const PKCS8_X25519 = Buffer.from("302e020100300506032b656e04220420", "hex");
const SPKI_X25519 = Buffer.from("302a300506032b656e032100", "hex");
const xPrivate = (secret) => crypto.createPrivateKey({ key: Buffer.concat([PKCS8_X25519, secret]), format: "der", type: "pkcs8" });
const xPublic = (secret) => crypto.createPublicKey(xPrivate(secret)).export({ format: "der", type: "spki" }).subarray(-32);
const xShared = (secret, pub) =>
  crypto.diffieHellman({ privateKey: xPrivate(secret), publicKey: crypto.createPublicKey({ key: Buffer.concat([SPKI_X25519, pub]), format: "der", type: "spki" }) });

function linkChannel(shared, linkSecret, offerKey, replyKey) {
  const transcript = Buffer.concat([utf8("ilov3u link v1"), offerKey, replyKey]);
  const derive = (label, n) => Buffer.from(crypto.hkdfSync("sha256", shared, linkSecret, Buffer.concat([utf8(label), transcript]), n));
  return { transcript, confirm: derive("ilov3u/link/v1 confirm", 32), key: derive("ilov3u/link/v1 key", 32), nonce: derive("ilov3u/link/v1 nonce", 12) };
}

function linkVectors() {
  const cases = ["account-a", "0b5f0c9e-6a1d-4c11-9a51-2f3c8d7e1a00"].map((account_id, i) => {
    const offerSecret = det(`link-offer-secret/${i}`, 32);
    const replySecret = det(`link-reply-secret/${i}`, 32);
    const linkSecret = det(`link-secret/${i}`, 16);
    const accountSeed = det(`link-account-seed/${i}`, 32);
    const backupKey = det(`link-backup-key/${i}`, 32);
    const offerKey = xPublic(offerSecret);
    const replyKey = xPublic(replySecret);
    const shared = xShared(offerSecret, replyKey);
    const ch = linkChannel(shared, linkSecret, offerKey, replyKey);
    const payload = Buffer.concat([lp(account_id), accountSeed, backupKey]);
    return {
      offer_secret: hex(offerSecret), link_secret: hex(linkSecret), account_id, account_seed: hex(accountSeed),
      account_key: hex(edPublic(accountSeed)), backup_key: hex(backupKey), reply_secret: hex(replySecret),
      offer_key: hex(offerKey), reply_key: hex(replyKey),
      qr: hex(Buffer.concat([Buffer.from([1]), offerKey, linkSecret, edPublic(accountSeed)])),
      offer_id: hex(hkdf(linkSecret, Buffer.alloc(0), "ilov3u/link/v1 id", 16)),
      shared: hex(shared), transcript: hex(ch.transcript), confirm_key: hex(ch.confirm), channel_key: hex(ch.key), nonce: hex(ch.nonce),
      reply: hex(Buffer.concat([Buffer.from([1]), replyKey, hmac(ch.confirm, ch.transcript)])),
      sealed_keys: hex(Buffer.concat([Buffer.from([1]), gcmSeal(ch.key, ch.nonce, ch.transcript, payload)])),
    };
  });
  const c = cases[0];
  const reply = Buffer.from(c.reply, "hex");
  const sealed = Buffer.from(c.sealed_keys, "hex");
  // A server that puts its own one-time key in the reply, keeping the scanner's tag.
  const serverKey = xPublic(det("link-server-secret", 32));
  // Keys for another account, sealed correctly on the same channel.
  const ch = linkChannel(Buffer.from(c.shared, "hex"), Buffer.from(c.link_secret, "hex"), Buffer.from(c.offer_key, "hex"), Buffer.from(c.reply_key, "hex"));
  const wrongAccount = Buffer.concat([lp(c.account_id), det("link-account-seed/other", 32), Buffer.from(c.backup_key, "hex")]);
  const reply_invalid = [
    { name: "a server swaps the reply's one-time key", reply: hex(Buffer.concat([reply.subarray(0, 1), serverKey, reply.subarray(33)])), expect: "Mac" },
    { name: "a flipped tag byte", reply: hex(flip(reply, 50)), expect: "Mac" },
    { name: "a low-order reply key (all zeros)", reply: hex(Buffer.concat([reply.subarray(0, 1), Buffer.alloc(32), reply.subarray(33)])), expect: "Format" },
    { name: "unknown version", reply: hex(Buffer.concat([Buffer.from([2]), reply.subarray(1)])), expect: "Format" },
    { name: "truncated", reply: hex(reply.subarray(0, 64)), expect: "Format" },
  ];
  const keys_invalid = [
    { name: "a flipped ciphertext byte", sealed_keys: hex(flip(sealed, 30)), expect: "Decrypt" },
    { name: "keys for another account than the QR code names", sealed_keys: hex(Buffer.concat([Buffer.from([1]), gcmSeal(ch.key, ch.nonce, ch.transcript, wrongAccount)])), expect: "Format" },
    { name: "unknown version", sealed_keys: hex(Buffer.concat([Buffer.from([2]), sealed.subarray(1)])), expect: "Format" },
  ];
  return {
    scheme: "link",
    description: "Linking a device (ENCRYPTION.md §2). qr = 0x01 || offer_key (X25519 public, from offer_secret) || link_secret (16) || account_key (Ed25519 public, from account_seed). offer_id = HKDF-SHA256(empty salt, ikm = link_secret, info 'ilov3u/link/v1 id', 16). shared = X25519(offer_secret, reply_key) = X25519(reply_secret, offer_key). transcript = 'ilov3u link v1' || offer_key || reply_key. HKDF-SHA256(ikm = shared, salt = link_secret, info = label || transcript) gives confirm_key ('ilov3u/link/v1 confirm', 32), channel_key ('ilov3u/link/v1 key', 32) and nonce ('ilov3u/link/v1 nonce', 12). reply = 0x01 || reply_key || HMAC-SHA256(confirm_key, transcript). sealed_keys = 0x01 || AES-256-GCM(channel_key, nonce, ad = transcript, account id (u16 BE length || UTF-8) || account_seed || backup_key). The new device checks the account seed's public key against the QR code's.",
    generator: GENERATOR,
    cases,
    reply_invalid,
    keys_invalid,
  };
}

// ---------- a report sealed to the moderation key (ACCOUNTS.md §6) ----------

function reportVectors() {
  const cases = ["harassment", "spam"].map((reason, i) => {
    const moderationSecret = det(`report-moderation-secret/${i}`, 32);
    const ephemeralSecret = det(`report-ephemeral-secret/${i}`, 32);
    const nonce = det(`report-nonce/${i}`, 12);
    const moderationKey = xPublic(moderationSecret);
    const ephemeralKey = xPublic(ephemeralSecret);
    const report = JSON.stringify({
      v: 1,
      reason,
      ...(i === 0 ? { note: "a note from the reporter" } : {}),
      reporterId: "0b5f0c9e-6a1d-4c11-9a51-2f3c8d7e1a00",
      reportedId: "7d1c2b3a-4e5f-4a6b-8c7d-9e0f1a2b3c4d",
      spaceId: "3f2e1d0c-9b8a-4766-8554-433221100fed",
      items: [{ id: "5a4b3c2d-1e0f-4a9b-8c7d-6e5f4a3b2c1d", version: 1, key: det(`report-item-key/${i}`, 32).toString("base64"), authorAccount: "7d1c2b3a-4e5f-4a6b-8c7d-9e0f1a2b3c4d", authorDevice: "9c8b7a69-5847-4362-a514-0f1e2d3c4b5a", plaintext: utf8('{"body":{"text":"hi"},"kind":"note","media":null}').toString("base64") }],
    });
    const key = hkdf(xShared(ephemeralSecret, moderationKey), Buffer.concat([ephemeralKey, moderationKey]), "ilov3u/report/v1", 32);
    const ad = Buffer.concat([utf8("ilov3u report v1"), ephemeralKey, moderationKey]);
    return {
      moderation_secret: hex(moderationSecret),
      moderation_key: hex(moderationKey),
      ephemeral_secret: hex(ephemeralSecret),
      nonce: hex(nonce),
      report,
      sealed: hex(Buffer.concat([Buffer.from([1]), ephemeralKey, nonce, gcmSeal(key, nonce, ad, utf8(report))])),
    };
  });
  return {
    scheme: "report",
    description: "A report sealed to the moderation key (ACCOUNTS.md §6; scripts/moderation/report-seal.mjs opens it). sealed = 0x01 || ephemeral X25519 public (from ephemeral_secret) || nonce (12) || AES-256-GCM(key, nonce, ad = 'ilov3u report v1' || ephemeral public || moderation_key, the report JSON's UTF-8). key = HKDF-SHA256(ikm = X25519(ephemeral_secret, moderation_key), salt = ephemeral public || moderation_key, info 'ilov3u/report/v1', 32).",
    generator: GENERATOR,
    cases,
  };
}

// ---------- write or check ----------

const FILES = {
  "padme.json": padmeVectors,
  "item.json": itemVectors,
  "commitment.json": commitmentVectors,
  "media.json": mediaVectors,
  "backup.json": backupVectors,
  "vault.json": vaultVectors,
  "recovery-code.json": recoveryVectors,
  "safety-code.json": safetyVectors,
  "device-certificate.json": certVectors,
  "pairing.json": pairingVectors,
  "link.json": linkVectors,
  "report.json": reportVectors,
};

function main() {
  const check = process.argv.includes("--check");
  let stale = 0;
  for (const [file, make] of Object.entries(FILES)) {
    const text = `${JSON.stringify(make(), null, 2)}\n`;
    const target = path.join(DIR, file);
    if (check) {
      const current = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : null;
      if (current !== text) {
        console.error(`vectors: ${file} differs from what ${GENERATOR} writes`);
        stale += 1;
      }
    } else {
      fs.writeFileSync(target, text);
      console.log(`vectors: wrote ${file}`);
    }
  }
  if (stale) process.exit(1);
  if (check) console.log(`vectors: ${Object.keys(FILES).length} files match`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
