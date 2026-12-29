// The pet's skeleton at work: where its bones are at this moment, and how they get from one pose to the next.
//
// A pose (poses.js) is only where the bones want to be. Each angle goes there on a spring of its own, from wherever it is: the hips
// first, the back, the neck and the head after them, ears, tail and the tag on its collar last. So nothing ever jumps, and
// everything follows a moment later. Between two poses lies a way (wayTo): nobody goes from lying to standing in one.
// A foot that stands on the ground stays on that very spot while the body moves over it; one that has to be elsewhere is
// lifted, carried and set down there. Walking (gaits.js), breath, and what it does now and then (moves.js) lie on top.
//
// Units are the drawing's own (one sheet with the little ones of the Us page: the ground at 86, looking right). No page in here.
import { RAD, bend, clamp, ease, mix, reach } from "./bones.js";
import { GAITS, carried, gaitFor, swing } from "./gaits.js";
import { POSES, homeOf, poseOf, wayTo } from "./poses.js";
import { MOVES, moveAt } from "./moves.js";

export const GROUND = 86;
export const LEGS = ["bf", "ff", "bn", "fn"];
// (Round in front of it, along the ground, to its nose.)
const WRAPPED = [-62, -158, -178, 172];
// (A cat that goes for a walk carries it like a question mark.)
const UP = [44, 22, -12, -64];
const ORDER = ["bn", "ff", "bf", "fn"];

class Spring {
  constructor(at, beats, still) {
    this.at = this.to = at;
    this.v = 0;
    this.k = (beats * 6.28319) ** 2;
    this.c = 2 * still * beats * 6.28319;
  }
  step(dt) {
    this.v += ((this.to - this.at) * this.k - this.v * this.c) * dt;
    this.at += this.v * dt;
  }
  get calm() {
    return Math.abs(this.to - this.at) < 0.04 && Math.abs(this.v) < 0.2;
  }
}

/** `breed`: art/breeds.js. */
export class Rig {
  constructor(breed, pose = "sit") {
    this.b = breed;
    this.cat = breed.species === "cat";
    const flow = this.cat ? 0.84 : 0.7; // a cat flows, a dog bounces
    const s = (beats, still = flow, at = 0) => new Spring(at, beats, still);
    this.s = {
      hx: s(2.5), hy: s(2.6), low: s(2.4), up: s(2.2),
      neck: s(2), long: s(2), head: s(2.1, 0.62), yaw: s(2.4, 0.9, 1), pitch: s(2.6, 0.85),
      roll: s(1.5, 0.85), plump: s(1.6, 0.9, 1), short: s(1.8, 0.9, 1), flat: s(1.9, 0.72), heel: s(3, 1), arms: s(3, 1),
      t0: s(1.9, 0.6), t1: s(1.55, 0.56), t2: s(1.25, 0.52), t3: s(1.05, 0.5),
      ear: s(3.3, 0.36), ear2: s(2.9, 0.34), droop: s(1.6, 0.9),
      lids: s(5, 1), jaw: s(5, 0.8), gx: s(6, 0.95), gy: s(6, 0.95),
      tag: s(1.8, 0.15), wag: s(1.5, 1), lean: s(1.8, 0.66), turn: s(1.45, 0.94, 1), turnHead: s(2.4, 0.9, 1), press: s(3.2, 0.42, 1), sad: s(1, 1), leanR: s(2.6, 0.7),
    };
    this.feet = {};
    for (const k of LEGS) this.feet[k] = { x: 0, y: 0, paw: 0, up: 0, ux: s(3.2, 0.8), uy: s(3.2, 0.74), turn: s(3.4, 0.7), size: s(2.4, 1, 1), step: null, swing: null };
    this.t = Math.random() * 9;
    this.round = Math.random();
    this.gait = "walk";
    this.pace = { beat: { ...GAITS.walk.beat }, stands: GAITS.walk.stands, far: 1, from: "walk", mix: 1 };
    this.going = 0; // 0: it stands, 1: it walks
    this.walking = false;
    this.wagging = 0;
    this.pose = pose;
    this.way = [];
    this.move = null;
    this.look = null;
    this.lid = 0;
    this.blinkAt = this.t + 1 + Math.random() * 3;
    this.wrap = 0;
    this.front = 0;
    this.mouth = null; // "ball", "toy", …: what it holds (draw.js)
    this.sleeps = false;
    this.happy = false; // its eyes are two bows
    this.aim(pose);
    this.rest();
  }

