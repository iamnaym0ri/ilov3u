// Makes the moderation key pair (an owner step: run it on the owner's laptop, never on a server).
//
//   node keygen.mjs [private key file]
//
// Writes the private key to the file (default ~/.ilov3u-moderation/moderation.key, mode 0600,
// refusing to overwrite) and prints only the public key, which goes into the server's
// MODERATION_PUBLIC_KEY setting. Keep the private key off every server; back it up offline.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";
import { moderationKeyPair } from "./report-seal.mjs";

const file = path.resolve(process.argv[2] ?? path.join(homedir(), ".ilov3u-moderation", "moderation.key"));
if (existsSync(file)) {
  console.error(`${file} already exists; not overwriting it.`);
  process.exit(1);
}
mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
const { publicKey, privateKey } = moderationKeyPair();
writeFileSync(file, `${privateKey}\n`, { mode: 0o600, flag: "wx" });
console.log(`Private key written to ${file} (0600).`);
console.log(`Public key (MODERATION_PUBLIC_KEY): ${publicKey}`);
