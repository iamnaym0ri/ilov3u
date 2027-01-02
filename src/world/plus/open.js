// Asking for the plus paywall from anywhere (lists/83): somebody wants to keep a plus thing, or settings. The paywall
// itself lives in PlusHost (one, in the app's shell). Behind PLUS_ON: off, nothing opens and the caller carries on as
// if plus didn't exist. A chooser doesn't call this itself: it asks its gate (gate.jsx).
import { PLUS_ON } from "../../../shared/limits.js";

export const PAYWALL_EVENT = "ilov3u:paywall";
/** Apple's own page of this Apple ID's subscriptions: the only place one can be changed or cancelled. */
export const MANAGE = "https://apps.apple.com/account/subscriptions";

/**
 * Opens the paywall. `reason`: what was tapped ("candle", "look", "signal:love", "settings"…). `about`, all optional:
 *   name   it, in words: "this little otter", "the frog note" (the page says "… is part of plus")
 *   head, line   the page's own words where nothing was tapped on ("your 1 GB is full", plus/room.jsx)
 *   art    it, drawn: stands between their two little ones
 *   free   { words, act }: the free way on from here ("send it on the butter note"), one tap
 *   kept   what happens once plus is on: the thing is put on by itself
 *   shut   it was closed: nothing changes, they're still trying it on
 */
export function openPaywall(reason = "settings", about = {}) {
  if (!PLUS_ON || typeof window === "undefined") return false;
  window.dispatchEvent(new CustomEvent(PAYWALL_EVENT, { detail: { ...about, reason } }));
  return true;
}

/** By itself, the one time after the intro (firstOffer.js): may it open now? `plans`: the store's cards, as far as they've come. */
export const mayOffer = ({ on = PLUS_ON, joining = false, space = false, said = false, plus = null, plans = null }) =>
  Boolean(on && !joining && !space && !said && plus && !plus.on && plans?.length);

export const WELCOME_EVENT = "ilov3u:plus-welcome";

/** "welcome back" after a restore from settings. */
export function openWelcome({ restore = true } = {}) {
  if (!PLUS_ON || typeof window === "undefined") return false;
  window.dispatchEvent(new CustomEvent(WELCOME_EVENT, { detail: { restore } }));
  return true;
}
