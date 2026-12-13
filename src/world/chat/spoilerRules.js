// What a spoiler hides and for how long (the source app's rules, ported as they are): plain data and functions,
// so tests can read them (scripts/test-chat-port.mjs); spoiler.jsx draws the dust and re-exports these.
export const COVER_AFTER_MS = 60_000;

/** Spoilers shown on this phone: clientId → when it was last touched. */
export const revealedSpoilers = new Map();

/** A spoiler's photos (`spoiler` on a photo message), its words (`spoiler` on words) or its caption (`spoilerCaption`). */
export function spoilerParts(message) {
  if (!message || message.kind === "deleted" || message.locked) return { media: false, words: false };
  if (message.kind === "image") return { media: Boolean(message.spoiler) && !message.once, words: Boolean(message.spoilerCaption) && Boolean(message.body) };
  return { media: false, words: message.kind === "text" && Boolean(message.spoiler) };
}

/** Whether a spoiler shown at `touchedAt` is still uncovered at `now` (a minute without a touch covers it again). */
export const stillShown = (touchedAt, now = Date.now()) => Number.isFinite(touchedAt) && now - touchedAt < COVER_AFTER_MS;
