// The motion kit the opening and the first-run screens share: little functions of time (a track, a
// hop, a wobble), added together and baked into one Web Animations keyframe list per piece. Transform
// and opacity only, and the same list of transform functions in every frame, so WebKit runs each one
// on its compositor and a busy main thread can't make it stutter.

// ---------- easings (0..1 → 0..1) ----------
export const lin = (p) => p;
export const inQ = (p) => p * p;
export const outQ = (p) => 1 - (1 - p) * (1 - p);
export const outC = (p) => 1 - (1 - p) ** 3;
export const io = (p) => (p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p));
export const ioSine = (p) => 0.5 - Math.cos(Math.PI * p) / 2;
/** The brand's spring: a small overshoot, then rest. */
export const spring = (p) => (p >= 1 ? 1 : 1 - Math.exp(-6.2 * p) * Math.cos(9.4 * p));
/** A soft overshoot for things that pop in. */
export const pop = (p) => {
  const q = p - 1;
  return 1 + 2.7 * q * q * q + 1.7 * q * q;
};

// ---------- values over time (ms → number) ----------
/** Goes through [time, value, easing into it]; holds before the first and after the last. */
export function track(...keys) {
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    for (let i = 1; i < keys.length; i++) {
      const [t1, v1, ease = ioSine] = keys[i];
      if (t < t1) {
        const [t0, v0] = keys[i - 1];
        return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0));
      }
    }
    return keys[keys.length - 1][1];
  };
}
/** A jump: up by `height` (a parabola, so it hangs at the top) and back. */
export const hop = (t0, t1, height) => (t) => {
  const p = (t - t0) / (t1 - t0);
  return p <= 0 || p >= 1 ? 0 : -height * 4 * p * (1 - p);
};
/** What a knock does: swings out to about `amp` and dies away. `hz` swings a second, `calm` how fast it settles. */
export const wobble = (t0, amp, hz = 3, calm = 6) => (t) => {
  if (t <= t0) return 0;
  const s = (t - t0) / 1000;
  return amp * Math.exp(-calm * s) * Math.sin(2 * Math.PI * hz * s);
};
export const add = (...fns) => (t) => fns.reduce((sum, fn) => sum + fn(t), 0);

// ---------- baking ----------
const FRAME = 1000 / 60;
const tidy = (n) => Math.round(n * 1000) / 1000;

/**
 * One piece, one animation. `how` has any of x, y (points; `u` px each), r (degrees), sx, sy, s (both)
 * and o (opacity), each a function of ms. Frames that a straight line between their neighbours would
 * give anyway are left out.
 */
export function bake(node, how, { from = 0, to, u = 1, fill = "both", iterations = 1 }) {
  const sample = (t) => {
    const s = how.s ? how.s(t) : 1;
    const row = [how.x ? how.x(t) * u : 0, how.y ? how.y(t) * u : 0, how.r ? how.r(t) : 0, s * (how.sx ? how.sx(t) : 1), s * (how.sy ? how.sy(t) : 1)];
    if (how.o) row.push(how.o(t));
    return row;
  };
  const span = to - from;
  // (A slow loop, the world's 90 s turn, needs no sample a frame.)
  const count = Math.max(1, Math.min(600, Math.round(span / FRAME)));
  const rows = Array.from({ length: count + 1 }, (_, i) => sample(from + (span * i) / count));
  const slack = [0.06, 0.06, 0.04, 0.0007, 0.0007, 0.006];
  const keep = [0];
  for (let i = 1; i < count; i++) {
    const a = keep[keep.length - 1];
    // Is everything from the last kept frame to the next one a straight line?
    let straight = i + 1 - a < 24;
    for (let j = a + 1; straight && j <= i; j++) {
      const p = (j - a) / (i + 1 - a);
      straight = rows[j].every((v, c) => Math.abs(v - (rows[a][c] + (rows[i + 1][c] - rows[a][c]) * p)) < slack[c]);
    }
    if (!straight) keep.push(i);
  }
  keep.push(count);
  const moves = how.x || how.y || how.r || how.s || how.sx || how.sy;
  const frames = keep.map((i) => {
    const [x, y, r, sx, sy, o] = rows[i];
    return {
      offset: tidy(i / count),
      ...(moves ? { transform: `translate(${tidy(x)}px, ${tidy(y)}px) rotate(${tidy(r)}deg) scale(${tidy(sx)}, ${tidy(sy)})` } : {}),
      ...(how.o ? { opacity: tidy(Math.min(1, Math.max(0, o))) } : {}),
    };
  });
  return node.animate(frames, { duration: span, delay: from, fill, iterations, easing: "linear" });
}
