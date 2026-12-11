// The fallback time zone: the server uses it for anyone whose `users.tz` isn't set
// (server/lib/time.js), and the client prints letter, note, jar and game times in it until the
// phone's own zone is used there too. The chat and the shrine use the phone's own zone (phase 5b).
export const DEFAULT_TZ = "UTC";

/** This phone's own time zone (the system's), or the fallback when it can't say. */
export function phoneZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TZ;
  } catch {
    return DEFAULT_TZ;
  }
}
