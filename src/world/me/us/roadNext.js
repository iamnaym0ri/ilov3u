// Which hill of the whole road is drawn, laid out or put away next (round 13; roadDraw.js does it). Pure: no React, no page.
const NEAR = 900; // points off the screen: laid out from here on …
const AWAY = 1500; // … and put away only past here, so nothing goes to and fro (in the quiet; while it moves, twice as far)
const SOON = 420; // closer than this it's done at once, whatever moves …
const AHEAD = 320; // … and as far as the road goes in so many thousandths of a second, on the side it goes to

/** How many hills (as tall as `rows` say, `k` points a unit) can be seen under today as the road opens. */
export function firstOnes(rows, k, high) {
  let y = 0;
  const n = rows.findIndex((row) => (y += row.h * k) > high * 0.55);
  return n < 0 ? rows.length : n + 1;
}

/** How far a part is from what's seen, and from what will be seen in a moment (`speed`: points a ms, down is more). */
const offOf = ({ top, foot }, from, to) => Math.max(0, top - to, from - foot);
/**
 * What's next. `all`: [{ key, top, foot, drawn, old, far }] (`old`: in the light of before), `from` `to`: what's seen, `speed`: how fast
 * it goes, `quiet`: nothing moves. → { key, what: "draw" | "lay" | "away", now: not in the quiet only,
 * off, far: how far from what will be seen, and from what is }, or null.
 */
export function nextOf(all, from, to, speed, quiet) {
  const [a, b] = [from + Math.min(0, speed * AHEAD), to + Math.max(0, speed * AHEAD)];
  let best = null;
  for (const one of all) {
    const off = offOf(one, a, b);
    const now = off < SOON;
    const what = one.drawn && !one.old ? (one.far ? (off < NEAR ? "lay" : null) : offOf(one, from, to) > (quiet ? AWAY : 2 * AWAY) ? "away" : null) : now || quiet ? "draw" : null;
    const far = offOf(one, from, to);
    if (what && (!best || off < best.off || (off === best.off && far < best.far))) best = { key: one.key, what, now, off, far };
  }
  return best;
}
