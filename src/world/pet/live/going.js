// How it gets from one place to another: on its feet, through the air, and hanging from a finger. Everything in px and seconds, and
// everything keeps its speed: it gathers it, runs it out, and turns while it goes. life.js says where to, rig.js moves its bones.
import { RAD, clamp } from "../body/bones.js";

export const G = 1900; // px a second, each second

/** What it takes to be at full speed, and to be standing again (seconds), for something slow and something quick. */
const UP = [0.3, 0.4];
const DOWN = [0.26, 0.3];

/**
 * One frame on its feet. `l.goal`: { x, max: px a second, fast, through: it doesn't stop there }. Behind it? It brakes, turns and
 * goes. Nothing to go to any more: it runs its speed out in two or three steps. `l.pressed`: a finger lies on it, so it waits.
 */
export function goes(l, dt) {
  const { rig, goal: g } = l;
  if (!g && l.v < 4) {
    if (rig.walking) rig.halt();
    if (l.v || l.a) l.v = l.a = 0;
    if (l.leans) (l.leans = false), (rig.s.lean.to = 0), rig.skid?.(0);
    return;
  }
  const stride = l.breed.stride * l.scale;
  const cruise = (l.cruise = Math.max(stride * 0.6, g?.max ?? l.cruise ?? stride * 2));
  const quick = (l.breed.quick ?? 1) * (l.rig.slow ? 0.7 : 1);
  const push = (cruise / UP[+Boolean(g?.fast)]) * quick;
  const brake = (cruise / DOWN[+(cruise > stride * 3)]) * quick;
  const left = g ? (g.x - l.x) * l.dir : 0;

  let want = 0;
  let hard = 1.2;
  if (g && !l.pressed) {
    if (left < -3) {
      // It's behind: the front feet into the ground, and round.
      hard = 1.9;
      if (l.v < Math.max(16, cruise * 0.2)) (l.v = l.a = 0), l.turn(-l.dir);
    } else if (rig.turning < 0.72) want = Math.min(cruise, Math.sqrt(1.7 * brake * Math.max(0, left - l.v * 0.05)) + Math.min(9, cruise * 0.12));
  } else hard = 1.6;

  // Its speed goes there softly: how hard it pushes changes, too, not at once.
  const most = want < l.v ? brake * hard : push;
  const pull = clamp((want - l.v) / 0.045, -most, most);
  l.a += clamp(pull - l.a, (-most / 0.06) * dt, (most / 0.06) * dt);
  l.v = Math.max(0, l.v + l.a * dt);

  let by = l.v * dt;
  // (The last bit all in one, and the feet are told: they stay where they stand.)
  // (Is it behind, it runs its speed out like without one.)
  if (g && left >= -3) by = left < 0 || left - by <= 0.14 ? Math.max(0, left) : by;
  else {
    // (Never over an edge it only slides towards.)
    const [a, b] = l.ends, to = l.x + by * l.dir;
    if (l.x >= a && l.x <= b && (to < a || to > b)) (by = 0), (l.v = l.a = 0);
  }
  l.x += by * l.dir;
  rig.ending = want < l.v && l.v < stride * (hard > 1.2 ? 7 : 2.2) && (!g || left < stride * 0.7);
  rig.carry(by / l.scale, l.v / l.scale);

  // Its weight: ahead as it sets off, back as it brakes.
  l.leans = true;
  const force = clamp(l.a / push, -1.6, 1);
  rig.s.lean.to = force * (g?.fast || l.v > stride * 2 ? 1.5 : 0.7) * clamp(l.v / stride + 0.4, 0, 1);
  rig.skid?.(clamp(-l.a / brake - 0.35, 0, 1) * clamp(l.v / (stride * 2.4) - 0.3, 0, 1));

  if (g && left >= -3 && left - by <= 0.14) {
    l.goal = null;
    if (g.through) return;
    rig.halt();
    rig.skid?.(0);
    // It sits back a little as it stops, and what's loose goes on.
    rig.s.lean.to = 0;
    rig.s.lean.v -= g.fast ? 7 : 2.6;
    rig.s.ear.v -= g.fast ? 110 : 36;
    l.v = l.a = 0;
    l.leans = false;
  }
}

