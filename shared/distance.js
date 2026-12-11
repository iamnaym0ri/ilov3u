// Distance (phase 5c; MIGRATION-MAP section 7, decision M6): how far apart the two of them are, shown
// only once both have turned it on, never as a map. The phones work it out (ilov3u-core location.rs)
// from each one's newest reduced-accuracy location; this file only words it, the same way the Swift
// side does (ios/Core/Sources/Ilov3uKit/DistanceText.swift), against one table of cases
// (shared/fixtures/distance-rounding.json).
//
//   under 5 km                       "close by"
//   under 100 (in the shown unit)    "about N km", N rounded to 10
//   100 and over                     "about N km", N rounded to 50
//   miles where the phone's region uses them for distances (the US, the UK, Liberia, Myanmar)

export const DISTANCE = "distance";
export const KM_PER_MILE = 1.609344;
export const CLOSE_KM = 5;
export const MILE_REGIONS = Object.freeze(["US", "GB", "LR", "MM", "PR", "VI", "GU", "AS", "MP", "UM"]);

/** Whether a locale (BCP 47, e.g. "en-GB") reads distances in miles. */
export function usesMiles(locale = typeof navigator === "undefined" ? "en" : navigator.language) {
  let region = null;
  try {
    region = new Intl.Locale(locale).maximize().region ?? null;
  } catch {
    region = null;
  }
  return MILE_REGIONS.includes(region);
}

const roundTo = (value, step) => Math.floor(value / step + 0.5) * step;

/** `{ close, value, unit, text }` for `km`, or null for no distance. */
export function roundDistance(km, { miles = false } = {}) {
  if (typeof km !== "number" || !Number.isFinite(km) || km < 0) return null;
  if (km < CLOSE_KM) return { close: true, value: null, unit: null, text: "close by" };
  const unit = miles ? "mi" : "km";
  const amount = miles ? km / KM_PER_MILE : km;
  const value = Math.max(10, roundTo(amount, amount < 100 ? 10 : 50));
  return { close: false, value, unit, text: `about ${value.toLocaleString("en-GB")} ${unit}` };
}

/**
 * The `distance` item's body: on or off. `unavailable: "region"` (phase 6c) says it's off because
 * distance isn't available where this person's App Store is (South Korea): always off, and the
 * partner's phone says so.
 */
export const distanceBody = (on, { now = Date.now(), unavailable = null } = {}) =>
  unavailable === REGION_OFF ? { on: false, setAt: Math.floor(now / 1000), unavailable: REGION_OFF } : { on: Boolean(on), setAt: Math.floor(now / 1000) };

/** Why distance is off for someone when it isn't their choice (phase 6c). */
export const REGION_OFF = "region";

/** What the partner sees when it's off in this person's region, word for word. */
export const PARTNER_REGION_TEXT = "distance isn’t available in your partner’s region";
/** And what this person sees. */
export const OWN_REGION_TEXT = "distance isn’t available in your region";

/** The newest open `distance` item of one side ("mine" or "theirs"), by when it was set. */
export function newestDistance(items = [], whose = "theirs") {
  let best = null;
  for (const item of items) {
    if (item?.kind !== DISTANCE || item.state !== "open" || Boolean(item.mine) !== (whose === "mine")) continue;
    const at = Number(item.body?.setAt) || 0;
    if (!best || at > (Number(best.body?.setAt) || 0)) best = item;
  }
  return best;
}

/** Whether one side's distance is off for their region (their newest item says so). */
export const offForRegion = (items, whose = "theirs") => newestDistance(items, whose)?.body?.unavailable === REGION_OFF;
