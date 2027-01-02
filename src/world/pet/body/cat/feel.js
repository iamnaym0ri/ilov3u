// What a cat feels, and what its body says to it at once: a finger on its fur, one that taps beside it, a hand that strokes it, the
// page that moves under it, the ground that comes nearer. Whether it gets up, comes or walks away is up to the scripts (live/);
// this is what no cat can help. All of it lies on top of whatever it's doing: small pushes for its springs, and answers, short
// moves of their own (`r.answers`) that begin while another one still goes on.
//
// Two numbers make each breed somebody (breeds.js): `quick`, how fast it is, and `soft`, how much of you it likes (0: enough is
// enough, 1: there's never enough).
import { clamp, ease, mix } from "../bones.js";
import { LEGS } from "./feet.js";
import { moveAt } from "./moves.js";

const soft = (r) => r.b.soft ?? 0.6;
const LIES = new Set(["lie", "loaf", "chin", "curl", "side", "back"]);

// ---------- answers ----------
/** To and fro: [when, value] for both ends. */
const flick = (from, to, n, a, b) => Array.from({ length: n * 2 }, (_, i) => [from + ((to - from) * i) / (n * 2 - 1), i % 2 ? b : a]);
export const ANSWERS = {
  /** Oh, it's you. Its head comes round a little, one eye narrows. */
  you: { ms: 900, head: [[0.16, -7], [0.5, -8], [0.78, 1]], neck: [[0.18, [3, 0.8]], [0.6, [2, 0.5]]], ears: [[0.12, [9, 2]], [0.3, [-6, -5]], [0.7, [-3, -3]]], lids: [[0.12, 0.55], [0.3, 0.1], [0.5, 0.9], [0.62, 0.95], [0.86, 0.1]], whisk: [[0.2, 0.4], [0.7, 0.2]] },
  /** Its head up into your finger, eyes shut. */
  bump: { ms: 860, head: [[0.14, 5], [0.36, 12], [0.6, 13], [0.84, -2]], neck: [[0.12, [-5, -0.4]], [0.36, [10, 3]], [0.6, [9, 2.8]], [0.86, [0, 0]]], ears: [[0.2, [12, 11]], [0.6, [13, 12]], [0.86, [-2, -2]]], lids: [[0.16, 0.9], [0.66, 1], [0.9, 0.1]], happy: [0.18, 0.84], whisk: [[0.3, -0.5], [0.7, -0.4]], arch: [[0.4, 0.2], [0.8, 0]] },
  /** And again? Its head to one side. */
  what: { ms: 1100, head: [[0.12, -13], [0.7, -14], [0.9, 1]], neck: [[0.14, [4, 0.6]], [0.72, [4, 0.6]]], ears: [[0.1, [-9, -9]], [0.7, [-7, -7]], [0.88, [3, 3]]], sw: [[0.18, [-0.3, 0.7]], [0.42, [0.5, -0.2]], [0.72, [0.2, 0]]], pupil: [[0.2, 0.35], [0.74, 0.3]], whisk: [[0.2, 0.6], [0.74, 0.5]] },
  /** Hm. Its ears go flat to the side, the tip of its tail beats. */
  hm: { ms: 1200, ears: [[0.1, [22, 20]], [0.7, [19, 18]], [0.92, [0, 0]]], sw: [[0.12, [0.7, 0.7]], [0.72, [0.6, 0.6]]], head: [[0.12, 5], [0.7, 4]], neck: [[0.14, [-5, -0.8]], [0.7, [-4, -0.6]]], lids: [[0.14, 0.42], [0.76, 0.4]], whisk: [[0.16, -0.5], [0.7, -0.4]], tail: flick(0.1, 0.86, 3, [0, 0, 2, 7, 16, 30], [0, 0, -1, -5, -11, -20]) },
  /** Its skin runs, from the shoulders to the tail. */
  ripple: { ms: 460, back: [[0.18, [0, -3]], [0.42, [-3.4, 1.6]], [0.66, [2, 0]]], puff: [[0.24, 0.35], [0.6, 0.2]], tail: [[0.4, [0, 2, 4, 7, 10, 14]], [0.68, [0, -1, -2, -4, -6, -8]]], ears: [[0.2, [9, 10]], [0.7, [3, 3]]] },
  /** Asleep: only an ear, and the tail. */
  sleepy: { ms: 700, ears: [[0.12, [19, 0]], [0.34, [-5, 0]], [0.52, [8, 0]], [0.8, [0, 0]]], tail: [[0.3, [0, 0, 0, 3, 9, 18]], [0.6, [0, 0, 0, -1, -4, -7]]] },
  /** Its belly was a trap: all four at once around your finger. */
  grab: { ms: 1150, fn: flick(0.1, 0.8, 2, [6, 5, 22], [2, 2, 6]), ff: flick(0.14, 0.84, 2, [4, 5, 20], [1, 2, 4]), bn: flick(0.1, 0.86, 4, [-4, -5, -18], [-7, 4, 14]), bf: flick(0.13, 0.89, 4, [-7, 4, 14], [-4, -5, -18]), head: [[0.12, 9], [0.8, 8]], neck: [[0.14, [12, 0]], [0.8, [11, 0]]], jaw: [[0.16, 0.6], [0.76, 0.5]], pupil: [[0.1, 0.7], [0.84, 0.6]], ears: [[0.12, [10, 10]], [0.8, [10, 10]]], tail: flick(0.1, 0.9, 3, [0, 0, 2, 6, 14, 24], [0, 0, -2, -5, -10, -18]) },
};
/** It answers, with `much` of it. The same one that's still going isn't begun again. */
export function answer(r, name, much = 1) {
  if (r.answers.some((one) => one.name === name && one.t < one.ms * 0.8)) return;
  if (r.answers.length > 2) r.answers.shift();
  const one = ANSWERS[name];
  r.answers.push({ name, one, t: 0, ms: one.ms / 1000 / (0.8 + 0.2 * (r.b.quick ?? 1)), much });
}
/** What they add to what it's doing now. */
export function answered(r, now, dt) {
  if (!r.answers.length) return now;
  const out = { ...now };
  for (const a of r.answers) {
    a.t += dt;
    const add = moveAt(a.one, Math.min(1, a.t / a.ms));
    for (const key in add) {
      const v = add[key];
      if (typeof v === "number") key === "lids" ? (out.lids = Math.max(out.lids ?? 0, v)) : (out[key] = (out[key] ?? 0) + v * a.much);
      else if (Array.isArray(v)) out[key] = out[key] ? v.map((x, i) => x * a.much + out[key][i]) : v.map((x) => x * a.much);
      else if (v && !out[key]) out[key] = v;
    }
  }
  if (r.answers.some((a) => a.t >= a.ms)) r.answers = r.answers.filter((a) => a.t < a.ms);
  return out;
}

