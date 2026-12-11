// Signed over-the-air updates for the iPhone app (docs/phase-0.md, "Signed web-bundle updates").
// The app takes a new web bundle only when its /app-bundle/latest.json is signed with a key that
// lives only on the signing Mac (~/.ilov3u-signing/). That Mac signs after it has built the same
// commit itself and found every file identical to what the site serves (scripts/sign-app-bundle.mjs),
// so a hijacked host, repository or server can withhold an update but can't change the app's code.
// The only import is shared/brand.js (itself import-free): the app, the server, the signer and the
// tests all load this same file. WebCrypto only (ECDSA P-256 with SHA-256), which the iPhone's
// WebKit and Node both have.
import { BRAND } from "./brand.js";

export const SIGNATURE_FORMAT = 1;
const CONTEXT = `${BRAND.domain} app bundle v1`;
const ALGORITHM = { name: "ECDSA", namedCurve: "P-256" };
const SIGN = { name: "ECDSA", hash: "SHA-256" };

/**
 * The public key the app trusts (SPKI, base64): one config value, BRAND.updates.publicKey. The
 * private half is made on the signing Mac with `node scripts/sign-app-bundle.mjs --init-key` and
 * never leaves ~/.ilov3u-signing/. While it is empty the app trusts no key, so no update is taken.
 */
export const APP_BUNDLE_KEY = BRAND.updates.publicKey;

/** Whether a verification key is configured (updates are off while it isn't). */
export const updatesConfigured = (spki = APP_BUNDLE_KEY) => typeof spki === "string" && spki.length > 0;

const HASH = /^[0-9a-f]{64}$/;
const VERSION = /^\d{1,9}\.\d{1,9}\.\d{1,9}$/;
const MAX_FILES = 20000;

function buildNumber(value) {
  if (value === null || value === undefined) return null;
  const number = Number(value);
  if (!Number.isSafeInteger(number) || number < 0) throw new Error("bad build number");
  return number;
}

function fileName(name) {
  if (typeof name !== "string" || !name || name.length > 512) throw new Error("bad file name");
  // Control characters, backslashes, absolute paths and ./.. segments never come out of vite build.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f\\]/.test(name) || name.startsWith("/")) throw new Error("bad file name");
  if (name.split("/").some((part) => part === "" || part === "." || part === "..")) throw new Error("bad file name");
  return name;
}

/**
 * The exact text that gets signed for a latest.json: the version, minBuild, appBuild and every file's
 * name and SHA-256, sorted by name. Throws for anything a real build can't produce (a missing or odd
 * version, a bad hash, a repeated file), so a strange manifest is never signed and never verifies.
 */
export function canonicalBundle(latest) {
  if (!latest || typeof latest !== "object") throw new Error("no manifest");
  const { version, manifest } = latest;
  if (typeof version !== "string" || !VERSION.test(version)) throw new Error("bad version");
  if (!Array.isArray(manifest) || !manifest.length || manifest.length > MAX_FILES) throw new Error("bad file list");
  const files = manifest.map((entry) => {
    const hash = entry?.file_hash;
    if (typeof hash !== "string" || !HASH.test(hash)) throw new Error("bad file hash");
    return [fileName(entry.file_name), hash];
  });
  files.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  for (let i = 1; i < files.length; i += 1) if (files[i][0] === files[i - 1][0]) throw new Error("repeated file");
  return JSON.stringify([CONTEXT, version, buildNumber(latest.minBuild), buildNumber(latest.appBuild), files]);
}

