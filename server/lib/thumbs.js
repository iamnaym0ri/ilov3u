// The thumb kiss: who of a couple has a thumb down right now. Kept in this process's memory and nowhere else: no table,
// no log, no list of earlier ones, no count. It's forgotten a few seconds after the last word of it. The server runs
// as one process (docs/deploy.md), so both thumbs always meet in the same memory. The rules are shared/thumbs.js.
import { later } from "../push/content.js";
import { ablyConfigured, publish } from "./realtime.js";
import { HEARD_MS, isOver, noThumbs, said } from "../../shared/thumbs.js";

const spaces = new Map(); // space id -> { state, timer }

/** Keeps the word for a moment and answers what it means: { met, at, theirs }. */
export function sayThumb({ spaceId, userId, partnerId, down }, now = Date.now()) {
  const kept = spaces.get(spaceId);
  const { state, ...answer } = said(kept?.state ?? noThumbs(), { who: userId, other: partnerId, down }, now);
  clearTimeout(kept?.timer);
  if (isOver(state, now)) spaces.delete(spaceId);
  else {
    const timer = setTimeout(() => spaces.delete(spaceId), HEARD_MS + 1000);
    timer.unref?.();
    spaces.set(spaceId, { state, timer });
  }
  return answer;
}

/**
 * A signed-in phone's word, and the space hears it: `thumb { from, down, now }`, and when the two are together
 * `thumbs { at, now }`, the moment to buzz by the server's clock. Without Ably only the answer carries it.
 */
export function thumbSaid(me, down, now = Date.now()) {
  const { met, at, theirs } = sayThumb({ spaceId: me.spaceId, userId: me.userId, partnerId: me.partnerId, down }, now);
  const sent = ablyConfigured();
  if (sent) {
    later(publish(me.spaceId, "thumb", { from: me.userId, down, now }));
    if (met) later(publish(me.spaceId, "thumbs", { at, now }));
  }
  return { sent, now, at, theirs };
}

/** How many couples are kept at this moment (tests: it goes back to none by itself). */
export const thumbsKept = () => spaces.size;
/** A test starts afresh. */
export function forgetThumbs() {
  for (const { timer } of spaces.values()) clearTimeout(timer);
  spaces.clear();
}