// ---------- something has happened ----------
/** How its head gives, by where the finger comes down. */
const GIVES = { chin: -120, cheek: -70, head: 110, back: 30, belly: 20, tail: -20 };
/**
 * At a point as it sees it (`x` ahead 1, behind -1; `y` up 1, down -1): what's quick in a cat answers in the very next frame.
 * finger: somewhere on the page; touch: on it; tap: and off again; call, sound, scroll.
 */
export function notice(r, kind, { x = 0, y = 0, hard = 1, zone = "back", rides = false } = {}) {
  const { s } = r, asleep = Boolean(r.sleeps);
  if (kind === "touch") {
    // Its fur gives, an ear goes back, its eyes narrow for a moment.
    const k = hard * (asleep ? 0.7 : 1);
    r.brisk = 2.6;
    s.press.v -= 2.1 * k;
    s.ear.v += 330 * k;
    s.ear2.v += 230 * k;
    s.tag.v += 130 * k;
    s.whisk.v += 7 * k;
    s.leanR.v += (GIVES[zone] ?? 0) * k;
    if (!asleep) s.lids.v += 30 * k;
    if (zone === "tail") (s.t0.v += 220), (s.t3.v += 260), (s.t5.v -= 420);
    if (zone === "back" || zone === "belly") (s.dent.v += 24 * k), (r.dentAt = clamp(0.44 + x * 0.3, 0.1, 0.8));
  } else if (kind === "finger" || kind === "sound") {
    // Its ears are there first, before it has looked: the one on that side turns all the way.
    const side = x < -0.2 ? 1 : -0.75;
    (r.hears.near = side), (r.hears.far = kind === "sound" ? 0 : side * 0.75), (r.hears.until = r.t + 0.5 + Math.random() * 0.4);
    r.earAt = Math.max(r.earAt, r.t + 2.6);
    s.sw.v += 13 * side;
    s.ear.v -= 90;
    if (kind === "sound") return void answer(r, "sleepy", 0.8);
    s.ear2.v -= 70;
    s.whisk.v += 4;
    s.neck.v += 14 + 18 * Math.max(0, y);
    // (Low and quick beside it: that could be something.)
    if (y < 0.1 && !r.low) (r.keen = 1.4), (s.t5.v += 260);
  } else if (kind === "tap") {
    r.brisk = 2.6;
    s.press.v -= 1.2 * hard;
    s.ear.v += 150;
    s.tag.v += 160;
    s.whisk.v += 5;
    if (asleep) return void answer(r, "sleepy");
    // Again and again: not the same answer every time, and one that isn't so soft has soon had enough.
    r.taps = r.t - (r.tapAt ?? -99) < 9 ? r.taps + 1 : 1;
    r.tapAt = r.t;
    const enough = 3 + Math.round(soft(r) * 4);
    if (r.taps >= enough) r.cross = 2.4; // (no smile for that)
    answer(r, r.taps >= enough || r.low ? "hm" : zone === "tail" ? "ripple" : r.taps === 1 ? "you" : r.taps % 2 ? "what" : "bump");
  } else if (kind === "call") {
    r.brisk = 2.6;
    s.ear.v -= 230;
    s.ear2.v -= 210;
    s.neck.v += 120;
    s.head.v -= 60;
    s.whisk.v += 6;
    s.t4.v += 200;
  } else if (kind === "scroll") {
    // What's loose hears of it, and riding along on a card it holds on.
    const k = clamp(y, -1.6, 1.6) * (rides ? 1 : 0.45);
    s.ear.v += 44 * k;
    s.ear2.v += 40 * k;
    s.tag.v += 44 * k;
    s.t1.v -= 30 * k;
    s.t3.v -= 60 * k;
    s.t5.v -= 90 * k;
    if (rides) (s.press.v -= 0.16 * Math.abs(k)), (s.hy.v += 5 * Math.abs(k)), (s.sway.v += 2 * k);
  }
}

