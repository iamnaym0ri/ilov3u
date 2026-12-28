// Drawings on the whole lock screen (request 579): four calm steps, one button each (WholeScreen.jsx). Apple's Shortcuts app
// sets the wallpaper, with a shortcut that's ready-made. Pure, for the tests: which step comes next, where it's offered.

/** The ready-made shortcut's iCloud link. While it's empty, nothing about the whole screen is shown anywhere. */
export const WALL_LINK = "";
/** What that shortcut is called: it's run and opened by its name. */
export const SHORTCUT = "ilov3u on my wallpaper";

export const STEPS = ["photo", "helper", "yes", "switch"];
export const START = { step: "photo", went: false, ranAt: null };

const back = (what) => encodeURIComponent(`ilov3u://open/world/me/drawings?whole=${what}`);
export const runLink = () => `shortcuts://x-callback-url/run-shortcut?name=${encodeURIComponent(SHORTCUT)}&x-success=${back("ran")}&x-cancel=${back("cancel")}&x-error=${back("error")}`;
export const openLink = () => `shortcuts://open-shortcut?name=${encodeURIComponent(SHORTCUT)}`;

/** Is it offered on this phone? An iPhone with iOS 27 and build 26 (`hello`), notifications on, and a shortcut to give. */
export function wholeOffered(doors, { link = WALL_LINK, locked = false } = {}) {
  if (!doors?.available || !doors.hello || doors.on === false || locked) return false;
  return doors.debug === true || (link !== "" && doors.ios >= 27 && doors.push === "on");
}
/** It's on: the shortcut runs when a drawing comes, and there's a photo for it. */
export const wholeOn = (doors) => doors?.shortcut === "on" && Boolean(doors.wallpaper);

/** Where it was left. */
export function keptStep(text) {
  try {
    const { step, went, ranAt } = JSON.parse(text);
    return STEPS.includes(step) ? { step, went: went === true, ranAt: Number.isFinite(ranAt) ? ranAt : null } : START;
  } catch {
    return START;
  }
}

/**
 * Somebody is back, or opens it again. `came`: what Shortcuts says ("ran", "cancel", "error"), or null when they came by
 * themselves. `went`: they left by this step's button. Answers the next { step, went, ranAt }, with `say` (a word about it)
 * and `test` ("quiet": see for itself whether it's on already; "loud": they were at the switch).
 */
export function goesOn(state, { came = null, doors }) {
  const at = (step, more) => ({ step, went: false, ranAt: state.ranAt, ...more });
  if (!doors.wallpaper) return at("photo");
  if (state.step === "photo") return state;
  if (state.step === "helper") return state.went ? at("yes") : state;
  // Our part may have run although the rest didn't: what Shortcuts says counts more.
  const justNow = state.step === "yes" ? state.went : !state.went;
  if (came === "error" && justNow) return at("helper", { say: "missing" });
  if (came === "cancel" && justNow) return at("yes", { say: "later" });
  if (state.step === "switch") return state.went ? at("switch", { test: "loud" }) : came ? state : at("switch", { test: "quiet" });
  if (state.went && (doors.ranAt ?? 0) > (state.ranAt ?? 0)) return at("switch", { test: "quiet" });
  return came === "ran" ? at("yes", { say: "again" }) : state;
}