  // ---------- where it wants to be ----------
  aim(name) {
    this.pose = name;
    const p = poseOf(name);
    const own = this.b.poses?.[name] ?? {};
    const s = this.s;
    const v = (key, i, rest = 0) => (own[key] ?? p[key])?.[i] ?? rest;
    const fit = this.b.seatFit ?? 1;
    s.hx.to = v("hip", 0);
    // (Down on the ground is down on the ground, however long its legs are.)
    const deep = v("hip", 1);
    const drop = GROUND - 0.6 - (this.b.hip[1] + this.b.round[0]);
    s.hy.to = p.seat ? drop + (deep - 11) * 0.6 : deep * Math.min(1, drop / 11);
    s.low.to = v("back", 0) * (p.seat ? fit : 1);
    s.up.to = v("back", 1) * (p.seat ? fit : 1);
    s.neck.to = v("neck", 0);
    s.long.to = v("neck", 1);
    s.head.to = own.head ?? p.head ?? 0;
    const face = own.face ?? p.face ?? [1, 0];
    this.face = face;
    s.roll.to = p.roll ?? 0;
    s.plump.to = p.plump ?? 1;
    s.heel.to = p.heel ?? 0;
    s.flat.to = p.flat ?? 0;
    s.short.to = p.short ?? 1;
    s.arms.to = p.arms ?? 0;
    const tail = own.tail ?? p.tail ?? [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) s[`t${i}`].to = tail[i];
    if (p.wrap) this.wrapSoon = 0.34;
    else if (this.wrap) this.unwrapSoon = 0.2;
    s.ear.to = s.ear2.to = p.ears ?? 0;
    this.shut = p.lids ?? 0;
    this.front = p.front ?? 0;
    for (const k of LEGS) {
      const f = this.feet[k];
      const up = own.up?.[k] ?? p.up?.[k];
      const size = p.small?.[k] ?? 1;
      f.size.to = size;
      f.turn.to = p.paws?.[k] ?? 0;
      if (up) {
        // Off the ground: from where it stood, on a spring.
        if (!f.up) (f.up = 1), (f.ux.at = f.x - this.s.hx.at), (f.uy.at = f.y - this.s.hy.at * 0.4), (f.ux.v = f.uy.v = 0), (f.step = f.swing = null);
        f.ux.to = up[0];
        f.uy.to = up[1];
      } else {
        const want = (own.feet?.[k] ?? p.feet?.[k] ?? 0) * (this.b.step ?? 1);
        if (f.up) (f.up = 0), (f.x = f.ux.at + this.s.hx.at), (f.y = f.uy.at + this.s.hy.at * 0.4), (f.step = { from: f.x, high: name === "land" && k[0] === "f" ? 0 : f.y, t: 0, ms: 0.16, land: true, flat: name === "land" });
        f.want = want;
      }
    }
  }

