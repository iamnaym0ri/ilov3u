// The variables production refuses to start without beyond the basics (QC6 F2): the daily job's
// secret, the moderation key and Sign in with Apple's revoke key. Made up for each run; the
// moderation key is the pinned one when shared/brand.js pins one (QC6 F5).
import { generateKeyPairSync, randomBytes } from "node:crypto";
import { BRAND } from "../../shared/brand.js";

export function productionBootVars() {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  return {
    CRON_SECRET: randomBytes(32).toString("base64url"),
    MODERATION_PUBLIC_KEY: BRAND.moderation.publicKey || randomBytes(32).toString("base64url"),
    APPLE_TEAM_ID: "TEAM123456",
    APPLE_KEY_ID: "KEY1234567",
    APPLE_PRIVATE_KEY: privateKey.export({ type: "pkcs8", format: "pem" }),
  };
}

/** The integrations production starts without but a deploy needs (productionWarnings), made up. */
export function productionIntegrationVars() {
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  return {
    APNS_KEY: privateKey.export({ type: "pkcs8", format: "pem" }).replace(/\n/g, "\\n"),
    APNS_KEY_ID: "APNS123456",
    APNS_TEAM_ID: "TEAM123456",
    SUPABASE_URL: "https://project.supabase.example",
    SUPABASE_SERVICE_ROLE_KEY: randomBytes(32).toString("base64url"),
    DATABASE_MIGRATE_URL: "postgresql://ilov3u:pw@db.example.invalid:5432/ilov3u",
    KLIPY_APP_KEY: randomBytes(16).toString("hex"),
  };
}
