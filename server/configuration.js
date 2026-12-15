// The server's configuration, read from environment variables, and the checks it must pass before
// the server starts (server/env.js runs them at import and refuses to go on). Everything here is
// pure: it reads the variables it's given and reports variable names, never values.
import { createPrivateKey } from "node:crypto";
import { BRAND } from "../shared/brand.js";

/** Which server this is. ILOV3U_ENV must be exactly one of these; nothing else picks it. */
export const MODES = Object.freeze(["development", "test", "production"]);

const DEV_SESSION_SECRET = "dev-only-session-secret-change-me-0123456789";
const DEV_SUB_HASH_SECRET = "dev-only-sub-hash-secret-0123456789";

/** ILOV3U_ENV if it names a mode, else null (unset, empty or unknown). */
/** The website pages' placeholders, by configuration key and variable (phase 6c, server/pages.js). */
export const LEGAL_VARIABLES = Object.freeze({
  ownerName: "LEGAL_OWNER_NAME",
  postalAddress: "LEGAL_POSTAL_ADDRESS",
  contactEmail: "LEGAL_CONTACT_EMAIL",
  contactPhone: "LEGAL_CONTACT_PHONE",
  usState: "LEGAL_US_STATE",
  effectiveDate: "LEGAL_EFFECTIVE_DATE",
  backupRetention: "LEGAL_BACKUP_RETENTION",
});
const LEGAL_HINTS = {
  ownerName: "the owner's legal name",
  postalAddress: "the postal address",
  contactEmail: "the published contact email",
  contactPhone: "the published contact phone number",
  usState: "the US state whose law governs the terms",
  effectiveDate: "the date the policy and terms take effect",
  backupRetention: "how long the database host keeps its backups (for example, 7 days)",
};

export function modeOf(vars = process.env) {
  const mode = vars.ILOV3U_ENV;
  return MODES.includes(mode) ? mode : null;
}

const LOCAL_HOST = /^(localhost|127\.0\.0\.1|\[::1\])$/;

/** A Postgres URL on this machine (development and the tests may use only these, or PGlite). */
export function isLocalDatabase(url) {
  try {
    const parsed = new URL(url);
    return ["postgres:", "postgresql:"].includes(parsed.protocol) && LOCAL_HOST.test(parsed.hostname);
  } catch {
    return false;
  }
}

/**
 * The configuration from `vars` (process.env). Development and the tests get safe stand-ins for
 * the two secrets so they run with zero setup; production gets no stand-in for anything secret.
 */
