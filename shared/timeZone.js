// The fallback time zone: the server uses it for anyone whose `users.tz` isn't set
// (server/lib/time.js). The app shows every moment someone reads in the phone's own zone
// (phoneZone() below); in src/ this one only prints a fixed day (`…T12:00:00Z`) as itself
// (#400, test-phone-units).
export const DEFAULT_TZ = "UTC";

/** This phone's own time zone (the system's), or the fallback when it can't say. */
export function phoneZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TZ;
  } catch {
    return DEFAULT_TZ;
  }
}
