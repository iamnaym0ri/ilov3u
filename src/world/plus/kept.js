// What this phone remembers of plus, for the person signed in: the last thing the server said (so somebody who pays
// isn't treated as free on a plane), what the store confirmed that the server hasn't heard of yet, and a purchase that
// waits for a parent's yes. No price, no receipt. It's kept under their name (localStore), so another account on this phone
// never sees it and signing out wipes it. Only read and written behind PLUS_ON (usePlus.js).
import { localStore } from "../../lib/deviceUser.js";

const KEY = "plus";
const DAY = 86_400_000;
/** A renewal can't be heard of offline: plus that renews stays on this long past its day. */
const PATIENCE = 3 * DAY;

const read = () => {
  try {
    return JSON.parse(localStore.getItem(KEY) ?? "null") ?? {};
  } catch {
    return {};
  }
};
const write = (change) => {
  try {
    localStore.setItem(KEY, JSON.stringify({ ...read(), ...change }));
  } catch {
    // private mode: the server is asked every time
  }
};

const stillOn = (plus, now) => !plus.until || Date.parse(plus.until) + (plus.willRenew ? PATIENCE : 0) > now;

/** The last answer, as far as it still holds; null when there never was one. */
export function lastSaid(now = Date.now()) {
  const { said } = read();
  if (!said) return null;
  return said.on && !stillOn(said, now) ? { ...said, on: false, by: null } : said;
}

/** GET /plus's answer, with what the store confirmed on this phone put over it until the server knows. */
export function withGrant(said, now = Date.now()) {
  const { grant } = read();
  const holds = grant && !said.on && stillOn({ ...grant, willRenew: false }, now);
  const plus = holds ? { ...said, ...grant, on: true, by: "me", unheard: true } : said;
  write({ said: { ...plus, unheard: undefined }, ...(plus.on ? { had: { until: plus.until, by: plus.by } } : {}), ...(grant && !holds ? { grant: null } : {}) });
  return plus;
}
/** The store said yes (a purchase or a restore). */
export const keepGrant = (grant) => write({ grant: grant ? { ...grant, at: Date.now() } : null, waiting: null });
export const grantAge = (now = Date.now()) => now - (read().grant?.at ?? 0);

/** "ask to buy": sent to a parent, not answered yet. Thirty days, then it's forgotten. */
export const keepWaiting = (yes) => write({ waiting: yes ? Date.now() : null });
export const isWaiting = (now = Date.now()) => now - (read().waiting ?? 0) < 30 * DAY;

/** Things that are said once and stay until they're tapped away (PlusNote.jsx). */
export const wasSaid = (what) => Boolean(read().told?.[what]);
export const nowSaid = (what) => write({ told: { ...(read().told ?? {}), [what]: Date.now() } });

/** The day the last plus was for, as long as it's worth a word: to say once that it ended. */
export const lastHad = () => read().had ?? null;
