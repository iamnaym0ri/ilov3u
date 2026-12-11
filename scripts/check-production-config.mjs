// Checks this environment's variables as production would read them (ILOV3U_ENV=production is
// assumed here, so a host's settings can be checked before the switch is set). The server runs the
// same checks at start and refuses to run on any issue (server/env.js), except the website pages'
// LEGAL_* values and the integrations it only warns about (productionWarnings: APNs, Supabase,
// KLIPY, DATABASE_MIGRATE_URL, the pinned moderation key), which this check requires too (QC6 F2).
// Names only, never values.
import { legalIssues, productionConfigurationIssues, productionWarnings, readEnv } from "../server/configuration.js";

const config = readEnv({ ...process.env, ILOV3U_ENV: "production" });
// The website's pages (phase 6c): the server starts without these, but /privacy, /terms and /support
// stay "not published yet" until they're set, so a deploy needs them.
// QC6 F2: the integrations the server only warns about at start (pushes, uploads, GIFs, the
// migrations' connection, the pinned moderation key) are required for a deploy too.
const issues = [...productionConfigurationIssues(config), ...productionWarnings(config), ...legalIssues(config)];
if (process.env.NODE_ENV !== "production") issues.unshift("NODE_ENV: set it to production on the production host");
if (process.env.ILOV3U_ENV !== "production") issues.unshift("ILOV3U_ENV: set it to production on the production host");
if (issues.length) {
  console.error("Production configuration needs attention:");
  for (const issue of issues) console.error(`- ${issue}`);
  process.exitCode = 1;
} else {
  console.log(
    "✓ Production configuration is complete: every required variable and integration is set.",
  );
}
