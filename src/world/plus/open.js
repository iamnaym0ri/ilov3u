// Asking for the plus paywall from anywhere (lists/83): a plus thing someone taps, or settings. The
// paywall itself lives in PlusHost (one, in the app's shell). Behind PLUS_ON: off, nothing opens and
// the caller carries on as if plus didn't exist.
import { PLUS_ON } from "../../../shared/limits.js";

export const PAYWALL_EVENT = "ilov3u:paywall";

/** Opens the paywall; `reason` is what was tapped ("candle", "look", "signal:love", "settings"…). */
export function openPaywall(reason = "settings") {
  if (!PLUS_ON || typeof window === "undefined") return false;
  window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, { detail: { reason } }));
  return true;
}

export const WELCOME_EVENT = "ilov3u:plus-welcome";

/** "welcome back" after a restore from settings. */
export function openWelcome({ restore = true } = {}) {
  if (!PLUS_ON || typeof window === "undefined") return false;
  window.dispatchEvent(new CustomEvent(WELCOME_EVENT, { detail: { restore } }));
  return true;
}
