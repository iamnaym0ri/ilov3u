// Which drawing comes onto this person's screen by itself (request 503). Pure, for the tests; the hook
// is in ScreenArrivals.jsx.
import { readDrawing } from "./ink.js";

/** One this old isn't a surprise any more: it waits in the chat. */
export const FRESH_SECONDS = 3 * 24 * 3600;
const SEEN_MAX = 40;

/** The newest drawing the partner made on this person's screen, not shown here yet, or null. */
export function nextArrival(items, seen = [], now = Date.now()) {
  const drawn = items.filter((x) => x.kind === "chat" && !x.mine && x.state === "open" && !x.viewOnce && x.body?.drawing?.on);
  const [newest] = drawn.sort((a, b) => (b.place ?? 0) - (a.place ?? 0));
  if (!newest || seen.includes(newest.id) || now / 1000 - newest.createdAt > FRESH_SECONDS) return null;
  const drawing = readDrawing(newest.body.drawing);
  return drawing ? { id: newest.id, at: newest.createdAt, drawing } : null;
}

export const withSeen = (seen, id) => [...seen.filter((x) => x !== id), id].slice(-SEEN_MAX);

/**
 * What happens now: "show" it, "ask" first (once: the switch was never touched), or nothing. Never over
 * the canvas, the app's lock, a locked chat, in quiet hours, or with the app in the background.
 */
export function arrivalStep({ arrival, on, askedBefore = false, path = "/", locked = false, chatLocked = false, quiet = false, visible = true }) {
  if (locked || chatLocked || quiet || !visible || /^\/world\/draw(\/|$)/.test(path) || /^\/(?!world)/.test(path)) return null;
  if (on === null) return arrival || askedBefore ? "ask" : null;
  return on && arrival ? "show" : null;
}
