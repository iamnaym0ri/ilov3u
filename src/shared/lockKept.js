// Whether this phone asks for Face ID as the app opens (shared/AppLock.jsx): its own copy of the account's setting. Not a secret, only
// whether to ask; here by itself so that the start can look before the lock is loaded.
export const LOCK_KEY = "ilov3u.appLock";
export function lockKept() {
  try {
    return globalThis.localStorage?.getItem(LOCK_KEY) === "1";
  } catch {
    return false;
  }
}
