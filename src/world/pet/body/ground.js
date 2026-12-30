// The feet of a pet that turns round, cat or dog. One that stands stays on that very spot of the ground, whatever the body does over it;
// one that has to be elsewhere is lifted, carried and set down. Turning (turn.js) its feet belong to the ground alone (`f.gx`: units
// to the right of what it turns round, `f.gz`: nearer to you): the front ones swing over with the chest, and the hind ones step
// round after them, one and the other.
//
// `r` is the rig: { b, feet, turner, bow, sides, pace, round, late, gait, walking, speed, hops, bent, airborne }, and its `own` says
// what a cat does another way than a dog: { springs: what each foot has of them; ahead(r): [hind, front] feet come down so much
// further on; beats(r): when each foot comes down in this gait; loose(r, f, dt, h, n): its springs one step on, true for a foot that's
// off the ground; swing(r, k, w, u): [how much of the way it's gone, what it still goes with the ground, how high, its paw] }.
import { high, onWay, pawAt } from "./air.js";
import { clamp, ease, mix } from "./bones.js";
import { MIDDLE } from "./turn.js";

export const LEGS = ["bf", "ff", "bn", "fn"];
export const ORDER = ["bn", "ff", "bf", "fn"];
const OTHER = { bn: "bf", bf: "bn", fn: "ff", ff: "fn" };
const PAIRS = { b: ["bn", "bf"], f: ["fn", "ff"] };
/** Turning on the spot: when each foot goes, and how long it takes (seconds, for half a circle). */
const ROUND = { fn: [0.02, 0.19], ff: [0.085, 0.2], bf: [0.165, 0.165], bn: [0.235, 0.165] };
/** What's in the air as something else begins is down again in so many seconds. */
const SOON = 0.13;
/** Half of what lies between the two feet of a pair. */
export const apart = (breed) => breed.apart ?? breed.stands ?? 6.4;

/** 1: a leg on the side that's seen when it looks right, -1: the other. (Which one is the near one changes halfway round.) */
const sideOf = (k, cos) => ((k[1] === "n") === cos >= 0 ? 1 : -1);
/** Where on the ground a leg of side `s` has its place, `more(key)` units further ahead: `at` is where its body is (Bow), `way` its angle. */
function placeOf(r, k, s, at, way, more) {
  const [n, f] = PAIRS[k[0]];
  const cos = Math.cos(way);
  const a = mix(r.b.legs[f].x + more(f), r.b.legs[n].x + more(n), (1 + s * cos) / 2) - MIDDLE;
  const w = apart(r.b) * s * Math.sin(way);
  return at ? [at.x(a) - w, at.z(a)] : [a * cos - w, a * Math.sin(way)];
}
/** Its feet as the ground has them. */
export function toGround(r) {
  const c = r.turner.hips.at > 1.5708 ? -1 : 1;
  for (const k of LEGS) {
    const f = r.feet[k];
    f.gx = c * (r.b.legs[k].x + f.x - MIDDLE);
    f.gz = f.z ?? 0;
    f.hop = null;
    f.z = 0;
    if (f.step) f.step = { ...f.step }; // (onGround takes it from there)
  }
}
/** And back again, when it stands straight. */
export function fromGround(r) {
  const c = r.turner.k < 0 ? -1 : 1;
  for (const k of LEGS) {
    const f = r.feet[k];
    if (f.up) continue;
    const home = r.b.legs[k].x - MIDDLE;
    f.x = f.gx * c - home;
    f.z = f.gz;
    if (f.swing) (f.swing.from = f.swing.gx * c - home), (f.swing.z = f.swing.gz);
  }
}
/** The halves of a pair change their names: what was nearer to you is further off now. Nothing of it moves. */
function flip(r, p) {
  const [n, f] = PAIRS[p];
  const [a, b] = [r.feet[n], r.feet[f]];
  const swap = (x, y, key) => ([x[key], y[key]] = [y[key], x[key]]);
  [r.pace.beat[n], r.pace.beat[f]] = [r.pace.beat[f], r.pace.beat[n]];
  if (Boolean(a.up) === Boolean(b.up)) {
    r.feet[n] = b;
    r.feet[f] = a;
    // (What each is wanted for belongs to its name.)
    swap(a, b, "want");
    for (const key of r.own.springs) [a[key].to, b[key].to] = [b[key].to, a[key].to];
  }
}
/** It begins to turn: which foot goes when. */
export function plan(r, quick = 1) {
  if (r.walking) quick *= 0.8;
  for (const k of LEGS) {
    const f = r.feet[k];
    if (f.up) continue;
    const [wait, T] = ROUND[k];
    // (Lying its paws are far out: a longer way takes a little longer.)
    const far = Math.abs(f.gx) * 2;
    f.due = wait * quick;
    f.long = T * quick * clamp(Math.sqrt(far / 40), 1, 1.3);
    // (In the air already it goes on from there, and it's soon down.)
    if (f.hop) (f.step = { land: f.hop.land, ms: SOON }), (f.due = null);
  }
}
const wantOf = (r) => (k) => r.feet[k].want ?? 0;
const none = () => 0;
/** Out of a turn into its steps again: every foot's place in the round is the one it happens to have. */
function fit(r) {
  const { stands, far } = r.pace, goes = r.b.stride * far * stands, ahead = r.own.ahead(r), usual = r.own.beats(r);
  const off = [];
  for (const k of LEGS) {
    const f = r.feet[k];
    if (f.up) continue;
    let p;
    // (One in the air has still half its way before it: so it isn't flung there.)
    if (f.hop) (p = stands + clamp(f.hop.t, 0, 0.45) * (1 - stands)), (f.swing = { from: aheadNow(r, k), gx: f.gx, gz: f.gz, z: f.gz, high: f.y, at: (p - stands) / (1 - stands), paw: f.paw }), (f.hop = f.step = null);
    else p = clamp((goes / 2 + ahead[k[0] === "b" ? 0 : 1] - aheadNow(r, k)) / goes, 0.02, 0.98) * stands;
    f.due = null;
    f.waits = false;
    r.pace.beat[k] = (r.round - p + 2) % 1;
    off.push(6.28319 * (r.pace.beat[k] - usual[k]));
  }
  // (The round begins where that suits its feet best; its body comes to it by and by.)
  const by = Math.atan2(off.reduce((a, v) => a + Math.sin(v), 0), off.reduce((a, v) => a + Math.cos(v), 0)) / 6.28319;
  r.round = (r.round - by + 1) % 1;
  for (const k of LEGS) r.pace.beat[k] = (r.pace.beat[k] - by + 1) % 1;
  r.late = ((r.late + by + 1.5) % 1) - 0.5;
}

