// Server configuration. Everything secret comes from environment variables (the host's settings,
// or `.env.local` in development). ILOV3U_ENV says which server this is (development, test or
// production) and nothing else does: unset or unknown, importing this module throws, so no entry
// point (scripts/serve.mjs, api/index.js, scripts/migrate.mjs) runs on a guessed mode.
// Development and the tests get safe stand-ins for the secrets and refuse a remote database;
// production gets no stand-ins and refuses to start on any productionConfigurationIssues.

import { ConfigurationError, productionWarnings, readEnv, startupIssues } from "./configuration.js";

// If a client bundle ever imports server code, this marker lands in it and the leak check fails the build.
globalThis.__appServerOnly = "APP_SERVER_ONLY";

/** The variable that holds production's database address (for error messages). */
export const databaseVariable = () => "DATABASE_URL";

export const env = readEnv(process.env);

const issues = startupIssues(env, process.env);
if (issues.length) throw new ConfigurationError(issues);
// What production may start without but shouldn't run long without (QC6 F2): named, never valued.
if (env.mode === "production") {
  const warnings = productionWarnings(env);
  if (warnings.length) console.warn(`Production configuration warnings (npm run check:production refuses a deploy until they're fixed):\n${warnings.map((w) => `- ${w}`).join("\n")}`);
}

// #359 2a: said at every start while it's on, so it isn't left on by mistake.
if (env.restoredFromBackup) console.warn("RESTORED_FROM_BACKUP is on: unknown and reused sessions are answered as run out, and nothing is revoked (docs/LAUNCH-CHECKLIST.md, restoring from a backup).");

export function requireEnv(key) {
  const value = env[key];
  if (!value) throw new Error(`Missing configuration: ${key}`);
  return value;
}
