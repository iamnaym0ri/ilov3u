// Where a cat's feet are. One that stands stays on that very spot of the ground, whatever the body does over it; one that has to be
// elsewhere is lifted, carried and set down. Going, its round of steps says which (gaits.js); standing, two at most at a time.
// Turning round its feet belong to the ground alone: that's ground.js, a dog's are the same.
import { clamp, ease, mix } from "../bones.js";
import { LEGS, ORDER, onGround } from "../ground.js";
import { GAITS, aheadOf, carried, gaitFor, high, onWay, pawAt, withGround } from "./gaits.js";
import { poseOf } from "./poses.js";

export { LEGS };
/** So many rounds of steps a second, and no more. */
const QUICKEST = 3;

// ---------- going ----------
/** The body has moved `by` (units, ahead) at `speed` units a second: the planted feet stay behind, the others hurry. */
export function carry(r, by, speed) {
  const { pace: w } = r;
  const creeps = r.creeping;
  if (!r.walking) {
    r.walking = true;
    // It begins with the foot that has the furthest to go.
    r.gait = creeps ? "creep" : "walk";
    const g = GAITS[r.gait];
    for (const k of LEGS) (r.feet[k].step = r.feet[k].swing = null), (w.beat[k] = g.beat[k]);
    Object.assign(w, { stands: g.stands, far: g.far, from: r.gait, mix: 1 });
    r.round = 0.62;
    r.late = 0;
  }
  r.speed = speed;
  // (One change after the other: in the middle of the first there's no second.)
  const next = w.mix < 1 ? r.gait : gaitFor(speed / r.b.stride, r.gait, creeps);
  if (next !== r.gait) (w.from = r.gait), (w.mix = 0), (r.gait = next);
  const g = GAITS[next];
  // (Turning on the spot it steps as well, with hardly any way to go.)
  const go = Math.abs(by) / (r.b.stride * w.far), turns = r.bent ? (Math.abs(r.turner.chest.v) + Math.abs(r.turner.hips.v)) * r.dt * 0.13 : 0;
  const on = Math.max(go, turns);
  if (on > 1e-9) w.each = Math.abs(by) / on; // units in one round, as fast as it is now
  r.round = (r.round + on) % 1;
  r.steps = (r.steps ?? 0) + on; // (all of them, for a tail that thinks slower than its feet)
  // From one way of going into the next while it goes: each foot's beat moves over, never faster than the round itself.
  if (!r.hops)
    for (const k of LEGS) {
      const off = ((g.beat[k] - w.beat[k] + 1.5) % 1) - 0.5;
      w.beat[k] = (w.beat[k] + clamp(off, -on * 0.6, on * 0.6) + 1) % 1;
    }
  w.stands += clamp(g.stands - w.stands, -on * 0.5, on * 0.5);
  // (Speeding up its steps get longer before they get any quicker than legs can go.)
  const long = Math.max(g.far, speed / r.b.stride / QUICKEST), most = on * 1.2 + (long > w.far ? r.dt * 4.5 : 0);
  w.far += clamp(long - w.far, -on * 1.2, most);
  w.mix = Math.min(1, w.mix + on * 1.6);
  r.late = Math.abs(r.late) < on * 0.4 ? 0 : r.late - Math.sign(r.late) * on * 0.4;
  const to = Math.acos(clamp(r.turner.k, -1, 1)), [cx, cz] = [Math.cos(to), Math.sin(to)];
  for (const k of LEGS) {
    const f = r.feet[k];
    if (f.up) continue;
    if (r.bent) (f.gx -= by * cx), (f.gz -= by * cz);
    else f.x -= by;
  }
}

/** What the way it goes adds to its body, or null: from one gait into the next one is mixed with the other. */
export function going(r) {
  if (!r.going) return null;
  const { pace } = r, p = (r.round + r.late + 1) % 1;
  const w = carried(r.gait, p);
  if (pace.mix < 1) {
    const was = carried(pace.from, p), e = ease(pace.mix);
    for (const key in w) w[key] = mix(was[key], w[key], e);
  }
  // The shoulder of the leg that carries comes up over its back: highest when that foot is right under it.
  const { roll } = w, over = (k) => 0.5 + 0.5 * Math.cos(6.28319 * (r.round - pace.beat[k] - pace.stands / 2));
  const seen = r.bent ? Math.abs(Math.cos(r.turner.chest.at)) : 1;
  w.near = roll * over("fn");
  w.far = roll * over("ff");
  w.blade = roll * (0.45 + (over("fn") - 0.45) * seen) * 1.8;
  return w;
}

// ---------- off the ground ----------
/** The springs of one foot, one step on. True: it's off the ground. */
function loose(r, f, dt, h, n) {
  for (let i = 0; i < n; i++) f.turn.step(h), f.size.step(h);
  if (!f.up) return false;
  f.since = Math.min(1, (f.since ?? 1) + dt * 7);
  const g = r.airborne ? h * 1.4 : h; // (in the air its legs are quick)
  for (let i = 0; i < n; i++) f.ux.step(g), f.uy.step(g);
  f.paw *= 0.7;
  return true;
}
/** What's a cat's own in ground.js. */
export const OWN = {
  springs: ["ux", "uy", "turn", "size"],
  ahead: (r) => aheadOf(r.b, r.gait),
  beats: (r) => GAITS[r.gait].beat,
  loose,
  swing: (r, k, w, u) => [onWay(u), (r.pace.each ?? 0) * (1 - r.pace.stands) * withGround(u), -high(u) * 4.9 * GAITS[r.gait].up * (r.b.lift ?? 1) * (k[0] === "f" ? 1 : 0.86) + w.high * (1 - u), mix(w.paw, pawAt(u), Math.min(1, u * 5))],
};