/** One step of the clock for its feet while it turns. */
export function onGround(r, dt, h, n) {
  const { feet, turner, bow } = r;
  for (const p of ["b", "f"]) {
    const cos = Math.cos(p === "b" ? turner.hips.at : turner.chest.at);
    const now = cos < 0 ? -1 : 1;
    if (r.sides[p] !== now) (r.sides[p] = now), flip(r, p);
  }
  const { beat, stands, far } = r.pace;
  const goes = r.b.stride * far * stands, ahead = r.own.ahead(r);
  const last = Math.acos(clamp(turner.k, -1, 1));
  // (Nearly the way it's going it takes its steps as ever; while it swings round every foot goes when it has to.)
  const steps = r.walking && Math.abs(last - turner.hips.at) < 0.3 && Math.abs(last - turner.chest.at) < 0.3;
  if (steps && r.hops) fit(r);
  r.hops = r.walking && !steps;
  const lead = r.hops ? Math.min(9, (r.speed ?? 0) * 0.08) : 0, [lx, lz] = [lead * Math.cos(last), lead * Math.sin(last)];
  const want = r.walking ? none : wantOf(r);
  let flying = 0;
  for (const k of ORDER) if (feet[k].hop) flying++;
  for (const k of ORDER) {
    const f = feet[k];
    if (r.own.loose(r, f, dt, h, n)) continue;
    const way = k[0] === "b" ? turner.hips.at : turner.chest.at, s = sideOf(k, Math.cos(way));
    if (steps) {
      f.hop = f.step = null;
      const p = (r.round + 1 - beat[k]) % 1, at = (p - stands) / (1 - stands);
      if (at > 0.78 && !f.swing) f.waits = true;
      if (at < 0) f.waits = false;
      const late = f.swing && (f.swing.on ?? 0) < 1 && at < 0 && !f.waits;
      if ((at < 0 && !late) || f.waits) {
        f.swing = null;
        f.paw += ((p / stands > 0.8 && p / stands < 1 ? (p / stands - 0.8) * 90 : 0) - f.paw) * Math.min(1, dt * 26);
        f.y *= 0.5;
      } else {
        const w = (f.swing ??= { from: 0, gx: f.gx, gz: f.gz, high: f.y, at, paw: f.paw });
        w.on ??= 0;
        const u = (w.on = clamp(late ? 1 : (at - w.at) / (1 - w.at), 0, Math.min(1, w.on + dt * 7.6)));
        const [e, by, y, paw] = r.own.swing(r, k, w, u);
        const [x, z] = placeOf(r, k, s, bow, way, () => goes / 2 + ahead[k[0] === "b" ? 0 : 1]);
        f.gx = mix(w.gx, x, e) - by * Math.cos(way);
        f.gz = mix(w.gz, z, e) - by * Math.sin(way);
        f.y = y;
        f.paw = paw;
      }
      continue;
    }
    if (f.swing) (f.hop = { x: f.gx, z: f.gz, y: f.y, paw: f.paw, t: 0, T: SOON, lift: 0.6 }), (f.swing = null), flying++;
    // (Come down from a leap: that goes straight down.)
    if (f.step && f.step !== f.hop) (f.hop = { x: f.gx, z: f.gz, y: f.step.land ? f.step.high ?? f.y : f.y, paw: f.paw, t: 0, T: f.step.land ? f.step.ms : SOON, lift: f.step.land ? 0 : 0.6, land: f.step.land }), flying++;
    if (!f.hop) {
      f.y *= 0.6;
      f.paw *= 0.7;
      const [x, z] = placeOf(r, k, s, null, last, want);
      const off = Math.hypot(x - f.gx, (z - f.gz) * 0.5);
      if (f.due != null) {
        if ((f.due -= dt) > 0 || flying > 2) continue; // (one of them always carries it)
        f.due = null;
        if (off > 0.9) (f.hop = { x: f.gx, z: f.gz, y: 0, paw: 0, t: 0, T: f.long, lift: clamp(1.2 + off * 0.1, 1.6, 3.8) }), flying++;
      } else if (flying > 2) continue;
      else if (r.hops ? off > 11 && !(feet[OTHER[k]].hop) : off > 1.2 && flying < 2 && !(turner.k > -0.99 && turner.k < 0.99 && off < 4)) (f.hop = { x: f.gx, z: f.gz, y: 0, paw: 0, t: 0, T: 0.12 + (r.hops ? 0 : Math.min(0.08, off * 0.004)), lift: clamp(1 + off * 0.12, 1.2, 3.4) }), flying++;
      if (!f.hop) continue;
    }
    // Through the air: off the ground where it stood, along with the body, down where it's going to stand.
    const o = (f.step = f.hop);
    o.t += dt / o.T;
    const u = clamp(o.t, 0, 1);
    const [bx, bz] = placeOf(r, k, s, bow, way, want), [x0, z0] = placeOf(r, k, s, null, last, want), [x, z] = [x0 + lx, z0 + lz];
    const A = ease(clamp(u / 0.7, 0, 1)), B = ease(clamp((u - 0.3) / 0.7, 0, 1));
    f.gx = mix(mix(o.x, bx, A), x, B);
    f.gz = mix(mix(o.z, bz, A), z, B);
    f.y = o.y * (1 - onWay(u)) - high(u) * o.lift;
    f.paw = mix(o.paw, o.land ? 0 : pawAt(u) * 0.8, Math.min(1, u * 4));
    if (u >= 1) (f.gx = x), (f.gz = z), (f.y = f.paw = 0), (f.hop = f.step = null);
  }
}
/** Every foot is where it's going to stand. */
export const landed = (r) => r.walking || LEGS.every((k) => !r.feet[k].hop && r.feet[k].due == null);
/** Where a foot is, as units ahead of its own place, whichever way its body looks at the moment. */
export function aheadNow(r, k) {
  const f = r.feet[k];
  if (!r.bent) return f.x;
  const { bow, turner } = r;
  const way = k[0] === "b" ? turner.hips.at : turner.chest.at, s = k[0] === "b" ? bow.h : bow.n;
  const [c, q] = [Math.cos(way), Math.sin(way)];
  return s + (f.gx - bow.x(s)) * c + (f.gz - bow.z(s)) * q + MIDDLE - r.b.legs[k].x;
}
/** A foot that was off the ground belongs to it again, `x` units ahead of its place. */
export function plant(r, k, x) {
  const f = r.feet[k];
  f.x = x;
  if (!r.bent) return;
  const way = k[0] === "b" ? r.turner.hips.at : r.turner.chest.at;
  const a = r.b.legs[k].x + x - MIDDLE;
  f.gx = r.bow.x(a) - apart(r.b) * sideOf(k, Math.cos(way)) * Math.sin(way);
  f.gz = r.bow.z(a);
  f.due = null;
}
