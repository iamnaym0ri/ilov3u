// The third mend is bought (round 7), once each, in the App Store: a consumable (shared/plus.js MEND) through
// src/lib/purchases.js. Loaded only behind MENDS_FOR_SALE (shared/limits.js). The mend is written only after the store
// said yes. What was asked for is kept on this phone until then, so an app that closes in between, or a parent who says
// yes tomorrow, finishes at the next start: the store's own list then has a mend that wasn't there before.
import { localStore } from "../../lib/deviceUser.js";
import { BUY } from "../../lib/purchases.js";

const KEY = "streak-mend";
const WAIT_MS = 7 * 86_400_000;

const asked = () => {
  try {
    return JSON.parse(localStore.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
};
const keep = (ask) => localStore.setItem(KEY, JSON.stringify(ask)); // (it throws where nothing can be kept: then nothing is bought)
const forget = () => localStore.removeItem(KEY);
export const mendAsked = () => Boolean(asked());

/** Finishes a mend that was paid for: `write(days)` saves it. True when it did. */
export async function finishMend({ store, write, now = Date.now() }) {
  const ask = asked();
  if (!ask) return false;
  const bought = ask.bought || (await store.mendsBought()).some((id) => !ask.had.includes(id));
  if (!bought) {
    if (now - ask.at > WAIT_MS) forget();
    return false;
  }
  if (!ask.bought) keep({ ...ask, bought: true });
  await write(ask.days);
  forget();
  return true;
}

/** Buys one mend for `days` → one of BUY. Never twice: a purchase that went through unheard is finished instead. */
export async function buyMend({ store, product, days, write, now = Date.now() }) {
  let had;
  try {
    if (await finishMend({ store, write, now })) return BUY.done;
    had = await store.mendsBought();
    keep({ days, had, at: now });
  } catch {
    return BUY.offline; // (nothing was asked of the store yet)
  }
  const outcome = await store.buyMend(product);
  if (outcome === BUY.cancelled || outcome === BUY.blocked) forget();
  if (outcome !== BUY.done) return outcome;
  try {
    keep({ days, had, at: now, bought: true });
    await finishMend({ store, write, now });
    return BUY.done;
  } catch {
    return BUY.late;
  }
}
