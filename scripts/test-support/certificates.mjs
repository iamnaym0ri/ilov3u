// Device certificates for the tests (the layout server/lib/certificates.js checks): an account's
// Ed25519 key, made with node:crypto, signs each of its devices' signature keys.
import { generateKeyPairSync, sign } from "node:crypto";

const LABEL = Buffer.from("ilov3u device v1");
const raw = (publicKey) => publicKey.export({ format: "der", type: "spki" }).subarray(-32);
const id = (text) => {
  const bytes = Buffer.from(text, "utf8");
  const length = Buffer.alloc(2);
  length.writeUInt16BE(bytes.length);
  return Buffer.concat([length, bytes]);
};

/** A fresh Ed25519 key pair: { publicKey (raw 32 bytes), privateKey (KeyObject) }. */
export function edKeyPair() {
  const { publicKey, privateKey } = generateKeyPairSync("ed25519");
  return { publicKey: raw(publicKey), privateKey };
}

/** An account: its id and key pair, and `certify(deviceId, deviceKey?)` giving { certificate, signatureKey } (base64). */
export function account(userId) {
  const key = edKeyPair();
  return {
    userId,
    accountKey: key.publicKey.toString("base64"),
    certify(deviceId, { deviceKey = edKeyPair().publicKey, signer = key.privateKey, accountKey = key.publicKey, forAccount = userId } = {}) {
      const issued = Buffer.alloc(8);
      issued.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 1000)));
      const body = Buffer.concat([id(forAccount), id(deviceId), accountKey, deviceKey, issued]);
      const signature = sign(null, Buffer.concat([LABEL, body]), signer);
      return { certificate: Buffer.concat([Buffer.from([1]), body, signature]).toString("base64"), signatureKey: deviceKey.toString("base64") };
    },
  };
}