  /** On its way to `name`. `quick`: without the way (a jump, being picked up). */
  go(name, { quick = false } = {}) {
    const last = this.way.length ? this.way.at(-1)[0] : this.pose;
    if (last === name) return;
    this.way = quick ? [[name, 0]] : wayTo(this.pose, name);
    this.next();
  }
  next() {
    const one = this.way.shift();
    if (!one) return;
    this.wait = one[1] / 1000;
    this.kick(this.pose, one[0]);
    this.aim(one[0]);
    if (!one[1]) this.way.length = 0;
  }
  /** Where it's going to be once it's there. */
  get end() {
    return this.way.length ? this.way.at(-1)[0] : this.pose;
  }
  /** What's loose hears of it first the wrong way round. */
  kick(from, to) {
    const s = this.s;
    if (to === "land") (s.press.v -= 2.4), (s.ear.v -= 200), (s.tag.v += 240), (s.head.v += 60);
    if (to === "sit") (s.ear.v += 60), (s.press.v -= 0.7);
    if (to === "rise") (s.head.v += 50), (s.ear.v -= 60);
    if (to === "held") (s.tag.v += 220), (s.t0.v -= 160);
    if (to === "drop") s.ear.v -= 90;
  }

  /** Straight there: for pictures, and for the first moment. */
  rest() {
    for (const s of Object.values(this.s)) (s.at = s.to), (s.v = 0);
    this.s.yaw.at = this.s.yaw.to = clamp(this.face?.[0] ?? 1, -1, 1);
    this.s.pitch.at = this.s.pitch.to = this.face?.[1] ?? 0;
    this.wrap = poseOf(this.pose).wrap ?? 0;
    this.wrapSoon = this.unwrapSoon = 0;
    this.s.lids.at = this.s.lids.to = this.sleeps ? 1 : this.shut;
    for (const k of LEGS) {
      const f = this.feet[k];
      for (const key of ["ux", "uy", "turn", "size"]) (f[key].at = f[key].to), (f[key].v = 0);
      f.step = f.swing = null;
      f.y = f.paw = 0;
      if (!f.up) f.x = f.want ?? 0;
    }
    this.way.length = 0;
    this.wait = 0;
    return this;
  }

  // ---------- going ----------
  /** The body has moved `by` (units, ahead) at `speed` units a second: the planted feet stay behind, the others hurry. */
  carry(by, speed) {
    const { pace: w } = this;
    if (!this.walking) {
      this.walking = true;
      // It begins with the foot that has the furthest to go.
      this.gait = "walk";
      for (const k of LEGS) (this.feet[k].step = null), (this.feet[k].swing = null), (w.beat[k] = GAITS.walk.beat[k]);
      Object.assign(w, { stands: GAITS.walk.stands, far: GAITS.walk.far, from: "walk", mix: 1 });
      this.round = 0.62;
    }
    this.speed = speed;
    const next = gaitFor(speed / this.b.stride, this.gait, this.cat);
    if (next !== this.gait) (w.from = this.gait), (w.mix = 0), (this.gait = next);
    const g = GAITS[next];
    const on = by / (this.b.stride * w.far);
    this.round = (this.round + on) % 1;
    // From one way of going into the next while it goes: each foot's beat moves over, never faster than the round itself.
    for (const k of LEGS) {
      const off = ((g.beat[k] - w.beat[k] + 1.5) % 1) - 0.5;
      w.beat[k] = (w.beat[k] + clamp(off, -on * 0.6, on * 0.6) + 1) % 1;
    }
    w.stands += clamp(g.stands - w.stands, -on * 0.5, on * 0.5);
    w.far += clamp(g.far - w.far, -on * 1.2, on * 1.2);
    w.mix = Math.min(1, w.mix + on * 1.6);
    for (const k of LEGS) if (!this.feet[k].up) this.feet[k].x -= by;
  }
  halt() {
    this.walking = false;
    this.speed = 0;
  }
  /** It turns round to face `dir` (1 or -1): its head first, then the body over four small steps. */
  turnTo(dir, { now = false } = {}) {
    const s = this.s;
    if (s.turn.to === dir && !now) return;
    s.turn.to = s.turnHead.to = dir;
    if (now) (s.turn.at = s.turnHead.at = dir), (s.turn.v = s.turnHead.v = 0);
    else {
      s.turn.v *= 0.3;
      s.ear.v += 40;
      s.tag.v += 160;
      this.patter = [...ORDER];
    }
  }
  /** How far on in turning round: 0 at rest, 1 halfway. */
  get turning() {
    return Math.min(1, Math.abs(this.s.turn.to - this.s.turn.at));
  }

