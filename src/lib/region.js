// Where distance is off (phase 6c): South Korea's App Store storefront. The app's RegionPlugin
// (ios/App/App/RegionPlugin.swift, Ilov3uKit's DistanceRegion) reads StoreKit's storefront when the
// app opens and whenever it changes. There:
// - distance has no switch and never asks for location (LocationPlugin refuses too);
// - this person's `distance` item says off, for their region (`unavailable: "region"`), so the
//   partner's phone shows "distance isn't available in your partner's region";
// - this person's location items are deleted, on every phone of theirs (the core's forgetLocations).
// Once the storefront is elsewhere again, the item goes back to a plain "off": turning it on is theirs.
// Off the app (the website) there's no storefront and no distance.
import { Capacitor, registerPlugin } from "@capacitor/core";
import { REGION_OFF, distanceBody, newestDistance } from "../../shared/distance.js";
import { setPhoneUnits } from "../../shared/phoneUnits.js";

let plugin = null;
const native = () => (Capacitor.isNativePlatform() ? (plugin ??= registerPlugin("AppRegion")) : null);

/** `{ storefront, distanceAllowed }`. */
export async function regionState() {
  const p = native();
  if (!p) return { storefront: null, distanceAllowed: true };
  try {
    const state = await p.state();
    return { storefront: state?.storefront ?? null, distanceAllowed: state?.distanceAllowed !== false };
  } catch {
    return { storefront: null, distanceAllowed: true };
  }
}

/**
 * The phone's own units and clock, `{ miles, hour24 }` (lists/125: Settings → General → Language &
 * Region), or null off the app and on an app build that can't say (then the browser's language).
 */
export async function nativePhoneUnits() {
  const p = native();
  if (!p) return null;
  try {
    const units = await p.units();
    return typeof units?.miles === "boolean" && typeof units?.hour24 === "boolean" ? { miles: units.miles, hour24: units.hour24 } : null;
  } catch {
    return null;
  }
}

/** Asks the phone again and keeps its answer (shared/phoneUnits.js). True when something changed. */
export async function refreshPhoneUnits() {
  const units = await nativePhoneUnits();
  return units ? setPhoneUnits(units) : false;
}

/** Calls `listener(state)` when the storefront changes; returns the way to stop. */
export function onRegionChange(listener) {
  const p = native();
  if (!p) return () => {};
  const handle = p.addListener("regionChange", (state) => listener({ storefront: state?.storefront ?? null, distanceAllowed: state?.distanceAllowed !== false }));
  return () => Promise.resolve(handle).then((h) => h?.remove?.()).catch(() => {});
}

/**
 * Makes this person's distance match their region: `items` are the core's `distance` items. Off in
 * the region: the item says so (sent once) and the locations go. Allowed again: a region-off item
 * becomes a plain "off". Returns what it did: "off", "cleared" or "nothing".
 */
export async function applyDistanceRegion(allowed, { core, items, now = Date.now() }) {
  const mine = newestDistance(items, "mine");
  const flagged = mine?.body?.unavailable === REGION_OFF;
  if (!allowed) {
    if (!flagged) {
      const body = distanceBody(false, { now, unavailable: REGION_OFF });
      if (mine) await core.edit(mine.id, body);
      else await core.send("distance", body);
    }
    await core.forgetLocations();
    return "off";
  }
  if (flagged) {
    await core.edit(mine.id, distanceBody(false, { now }));
    return "cleared";
  }
  return "nothing";
}
