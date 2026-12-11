// The daily job's trigger (docs/deploy.md, "The jobs"): Railway's cron service runs this once a day.
// It asks the server to run its daily job (POST /api/jobs/daily, server/routes/jobs.js) with the
// cron secret, and prints the status only: never the secret, never the answer's details.
//
//   SITE_URL and CRON_SECRET set (the cron service shares the server's variables)
//   node scripts/cron-daily.mjs
const site = process.env.SITE_URL;
const secret = process.env.CRON_SECRET;
if (!site || !secret) {
  console.error("[cron] set SITE_URL and CRON_SECRET for this service (they aren't printed)");
  process.exit(2);
}
try {
  const response = await fetch(new URL("/api/jobs/daily", site), {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}` },
    // Every space's day, one after another: give it time.
    signal: AbortSignal.timeout(15 * 60_000),
  });
  console.log(`[cron] daily job: ${response.status}`);
  process.exitCode = response.ok ? 0 : 1;
} catch (error) {
  console.error(`[cron] daily job didn't run: ${error?.name ?? "Error"}`);
  process.exitCode = 1;
}
