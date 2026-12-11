// Device certificates, checked by the server (ENCRYPTION.md section 2 and Appendix A; the same
// layout as ilov3u-crypto's cert.rs, and checked against core/vectors/device-certificate.json).
//
// certificate = 0x01 || account id (u16 BE length || UTF-8) || device id (same) || account key (32)
// || device signature key (32) || issued at (u64 BE) || Ed25519 signature (64) over
// "ilov3u device v1" || everything between the version byte and the signature.
//
// When a device registers, its certificate must parse, name this account and this device, carry
// the account's registered key and the signature key it registers with, and verify under that
// account key. Every client checks it again against the key it pinned at pairing.

import { createPublicKey, verify } from "node:crypto";

const LABEL = Buffer.from("ilov3u device v1");
const SPKI_ED25519 = Buffer.from("302a300506032b6570032100", "hex");

export class CertificateError extends Error {
  constructor(code) {
    super(code);
    this.code = code;
  }
}

/** Parses a certificate's bytes: { accountId, deviceId, accountKey, deviceKey, issuedAt, tbs, signature }. */
export function parseCertificate(bytes) {
  const buf = Buffer.from(bytes);
  let at = 0;
  const take = (n) => {
    if (at + n > buf.length) throw new CertificateError("format");
    const out = buf.subarray(at, at + n);
    at += n;
    return out;
  };
  const id = () => {
    const n = take(2).readUInt16BE(0);
    const text = take(n).toString("utf8");
    if (Buffer.byteLength(text) !== n) throw new CertificateError("format");
    return text;
  };
  if (take(1)[0] !== 1) throw new CertificateError("format");
  const accountId = id();
  const deviceId = id();
  const accountKey = Buffer.from(take(32));
  const deviceKey = Buffer.from(take(32));
  const issuedAt = take(8).readBigUInt64BE(0);
  const bodyEnd = at;
  const signature = Buffer.from(take(64));
  if (at !== buf.length) throw new CertificateError("format");
  return { accountId, deviceId, accountKey, deviceKey, issuedAt, tbs: Buffer.concat([LABEL, buf.subarray(1, bodyEnd)]), signature };
}

const edKey = (raw) => createPublicKey({ key: Buffer.concat([SPKI_ED25519, raw]), format: "der", type: "spki" });

/** Parses and checks the signature (by the account key the certificate names). */
export function verifyCertificate(bytes) {
  const cert = parseCertificate(bytes);
  let ok = false;
  try {
    ok = verify(null, cert.tbs, edKey(cert.accountKey), cert.signature);
  } catch {
    ok = false;
  }
  if (!ok) throw new CertificateError("signature");
  return cert;
}

/**
 * The registration check: the certificate (base64) is for this account and device, carries the
 * account's registered key (base64) and the device's signature key (base64), and verifies.
 */
export function checkDeviceCertificate(certificateB64, { userId, deviceId, accountKeyB64, signatureKeyB64 }) {
  if (!accountKeyB64) throw new CertificateError("no_account_key");
  const cert = verifyCertificate(Buffer.from(String(certificateB64), "base64"));
  if (cert.accountId !== userId || cert.deviceId !== deviceId) throw new CertificateError("wrong_device");
  if (!cert.accountKey.equals(Buffer.from(accountKeyB64, "base64"))) throw new CertificateError("wrong_account_key");
  if (signatureKeyB64 && !cert.deviceKey.equals(Buffer.from(signatureKeyB64, "base64"))) throw new CertificateError("wrong_signature_key");
  return cert;
}