  doMove(name, { again = 1 } = {}) {
    const one = MOVES[name];
    if (!one) return 0;
    this.move = { name, one, t: 0, ms: one.ms / 1000, again };
    this.cut = null;
    this.said = null;
    if (one.pose) this.go(one.pose);
    return one.ms * again;
  }
  endMove() {
    if (!this.move) return;
    const { one } = this.move;
    this.dropMove();
    if (one.pose && this.end === one.pose && one.then !== null) this.go(one.then ?? homeOf(one.pose));
  }

  /** Something else comes up in the middle of it: what its head and back were just doing fades within a tenth of a second. */
  dropMove() {
    this.move = null;
    if (this.now) this.cut = { now: this.now, left: 1 };
  }

  /** `x` ahead (1) or behind (-1), `y` up (1) or down (-1); null: at nothing. `near`: it turns its head too. */
  lookAt(at) {
    this.look = at;
  }

  fading(dt) {
    if (!this.cut || (this.cut.left -= dt * 8) <= 0) return (this.cut = null);
    const out = {};
    for (const key of ["hip", "back", "neck", "head"]) {
      const was = this.cut.now[key];
      if (was != null) out[key] = Array.isArray(was) ? was.map((v) => v * this.cut.left) : was * this.cut.left;
    }
    return out;
  }
  step(dt) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    const { s, cat } = this;
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.next();
    if (this.wrapSoon > 0 && (this.wrapSoon -= dt) <= 0) this.wrap = 1;
    if (this.unwrapSoon > 0 && (this.unwrapSoon -= dt) <= 0) this.wrap = 0;

    // --- what it looks at: eyes, then head, then neck
    const m = this.move;
    const now = (this.now = m ? moveAt(m.one, m.t / m.ms) : this.fading(dt));
    const asleep = (this.shut || this.sleeps) && !now?.awake;
    const look = asleep ? null : this.look;
    s.gx.to = clamp((look ? look.x * 2 : 0) + (now?.eyes?.[0] ?? 0), -2.1, 2.1);
    s.gy.to = clamp((look ? -look.y * 1.7 : 0) + (now?.eyes?.[1] ?? 0), -1.7, 1.6);
    const late = (this.lookT = look ? Math.min(1, (this.lookT ?? 0) + dt * 7) : 0);
    const turned = this.face[0] !== 1;
    s.yaw.to = turned ? this.face[0] : look ? mix(1, look.x < -0.55 ? -1 : clamp(0.45 + look.x * 0.75, -0.2, 1.15), late) : 1;
    s.pitch.to = this.face[1] + (look ? -look.y * 0.8 * late : 0);
    if (now?.yaw != null) (s.yaw.to = now.yaw), (s.pitch.to = now.pitch);

    // (It begins once it sits or lies the way it needs to.)
    if (m && !(this.wait > 0) && (!m.one.pose || (m.ready = (m.ready ?? 0.16) - dt) < 0)) {
      m.t += dt;
      if (m.t >= m.ms) {
        if (m.one.hold) m.t -= m.ms;
        else if (--m.again > 0) m.t = 0;
        else this.endMove();
      }
    }

    const n = dt > 0.02 ? 3 : 2;
    const h = dt / n;
    const was = s.hy.v + s.up.v * 0.1;
    for (let i = 0; i < n; i++) for (const key in s) s[key].step(h);
    const jolt = clamp((s.hy.v + s.up.v * 0.1 - was) / Math.max(0.001, dt), -900, 900);
    s.ear.v += jolt * 0.24 * dt * 6;
    s.ear2.to = s.ear.to;
    s.ear2.v += (s.ear.at - s.ear2.at) * 70 * dt;
    s.tag.v += clamp(jolt * 0.3 - s.up.v * 0.9 - s.lean.v * 3, -400, 400) * dt * 5;

