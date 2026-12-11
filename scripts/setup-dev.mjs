// One-time local setup: writes .env.local with dev-only secrets and web-push (VAPID) keys.
// Development signs in with the dev-only test sign-in (POST /api/auth/dev/sign-in), never in production.
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import webpush from "web-push";

const file = ".env.local";
if (existsSync(file)) {
  console.log(`${file} already exists; leaving it alone.`);
  process.exit(0);
}

const vapid = webpush.generateVAPIDKeys();
const lines = [
  "# Local development only. Never commit this file.",
  "ILOV3U_ENV=development",
  `SESSION_SECRET=${randomBytes(32).toString("base64url")}`,
  `SUB_HASH_SECRET=${randomBytes(32).toString("base64url")}`,
  `CRON_SECRET=${randomBytes(24).toString("base64url")}`,
  `VITE_VAPID_PUBLIC_KEY=${vapid.publicKey}`,
  `VAPID_PUBLIC_KEY=${vapid.publicKey}`,
  `VAPID_PRIVATE_KEY=${vapid.privateKey}`,
  "VAPID_SUBJECT=mailto:you@example.com",
  "",
];
await writeFile(file, lines.join("\n"));
console.log(`✓ Wrote ${file}. Sign in with the dev test sign-in (the seeded seats "a" and "b").`);