// ---------- a hand on it ----------
/** Every frame it's stroked: which part, how far along it (0 the root of its tail, 1 its nose), how fast (units a second, ahead); null: gone. */
export function under(r, zone, along = 0.5, speed = 0) {
  const { s } = r;
  if (!zone) {
    s.hand.to = s.rough.to = 0;
    r.palm = null;
    return;
  }
  const back = zone === "back" || zone === "tail";
  if (!r.palm) (r.handAt = along), (r.palm = { zone, along, speed, long: 0 });
  Object.assign(r.palm, { zone, along, speed });
  s.hand.to = 1;
  // (The way its fur lies is lovely; the other way it's borne, more or less.)
  s.rough.to = back ? clamp((speed - 50) / 150, 0, 1) * (1.25 - soft(r) * 0.8) : zone === "belly" && r.pose !== "back" ? 0.6 * (1 - soft(r) * 0.7) : 0;
}
/** One step of the clock for all of that. */
export function feels(r, dt) {
  const { s, palm } = r;
  r.brisk = Math.max(0, (r.brisk ?? 0) - dt);
  r.keen = Math.max(0, (r.keen ?? 0) - dt);
  r.cross = Math.max(0, (r.cross ?? 0) - dt);
  if (palm) {
    r.handAt += (palm.along - r.handAt) * (1 - Math.exp(-dt * 22));
    palm.long += dt;
    if (s.rough.at > 0.75 && palm.long > (r.ruffled ?? 0) + 1.3) (r.ruffled = palm.long), answer(r, "ripple", 0.8);
    if (palm.zone === "belly" && r.pose === "back" && palm.long > (r.grabs ?? 0) + 1.1 && !r.low) (r.grabs = palm.long + 1.2), answer(r, "grab");
    if (palm.zone === "tail" && palm.long > (r.twitched ?? 0) + 0.7) (r.twitched = palm.long), (s.t5.v += 330 * (Math.random() < 0.5 ? 1 : -1));
  } else if (r.ruffled || r.grabs || r.twitched) r.ruffled = r.grabs = r.twitched = 0;
  if (r.hears.until && r.t > r.hears.until) (s.sw.to = s.sw2.to = 0), (r.hears.until = 0);
  else if (r.hears.until) (s.sw.to = r.hears.near), (s.sw2.to = r.hears.far);
  if (r.pushed) shaken(r, dt);
  if (r.lands) taken(r, dt);
}
const bell = (at, middle, wide = 0.17) => Math.exp(-(((at - middle) / wide) ** 2));
/**
 * What the hand does to its body: it comes up into it, right there, and what's behind the hand follows like a wave. `hips`, `mid`,
 * `chest`: how much of it is there; `rub`: how fast it goes (-1 along the fur to 1); `rough`: against the fur.
 */