export function readEnv(vars = process.env) {
  const optional = (name, fallback = undefined) => {
    const value = vars[name];
    return value === undefined || value === "" ? fallback : value;
  };
  const list = (value) => (value ?? "").split(",").map((item) => item.trim()).filter(Boolean);
  const mode = modeOf(vars);
  const config = {
    // development | test | production (null: unset or unknown, and the server won't start).
    mode,
    siteUrl: optional("SITE_URL", mode === "production" ? BRAND.siteUrl : "http://localhost:5173"),

    // Production's Postgres (Supabase, ilov3u's own project). Development and the tests: PGlite, or
    // a database on this machine. Never a remote one (startupIssues).
    databaseUrl: optional("DATABASE_URL"),
    // Where migrations run (a session-mode connection if the host pools transactions); defaults to the app's.
    migrateUrl: optional("DATABASE_MIGRATE_URL", optional("DATABASE_URL")),

    // Keys the IP hashes the rate limits count with, and the signed media links. Sessions themselves
    // are random tokens (auth/tokens.js).
    sessionSecret: optional("SESSION_SECRET", mode === "production" ? undefined : DEV_SESSION_SECRET),
    // Keys the hash of an Apple `sub` that a block keeps after the account is gone. Set once; changing
    // it forgets every such block.
    subHashSecret: optional("SUB_HASH_SECRET", mode === "production" ? undefined : DEV_SUB_HASH_SECRET),

    // How many proxies in front of the server append to X-Forwarded-For (auth/rateLimit.js
    // clientIp): the client's address is that many entries from the right. Railway's edge is one.
    trustProxyHops: Number.parseInt(optional("TRUST_PROXY_HOPS", "1"), 10),

    // Sign in with Apple (auth/apple.js). Client ids: the app's bundle id (the identity token's
    // audience), plus the web's Services ID later. The key (team id, key id and the key text) makes
    // the client_secret for deletion's revoke; without it deletion still runs and records the skip.
    appleClientIds: list(vars.APPLE_CLIENT_IDS || BRAND.bundleId),
    appleTeamId: optional("APPLE_TEAM_ID"),
    appleKeyId: optional("APPLE_KEY_ID"),
    applePrivateKey: optional("APPLE_PRIVATE_KEY"),

    // Passkeys (auth/passkeys.js): the relying party and the origins a WebAuthn response may come from.
    passkeyRpId: optional("PASSKEY_RP_ID", BRAND.domain),
    passkeyOrigins: list(vars.PASSKEY_ORIGINS || `https://${BRAND.domain}`),

    // Reports (lib/reports.js): the moderation public key (X25519, base64url) reports are sealed to.
    // Empty means reporting answers "not available yet".
    moderationPublicKey: optional("MODERATION_PUBLIC_KEY"),
    // The owner's new-report alert (phase 6b, lib/reportAlert.js): an https address the server
    // posts one plain line to when a report arrives (an ntfy topic of the owner's). Unset: no alert.
    reportAlertUrl: optional("REPORT_ALERT_URL"),

    // #408 2: a door for a second test account while the gate is closed. An ISO time; until then
    // (and only if it is at most 24 hours ahead) a passkey may make an account. Unset: closed.
    signupPasskeyUntil: optional("SIGNUP_PASSKEY_UNTIL"),

    // The website's pages (phase 6c, server/pages.js): what fills the placeholders in /privacy,
    // /terms and /support. Set at deploy (docs/deploy.md), never kept in the repo; production
    // needs every one. Unset ones are left out.
    legal: Object.fromEntries(
      Object.entries(LEGAL_VARIABLES)
        .map(([key, name]) => [key, typeof vars[name] === "string" ? vars[name].trim() : ""])
        .filter(([, v]) => v),
    ),

    // #359 2a: the database was restored from a backup (docs/LAUNCH-CHECKLIST.md, the first step of
    // any restore, set before the server goes back online). It doesn't know the phones' newer
    // tokens, so an unknown or reused refresh token is answered as run out and nothing is revoked
    // (auth/tokens.js refreshSession): no phone erases itself, each person signs in again. Off by
    // default; "1" turns it on.
    restoredFromBackup: optional("RESTORED_FROM_BACKUP") === "1",

    // Realtime (lib/realtime.js): Ably's API key, which mints per-device tokens.
    ablyApiKey: optional("ABLY_API_KEY"),

    // The daily job's bearer secret (scripts/cron-daily.mjs, routes/jobs.js). Production needs it:
    // without it the deletions, purges and sweeps the privacy policy promises never run (QC6 F2).
    cronSecret: optional("CRON_SECRET"),
    // KLIPY's app key (phase 6c, routes/klipy.js reads it): unset, the GIF picker says "not
    // switched on yet". Read here only for the production checks.
    klipyKey: optional("KLIPY_APP_KEY"),
    // Where migrations run, as set (readEnv's migrateUrl falls back to DATABASE_URL).
    migrateUrlSet: optional("DATABASE_MIGRATE_URL"),
    // The operations key's SHA-256 (64 hex characters): the one way into /api/admin/* (auth/opsKey.js).
    // Only the hash lives in the config; the key itself stays with whoever runs operations. Unset,
    // those routes answer 404. A signed-in session never opens them.
    opsKeySha256: optional("OPS_KEY_SHA256"),
    // The demo partner's key's SHA-256 (#433, tools/demo-partner): the one way to make or sign in
    // the scripted App Review accounts (routes/demo.js). Unset, those routes answer 404.
    demoPartnerKeySha256: optional("DEMO_PARTNER_KEY_SHA256"),
    // No job queue yet (server/lib/queue.js): the source app's QStash is dropped.
    qstashToken: undefined,
    qstashUrl: undefined,
    qstashCurrentSigningKey: undefined,
    qstashNextSigningKey: undefined,

    vapidPublicKey: optional("VAPID_PUBLIC_KEY", optional("VITE_VAPID_PUBLIC_KEY")),
    vapidPrivateKey: optional("VAPID_PRIVATE_KEY"),
    vapidSubject: optional("VAPID_SUBJECT"),

    // Native push for the ilov3u iPhone app (Apple Push Notification service, token auth).
    // APNS_KEY is the .p8 file's contents; "\n" sequences are accepted for one-line env values.
    apnsKey: optional("APNS_KEY"),
    apnsKeyId: optional("APNS_KEY_ID"),
    apnsTeamId: optional("APNS_TEAM_ID", ""),
    apnsBundleId: optional("APNS_BUNDLE_ID", BRAND.bundleId),
    // Origins allowed to call the API with a bearer token: the bundled iPhone app, plus any extra
    // listed (comma-separated) for local testing of the bundle from another port.
    appOrigins: ["capacitor://localhost", ...list(vars.APP_ORIGINS)],

    // Signed web-bundle updates for the iPhone app (server/routes/appBundle.js): the server keeps and
    // hands out the signing Mac's signatures. Off unless APP_UPDATES=1; off, the routes answer 404.
    appUpdates: optional("APP_UPDATES") === "1",

    // Sealed files (lib/storage.js): "local" (a folder on this machine, development and the tests)
    // or "supabase" (Supabase Storage in ilov3u's own project, production). Either way the server
    // only ever holds ciphertext, under spaces/<space id>/, through short signed links.
    mediaStorage: optional("MEDIA_STORAGE", mode === "production" ? "supabase" : "local"),
    mediaDir: optional("MEDIA_DIR", ".data/media"),
    supabaseUrl: optional("SUPABASE_URL"),
    // The project's service-role key: the server signs upload and download links with it, and
    // deletes files. Never sent to a phone.
    supabaseServiceKey: optional("SUPABASE_SERVICE_ROLE_KEY"),
    mediaBucket: optional("MEDIA_BUCKET", "media"),
  };
  // Both read from `mode`, so a test that switches mode (env.mode = …) switches them too.
  Object.defineProperties(config, {
    // Production: the real thing, every check on.
    isProd: { get() { return this.mode === "production"; }, enumerable: true },
    // Development and the tests only: the dev sign-in, the seeded space, test mode, the old chat
    // keyring, deletion without a fresh sign-in and the local upload folder. Never in production.
    devTools: { get() { return this.mode === "development" || this.mode === "test"; }, enumerable: true },
  });
  return config;
}

