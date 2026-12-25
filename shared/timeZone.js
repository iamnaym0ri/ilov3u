// The fallback time zone: the server uses it for anyone whose `users.tz` isn't set
// (server/lib/time.js). The app shows every moment someone reads in the phone's own zone
// (phoneZone() below); in src/ this one only prints a fixed day (`…T12:00:00Z`) as itself
// (#400, test-phone-units).
export const DEFAULT_TZ = "UTC";

/** This phone's own time zone (the system's), or the fallback when it can't say. */
export function phoneZone() {
  // Asking Intl is slow, and a list asks for every row: the answer holds for a second (or until the
  // clock's offset changes: the phone travelled).
  const at = Date.now();
  const offset = new Date(at).getTimezoneOffset();
  if (read && offset === read.offset && at >= read.at && at - read.at < 1000) return read.zone;
  let zone = DEFAULT_TZ;
  try {
    zone = Intl.DateTimeFormat().resolvedOptions().timeZone || DEFAULT_TZ;
  } catch {
    // No Intl: the fallback.
  }
  read = { zone, at, offset };
  return zone;
}
let read = null;

/**
 * What to do about the zone: `save`, the zone to save (or null), and `keep`, what this phone keeps as
 * its last automatic save. `saved`: the account's (null when it has none); `last`: what this phone
 * kept; `phone`: its own zone now.
 */
export function zoneStep({ saved = null, last = null, phone = null }) {
  if (!phone) return { save: null, keep: last };
  if (!saved) return { save: phone, keep: phone };
  // The account already has it, and nobody here picked it: this phone follows from now on.
  if (saved === phone) return { save: null, keep: last ?? phone };
  // It has what this phone saved by itself, and the phone has moved since.
  if (last && last === saved) return { save: phone, keep: phone };
  return { save: null, keep: last };
}