export function petted(r) {
  const { s, palm } = r, much = s.hand.at;
  if (Math.abs(much) < 0.004) return null;
  const at = r.handAt ?? 0.5, flat = LIES.has(r.pose) ? 0.7 : r.pose === "sit" ? 1 : 1.35;
  // (A hand that goes from its head to its back does it softly, and one that's lifted leaves it where it was.)
  const on = !palm ? (r.onBody ?? 1) : palm.zone === "back" || palm.zone === "tail" ? 1 : 0.12;
  const body = (r.onBody = (r.onBody ?? on) + (on - (r.onBody ?? on)) * 0.2);
  const head = palm && (palm.zone === "head" || palm.zone === "chin" || palm.zone === "cheek") ? 1 : 0;
  r.onHead = (r.onHead ?? head) + (head - (r.onHead ?? head)) * 0.2;
  const k = much * body * flat * (1 - 1.5 * s.rough.at);
  return { hips: k * bell(at, 0.2), root: Math.max(0, much * body * bell(at, 0.04, 0.2)), mid: k * bell(at, 0.44), chest: k * bell(at, 0.68), head: much * r.onHead, rub: clamp((palm?.speed ?? 0) / 110, -1, 1) * much, rough: s.rough.at * much };
}

// ---------- moved from outside ----------
/** In a hand, or thrown: units a second, each second. What's loose stays behind. */
export function push(r, ax, ay) {
  r.pushed = [clamp(ax, -4200, 4200), clamp(ay, -4200, 4200)];
}
function shaken(r, dt) {
  const { s } = r, [ax, ay] = r.pushed;
  r.pushed = null;
  // (The further out on its tail, the later and the further.)
  s.t0.v += (ax * 0.32 + ay * 0.2) * dt;
  s.t1.v += (ax * 0.34 + ay * 0.18) * dt;
  s.t2.v += ax * 0.36 * dt;
  s.t3.v += ax * 0.38 * dt;
  s.t4.v += ax * 0.4 * dt;
  s.t5.v += ax * 0.42 * dt;
  s.tag.v += ax * 0.3 * dt;
  s.ear.v -= ay * 0.18 * dt;
  s.ear2.v -= ay * 0.16 * dt;
  s.whisk.v -= ay * 0.006 * dt;
  s.sway.v -= ax * 0.018 * dt;
  s.leanR.v -= ax * 0.05 * dt;
  s.neck.v += ay * 0.05 * dt;
  for (const k of LEGS) {
    const f = r.feet[k];
    if (f.up) (f.ux.v -= ax * (k[0] === "b" ? 0.46 : 0.3) * dt), (f.uy.v -= ay * 0.16 * dt);
  }
}

