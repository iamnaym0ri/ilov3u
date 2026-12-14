// How the slideshow's pages move (design/intro PROPOSAL.md section 10): numbers only, so the tests can
// read them. One continuous position (0 is the first page) follows the finger, and settles on a spring
// that never swings past.

/** The spring: there in about 0.42 s, no wobble, from whatever speed it's let go at. */
const OMEGA = (2 * Math.PI) / 0.42;
const FASTEST = 6; // pages a second
const FAR_ENOUGH = 0.4; // of a page: it turns
const FAST_ENOUGH = 0.9; // pages a second: so does a flick...
const A_LITTLE = 0.04; // ...that has gone this far

export const clamp = (value, low = 0, high = 1) => Math.min(high, Math.max(low, value));
export const lerp = (a, b, p) => a + (b - a) * p;
/** 0..1 eased at both ends. */
export const smooth = (p) => {
  const q = clamp(p);
  return q * q * (3 - 2 * q);
};

/** How far from its page `ms` after it was let go `away` from it at `speed`, and how fast it still goes. */
export function springAt({ away, speed }, ms) {
  const t = ms / 1000, v = clamp(speed, -FASTEST, FASTEST), fade = Math.exp(-OMEGA * t), push = v + OMEGA * away;
  return { away: (away + push * t) * fade, speed: (v - OMEGA * push * t) * fade };
}
export const atRest = ({ away, speed }) => Math.abs(away) < 0.0006 && Math.abs(speed) < 0.02;

/** Past the first or the last page it gives, less and less. */
export const stretchy = (position, last) => {
  const give = (over) => 1 - 1 / (over * 0.55 + 1);
  return position < 0 ? -give(-position) : position > last ? last + give(position - last) : position;
};

/**
 * Which page a let-go finger means: the one that was turned to (`from`), or the next or last one.
 * `moved`: what this finger did itself, in pages. (A flick on a page that's still on its way counts
 * too: several in a row turn as many pages.)
 */
export function turnedTo({ from, position, moved = position - from, speed, last }) {
  const gone = position - from;
  let to = from;
  if (speed > FAST_ENOUGH && moved > A_LITTLE) to = from + 1;
  else if (speed < -FAST_ENOUGH && moved < -A_LITTLE) to = from - 1;
  else if (Math.abs(gone) > FAR_ENOUGH) to = from + Math.sign(gone);
  return clamp(to, 0, last);
}

/**
 * The finger's speed as it lets go, in points a ms: its last 90 ms. One that rested first has none.
 * `trail`: [[ms, x], …], the newest last.
 */
export function letGoSpeed(trail, now) {
  const last = trail.at(-1);
  const first = trail.find(([t]) => last[0] - t <= 90) ?? last;
  const ms = last[0] - first[0];
  return now - last[0] > 80 || ms < 8 ? 0 : (last[1] - first[1]) / ms;
}
