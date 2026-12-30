// How it turns round, cat or dog. Not like a sheet of paper: its nose goes first, its chest after it, its back bends, the hips come round,
// and the tail follows last. Seen from above every part of it looks somewhere: 0 to the right, a quarter of a circle (straight at
// you) and on to the left. Between the hips and the chest its back is a soft bow. No canvas, no springs, no pose in here.
import { clamp, mix } from "./bones.js";

export const MIDDLE = 47; // what it turns round
/** Seen a little from above: what's nearer to you is lower on the page, so many units for each one it's nearer. */
const FROM_ABOVE = 0.13;

/** On its way to `to` in so many seconds, from where it is and as fast as it is: not one corner in it, and then it's there. */
export class Glide {
  constructor(at = 0) {
    this.set(at);
  }
  set(at) {
    this.at = this.to = at;
    this.v = this.a = this.t = this.T = this.wait = 0;
  }
  go(to, T, wait = 0) {
    this.to = to;
    this.wait = Math.abs(this.v) > 0.4 ? 0 : wait; // (what moves already doesn't wait)
    this.plan(T);
  }
  plan(T) {
    const { at, v, a } = this;
    const d = this.to - at;
    this.t = 0;
    this.T = T;
    this.c = [at, v, a / 2, (20 * d - 12 * v * T - 3 * a * T * T) / (2 * T ** 3), (-30 * d + 16 * v * T + 3 * a * T * T) / (2 * T ** 4), (12 * d - 6 * v * T - a * T * T) / (2 * T ** 5)];
  }
  step(dt) {
    if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait > 0) return;
      dt = -this.wait;
      this.wait = 0;
    }
    if (!this.T) return;
    const t = (this.t += dt);
    if (t >= this.T) return void this.set(this.to);
    const [a, b, c, d, e, f] = this.c;
    this.at = a + t * (b + t * (c + t * (d + t * (e + t * f))));
    this.v = b + t * (2 * c + t * (3 * d + t * (4 * e + t * 5 * f)));
    this.a = 2 * c + t * (6 * d + t * (12 * e + t * 20 * f));
  }
  /** Seconds until it's there. */
  get left() {
    return this.T ? this.wait + this.T - this.t : 0;
  }
}

/** [when it starts, how long it takes] for half a circle, in seconds. */
const PARTS = { head: [0, 0.25], chest: [0.025, 0.285], hips: [0.095, 0.29], tail: [0.12, 0.33], tip: [0.16, 0.42] };
const BODY = ["chest", "hips", "tail", "tip"];

export class Turn {
  constructor() {
    this.k = this.kHead = 1; // where to, as the engine says it: 1 right, -1 left (and between them, in the film: half at you)
    for (const key in PARTS) this[key] = new Glide(0);
  }
  now(k, head = true) {
    this.k = k;
    const to = Math.acos(clamp(k, -1, 1));
    for (const key of BODY) this[key].set(to);
    if (head) (this.kHead = k), this.head.set(to);
  }
  /** `quick`: how much of its usual time it takes. */
  aim(k, quick = 1) {
    this.send(BODY, k, this.k, quick);
    this.k = k;
  }
  aimHead(k, quick = 1) {
    this.send(["head"], k, this.kHead, quick);
    this.kHead = k;
  }
  send(keys, k, was, quick) {
    if (k === was) return;
    const to = Math.acos(clamp(k, -1, 1)), small = Math.abs(to - Math.acos(clamp(was, -1, 1))) < 0.12;
    for (const key of keys) {
      const one = this[key], [wait, T] = PARTS[key];
      // (Still swinging the other way it has to catch itself first.)
      const back = one.v * (to - one.at) < 0 ? 1 + Math.min(0.5, Math.abs(one.v) * 0.04) : 1;
      const far = clamp(Math.sqrt(Math.abs(to - one.at) / Math.PI), 0.5, 1.1) * back * quick;
      // (The way it looks changes a little while it goes: on, without beginning anew.)
      if (small) (one.to = to), one.wait > 0 || one.plan(Math.max(0.14, one.left));
      else one.go(to, T * far, wait * far);
    }
  }
  step(dt) {
    for (const key in PARTS) this[key].step(dt);
  }
  /** Its body is turned some way that isn't plain right or left (or it's on its way). */
  get bent() {
    const { chest, hips, tail, tip } = this;
    return !(chest.at === hips.at && tail.at === hips.at && tip.at === hips.at && !chest.T && !hips.T && !tail.T && !tip.T && (hips.at < 1e-6 || hips.at > Math.PI - 1e-6));
  }
  get done() {
    return !this.chest.T && !this.hips.T;
  }
}

/**
 * The bow of its back from above: `hip` and `chest`: where they are along the body (units ahead of what it turns round), and the
 * angles they look at. `x(s)`, `z(s)`: where a place `s` along the body is on the page, and how much nearer to you.
 */
export class Bow {
  set(hip, chest, a, b) {
    this.h = hip;
    this.n = Math.max(hip + 0.5, chest);
    this.a = a;
    this.b = b;
    this.m = (b - a) / (this.n - hip);
    this.ca = Math.cos(a);
    this.sa = Math.sin(a);
    this.cb = Math.cos(b);
    this.sb = Math.sin(b);
    this.x0 = this.y0 = 0;
    const [x, z] = [this.x(0), this.z(0)];
    this.x0 = x;
    this.y0 = z;
    return this;
  }
  /** The way it looks at `s`. */
  way(s) {
    return this.a + this.m * clamp(s - this.h, 0, this.n - this.h);
  }
  x(s) {
    const { h, n, m, a } = this;
    if (s <= h) return (s - h) * this.ca - this.x0;
    const e = Math.min(s, n) - h;
    const mid = Math.abs(m) < 1e-5 ? e * Math.cos(a + (m * e) / 2) : (Math.sin(a + m * e) - this.sa) / m;
    return mid + (s > n ? (s - n) * this.cb : 0) - this.x0;
  }
  z(s) {
    const { h, n, m, a } = this;
    if (s <= h) return (s - h) * this.sa - this.y0;
    const e = Math.min(s, n) - h;
    const mid = Math.abs(m) < 1e-5 ? e * Math.sin(a + (m * e) / 2) : (this.ca - Math.cos(a + m * e)) / m;
    return mid + (s > n ? (s - n) * this.sb : 0) - this.y0;
  }
  /** A place of the body (as if it looked right) on the page. */
  put([x, y]) {
    const s = x - MIDDLE;
    return [MIDDLE + this.x(s), y + this.z(s) * FROM_ABOVE];
  }
}
export { FROM_ABOVE };
/** What the engine and the film read and set as if it were a spring: `at`, `to`, `v`. */
export const asSpring = (turn, head) => ({
  get to() {
    return head ? turn.kHead : turn.k;
  },
  set to(k) {
    head ? turn.aimHead(k) : turn.aim(k);
  },
  get at() {
    return head ? Math.cos(turn.head.at) : Math.cos(mix(turn.hips.at, turn.chest.at, 0.5));
  },
  set at(k) {
    head ? ((turn.kHead = k), turn.head.set(Math.acos(clamp(k, -1, 1)))) : turn.now(k, false);
  },
  get v() {
    return head ? -Math.sin(turn.head.at) * turn.head.v : -Math.sin(turn.chest.at) * turn.chest.v;
  },
  set v(v) {}, // (it has its own way of getting there)
});