// Reports variable names, never values. Optional music, scheduling and push integrations
// are deliberately absent: the private world and uploads must work without them.
/**
 * What the website's pages still need (phase 6c, server/pages.js): each LEGAL_* value, set, short,
 * and plain. The pre-deploy check (scripts/check-production-config.mjs) requires them; the server
 * itself starts without them, and in production a page missing one answers "not published yet"
 * rather than show a placeholder.
 */
export function legalIssues(config) {
  const issues = [];
  for (const [key, name] of Object.entries(LEGAL_VARIABLES)) {
    const v = config.legal?.[key];
    if (typeof v !== "string" || !v || v.length > 200 || /[<>]/.test(v)) issues.push(`${name}: ${LEGAL_HINTS[key]} (shown on /privacy, /terms and /support)`);
    else if (key === "contactEmail" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) issues.push(`${name}: an email address`);
  }
  return issues;
}

export function productionConfigurationIssues(config, { pinnedModerationKey = BRAND.moderation.publicKey } = {}) {
  const issues = [];
  if (
    typeof config.sessionSecret !== "string" ||
    config.sessionSecret.length < 32 ||
    config.sessionSecret.startsWith("dev-only-")
  ) {
    issues.push(
      "SESSION_SECRET: use a random secret of at least 32 characters",
    );
  }
  // Blocks keep a keyed hash of the blocked person's Apple ID (auth/apple.js subHash).
  if (typeof config.subHashSecret !== "string" || config.subHashSecret.length < 32 || config.subHashSecret.startsWith("dev-only-")) {
    issues.push("SUB_HASH_SECRET: use a random secret of at least 32 characters, and never change it");
  }
  try {
    const url = new URL(config.databaseUrl);
    if (
      !["postgres:", "postgresql:"].includes(url.protocol) ||
      !url.hostname ||
      !url.username ||
      !url.password ||
      url.pathname.length < 2
    )
      throw new Error();
  } catch {
    issues.push(
      "DATABASE_URL: missing or invalid Postgres connection",
    );
  }
  try {
    const url = new URL(config.siteUrl);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      url.pathname !== "/"
    )
      throw new Error();
  } catch {
    issues.push("SITE_URL: use the site's HTTPS origin");
  }
  if (!Number.isInteger(config.trustProxyHops) || config.trustProxyHops < 1 || config.trustProxyHops > 5) {
    issues.push("TRUST_PROXY_HOPS: the number of proxies in front of the server (1 on Railway)");
  }
  // Reports (QC6 F2, F5): production needs the moderation key (without it the report screen says
  // "not available yet", an App Review 1.2 problem), as a raw X25519 public key in base64url
  // (scripts/moderation/keygen.mjs prints it), and the very one the app pins in shared/brand.js.
  if (typeof config.moderationPublicKey !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(config.moderationPublicKey)) {
    issues.push("MODERATION_PUBLIC_KEY: the public key keygen.mjs printed (43 characters)");
  } else if (pinnedModerationKey && config.moderationPublicKey !== pinnedModerationKey) {
    issues.push("MODERATION_PUBLIC_KEY: must be the key pinned in shared/brand.js (BRAND.moderation.publicKey); the app seals reports only to that one");
  }
  // The daily job (QC6 F2): deletions, purges and sweeps.
  if (typeof config.cronSecret !== "string" || config.cronSecret.length < 32) {
    issues.push("CRON_SECRET: a random secret of at least 32 characters (the daily job sends it)");
  }
  // Sign in with Apple's revoke at account deletion (App Review 5.1.1(v), QC6 F2): the team id,
  // the key id and the key (.p8 text, "\n" sequences allowed).
  if (!/^[A-Z0-9]{10}$/.test(config.appleTeamId ?? "")) issues.push("APPLE_TEAM_ID: the Apple Developer team id (10 characters)");
  if (!/^[A-Z0-9]{10}$/.test(config.appleKeyId ?? "")) issues.push("APPLE_KEY_ID: the Sign in with Apple key's id (10 characters)");
  if (!applePrivateKeyOk(config.applePrivateKey)) issues.push("APPLE_PRIVATE_KEY: the Sign in with Apple key's .p8 text (an EC private key)");
  if (config.reportAlertUrl !== undefined) {
    try {
      const url = new URL(config.reportAlertUrl);
      if (url.protocol !== "https:" || url.username || url.password) throw new Error();
    } catch {
      issues.push("REPORT_ALERT_URL: the alert's https address (the ntfy topic's), or unset");
    }
  }
  // Production keeps sealed files in Supabase Storage: a folder on the server's disk wouldn't
  // survive a deploy. Until the project is connected (neither variable set) the server starts and
  // file uploads answer "not connected yet"; half a connection is a mistake to fix first.
  if (config.mediaStorage !== "supabase") issues.push("MEDIA_STORAGE: production stores files in Supabase Storage (supabase)");
  else if (config.supabaseUrl || config.supabaseServiceKey) {
    try {
      const url = new URL(config.supabaseUrl);
      if (url.protocol !== "https:" || url.pathname !== "/" || url.search || url.username) throw new Error();
    } catch {
      issues.push("SUPABASE_URL: the project's https URL (https://<project>.supabase.co)");
    }
    if (typeof config.supabaseServiceKey !== "string" || config.supabaseServiceKey.length < 20) issues.push("SUPABASE_SERVICE_ROLE_KEY: the project's service-role key");
    if (!/^[a-z0-9][a-z0-9_-]{1,62}$/.test(config.mediaBucket ?? "")) issues.push("MEDIA_BUCKET: the private bucket's name (media)");
  }
  return issues;
}

