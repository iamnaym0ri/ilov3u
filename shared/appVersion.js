// The bundled iPhone app's over-the-air versions (src/lib/appUpdates.js). No imports, so the tests can load it.

/**
 * The version for a moment (Unix seconds), 1.YYYYMMDD.HHMMSS in UTC with the time as a plain number
 * (06:24:22 → 62422). vite.config.js uses the built commit's time, so the web host and the signer
 * (scripts/sign-app-bundle.mjs) give the same commit the same version, and the same files.
 */
export function versionFromTime(seconds) {
  const stamp = new Date(Math.floor(Number(seconds)) * 1000).toISOString().replace(/\D/g, "");
  return `1.${stamp.slice(0, 8)}.${Number(stamp.slice(8, 14))}`;
}

/** The moment (Unix seconds) a 1.YYYYMMDD.HHMMSS version stands for, or null if it isn't one. */
export function timeFromVersion(version) {
  const match = /^1\.(\d{4})(\d{2})(\d{2})\.(\d{1,6})$/.exec(String(version));
  if (!match) return null;
  const clock = match[4].padStart(6, "0");
  const [hours, minutes, seconds] = [clock.slice(0, 2), clock.slice(2, 4), clock.slice(4, 6)].map(Number);
  if (hours > 23 || minutes > 59 || seconds > 59) return null;
  const ms = Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), hours, minutes, seconds);
  return versionFromTime(ms / 1000) === version ? ms / 1000 : null;
}

/**
 * Versions are 1.YYYYMMDD.HHMMSS (vite.config.js), so newer builds compare higher. Only newer ones
 * are taken: a TestFlight build made from code that isn't deployed yet must not swap itself back to
 * the older live copy. (A rollback deploy is a new build, so it still gets a newer version.)
 */
export function isNewerVersion(candidate, current) {
  const parts = (version) => String(version).split(".").map((part) => Number(part));
  const a = parts(candidate);
  const b = parts(current);
  if (a.some(Number.isNaN)) return false;
  if (b.some(Number.isNaN)) return true;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return false;
}

/**
 * The newer store build this phone's app (CFBundleVersion `installed`) should be updated to, or
 * null: `latest` is /app-bundle/latest.json, with the newest build in the store (`appBuild`) and the
 * oldest build today's web code works with (`minBuild`), both from mobile/app-native.json.
 */
export function needsReinstall(latest, installed) {
  const build = Number(installed);
  if (!Number.isFinite(build) || build <= 0) return null;
  const newest = Number(latest?.appBuild ?? 0) || 0;
  const needed = Number(latest?.minBuild ?? 0) || 0;
  if (newest > build) return newest;
  return needed > build ? needed : null;
}
