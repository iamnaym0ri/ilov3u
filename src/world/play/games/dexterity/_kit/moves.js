// The laws of movement for the quick games, in numbers: the same springs, squash and weight as ../../_solo/motion.js, but drawn on a
// canvas a frame at a time. Everything here is made once and only stepped while a round runs.

/** Something on a spring: `to` is where it wants to be, `x` where it is, `v` how fast (a second). */
export function springy(x = 0, k = 520, c = 27) {
  return {
    x, v: 0, to: x,
    set(at) {
      this.x = this.to = at;
      this.v = 0;
    },
    step(dt) {
      // (Four little steps: a stiff spring stays calm also after a long frame.)
      const h = Math.min(dt, 0.05) / 4;
      for (let i = 0; i < 4; i++) {
        this.v += ((this.to - this.x) * k - this.v * c) * h;
        this.x += this.v * h;
      }
      return this.x;
    },
  };
}

/** How flat something is `t` seconds after it was hit: 1 at once, back through 0, a touch too long, still (0.4 s in all). */
export const give = (t) => (t < 0 || t > 0.42 ? 0 : t < 0.03 ? t / 0.03 : Math.exp(-(t - 0.03) * 9) * Math.cos((t - 0.03) * 21));

/** 0 → 1 with a wind-up below 0 first (a jump, a throw). */
export const windUp = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (2.6 * t - 1.6));
/** 0 → 1, fast and then a little too far. */
export const pop = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);
/** 0 → 1, quick and coming to rest. */
export const out = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 3);
export const part = (t, from, long) => Math.max(0, Math.min(1, (t - from) / long));

/**
 * The view: it gives way when something hits (`knock`), and holds its breath for two or three frames (`breath`). `step` answers with
 * the time that has really passed for the game: next to nothing while it holds.
 */
export function createCamera() {
  const x = springy(0, 420, 21), y = springy(0, 420, 21);
  return {
    x: 0, y: 0, held: 0,
    knock(vx, vy) {
      x.v += vx;
      y.v += vy;
    },
    breath(seconds = 0.045) {
      this.held = Math.max(this.held, seconds);
    },
    still() {
      x.set(0);
      y.set(0);
      this.x = this.y = this.held = 0;
    },
    step(dt) {
      this.x = x.step(dt);
      this.y = y.step(dt);
      if (this.held <= 0) return dt;
      this.held -= dt;
      return dt * 0.06;
    },
  };
}
