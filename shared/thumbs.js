// The thumb kiss: when two thumbs count as together, and at which moment both phones buzz. Plain functions and nothing
// else, for the server (server/lib/thumbs.js) and the phones (src/lib/thumb.js); every time is given in, in ms.
//
// Made to be forgiving. The server's clock alone decides, so a slow line or a phone whose own clock is wrong doesn't
// matter: a thumb counts from when it was heard until LINGER_MS after it was lifted. When both count, the server names
// one moment a little ahead (`at`), and each phone works out when that is on its own clock (heard, atHere below). A phone
// that hears of it too late falls in with the next beat.

/** A thumb still counts this long after it was lifted. */
export const LINGER_MS = 1500;
/** While it's held, the phone says so again this often... */
export const SAY_AGAIN_MS = 2500;
/** ...and one not heard of for this long is gone (its phone lost its connection, or closed). */
export const HEARD_MS = 6000;
/** From both being there to the moment they touch: long enough for the word to reach both phones. */
export const AHEAD_MS = 1100;
/** The heartbeat while both hold: a beat, and its softer second half. */
export const BEAT_MS = 1000;
export const DUB_MS = 170;
/** Even two quick taps get this much of it. */
export const LEAST_MS = 2 * BEAT_MS;
/** And it's over after this long, however long both hold. */
export const KISS_MS = 20_000;
/** A thumb held alone rests by itself after this long. */
export const ALONE_MS = 60_000;
/** One missed by no more than this was close (what the phone says then is "so close. again?"). */
export const CLOSE_MS = 6000;

// ---------- the server's side ----------

/** A couple's two thumbs: nobody's yet. */
export const noThumbs = () => ({ thumbs: {}, at: null, apartAt: null });

const isDown = (thumb, now) => Boolean(thumb?.down) && now - thumb.heardAt < HEARD_MS;
/** Whether a thumb counts at `now`: held and heard of, or lifted a moment ago. */
export const counts = (thumb, now) => isDown(thumb, now) || (thumb?.liftedAt != null && now - thumb.liftedAt < LINGER_MS);

/**
 * `who` put a thumb down, still holds it, or lifted it. Returns `{ state, met, at, theirs }`: `met` when this very word
 * brought the two together (both phones are told), `at` the moment they touch or touched while they are together (or
 * null), `theirs` whether the other thumb is down.
 */
export function said(state, { who, other, down }, now) {
  const before = state.thumbs[who];
  const held = isDown(before, now);
  const wereBoth = held && isDown(state.thumbs[other], now);
  let mine;
  if (down) mine = { down: true, heardAt: now, liftedAt: null };
  else mine = before?.down ? { down: false, heardAt: now, liftedAt: now } : (before ?? null);
  const thumbs = { ...(state.thumbs[other] ? { [other]: state.thumbs[other] } : {}), ...(mine ? { [who]: mine } : {}) };
  const theirs = isDown(thumbs[other], now);
  let { at, apartAt } = state;
  if (wereBoth && !down) apartAt = now;
  // Only a thumb newly put down brings them together; holding on is no news.
  const met = Boolean(down) && !held && Boolean(other) && counts(thumbs[other], now);
  if (met) {
    // Slipped for a moment, or there twice before they have even touched: the same kiss goes on, in step.
    const goesOn = at !== null && now < at + KISS_MS - BEAT_MS && (now < at + LEAST_MS || (apartAt !== null && now - apartAt <= LINGER_MS));
    if (!goesOn) at = now + AHEAD_MS;
    apartAt = theirs ? null : now;
  }
  const together = at !== null && now < at + KISS_MS && (now < at + LEAST_MS || (isDown(mine, now) && theirs && apartAt === null));
  return { state: { thumbs, at, apartAt }, met, at: together ? at : null, theirs };
}

/** Whether nothing of this couple's still counts, so it can be forgotten. */
export const isOver = (state, now) => !Object.values(state.thumbs).some((thumb) => counts(thumb, now)) && (state.at === null || now >= state.at + LEAST_MS);

// ---------- the server's clock, as a phone knows it ----------

// Every word from the server carries its time (`now`). One that answers a question was written after the question went
// (`sent`) and before the answer came (`got`), so the difference between the two clocks lies between two bounds, and
// every further word narrows them. The phone's own clock may be wrong by any amount.

export const noClock = () => ({ lo: -Infinity, hi: Infinity, at: -Infinity });
/** Clocks drift, and a phone sleeps: what was learned is good for this long. */
export const CLOCK_GOOD_MS = 60_000;

/** `sent` is left out for a word nobody asked for (the live channel): it only says "at least this late". */
export function heard(clock, { now, sent = null, got }) {
  if (!Number.isFinite(now)) return clock;
  const lo = now - got;
  const hi = sent === null ? Infinity : now - sent;
  const known = got - clock.at < CLOCK_GOOD_MS ? clock : noClock();
  const next = { lo: Math.max(known.lo, lo), hi: Math.min(known.hi, hi), at: got };
  // They can't both be true: a clock was set meanwhile. The newest word is right.
  return next.lo > next.hi ? { lo, hi, at: got } : next;
}

/** How much the server's clock is ahead of this phone's (0 while nothing was heard). */
export function ahead({ lo, hi }) {
  if (Number.isFinite(lo) && Number.isFinite(hi)) return (lo + hi) / 2;
  return Number.isFinite(lo) ? lo : Number.isFinite(hi) ? hi : 0;
}

/** The server's moment `at` on this phone's own clock. */
export const atHere = (clock, at) => at - ahead(clock);

// ---------- what both phones do from then on ----------

/** Where a kiss that touches at `at` is at `now` (one clock): "coming", "kiss" or "after". `both`: both still hold. */
export function phaseOf({ at, now, both }) {
  if (now < at) return "coming";
  if (now >= at + KISS_MS) return "after";
  return both || now < at + LEAST_MS ? "kiss" : "after";
}

/** The next heartbeat from `now` on: `{ beat, at }`. One just missed (`late`) still counts as now. */
export function nextBeat(at, now, late = 90) {
  const beat = Math.max(0, Math.ceil((now - late - at) / BEAT_MS));
  return { beat, at: at + beat * BEAT_MS };
}