// ---------- every step of the clock ----------
export function stepFeet(r, dt, h, n) {
  if (r.bent) return onGround(r, dt, h, n);
  const { feet, walking } = r;
  const { beat, stands, far } = r.pace;
  const goes = r.b.stride * far * stands, [hind, front] = aheadOf(r.b, r.gait);
  // (Braking its feet come down further ahead of it.)
  const skid = clamp(r.s.skid.at, 0, 1.2), ahead = [hind + skid * 3, front + skid * 4.5];
  let lifted = 0;
  for (const k of LEGS) if (feet[k].step || feet[k].swing) lifted++;
  const free = poseOf(r.pose).up;
  for (const k of ORDER) {
    const f = feet[k];
    if (loose(r, f, dt, h, n)) continue;
    if (walking) {
      f.step = null;
      const p = (r.round + 1 - beat[k]) % 1, at = (p - stands) / (1 - stands);
      // (A foot that would be nearly down already as it sets off just stays where it is.)
      if (at > 0.78 && !f.swing) f.waits = true;
      if (at < 0) f.waits = false;
      // (It's about to stop: no foot sets off any more, and those in the air come down in time.)
      if (r.ending && at >= 0 && !f.swing) f.waits = true;
      // (One that set off late lands late: it isn't flung there.)
      const late = f.swing && f.swing.on < 1 && at < 0 && !f.waits;
      if ((at < 0 && !late) || f.waits) {
        f.swing = null;
        // (Standing: carry() has taken it back with the ground. Its heel comes up last.)
        const u = p / stands;
        const to = u > 0.8 && u < 1 ? (u - 0.8) * 90 : 0;
        f.paw += (to - f.paw) * Math.min(1, dt * 26);
        f.y *= 0.5;
      } else {
        const w = (f.swing ??= { from: f.x, z: f.z ?? 0, high: f.y, at, paw: f.paw, on: 0 });
        w.on ??= 0;
        const u = (w.on = clamp(Math.max(late ? 1 : (at - w.at) / (1 - w.at), w.on + (r.ending ? dt * 6.5 : 0)), 0, Math.min(1, w.on + dt * 7.6)));
        if (u >= 1) f.waits = true;
        f.x = mix(w.from, goes / 2 + ahead[k[0] === "b" ? 0 : 1], onWay(u)) - (r.pace.each ?? 0) * (1 - stands) * withGround(u);
        f.z = (w.z ?? 0) * (1 - onWay(u));
        f.y = -high(u) * 4.9 * GAITS[r.gait].up * (r.b.lift ?? 1) * (k[0] === "f" ? 1 : 0.86) + w.high * (1 - u);
        f.paw = mix(w.paw, pawAt(u), Math.min(1, u * 5));
      }
      continue;
    }
    if (f.swing) (f.step = { from: f.x, z: f.z, high: f.y, t: 0, ms: 0.15, land: true, paw: f.paw }), (f.swing = null);
    const want = f.want ?? 0;
    if (!f.step) f.y *= 0.6;
    if (f.step) {
      const one = f.step;
      // (Somewhere else now? On from where it is; nearly there it's put down first.)
      one.to ??= want;
      const e = ease(clamp(one.t, 0, 1));
      if (one.to !== want && e < 0.75) (one.from = (f.x - want * e) / (1 - e)), (one.to = want);
      one.t += dt / one.ms;
      const u = clamp(one.t, 0, 1);
      f.x = mix(one.from, one.to, ease(u));
      f.z = (one.z ?? 0) * (1 - ease(u));
      f.y = one.land ? one.high * (1 - onWay(u)) - (one.flat ? 0 : high(u) * 0.8) : -high(u) * one.lift;
      f.paw = mix(one.paw ?? 0, one.land ? 0 : pawAt(u) * 0.6, Math.min(1, u * 4));
      if (u >= 1) (f.x = one.to), (f.step = null), (f.y = f.paw = f.z = 0);
      continue;
    }
    const off = Math.abs(want - f.x) + Math.abs(f.z ?? 0) * 0.6;
    if (off > 0.5 && (lifted < 2 || (lifted < 3 && off > 9)) && !free) {
      f.step = { from: f.x, z: f.z, t: 0, ms: (0.14 + Math.min(0.14, off * 0.011)) * (r.brisk > 0 ? 0.66 : 1), lift: Math.min(3.6, 1.1 + off * 0.2) };
      lifted++;
    } else if (off <= 0.5) (f.x += clamp((want - f.x) * dt * 10, -0.1, 0.1)), (f.z = 0);
    else f.paw *= 0.7;
  }
}