    this.going = clamp(this.going + (this.walking ? dt * 6 : -dt * 5), 0, 1);
    this.stepFeet(dt, h, n);

    // --- blinking, never in time with anything
    const b = (this.t - this.blinkAt) / (1 + 1.7 * s.sad.at); // (slower when it isn't well)
    if (b > 0) {
      this.lid = b < 0.07 ? b / 0.07 : b < 0.11 ? 1 : Math.max(0, 1 - (b - 0.11) / 0.11);
      if (b > 0.23) {
        this.blinkAt = this.t + (this.twice ? 2.2 + Math.random() * 5 : Math.random() < 0.2 ? 0.05 : 1.8 + Math.random() * 4.6);
        this.twice = !this.twice && this.blinkAt - this.t < 0.1;
      }
    } else this.lid = 0;
    s.lids.to = this.sleeps ? 1 : this.shut;
    this.wagging += dt * (cat ? 0.36 + s.wag.at * 0.5 : 1.6 + s.wag.at * 1.9);
  }

  stepFeet(dt, h, n) {
    const { feet, walking } = this;
    const gait = GAITS[this.gait];
    const { beat, stands, far } = this.pace;
    const goes = this.b.stride * far * stands;
    let lifted = 0;
    for (const k of LEGS) if (feet[k].step || feet[k].swing) lifted++;
    const free = poseOf(this.pose).up;
    if (walking || free) this.patter = null;
    for (const k of ORDER) {
      const f = feet[k];
      for (let i = 0; i < n; i++) f.turn.step(h), f.size.step(h);
      if (f.up) {
        for (let i = 0; i < n; i++) f.ux.step(h), f.uy.step(h);
        f.paw = 0;
        continue;
      }
      if (walking) {
        f.step = null;
        const p = (this.round + 1 - beat[k]) % 1;
        const at = (p - stands) / (1 - stands);
        // (A foot that would be nearly down already as it sets off just stays where it is.)
        if (at > 0.78 && !f.swing) f.waits = true;
        if (at < 0) f.waits = false;
        if (at < 0 || f.waits) {
          f.swing = null;
          // (Standing: carry() has taken it back with the ground. Its heel comes up last.)
          const u = p / stands;
          f.paw = u > 0.84 && u < 1 ? (u - 0.84) * 90 : f.paw * 0.7;
          f.y *= 0.5;
        } else {
          f.swing ??= { from: f.x, high: f.y, at };
          const on = clamp((at - f.swing.at) / (1 - f.swing.at), 0, 1);
          const [x, y, paw] = swing(on);
          f.x = mix(f.swing.from, goes / 2, x);
          f.y = y * gait.up * (this.b.lift ?? 1) + f.swing.high * (1 - on);
          f.paw = paw;
        }
        continue;
      }
      if (f.swing) (f.step = { from: f.x, high: f.y, t: 0, ms: 0.13, land: true }), (f.swing = null);
      const want = f.want ?? 0;
      if (!f.step) f.y *= 0.6;
      // Turning round it goes on small steps, one paw after the other, two at most in the air.
      if (!f.step && lifted < 2 && this.patter?.[0] === k) {
        this.patter.shift();
        f.step = { from: f.x, t: 0, ms: 0.13, lift: 2.9 };
        lifted++;
      }
      if (f.step) {
        const one = f.step;
        // (Somewhere else now? On from where it is; nearly there it's put down first.)
        one.to ??= want;
        const e = ease(clamp(one.t, 0, 1));
        if (one.to !== want && e < 0.75) (one.from = (f.x - want * e) / (1 - e)), (one.to = want);
        one.t += dt / one.ms;
        const u = clamp(one.t, 0, 1);
        f.x = mix(one.from, one.to, ease(u));
        f.y = one.land ? one.high * (1 - u) * (1 - u * u) - (one.flat ? 0 : Math.sin(Math.PI * u) * 0.8) : -Math.sin(Math.PI * u) * one.lift;
        f.paw = (one.land ? 16 : 26) * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (u < 0.87 ? 1 : 0);
        if (u >= 1) (f.x = one.to), (f.step = null), (f.y = f.paw = 0);
      } else if (Math.abs(want - f.x) > 0.9 && (lifted < 2 || (lifted < 3 && Math.abs(want - f.x) > 9)) && !free) {
        const far = Math.abs(want - f.x);
        f.step = { from: f.x, t: 0, ms: 0.12 + Math.min(0.13, far * 0.01), lift: Math.min(3.4, 1.1 + far * 0.2) };
        lifted++;
      } else if (Math.abs(want - f.x) <= 0.9) f.x += (want - f.x) * Math.min(1, dt * 14);
      else f.paw = 0;
    }
  }

  /** Nothing moves but its breath: the loop may go slowly (engine/ticker.js). */
  get calm() {
    if (this.move || this.walking || this.going > 0 || this.wait > 0 || this.t > this.blinkAt - 0.05) return false;
    const { s, feet } = this;
    if (s.wag.to > 0.04 || s.wag.at > 0.04) return false;
    for (const key in s) if (!s[key].calm) return false;
    for (const k of LEGS) if (feet[k].step || (feet[k].up && !(feet[k].ux.calm && feet[k].uy.calm)) || !feet[k].size.calm) return false;
    return true;
  }

  // ---------- where its bones are ----------
  /** Everything draw.js needs of this moment. */
  bones() {
    const { b, s, cat, feet } = this;
    const m = this.now ?? {};
    const g = ease(this.going);
    let w = g ? carried(this.gait, this.round, cat) : null;
    if (w && this.pace.mix < 1) {
      const was = carried(this.pace.from, this.round, cat);
      for (const key in w) w[key] = mix(was[key], w[key], ease(this.pace.mix));
    }
    const go = (key) => (w ? w[key] * g : 0);
    const asleep = Boolean(this.sleeps);
    const breath = 0.5 - Math.cos((this.t * 6.28319) / (this.slow ? 6.4 : asleep ? 4.6 : 3.1)) / 2;
    const deep = (asleep ? 1.7 : 1) * (1 - 0.6 * g) * (this.pant ? 0.4 : 1);
    const pant = this.pant ? Math.sin(this.t * 21) * 0.5 : 0;
    const back = b.lively ?? 1;
    const sad = s.sad.at;

    // --- hips, back, chest
    const hip = [b.hip[0] + s.hx.at + go("x") + (m.hip?.[0] ?? 0) + s.lean.at * 1.2, b.hip[1] + s.hy.at + go("y") * back + (m.hip?.[1] ?? 0)];
    const lowDeg = b.back[0] + s.low.at + go("low") * back + (m.back?.[0] ?? 0) + s.lean.at * -2;
    const upDeg = b.back[1] + s.up.at + go("up") * back + (m.back?.[1] ?? 0) - sad * 4 + s.lean.at * -2;
    const plump = s.plump.at;
    const press = clamp(s.press.at, 0.8, 1.2);
    const mid = reach(hip, b.long[0] * s.short.at, lowDeg);
    const chest = reach(mid, b.long[1] * s.short.at, upDeg);
    const [r0, r1, r2, r3] = b.round;
    const floor = (p, r) => Math.min(p[1], GROUND + 0.4 - r);
    const air = b.soft ?? 0;
    const body = [
      [hip[0], floor(hip, r0 * plump), r0 * plump * (1 + 0.006 * breath * deep) * (2 - press)],
      [mid[0], floor(mid, r1 * plump) - 0.4 * breath * deep, r1 * plump * (1 + 0.024 * breath * deep + pant * 0.02)],
      [chest[0], floor(chest, r2 * plump) - 0.3 * breath * deep, r2 * plump * (1 + 0.016 * breath * deep) * (2 - press)],
    ];
    // --- neck and head
    const neckDeg = b.neck.at + s.neck.at + go("neck") + (m.neck?.[0] ?? 0) - sad * 26 + s.lean.at * -4;
    const neckLen = Math.max(2, b.neck.long + s.long.at + (m.neck?.[1] ?? 0));
    const from = [body[2][0] + b.neck.from[0], body[2][1] + b.neck.from[1]];
    const top = reach(from, neckLen, neckDeg);
    top[1] += 0.7 * breath * deep - Math.max(0, s.roll.at - 1) * (b.ears.high ?? 0);
    const tilt = s.head.at + go("head") + (m.head ?? 0) + sad * 9 + s.leanR.at + clamp(s.pitch.at * 6, -9, 9) + (this.look?.tilt ?? 0);
    const line = [...body, [top[0] - (cat ? 1 : 0.5), top[1] + 1, r3 + air]];

    // --- legs: a hip or a shoulder, a joint, a foot
    const roll = s.roll.at;
    const side = Math.cos(clamp(roll, 0, 2) * 90 * RAD); // 1: legs under it, 0: towards you, -1: up
    const legs = {};
    for (const k of LEGS) {
      const l = b.legs[k];
      const f = feet[k];
      const hind = k[0] === "b";
      const at = hind ? body[0] : body[2];
      const deg = (hind ? lowDeg - b.back[0] : upDeg - b.back[1]) * (hind ? 0.35 : 0.55);
      const [ox, oy] = [l.hip[0], l.hip[1] * side];
      const c = Math.cos(deg * RAD), sn = Math.sin(deg * RAD);
      const from2 = [at[0] + ox * c + oy * sn, at[1] - ox * sn + oy * c];
      const foot = f.up ? [l.x + f.ux.at + s.hx.at, GROUND + f.uy.at + (roll > 0.02 ? 0 : s.hy.at * 0.4)] : [l.x + f.x, GROUND + f.y];
      const extra = m[k];
      if (extra) (foot[0] += extra[0]), (foot[1] += extra[1]);
      let paw = f.paw + f.turn.at + (extra?.[2] ?? 0);
      // The wrist is over the paw; a paw that hangs hangs from it.
      const high = hind ? mix(5.6, 4.2, s.heel.at) : mix(5.6, 3.4, s.arms.at);
      const back2 = hind ? -3.4 * s.heel.at : -2.6 * s.arms.at * (f.up ? 0 : 1);
      // (Heel up: it stands on its toes, so the whole paw goes up a little.)
      const tip = Math.sin(clamp(paw, -90, 90) * RAD);
      if (!f.up && tip > 0) foot[1] -= tip * 3.4;
      const [pc, ps] = [Math.cos(paw * RAD), Math.sin(paw * RAD)];
      const wrist = [foot[0] + back2 * pc + high * ps, foot[1] + back2 * ps - high * pc];
      if (f.up) {
        // A leg in the air is as long as it is: what it can't reach the body leans towards.
        const [dx, dy] = [wrist[0] - from2[0], wrist[1] - from2[1]];
        const over = Math.hypot(dx, dy) / ((l.bones[0] + l.bones[1]) * 1.06);
        if (over > 1) for (const p of [wrist, foot]) (p[0] -= dx * (1 - 1 / over)), (p[1] -= dy * (1 - 1 / over));
      }
      const bones = bend(from2, wrist, l.bones[0], l.bones[1], hind ? 1 : -1);
      const joint = roll > 0.3 ? bones.joint : [bones.joint[0], Math.min(bones.joint[1], GROUND - 3.6)];
      legs[k] = { from: from2, joint, wrist, foot, paw, high, size: clamp(f.size.at, 0, 1.1), long: bones.long, heel: hind ? s.heel.at : 0 };
    }

    // --- the tail: four parts, each a little later than the one before
    const T = b.tail;
    const wag = s.wag.at;
    const swingAt = this.wagging * 6.28319;
    const rootDeg = lowDeg - b.back[0];
    const root = [body[0][0] - Math.cos((rootDeg - (T.on ?? 20)) * RAD) * r0 * 0.82, body[0][1] + Math.sin((rootDeg - (T.on ?? 20)) * RAD) * r0 * 0.82];
    const tail = [root];
    let deg = 0;
    const lies = this.wrap ? WRAPPED : T.flat ?? (cat ? [-14, 2, 14, 34] : [-16, -4, 8, 16]);
    const flat = this.wrap ? 1 : s.flat.at * (1 - (T.stiff ?? 0));
    const loose = 1 - (T.stiff ?? 0);
    const down = sad * (cat ? 30 : 46);
    for (let i = 0; i < 4; i++) {
      const own = m.tail?.[i] ?? 0;
      const life = cat
        ? (3 + 7 * i * 0.4) * Math.sin(swingAt - i * 0.95) * (0.5 + wag * 1.7) + g * (2.5 + i) * Math.sin(6.28319 * this.round - i * 0.8)
        : (i ? 9 : 17) * wag * Math.sin(swingAt * 1.7 - i * 0.55) + g * (3 + i * 1.5) * Math.sin(6.28319 * 2 * this.round - i * 0.9);
      const wrap = this.wrap ? 0.25 : 1;
      deg = mix(T.deg[i] + s[`t${i}`].at * loose, lies[i] + (this.wrap ? 0 : rootDeg * (i ? 0 : 0.2)), flat) + (life * loose * wrap + own * loose + (w ? go("tail") * (0.4 + i * 0.3) + (cat && this.pose !== "stalk" ? UP[i] * g * (1 - sad) * (this.gait === "run" ? 0.2 : 1) * (1 - (this.low ?? 0)) : 0) : 0)) - (i ? down * 0.35 : down) * loose * (this.wrap ? 0 : 1) - (this.wrap ? 0 : rootDeg * (1 - flat) * 0.5 * (i ? 0.4 : 1));
      const from2 = tail.at(-1);
      const p = [from2[0] - Math.cos(deg * RAD) * T.long[i], from2[1] - Math.sin(deg * RAD) * T.long[i]];
      const r = T.round[i + 1];
      if (!this.airborne && p[1] > GROUND + 0.2 - r) p[1] = GROUND + 0.2 - r;
      tail.push(p);
    }

    // --- the face
    const lidMove = m.lids ?? 0;
    const lids = clamp(Math.max(this.lid, s.lids.at, lidMove, sad * 0.22), 0, 1);
    return {
      line, legs, tail, wrap: this.wrap, front: this.front || m.front, lowDeg, upDeg, roll, press,
      head: { at: top, tilt, yaw: s.yaw.at, pitch: clamp(s.pitch.at, -1.4, 1.4), gx: s.gx.at, gy: s.gy.at, lids, wink: m.wink ?? 0, happy: (this.happy || m.happy) && lids < 0.6, jaw: clamp(Math.max(s.jaw.at, m.jaw ?? 0, this.pant ? 0.62 + pant * 0.16 : 0), 0, 1.4), tongue: m.tongue ?? (this.pant ? 1 : 0), sad, snout: m.snout ?? 0, ear: s.ear.at + go("ears") + (m.ears?.[0] ?? 0) + sad * 40, ear2: s.ear2.at + go("ears") * 0.85 + (m.ears?.[1] ?? m.ears?.[0] ?? 0) + sad * 40 },
      tag: clamp(s.tag.at + go("ears") * 0.5, -50, 50),
      turn: s.turn.at, turnHead: s.turnHead.at,
      breath,
    };
  }
}
export { POSES };
