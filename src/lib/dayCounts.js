// What this person did today on this phone, for the free plan's daily limits (lists/83): "i love you"
// signals and candles. Counted only while limits are on (shared/limits.js LIMITS_ON); the lock screen's
// candle keeps its own day too (ios/App/Shared/Core.swift CandleLimit), told from here.
import { tellNativeLimits } from "./core.js";

export const LOVES = "ilov3u.loves-today";
export const CANDLES = "ilov3u.candles-today";

/** This person's day, YYYY-MM-DD, on the phone's own calendar. */
export const dayOf = (now = new Date()) => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

const read = (key) => {
  try {
    return JSON.parse(globalThis.localStorage?.getItem(key) ?? "null");
  } catch {
    return null;
  }
};

/** How many today. */
export function countToday(key, now = new Date()) {
  const kept = read(key);
  return kept?.day === dayOf(now) ? Number(kept.n) || 0 : 0;
}

/** One more today; a candle tells the lock screen too. */
export function addToday(key, now = new Date()) {
  const day = dayOf(now);
  const n = countToday(key, now) + 1;
  try {
    globalThis.localStorage?.setItem(key, JSON.stringify({ day, n }));
  } catch {
    // private mode: today's count is this screen's only
  }
  if (key === CANDLES) tellNativeLimits({ on: true, plus: false, candleDay: day });
  return n;
}
