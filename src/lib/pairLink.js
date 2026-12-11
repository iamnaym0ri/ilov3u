// An invite link (ACCOUNTS.md section 3): `https://ilov3u.love/pair#<secret>`, or the app's own
// `ilov3u://pair#<secret>` (the simulator, and anywhere universal links aren't set up yet).
//
// The secret is everything after `#`. A browser never sends a fragment, and the app keeps it in
// memory only: it's taken off the address as soon as the /pair page reads it, never persisted, and
// only the invite id derived from it (by the core) is sent to the server.
import { BRAND } from "../../shared/brand.js";

const SECRET = /^[A-Za-z0-9_-]{16,64}$/;

/** The canonical link for a pasted or opened one, or null if it isn't an invite link. */
export function inviteLinkOf(text) {
  const value = String(text ?? "").trim();
  if (!value) return null;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const secret = url.hash.replace(/^#/, "");
  if (!SECRET.test(secret)) return null;
  const web = url.protocol === "https:" && url.host === BRAND.domain && url.pathname === "/pair";
  const app = url.protocol === `${BRAND.urlScheme}:` && url.host === "pair" && (url.pathname === "" || url.pathname === "/");
  return web || app ? `https://${BRAND.domain}/pair#${secret}` : null;
}

let held = null;
const listeners = new Set();

/** Keeps an opened invite link until the person is signed in and ready to join. */
export function holdInviteLink(link) {
  const clean = inviteLinkOf(link);
  if (!clean) return false;
  held = clean;
  listeners.forEach((listener) => listener(held));
  return true;
}

/** The held link (still held). */
export const heldInviteLink = () => held;

/** Forgets the held link (joined, cancelled, or signed out). */
export function dropInviteLink() {
  held = null;
  listeners.forEach((listener) => listener(null));
}

export function onInviteLink(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * The /pair page's address (a universal link opened in the app's web view, or the website): the
 * fragment is held and taken off the address at once, so it isn't left in the history.
 */
export function takeLinkFromAddress(location = window.location) {
  if (!location.hash) return false;
  const kept = holdInviteLink(`https://${BRAND.domain}/pair${location.hash}`);
  try {
    window.history.replaceState(window.history.state, "", location.pathname + location.search);
  } catch {
    // An address that can't be rewritten (tests): nothing to clear.
  }
  return kept;
}

/** Time left on an invite, in words ("23 h 59 min", "4 min", "expired"). */
export function timeLeft(expiresAt, now = Date.now()) {
  const ms = new Date(expiresAt).getTime() - now;
  if (!Number.isFinite(ms) || ms <= 0) return "expired";
  const minutes = Math.ceil(ms / 60_000);
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}
