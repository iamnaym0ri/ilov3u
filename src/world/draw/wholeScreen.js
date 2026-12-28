// Drawings on the whole lock screen (requests 579, 590): the short setup, four calm steps (WholeScreen.jsx). Apple's Shortcuts
// app sets the wallpaper, with a shortcut that's ready-made (ios/shortcut). Pure, for the tests: which step comes next, where
// it's offered.
//
//   helper  the shortcut is added
//   yes     it runs once: it shows us their lock screen, and sets nothing
//   photo   the app has found the photo on it: "is that it?". Yes runs it again: the photo is set, exactly as it was
//   switch  Apple's own switch, for when the phone sleeps
//   colour  (only for a lock screen with a filter, after the end) the filter is off, and goes into the photo

/** The ready-made shortcut's iCloud link. While it's empty, nothing about the whole screen is shown anywhere. */
export const WALL_LINK = "";
/** What that shortcut is called: it's run and opened by its name. */
export const SHORTCUT = "ilov3u on my wallpaper";

export const STEPS = ["helper", "yes", "photo", "switch"];
/** `went`: they left the app by this step's button. `said`: yes to the photo. `at`: when the shortcut last asked and set, before they went. */
export const START = { step: "helper", went: false, said: false, at: null };

const back = (what) => encodeURIComponent(`ilov3u://open/world/me/drawings?whole=${what}`);
export const runLink = () => `shortcuts://x-callback-url/run-shortcut?name=${encodeURIComponent(SHORTCUT)}&x-success=${back("ran")}&x-cancel=${back("cancel")}&x-error=${back("error")}`;
export const openLink = () => `shortcuts://open-shortcut?name=${encodeURIComponent(SHORTCUT)}`;

/** Is it offered on this phone? An iPhone with iOS 27 and build 27 (`short`), notifications on, and a shortcut to give. */
export function wholeOffered(doors, { link = WALL_LINK, locked = false } = {}) {
  if (!doors?.available || !doors.hello || !doors.short || doors.on === false || locked) return false;
  return doors.debug === true || (link !== "" && doors.ios >= 27 && doors.push === "on");
}
/** It's on: the shortcut runs when a drawing comes, and there's a photo for it. */
export const wholeOn = (doors) => doors?.shortcut === "on" && Boolean(doors.wallpaper);

/** Where it was left. */
export function keptStep(text) {
  try {
    const { step, went, said, at } = JSON.parse(text);
    if (![...STEPS, "colour"].includes(step)) return START;
    return { step, went: went === true, said: said === true, at: at && Number.isFinite(at.seen) && Number.isFinite(at.ran) ? { seen: at.seen, ran: at.ran } : null };
  } catch {
    return START;
  }
}

/** When it last asked us, and when it last got a picture: noted as they leave. */
export const runsOf = (doors) => ({ seen: Math.max(doors.seenAt ?? 0, doors.ranAt ?? 0), ran: doors.ranAt ?? 0 });

/**
 * Somebody is back, or opens it again. `came`: what Shortcuts says ("ran", "cancel", "error"), or null when they came by
 * themselves. Answers the next state, with `say` (a word about it) and `test` ("quiet": see for itself whether it's on
 * already; "loud": they were at the switch).
 */
export function goesOn(state, { came = null, doors }) {
  const at = (step, more) => ({ ...state, step, went: false, ...more });
  const { step, went } = state;
  const before = state.at ?? { seen: 0, ran: 0 };
  const now = runsOf(doors);
  if (step === "helper") return went ? at("yes") : state;
  // (Shortcuts' word may come a moment after they're back: then the step is the next one already.)
  if (came === "error" && step !== "colour") {
    // It never got to us: the shortcut isn't there.
    if (now.seen <= before.seen) return at("helper", { say: "missing", said: false });
    // It had our picture and couldn't set it: Apple's own wallpapers don't take a photo.
    if (state.said || step === "switch") return at("yes", { say: "own", said: false });
  }
  if (step === "yes") {
    if (!went) return state;
    if (came === "cancel") return at("yes", { say: "later" });
    if (now.seen > before.seen) return at("photo", { said: false });
    return came === "ran" ? at("yes", { say: "again" }) : state;
  }
  if (step === "photo") {
    if (!went) return came === "cancel" && !state.said ? at("yes", { say: "later" }) : state;
    if (came === "cancel") return at("photo", { say: "later" });
    if (doors.ready && now.ran > before.ran) return at("switch", { test: "quiet" });
    return came === "ran" ? at("photo", { say: "again" }) : state;
  }
  if (step === "colour") {
    if (!went) return state;
    if (doors.style === "ours") return at("coloured");
    return came || now.ran > before.ran ? at("colour", { say: came === "cancel" ? "later" : "still" }) : state;
  }
  if (!doors.ready) return at("photo", { said: false });
  if (came === "cancel" && !went) return at("photo", { say: "later" });
  return went ? at("switch", { test: "loud" }) : came ? state : at("switch", { test: "quiet" });
}