const bytes = (text) => new TextEncoder().encode(text);
const hex = (buffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");

export function toBase64(data) {
  let binary = "";
  for (const byte of new Uint8Array(data)) binary += String.fromCharCode(byte);
  return btoa(binary);
}
export function fromBase64(text) {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}
const toBase64url = (data) => toBase64(data).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
function fromBase64url(text) {
  if (typeof text !== "string" || !/^[A-Za-z0-9_-]+$/.test(text)) throw new Error("bad base64url");
  const plain = text.replace(/-/g, "+").replace(/_/g, "/");
  return fromBase64(plain + "=".repeat((4 - (plain.length % 4)) % 4));
}

const subtleOf = (subtle) => {
  const found = subtle ?? globalThis.crypto?.subtle;
  if (!found) throw new Error("WebCrypto is unavailable");
  return found;
};

/** SHA-256 of a manifest's canonical text, as hex: what the app remembers a verified bundle by. */
export async function bundleDigest(latest, subtle) {
  return hex(await subtleOf(subtle).digest("SHA-256", bytes(canonicalBundle(latest))));
}

/** A key's id: the first 16 hex characters of the SHA-256 of its SPKI bytes. */
export async function keyIdOf(spkiBytes, subtle) {
  return hex(await subtleOf(subtle).digest("SHA-256", spkiBytes)).slice(0, 16);
}

/**
 * The keys the app trusts, as `[{ id, spki }]`: the configured one (APP_BUNDLE_KEY), or none while
 * it is empty. Throws if the value isn't a P-256 public key, so a bad config never passes as "off".
 */
export async function appBundleKeys({ spki = APP_BUNDLE_KEY, subtle } = {}) {
  if (!updatesConfigured(spki)) return [];
  const der = fromBase64(spki);
  await subtleOf(subtle).importKey("spki", der, ALGORITHM, false, ["verify"]);
  return [{ id: await keyIdOf(der, subtle), spki }];
}

/**
 * Signs a latest.json with an ECDSA P-256 private CryptoKey (on the signing Mac, or in the tests).
 * Returns the record the server stores and the app fetches from /api/app-bundle/signature?version=….
 */
export async function signBundle(latest, privateKey, keyId, { subtle, commit = null, signedAt = new Date().toISOString() } = {}) {
  const crypto = subtleOf(subtle);
  const text = canonicalBundle(latest);
  const signature = await crypto.sign(SIGN, privateKey, bytes(text));
  return {
    v: SIGNATURE_FORMAT,
    version: latest.version,
    keyId,
    digest: hex(await crypto.digest("SHA-256", bytes(text))),
    signature: toBase64url(signature),
    commit,
    signedAt,
  };
}

/**
 * Checks a signature record against a latest.json. Never throws: `{ ok: true, digest }` only when the
 * record is for this version, names a trusted key, and its signature covers exactly this manifest's
 * version, minBuild, appBuild and files; otherwise `{ ok: false, reason }`. `keys` defaults to the
 * app's own (appBundleKeys): none while BRAND.updates.publicKey is empty, so nothing verifies.
 */
export async function verifyBundle(latest, record, { keys, subtle } = {}) {
  try {
    if (!record || typeof record !== "object") return { ok: false, reason: "missing" };
    if (record.v !== SIGNATURE_FORMAT) return { ok: false, reason: "format" };
    if (typeof latest?.version !== "string" || record.version !== latest.version) return { ok: false, reason: "version" };
    let trusted;
    try {
      trusted = keys ?? (await appBundleKeys({ subtle }));
    } catch {
      return { ok: false, reason: "key" };
    }
    const key = trusted.find((item) => item.id === record.keyId && typeof item.spki === "string");
    if (!key) return { ok: false, reason: "key" };
    let text;
    try {
      text = canonicalBundle(latest);
    } catch {
      return { ok: false, reason: "manifest" };
    }
    const signature = fromBase64url(record.signature);
    if (signature.length !== 64) return { ok: false, reason: "signature" };
    const crypto = subtleOf(subtle);
    const publicKey = await crypto.importKey("spki", fromBase64(key.spki), ALGORITHM, false, ["verify"]);
    if (!(await crypto.verify(SIGN, publicKey, signature, bytes(text)))) return { ok: false, reason: "signature" };
    return { ok: true, digest: hex(await crypto.digest("SHA-256", bytes(text))) };
  } catch {
    return { ok: false, reason: "signature" };
  }
}
