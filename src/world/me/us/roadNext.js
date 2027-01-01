// Which hill of the whole road is drawn, laid out or put away next (round 13; roadDraw.js does it). Pure: no React, no page.
const REACH = 4000; // points off the screen: in the quiet everything up to here is laid out, nearest first …
const AWAY = 4800; // … and put away only past here, so nothing goes to and fro (in the quiet; while it moves, twice as far)
const NEAR = 900; // while it moves: this much around what will be seen
const SOON = 420; // closer than this it's done at once, whatever moves
const FLICK = 500; // a flick let go of at so many points a ms still goes that many times as far (an iPhone keeps .998 of it each ms)
const HARD = 2.5; // points a ms: under a flick as fast as this, what can't be ready before it's in sight comes last: it would be gone again by then

/** How many hills (as tall as `rows` say, `k` points a unit) can be seen under today as the road opens. */
export function firstOnes(rows, k, high) {
  let y = 0;
  const n = rows.findIndex((row) => (y += row.h * k) > high * 0.55);
  return n < 0 ? rows.length : n + 1;
}

/** How fast it goes now, if it went `by` points in the last `ms`, slowing down as a flick does. (However long the page was busy in between.) */
export const speedOf = (by, ms) => by / (FLICK * Math.expm1(ms / FLICK));
/** How far a part is from what's seen, or from what will be seen until the flick has run out (`speed`: points a ms, down is more). */
const offOf = ({ top, foot }, from, to) => Math.max(0, top - to, from - foot);
/**
 * What's next. `all`: [{ key, top, foot, drawn, old, far }] (`old`: in the light of before), `from` `to`: what's seen, `speed`: how fast
 * it goes, `quiet`: nothing moves, `takes`: how long this phone needs for one (ms). → { key, what: "draw" | "lay" | "away", now: not in the quiet only,
 * off, far: how far from what will be seen, and from what is }, or null.
 */
export function nextOf(all, from, to, speed, quiet, takes = 50) {
  const [a, b] = [from + Math.min(0, speed * FLICK), to + Math.max(0, speed * FLICK)];
  const hard = Math.abs(speed) > HARD;
  const ahead = Math.abs(speed) * takes;
  let [best, late] = [null, false];
  for (const one of all) {
    const off = offOf(one, a, b);
    const now = off < SOON;
    const what = one.drawn && !one.old ? (one.far ? (off < (quiet ? REACH : NEAR) ? "lay" : null) : !hard && offOf(one, from, to) > (quiet ? AWAY : 2 * AWAY) ? "away" : null) : now || quiet ? "draw" : null;
    const far = offOf(one, from, to);
    const tooLate = hard && (speed > 0 ? one.top - to : from - one.foot) < ahead;
    if (what && (!best || (tooLate === late ? off < best.off || (off === best.off && far < best.far) : late))) (best = { key: one.key, what, now, off, far }), (late = tooLate);
  }
  return best;
}
