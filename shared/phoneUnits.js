// Units and times follow the phone (lists/125, build 10). The app is localised in English only, so
// inside it the web view's own language says "en-US" on every iPhone: that alone gave everyone miles
// and a 12-hour clock. What the phone itself uses (Settings → General → Language & Region: its
// measurement system and 24-hour time) comes from the native side (Ilov3uKit's PhoneUnits): put on
// the page before it starts (MainViewController, `window.__ILOV3U_PHONE_UNITS__`), so the first screen
// has it, and asked again whenever the app comes back (RegionPlugin `units`, src/lib/region.js).
// Nothing of it leaves the phone. On the website, and on an app build that can't say: the browser's
// language.
//
// The words stay ilov3u's ("sat 9:41 pm", "12 dec"): only the clock (12 or 24 hours) and the
// distance's unit follow the phone. Times used for sums (an hour of the day, quiet hours, countdowns)
// keep their own fixed 24-hour formats.
import { usesMiles } from "./distance.js";

const valid = (units) => Boolean(units) && typeof units.miles === "boolean" && typeof units.hour24 === "boolean";
const given = () => {
  const units = globalThis.__ILOV3U_PHONE_UNITS__;
  return valid(units) ? { miles: units.miles, hour24: units.hour24 } : null;
};

let phone = given();

/** The phone's answer, `{ miles, hour24 }`. True when it changed anything. */
export function setPhoneUnits(units) {
  if (!valid(units)) return false;
  const changed = !phone || phone.miles !== units.miles || phone.hour24 !== units.hour24;
  phone = { miles: units.miles, hour24: units.hour24 };
  return changed;
}

/** For tests: back to what the page was given at the start (nothing, in Node). */
export function resetPhoneUnits() {
  phone = given();
}

const browserLanguage = () => (typeof navigator !== "undefined" && navigator.language) || "en-GB";

/** Whether distances read in miles here. */
export const milesHere = () => phone?.miles ?? usesMiles(browserLanguage());

/** Whether the clock reads 24 hours here. */
export function hour24() {
  if (phone) return phone.hour24;
  try {
    return /^h2[34]$/.test(new Intl.DateTimeFormat(browserLanguage(), { hour: "numeric" }).resolvedOptions().hourCycle ?? "");
  } catch {
    return false;
  }
}

/** The clock's own Intl options: "9:41 pm" (12 hours) or "21:41" / "09:05" (24). */
export const clockOptions = () => (hour24() ? { hour: "2-digit", minute: "2-digit", hour12: false } : { hour: "numeric", minute: "2-digit", hour12: true });

const made = new Map();
/**
 * An en-GB Intl.DateTimeFormat for `options` (the day, month, weekday, time zone…) with the clock as
 * the phone has it. Made once per set of options and clock.
 */
export function clockFormat(options = {}) {
  const key = JSON.stringify([options, hour24()]);
  let format = made.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat("en-GB", { ...options, ...clockOptions() });
    if (made.size > 64) made.clear();
    made.set(key, format);
  }
  return format;
}

/** A time of day ("9:41 pm" or "21:41") for a Date, in `timeZone` when given. Lowercase, as the app writes it. */
export const clockText = (date, { timeZone } = {}) => clockFormat(timeZone ? { timeZone } : {}).format(date).toLowerCase();

/** An hour on the clock, for a picker (1-23): "9 pm" / "12 noon", or "21:00". */
export function hourText(h) {
  if (hour24()) return `${String(h).padStart(2, "0")}:00`;
  if (h === 12) return "12 noon";
  return h > 12 ? `${h - 12} pm` : `${h} am`;
}