// ---------- in the air ----------
// Taking off it's one long line, at the top all four are gathered under it, and coming down it reaches: front paws first.
const AIR = [
  { fn: [20, -17], ff: [23, -13], bn: [-19, 3], bf: [-23, 5], back: [4, 7], short: 1.08, neck: -20, paws: [4, 6, 70, 74], tail: [0, -2, 0, 4, 12, 22] },
  { fn: [6, -13], ff: [10, -14], bn: [7, -9], bf: [4, -7], back: [19, -19], short: 0.9, neck: -12, paws: [44, 40, 22, 26], tail: [26, 36, 44, 50, 50, 40] },
  { fn: [11, 1.4], ff: [14, 0.2], bn: [-4, -9], bf: [-7, -7], back: [-9, -5], short: 1.04, neck: 2, paws: [-6, -4, 40, 46], tail: [58, 74, 84, 84, 70, 44] },
];
const PAWS = ["fn", "ff", "bn", "bf"];
/** Every frame in the air: `k` -1 on its way up, 0 at the top, 1 coming down; `high`: over the ground; `tip`: how far all of it is turned. */
export function inAir(r, { k = 0, high = 99, tip = 0, t = 0, vx = 0, vy = 0 } = {}) {
  if (r.pose !== "leap" && r.pose !== "drop") return;
  if (r.pose === "leap" && t < 0.04 && !r.flown) {
    // Its hind feet are still where they pushed off while the rest of it has already gone; its front ones reach ahead.
    r.flown = true;
    for (const k2 of LEGS) {
      const f = r.feet[k2];
      if (!f.up) continue;
      if (k2[0] === "b") (f.ux.v = -clamp(Math.abs(vx) * 1.2, 160, 460)), (f.uy.v = clamp(vy * 0.7, 60, 330));
      else (f.ux.v = 240), (f.uy.v = -260);
    }
  } else if (t > 0.05) r.flown = false;
  // (Bones are heavy: they set off for where they'll be needed a moment from now. And close to the ground it reaches for it.)
  const soon = t > 0.01 ? clamp(((k + 1) / t) * 0.06, 0.05, 0.4) : 0.05;
  const at = clamp(k + soon + (k > 0 ? clamp(1 - high / 40, 0, 1) * 0.5 : 0), -1, 1);
  const [a, b, e] = at < 0 ? [AIR[0], AIR[1], ease(clamp((at + 1) * 1.35 - 0.35, 0, 1))] : [AIR[1], AIR[2], ease(at)];
  const { s, feet } = r;
  PAWS.forEach((leg, i) => {
    const f = feet[leg];
    if (!f.up) return;
    f.ux.to = mix(a[leg][0], b[leg][0], e);
    f.uy.to = mix(a[leg][1], b[leg][1], e);
    f.turn.to = mix(a.paws[i], b.paws[i], e);
    // (However short the leap: when its front paws have to be on the ground they are.)
    const near = i < 2 && k > 0 ? clamp(1 - high / 34, 0, 1) ** 2 : 0;
    if (near) (f.uy.at += ((i ? -1.6 : 0) - s.hy.at * 0.4 - f.uy.at) * near * 0.7), (f.turn.at += (0 - f.turn.at) * near * 0.6);
  });
  s.low.to = mix(a.back[0], b.back[0], e);
  s.up.to = mix(a.back[1], b.back[1], e);
  s.neck.to = mix(a.neck, b.neck, e);
  s.short.to = mix(a.short, b.short, e);
  for (let i = 0; i < 6; i++) s[`p${i}`].to = mix(a.tail[i], b.tail[i], e);
  // (Its head stays level, whatever the rest does.)
  s.head.to = -tip * 0.5;
}
/** Down: its shoulders take it first, a moment later its back, and then its chin. */
export function touchDown(r, hard, speed = 0) {
  const { s } = r;
  s.up.v -= 90 * hard;
  s.neck.v -= 70 * hard;
  s.whisk.v += 6 * hard;
  r.lands = { t: 0, hard };
  // One front paw, the other one, and then the hind ones under it, one and the other.
  const wait = { fn: 0, ff: 0.05, bn: 0.1, bf: 0.14 };
  for (const k of LEGS) {
    const f = r.feet[k];
    if (f.up || !(f.step ?? f.hop)) continue;
    if (k === "fn" && f.step) (f.step.high = 0), (f.y = 0);
    if (f.step) f.step.ms = wait[k] + 0.05;
  }
  if (speed > 60) s.skid.v += Math.min(9, speed * 0.03);
}
function taken(r, dt) {
  const { lands: l, s } = r;
  const was = l.t;
  l.t += dt;
  if (was < 0.06 && l.t >= 0.06) (s.hy.v += 34 * l.hard), (s.low.v += 60 * l.hard), (s.ear.v += 120 * l.hard), (s.t2.v -= 90 * l.hard), (s.t4.v += 150 * l.hard);
  if (was < 0.13 && l.t >= 0.13) (s.head.v += 50 * l.hard), (s.up.v += 50 * l.hard);
  if (l.t > 0.2) r.lands = null;
}
