// The three doors onto a real phone (round 4), worked out: which pictures they gave each other to draw on, which doors are
// really open, and the honest words for where a drawing lands. Pure, for the tests; lib/drawnScreens.js asks the phone.
import { SCREENS } from "./ink.js";

const SCREEN = "screen";

/** { mine: { lock, home }, theirs: { lock, home } }: the newest of each, { id, url, tall, wall, tone } or null. */
export function screensOf(items, fileUrl) {
  const pick = (mine, which) => {
    const [newest] = items
      .filter((x) => x.kind === SCREEN && x.state === "open" && Boolean(x.mine) === mine && x.body?.which === which)
      .sort((a, b) => b.createdAt - a.createdAt || (b.place ?? 0) - (a.place ?? 0));
    if (!newest) return null;
    const { width, height, wall, tone } = newest.body;
    return { id: newest.id, url: fileUrl(newest.id, "full"), tall: width > 0 && height > 0 ? Math.min(3000, Math.max(1000, Math.round((height / width) * 1000))) : null, wall: wall === true, tone: tone === "light" ? "light" : "dark" };
  };
  const both = (mine) => {
    const found = Object.fromEntries(SCREENS.map((which) => [which, pick(mine, which)]));
    // One wallpaper for both, unless they chose a second.
    if (!found.home && found.lock?.wall) found.home = found.lock;
    return found;
  };
  return { mine: both(true), theirs: both(false) };
}

/** Which piece of a photo a screen shows: iOS fills the screen and cuts what's over; `at` (0 to 1) is how far along that way. */
export function cutOf(photo, screen, at = 0.5) {
  const k = Math.max(screen.width / photo.width, screen.height / photo.height);
  const [w, h] = [screen.width / k, screen.height / k];
  const sideways = photo.width - w > 0.5;
  return { x: (photo.width - w) * (sideways ? at : 0.5), y: (photo.height - h) * (sideways ? 0.5 : at), w, h };
}

/**
 * Where the partner's drawings really land on this phone, for their card: { lock, wall, widget }, only what's true. With iOS 26
 * the wallpaper changes no sooner than somebody opens the app, so there it isn't promised.
 */
export function openDoors(doors, { locked = false } = {}) {
  if (!doors?.available || doors.on !== true || locked) return {};
  return { ...(doors.card === "on" ? { lock: true } : {}), ...(doors.shortcut === "on" && doors.wallpaper && doors.ios >= 27 ? { wall: true } : {}), ...(doors.widget ? { widget: true } : {}) };
}

/**
 * Where a drawing for the partner's `on` screen lands: { door: "wall" | "lock" | "widget" | null, words }. Only what's really
 * open on their phone; in their quiet hours nothing lights up, so then it's a message.
 */
export function landing({ on = "lock", doors = null, name, quiet = false }) {
  const home = on === "home";
  if (quiet && (doors?.lock || doors?.wall || doors?.widget)) return { door: null, words: `quiet hours for ${name}: it comes as a message, without a sound` };
  if (doors?.wall) return { door: "wall", words: home ? `lands on ${name}’s home screen wallpaper` : `lands on ${name}’s lock screen wallpaper` };
  if (home && doors?.widget) return { door: "widget", words: `lands in the widget on ${name}’s home screen` };
  if (doors?.lock) return { door: "lock", words: `lands on ${name}’s lock screen` };
  return { door: null, words: `${name} hasn’t set this up yet: it comes as a message` };
}

/**
 * The film that opens the doors (setup/Setup.jsx): its steps, in order, for what this phone says. "let" (may their
 * drawings land here: notifications), "allow" (iOS's question on the lock screen), "wallpaper", "add", "start", "try", "done".
 */
export function stepsOf(doors) {
  if (!doors?.available) return [];
  const card = doors.card !== "none";
  return ["let", ...(card ? ["allow"] : []), "wallpaper", ...(doors.shortcut !== "none" ? ["add", "start", "try"] : []), "done"];
}
/** Is there nothing left to do at `step`? */
export function stepDone(step, doors, { wallpaper = false } = {}) {
  if (step === "let") return doors.on === true && doors.push === "on";
  if (step === "allow") return doors.card === "on";
  if (step === "wallpaper") return wallpaper;
  if (["add", "start", "try"].includes(step)) return doors.shortcut === "on";
  return false;
}
/** The next step that isn't done and wasn't put off (`later`), after `after` or from the start. Without a wallpaper there's nothing Apple's shortcut could change. */
export function nextStep(doors, { after = null, wallpaper = false, later = [] } = {}) {
  const steps = stepsOf(doors);
  return steps.slice(steps.indexOf(after) + 1).find((step) => step === "done" || (!later.includes(step) && !stepDone(step, doors, { wallpaper }) && (wallpaper || !["add", "start", "try"].includes(step)))) ?? "done";
}
