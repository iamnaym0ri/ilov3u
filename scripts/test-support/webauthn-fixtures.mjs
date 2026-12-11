// Passkey fixtures for scripts/test-accounts.mjs: WebAuthn responses as an iPhone's passkey would
// send them for ilov3u.love (attestation "none", ES256, backed up, counter 0), made by a software
// authenticator so they can be read and re-made. The test reads the JSON this writes; the private
// key isn't kept.
//
//   node scripts/test-support/webauthn-fixtures.mjs     rewrites webauthn-fixtures.json
import { createHash, generateKeyPairSync, randomBytes, randomUUID, sign } from "node:crypto";
import { writeFile } from "node:fs/promises";

const RP = "ilov3u.love";
const ORIGIN = `https://${RP}`;
const UP = 0x01;
const UV = 0x04;
const BE = 0x08;
const BS = 0x10;
const AT = 0x40;

const b64url = (bytes) => Buffer.from(bytes).toString("base64url");
const sha256 = (bytes) => createHash("sha256").update(bytes).digest();
const u16 = (n) => Buffer.from([n >> 8, n & 0xff]);
const u32 = (n) => Buffer.from([(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff]);

// Just enough CBOR for an attestation object and a COSE key.
function head(major, n) {
  if (n < 24) return Buffer.from([(major << 5) | n]);
  if (n < 0x100) return Buffer.from([(major << 5) | 24, n]);
  if (n < 0x10000) return Buffer.concat([Buffer.from([(major << 5) | 25]), u16(n)]);
  return Buffer.concat([Buffer.from([(major << 5) | 26]), u32(n)]);
}
function cbor(value) {
  if (Number.isInteger(value)) return value >= 0 ? head(0, value) : head(1, -1 - value);
  if (Buffer.isBuffer(value)) return Buffer.concat([head(2, value.length), value]);
  if (typeof value === "string") {
    const bytes = Buffer.from(value, "utf8");
    return Buffer.concat([head(3, bytes.length), bytes]);
  }
  if (value instanceof Map) return Buffer.concat([head(5, value.size), ...[...value].flatMap(([k, v]) => [cbor(k), cbor(v)])]);
  throw new Error(`no CBOR for ${typeof value}`);
}

const uuidBytes = (id) => Buffer.from(id.replace(/-/g, ""), "hex");
const clientData = (type, challenge, origin = ORIGIN) => Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }));

function authenticator() {
  const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = publicKey.export({ format: "jwk" });
  const cose = cbor(new Map([[1, 2], [3, -7], [-1, 1], [-2, Buffer.from(jwk.x, "base64url")], [-3, Buffer.from(jwk.y, "base64url")]]));
  const credentialId = randomBytes(20);
  return { privateKey, cose, credentialId, id: b64url(credentialId) };
}

function registration(key, { challenge, rp = RP, flags = UP | UV | BE | BS | AT, origin = ORIGIN }) {
  const authData = Buffer.concat([sha256(Buffer.from(rp)), Buffer.from([flags]), u32(0), Buffer.alloc(16), u16(key.credentialId.length), key.credentialId, key.cose]);
  const attestationObject = cbor(new Map([["fmt", "none"], ["attStmt", new Map()], ["authData", authData]]));
  return {
    id: key.id,
    rawId: key.id,
    type: "public-key",
    authenticatorAttachment: "platform",
    clientExtensionResults: {},
    response: { clientDataJSON: b64url(clientData("webauthn.create", challenge, origin)), attestationObject: b64url(attestationObject), transports: ["internal", "hybrid"] },
  };
}

function assertion(key, { challenge, userId, rp = RP, flags = UP | UV | BE | BS, origin = ORIGIN }) {
  const authData = Buffer.concat([sha256(Buffer.from(rp)), Buffer.from([flags]), u32(0)]);
  const client = clientData("webauthn.get", challenge, origin);
  const signature = sign("sha256", Buffer.concat([authData, sha256(client)]), key.privateKey);
  return {
    id: key.id,
    rawId: key.id,
    type: "public-key",
    authenticatorAttachment: "platform",
    clientExtensionResults: {},
    response: { clientDataJSON: b64url(client), authenticatorData: b64url(authData), signature: b64url(signature), userHandle: b64url(uuidBytes(userId)) },
  };
}

export function makeFixtures() {
  const challenge = () => b64url(randomBytes(32));
  const userId = randomUUID();
  const phone = authenticator();
  const laptop = authenticator();
  const stranger = authenticator();
  const at = (purpose) => ({ challenge: challenge(), purpose });
  const fixture = (meta, response) => ({ ...meta, response });
  const c = {
    signUp: at("passkey-register"),
    signIn: at("passkey-login"),
    signInAgain: at("passkey-login"),
    noUserVerification: at("passkey-login"),
    otherOrigin: at("passkey-login"),
    otherRp: at("passkey-register"),
    noUserVerificationSignUp: at("passkey-register"),
    addLaptop: at("passkey-register"),
    laptopSignIn: at("passkey-login"),
    unknownPasskey: at("passkey-login"),
  };
  return {
    rpId: RP,
    origin: ORIGIN,
    userId,
    signUp: fixture(c.signUp, registration(phone, c.signUp)),
    signIn: fixture(c.signIn, assertion(phone, { ...c.signIn, userId })),
    signInAgain: fixture(c.signInAgain, assertion(phone, { ...c.signInAgain, userId })),
    noUserVerification: fixture(c.noUserVerification, assertion(phone, { ...c.noUserVerification, userId, flags: UP | BE | BS })),
    otherOrigin: fixture(c.otherOrigin, assertion(phone, { ...c.otherOrigin, userId, origin: "https://ilov3u.evil.example" })),
    otherRp: fixture(c.otherRp, registration(stranger, { ...c.otherRp, rp: "evil.example" })),
    noUserVerificationSignUp: fixture(c.noUserVerificationSignUp, registration(stranger, { ...c.noUserVerificationSignUp, flags: UP | BE | BS | AT })),
    addLaptop: fixture(c.addLaptop, registration(laptop, c.addLaptop)),
    laptopSignIn: fixture(c.laptopSignIn, assertion(laptop, { ...c.laptopSignIn, userId })),
    unknownPasskey: fixture(c.unknownPasskey, assertion(stranger, { ...c.unknownPasskey, userId })),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await writeFile(new URL("./webauthn-fixtures.json", import.meta.url), `${JSON.stringify(makeFixtures(), null, 2)}\n`);
  console.log("wrote scripts/test-support/webauthn-fixtures.json");
}