function applePrivateKeyOk(text) {
  if (typeof text !== "string" || !text.includes("PRIVATE KEY")) return false;
  try {
    return createPrivateKey(text.replace(/\\n/g, "\n")).asymmetricKeyType === "ec";
  } catch {
    return false;
  }
}

/**
 * What production can start without but shouldn't run long without (QC6 F2): the server prints
 * these at start, by name, and `npm run check:production` refuses a deploy until each is set.
 */
export function productionWarnings(config, { pinnedModerationKey = BRAND.moderation.publicKey } = {}) {
  const warnings = [];
  if (!pinnedModerationKey) warnings.push("shared/brand.js BRAND.moderation.publicKey: pin the key keygen.mjs printed, then build the app (until then a production build can't report)");
  if (!config.apnsKey || !config.apnsKey.includes("PRIVATE KEY")) warnings.push("APNS_KEY: the APNs key's .p8 text (no push reaches a phone without it)");
  if (!/^[A-Z0-9]{10}$/.test(config.apnsKeyId ?? "")) warnings.push("APNS_KEY_ID: the APNs key's id (10 characters)");
  if (!/^[A-Z0-9]{10}$/.test(config.apnsTeamId ?? "")) warnings.push("APNS_TEAM_ID: the Apple Developer team id (10 characters)");
  if (!config.supabaseUrl) warnings.push("SUPABASE_URL: the project's https URL (photo and video uploads stay off without it)");
  if (!config.supabaseServiceKey) warnings.push("SUPABASE_SERVICE_ROLE_KEY: the project's service-role key (uploads stay off without it)");
  if (!config.migrateUrlSet) warnings.push("DATABASE_MIGRATE_URL: the session-mode connection migrations run on (without it they use the transaction pooler)");
  if (!config.klipyKey) warnings.push("KLIPY_APP_KEY: KLIPY's app key (the GIF picker says \"not switched on yet\" without it)");
  return warnings;
}

