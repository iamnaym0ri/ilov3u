// Whether this phone answers a touch with a small tap one can feel ("how it looks" → little taps). Kept on this phone only.
import { localStore } from "./deviceUser.js";

const KEY = "ilov3u:taps";
/** On, unless somebody turned them off. */
export function touchesOn() {
  try {
    return localStore.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}
export function setTouches(on) {
  try {
    if (on) localStore.removeItem(KEY);
    else localStore.setItem(KEY, "off");
  } catch {
    // Storage refused: for this visit it stays as it was.
  }
  return touchesOn();
}
