// Checks one reported item against its sealed copy (ENCRYPTION.md Appendix A, "Items"; the same
// derivation as ilov3u-crypto's item.rs, tested against core/vectors/item.json):
//   HKDF-SHA256(ikm = item key, salt = item id) -> enc key ("ilov3u/item/v1 key", 32), nonce
//   ("... nonce", 12), commitment ("... commitment", 32); AES-256-GCM with additional data
//   "ilov3u/item/v1" || space id || item id || version (u32 BE) || author account || author device
//   (each id u16 BE length || UTF-8); the plaintext is Padmé-padded (bytes, 0x80, zeros).
import { createDecipheriv, hkdfSync, timingSafeEqual } from "node:crypto";

const utf8 = (s) => Buffer.from(String(s), "utf8");
const lp = (id) => {
  const b = utf8(id);
  const n = Buffer.alloc(2);
  n.writeUInt16BE(b.length);
  return Buffer.concat([n, b]);
};
const u32 = (v) => {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(v);
  return b;
};
const hkdf = (key, salt, info, n) => Buffer.from(hkdfSync("sha256", key, utf8(salt), utf8(info), n));

export function deriveItem(key, itemId) {
  return { encKey: hkdf(key, itemId, "ilov3u/item/v1 key", 32), nonce: hkdf(key, itemId, "ilov3u/item/v1 nonce", 12), commitment: hkdf(key, itemId, "ilov3u/item/v1 commitment", 32) };
}

export const itemAdditionalData = ({ spaceId, itemId, version, authorAccount, authorDevice }) =>
  Buffer.concat([utf8("ilov3u/item/v1"), lp(spaceId), lp(itemId), u32(version), lp(authorAccount), lp(authorDevice)]);

export function unpad(padded) {
  const end = padded.lastIndexOf(0x80);
  if (end < 0 || padded.subarray(end + 1).some((b) => b !== 0)) throw new Error("padding");
  return padded.subarray(0, end);
}

/** Opens an item version; throws on a wrong commitment ("commitment") or a failed open ("decrypt"). */
export function openItem({ key, ciphertext, commitment, ...ctx }) {
  const d = deriveItem(key, ctx.itemId);
  if (commitment.length !== 32 || !timingSafeEqual(d.commitment, commitment)) throw Object.assign(new Error("commitment"), { code: "commitment" });
  try {
    const decipher = createDecipheriv("aes-256-gcm", d.encKey, d.nonce);
    decipher.setAAD(itemAdditionalData(ctx));
    decipher.setAuthTag(ciphertext.subarray(ciphertext.length - 16));
    return unpad(Buffer.concat([decipher.update(ciphertext.subarray(0, ciphertext.length - 16)), decipher.final()]));
  } catch {
    throw Object.assign(new Error("decrypt"), { code: "decrypt" });
  }
}

/**
 * One reported item ({ id, version, key, authorAccount, authorDevice, plaintext }, base64 bytes)
 * against its sealed row ({ version, ciphertext, commitment, author_user_id, author_device_id }).
 * Returns { ok, text } or { ok: false, code }.
 */
export function checkItem({ spaceId, item, sealed }) {
  if (!sealed || !sealed.ciphertext || !sealed.commitment) return { ok: false, code: "gone" };
  if (Number(sealed.version) !== Number(item.version)) return { ok: false, code: "other_version" };
  if (sealed.author_user_id !== item.authorAccount || sealed.author_device_id !== item.authorDevice) return { ok: false, code: "wrong_author" };
  try {
    const plain = openItem({
      key: Buffer.from(item.key, "base64"),
      ciphertext: Buffer.from(sealed.ciphertext, "base64"),
      commitment: Buffer.from(sealed.commitment, "base64"),
      spaceId,
      itemId: item.id,
      version: Number(item.version),
      authorAccount: sealed.author_user_id,
      authorDevice: sealed.author_device_id,
    });
    if (!plain.equals(Buffer.from(item.plaintext, "base64"))) return { ok: false, code: "content_differs" };
    return { ok: true, text: plain.toString("utf8").slice(0, 2000) };
  } catch (error) {
    return { ok: false, code: error.code ?? "decrypt" };
  }
}