/**
 * Why this server must not start (empty: it may). `vars` is the environment `config` came from.
 * - ILOV3U_ENV unset or unknown: nothing is assumed, the server stops.
 * - A host that says production in NODE_ENV or VERCEL_ENV but not in ILOV3U_ENV stops too.
 * - Development and the tests: PGlite or a database on this machine, never a remote one.
 * - Production: every productionConfigurationIssues check.
 */
export function startupIssues(config, vars = process.env) {
  const issues = [];
  if (!config.mode) {
    issues.push(`ILOV3U_ENV: set it to ${MODES.join(", ").replace(/, (\w+)$/, " or $1")} (it is ${vars.ILOV3U_ENV ? "not one of those" : "unset"})`);
    return issues;
  }
  if (config.mode !== "production" && (vars.NODE_ENV === "production" || vars.VERCEL_ENV === "production")) {
    issues.push("ILOV3U_ENV: this host says production (NODE_ENV or VERCEL_ENV) but ILOV3U_ENV doesn't; set ILOV3U_ENV=production");
  }
  if (config.mode !== "production") {
    for (const [name, url] of [["DATABASE_URL", config.databaseUrl], ["DATABASE_MIGRATE_URL", vars.DATABASE_MIGRATE_URL || undefined]]) {
      if (url && !isLocalDatabase(url)) issues.push(`${name}: ${config.mode} uses PGlite or a Postgres on this machine (localhost), never a remote database`);
    }
    if (!Number.isInteger(config.trustProxyHops) || config.trustProxyHops < 0) issues.push("TRUST_PROXY_HOPS: a whole number (default 1)");
    return issues;
  }
  // Production says so twice: ILOV3U_ENV picks the server's mode, and NODE_ENV is what the
  // libraries underneath read (Hono's and drizzle's development paths, React's server builds).
  if (vars.NODE_ENV !== "production") issues.push("NODE_ENV: production runs with NODE_ENV=production as well as ILOV3U_ENV=production");
  return [...issues, ...productionConfigurationIssues(config)];
}

/** The error the server stops with: every issue, by variable name. */
export class ConfigurationError extends Error {
  constructor(issues) {
    super(`The server won't start until its configuration is fixed:\n${issues.map((issue) => `- ${issue}`).join("\n")}`);
    this.name = "ConfigurationError";
    this.issues = issues;
  }
}
