// Sealing a report to the moderation public key (ACCOUNTS.md section 6, ENCRYPTION.md section 8).
// The phone seals; the server stores what it can't open; the owner opens it on the laptop with
// scripts/moderation/ (which holds the private key).
//
//   sealed = 0x01 || ephemeral X25519 public key (32) || nonce (12) || AES-256-GCM(key, nonce,
//            ad = "ilov3u report v1" || ephemeral public || moderation public, JSON)
//   key    = HKDF-SHA256(ikm = X25519(ephemeral, moderation), salt = ephemeral public ||
//            moderation public, info = "ilov3u/report/v1", 32 bytes)
//
// The JSON: { v: 1, reason, note?, reporterId, reportedId, spaceId, items: [{ id, version,
// key (base64, the item version's key), authorAccount, authorDevice, plaintext (base64, as the
// reporter's phone opened it) }] }. Each item's key lets the moderator check it against the
// sealed copy still on the server (its key commitment), so a report can't make up content.
//
// node:crypto only. The phone seals the same way (its report screen is phase 2d); the tests use
// this file for both ends.

import { createCipheriv, createDecipheriv, createPrivateKey, createPublicKey, diffieHellman, generateKeyPairSync, hkdfSync, randomBytes } from "node:crypto";

export const REPORT_VERSION = 1;
const LABEL = Buffer.from("ilov3u report v1");
const INFO = Buffer.from("ilov3u/report/v1");
const SPKI_X25519 = Buffer.from("302a300506032b656e032100", "hex");
const PKCS8_X25519 = Buffer.from("302e020100300506032b656e04220420", "hex");

const publicKeyObject = (raw) => createPublicKey({ key: Buffer.concat([SPKI_X25519, raw]), format: "der", type: "spki" });
const privateKeyObject = (raw) => createPrivateKey({ key: Buffer.concat([PKCS8_X25519, raw]), format: "der", type: "pkcs8" });
const rawPublic = (keyObject) => keyObject.export({ format: "der", type: "spki" }).subarray(-32);

/** A new moderation key pair: { publicKey, privateKey }, raw 32 bytes each, base64url. */
export function moderationKeyPair() {
  const { publicKey, privateKey } = generateKeyPairSync("x25519");
  return { publicKey: rawPublic(publicKey).toString("base64url"), privateKey: privateKey.export({ format: "der", type: "pkcs8" }).subarray(-32).toString("base64url") };
}

function keyFor(shared, ephemeral, recipient) {
  return Buffer.from(hkdfSync("sha256", shared, Buffer.concat([ephemeral, recipient]), INFO, 32));
}

/** Seals a report (an object) to the moderation public key (base64url). Returns the bytes. */
export function sealReport(moderationPublicKey, report) {
  const recipient = Buffer.from(moderationPublicKey, "base64url");
  if (recipient.length !== 32) throw new Error("bad moderation key");
  const { publicKey, privateKey } = generateKeyPairSync("x25519");
  const ephemeral = rawPublic(publicKey);
  const shared = diffieHellman({ privateKey, publicKey: publicKeyObject(recipient) });
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor(shared, ephemeral, recipient), nonce);
  cipher.setAAD(Buffer.concat([LABEL, ephemeral, recipient]));
  const body = Buffer.concat([cipher.update(Buffer.from(JSON.stringify(report))), cipher.final(), cipher.getAuthTag()]);
  return Buffer.concat([Buffer.from([REPORT_VERSION]), ephemeral, nonce, body]);
}

/** Opens a sealed report with the moderation private key (base64url). Throws if it doesn't open. */
export function openReport(moderationPrivateKey, sealed) {
  const bytes = Buffer.from(sealed);
  if (bytes.length < 1 + 32 + 12 + 16 || bytes[0] !== REPORT_VERSION) throw new Error("not a report");
  const privateKey = privateKeyObject(Buffer.from(moderationPrivateKey, "base64url"));
  const recipient = rawPublic(createPublicKey(privateKey));
  const ephemeral = bytes.subarray(1, 33);
  const nonce = bytes.subarray(33, 45);
  const shared = diffieHellman({ privateKey, publicKey: publicKeyObject(ephemeral) });
  const decipher = createDecipheriv("aes-256-gcm", keyFor(shared, ephemeral, recipient), nonce);
  decipher.setAAD(Buffer.concat([LABEL, ephemeral, recipient]));
  decipher.setAuthTag(bytes.subarray(bytes.length - 16));
  const json = Buffer.concat([decipher.update(bytes.subarray(45, bytes.length - 16)), decipher.final()]);
  return JSON.parse(json.toString("utf8"));
}

/** Whether bytes look like a sealed report (the server's only check: it can't open them). */
export const looksSealed = (bytes) => bytes.length >= 1 + 32 + 12 + 16 && bytes[0] === REPORT_VERSION;
