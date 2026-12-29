// The doors onto a real phone (round 4; the card and the widget since round 5), worked out: which pictures they gave each
// other to draw on, which doors are really open, and the honest words for where a drawing lands. Pure, for the tests; lib/drawnScreens.js asks the phone.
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
    return { id: newest.id, url: fileUrl(newest.id, "full"), tall: width > 0 && height > 0 ? Math.min(3000, Math.max(1000, Math.round((height / width) * 1000))) : null, wall: wall === true, at: newest.createdAt, tone: tone === "light" ? "light" : "dark" };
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

/** Where the partner's drawings really land on this phone, for their card: { lock, widget }, only what's true. */
export function openDoors(doors, { locked = false } = {}) {
  // Nobody is asked (request 568): only an explicit no shuts it. Without notifications nothing arrives by itself.
  if (!doors?.available || doors.on === false || locked) return {};
  return { ...(doors.card === "on" && !["off", "ask"].includes(doors.push) ? { lock: true } : {}), ...(doors.widget ? { widget: true } : {}) };
}

/**
 * This person's own phone, in the row under the sketchbook: { open, title, words }. When a door is shut it says which one,
 * because that's what a tap leads to; "wait" is Apple still getting the phone ready, which takes care of itself.
 */
export function mineSays(doors, name) {
  if (doors?.on === false) return { open: false, title: `${name}’s cards stay off your lock screen`, words: "you switched it off. tap to change it" };
  const open = openDoors(doors);
  const title = `${name} can draw on yours`;
  if (open.lock) return { open: true, title, words: "right on your lock screen" };
  if (doors?.push === "off" || doors?.push === "ask") return { open: false, title: `${name}’s cards can’t reach you yet`, words: "notifications are off. tap to turn on" };
  if (doors?.card === "off") return { open: false, title: `${name}’s cards come as a notification`, words: "live activities are off. tap to turn on" };
  if (open.widget) return { open: true, title, words: "in your widget" };
  if (doors?.card === "wait") return { open: true, title, words: "getting your lock screen ready…" };
  return { open: true, title, words: "it comes as a notification" };
}

/**
 * Where a card lands: { door: "lock" | null, words }: on their lock screen, or why not. In their quiet hours it lights up only if
 * they used ilov3u just now, which this phone can't know; without the door their phone shows it on an ordinary notification.
 */
export function landing({ doors = null, name, quiet = false }) {
  if (quiet && (doors?.lock || doors?.widget)) return { door: null, words: "quiet hours: they see it now if they’re up, or when they wake ♡" };
  if (doors?.lock) return { door: "lock", words: `on ${name}’s lock screen ♡` };
  if (doors) return { door: null, words: `${name}’s lock screen is closed for drawings: it comes as a notification` };
  return { door: null, words: `it comes to ${name} as a notification` };
}

/** The one line in the empty card on the canvas: as true as `landing`. */
export function drawHere({ doors = null, name, quiet = false }) {
  if (landing({ doors, name, quiet }).door) return `draw here, it lands on ${name}’s lock screen ♡`;
  if (quiet && (doors?.lock || doors?.widget)) return `draw here, ${name} sees it when they’re up ♡`;
  return `draw here, it comes to ${name} as a notification`;
}