/** Where a leap from here to `x` begins: over the ground to come (`high`: how much lower the end is), `rise` px up first. */
export function leap(l, x, rise, high, flat = 1) {
  const time = Math.sqrt((2 * rise) / G) + Math.sqrt((2 * (rise - high)) / G);
  l.vy = -Math.sqrt(2 * G * rise);
  l.air = { vx: ((x - l.x) / time) * flat, from: l.y, to: x, t: 0, up: -l.vy, time };
}

/** The walls of the screen: what's thrown against one comes back a little. */
const WALL = 24;
const step = (o, a, dt, wide) => {
  o.vy += G * dt;
  o.x += a.vx * dt;
  if (a.to == null && (o.x < WALL || o.x > wide - WALL)) (o.x = clamp(o.x, WALL, wide - WALL)), (a.vx *= -0.36);
  o.y += o.vy * dt;
};

/** One frame in the air. True: it has landed. */
export function flies(l, dt, ground) {
  const { air: a, rig } = l;
  a.t = (a.t ?? 0) + dt;
  const was = Math.sign(a.vx);
  const at = { x: l.x, y: l.y, vy: l.vy };
  step(at, a, dt, l.room.width);
  if (a.to != null) at.x = clamp(at.x, Math.min(20, a.to), Math.max(l.room.width - 20, a.to));
  (l.x = at.x), (l.y = at.y), (l.vy = at.vy);
  if (Math.sign(a.vx) !== was && Math.abs(a.vx) > 40) l.turn(Math.sign(a.vx));
  // Its whole body lies along its way: nose up, level, nose down.
  const slope = Math.atan2(l.vy, Math.max(190, Math.abs(a.vx))) / RAD;
  l.tipTo = l.calmly ? 0 : clamp(slope * (l.vy < 0 ? 0.5 : 0.42), -34, 30) * l.dir;
  rig.inAir?.({ vx: (a.vx * l.dir) / l.scale, vy: -l.vy / l.scale, t: a.t, high: (ground - l.y) / l.scale, tip: l.tip * l.dir, k: clamp(l.vy / (a.up || 600), -1, 1) });
  return l.y >= ground && l.vy > 0;
}

/** Let go with a swing: the first of `ledges` (room.js) it comes down on, or null: the ground. */
export function landsOn(l, vx, vy, ledges, base) {
  const at = { x: l.x, y: l.y, vy };
  const a = { vx, to: null };
  for (let i = 0; i < 240 && at.y < base; i++) {
    const y = at.y;
    step(at, a, 1 / 120, l.room.width);
    if (at.vy <= 0) continue;
    const on = ledges.find((one) => one.y >= y - 8 && one.y <= at.y && at.x > one.x0 - 6 && at.x < one.x1 + 6);
    if (on) return on;
  }
  return null;
}

/** So long is the string it hangs on (px), and so soon it's where the finger is. */
const LONG = 62;
const [K, C] = [2100, 84];
/** One frame in a hand: it comes after the finger, and swings from it like anything that hangs. */
export function hangs(l, dt) {
  const h = l.held;
  const n = Math.max(1, Math.ceil(dt / 0.006));
  const s = dt / n;
  let [ax, ay] = [0, 0];
  for (let i = 0; i < n; i++) {
    const [fx, fy] = [(h.x - h.px) * K - h.vx * C, (h.y - h.py) * K - h.vy * C];
    (h.vx += fx * s), (h.vy += fy * s);
    (h.px += h.vx * s), (h.py += h.vy * s);
    (ax += fx / n), (ay += fy / n);
    const t = l.turned * RAD;
    const pull = l.calmly ? 0 : (clamp(fx, -7000, 7000) / LONG) * 0.62 * Math.cos(t);
    // (Further than that no arm lets it swing.)
    const far = Math.abs(t) > 0.62 ? (t - Math.sign(t) * 0.62) * 160 : 0;
    l.turnedV += (pull - (G / LONG) * Math.sin(t) - far - (l.turnedV * RAD) * 3.4) * s / RAD;
    l.turned += l.turnedV * s;
  }
  l.x = h.px;
  l.y = h.py + 27 * l.scale;
  l.rig.push?.((ax * l.dir) / l.scale, ay / l.scale);
}
