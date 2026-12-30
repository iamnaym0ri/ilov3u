// The cat's skeleton at work: where its bones are at this moment, and how they get from one pose to the next.
//
// A pose (poses.js) is only where the bones want to be. Each angle goes there on a spring of its own, from wherever it is: the hips
// first, the back, the neck and the head after them, ears, whiskers and tail last, the tip of the tail last of all. So nothing ever
// jumps, and everything follows a moment later. Between two poses lies a way (wayTo): nobody goes from lying to standing in one.
// A foot that stands on the ground stays on that very spot while the body moves over it; one that has to be elsewhere is
// lifted, carried and set down there. Walking (gaits.js), breath, and what it does now and then (moves.js) lie on top.
//
// And some of it lives by itself: its ears turn after something you don't hear, its tail thinks for a while and rests again.
// Units are the drawing's own (one sheet with the little ones of the Us page: the ground at 86, looking right). No page in here.
import { RAD, bend, clamp, ease, mix, reach } from "../bones.js";
import { GAITS, carried, gaitFor, swing } from "./gaits.js";
import { POSES, homeOf, poseOf, wayTo } from "./poses.js";
import { MOVES, moveAt } from "./moves.js";

export const GROUND = 86;
export const LEGS = ["bf", "ff", "bn", "fn"];
const ORDER = ["bn", "ff", "bf", "fn"];
export const TAIL = 6; // parts of a tail
/** There it's after something: wide eyes, whiskers ahead. */
const HUNTS = new Set(["stalk", "crouch", "pin", "leap", "snatch", "reach", "bow"]);
const CREEPS = new Set(["stalk", "crouch", "pin"]);
/** And there it's at peace: narrow ones. */
const RESTS = new Set(["loaf", "chin", "curl", "side", "back"]);
const rnd = (a, b) => a + Math.random() * (b - a);

const FASTEST = { head: 540, neck: 440, low: 340, up: 380, roll: 9 };

class Spring {
  constructor(at, beats, still) {
    this.at = this.to = at;
    this.v = 0;
    this.k = (beats * 6.28319) ** 2;
    this.c = 2 * still * beats * 6.28319;
  }
  step(dt) {
    const off = this.to - this.at, { v } = this;
    // (There, and quiet: most of them are, most of the time.)
    if (off < 1e-4 && off > -1e-4 && v < 1e-3 && v > -1e-3) return void ((this.at = this.to), (this.v = 0));
    this.v = v + (off * this.k - v * this.c) * dt;
    this.at += this.v * dt;
  }
  get calm() {
    return Math.abs(this.to - this.at) < 0.04 && Math.abs(this.v) < 0.2;
  }
}

/** `breed`: breeds.js. */
export class Rig {
  constructor(breed, pose = "sit") {
    this.b = breed;
    this.cat = true;
    const s = (beats, still = 0.84, at = 0) => new Spring(at, beats, still);
    this.s = {
      hx: s(2.3), hy: s(2.4, 0.8), low: s(2.2), up: s(2),
      neck: s(1.9), long: s(1.9), head: s(2, 0.66), yaw: s(2.1, 0.9, 1), pitch: s(2.4, 0.85),
      roll: s(1.4, 0.9), plump: s(1.6, 0.9, 1), short: s(1.8, 0.9, 1), heel: s(3, 1), arms: s(3, 1), tuck: s(2.2, 1),
      ear: s(3.6, 0.42), ear2: s(3.2, 0.4), sw: s(2.6, 0.9), sw2: s(2.6, 0.9), whisk: s(2.8, 0.5), sway: s(1.5, 0.3),
      lids: s(4.6, 1), smile: s(4.2, 1), pupil: s(1.5, 1, 0.55), jaw: s(5, 0.8), gx: s(6, 0.95), gy: s(6, 0.95),
      tag: s(1.8, 0.15), wag: s(1.5, 1), tl: s(0.7, 1), lean: s(1.8, 0.66), turn: s(1.4, 0.96, 1), turnHead: s(2.3, 0.92, 1), press: s(3.2, 0.42, 1), sad: s(1, 1), leanR: s(2.2, 0.78), arch: s(1.6, 0.8), bump: s(1.8, 0.75), puff: s(1.8, 0.6),
    };
    for (let i = 0; i < 4; i++) (this.s[`f${i}`] = s(1.9, 0.92, 1)), (this.s[`g${i}`] = s(1.9, 0.92, 1)); // how full it is there: belly and back
    // The tail: where the pose wants it (p), and what swings on top of that (t). Each part is slower than the one before.
    for (let i = 0; i < TAIL; i++) (this.s[`p${i}`] = s(1.75 - i * 0.16, 0.74 - i * 0.03)), (this.s[`t${i}`] = s(1.9 - i * 0.12, 0.42 - i * 0.02));
    this.all = Object.values(this.s);
    const row = (key, n) => Array.from({ length: n }, (_, i) => this.s[key + i]);
    this.rows = { f: row("f", 4), g: row("g", 4), p: row("p", TAIL), t: row("t", TAIL) };
    this.feet = {};
    for (const k of LEGS) this.feet[k] = { x: 0, y: 0, paw: 0, up: 0, ux: s(3, 0.86), uy: s(3, 0.82), turn: s(3.2, 0.8), size: s(2.4, 1, 1), step: null, swing: null };
    this.t = Math.random() * 9;
    this.round = Math.random();
    this.gait = "walk";
    this.pace = { beat: { ...GAITS.walk.beat }, stands: GAITS.walk.stands, far: 1, from: "walk", mix: 1 };
    this.going = 0; // 0: it stands, 1: it walks
    this.walking = false;
    this.wagging = Math.random();
    this.pose = pose;
    this.way = [];
    this.move = null;
    this.look = null;
    this.lid = 0;
    this.blinkAt = this.t + 1 + Math.random() * 3;
    this.tailAt = this.t + rnd(0.4, 3);
    this.earAt = this.t + rnd(1, 5);
    this.front = 0;
    this.mouth = null; // "yarn", "mouse", …: what it holds (draw.js)
    this.sleeps = false;
    this.happy = false; // its eyes are two bows
    this.aim(pose);
    this.rest();
  }

  // ---------- where it wants to be ----------
  aim(name) {
    this.pose = name;
    const p = poseOf(name);
    const own = this.b.poses?.[name] ?? this.b.poses?.[p.of] ?? {};
    const mine = this.b.poses?.[name] ?? {};
    const s = this.s;
    const v = (key, i, rest = 0) => (mine[key] ?? p[key])?.[i] ?? rest;
    const more = (key, i) => mine[`${key}More`]?.[i] ?? 0;
    s.hx.to = v("hip", 0) + more("hip", 0);
    // (Down on the ground is down on the ground, however long its legs are.)
    const deep = v("hip", 1) + more("hip", 1);
    const drop = GROUND - 0.6 - (this.b.hip[1] + this.b.round[0][0]);
    s.hy.to = p.seat ? drop + deep : deep * Math.min(1.1, drop / 11.6);
    s.low.to = v("back", 0) + more("back", 0);
    s.up.to = v("back", 1) + more("back", 1);
    s.neck.to = v("neck", 0) + more("neck", 0);
    s.long.to = v("neck", 1) + more("neck", 1);
    s.head.to = mine.head ?? p.head ?? 0;
    this.face = mine.face ?? p.face ?? [1, 0];
    s.roll.to = p.roll ?? 0;
    s.plump.to = p.plump ?? 1;
    s.heel.to = p.heel ?? 0;
    s.short.to = p.short ?? 1;
    s.arms.to = p.arms ?? 0;
    s.tuck.to = p.tuck ?? 0;
    const fat = mine.fat ?? p.fat;
    for (let i = 0; i < 4; i++) (s[`f${i}`].to = fat?.[i]?.[0] ?? 1), (s[`g${i}`].to = fat?.[i]?.[1] ?? 1);
    const tail = own.tail ?? p.tail ?? this.b.tail.stand;
    for (let i = 0; i < TAIL; i++) s[`p${i}`].to = tail[i];
    s.ear.to = s.ear2.to = p.ears ?? 0;
    this.shut = p.lids ?? 0;
    this.front = p.front ?? 0;
    for (const k of LEGS) {
      const f = this.feet[k];
      const up = mine.up?.[k] ?? p.up?.[k];
      f.size.to = p.small?.[k] ?? 1;
      f.turn.to = p.paws?.[k] ?? 0;
      if (up) {
        // Off the ground: from where it stood, on a spring.
        if (!f.up) (f.up = 1), (f.since = 0), (f.ux.at = f.x - s.hx.at), (f.uy.at = f.y - s.hy.at * 0.4), (f.ux.v = f.uy.v = 0), (f.turn.at += f.paw), (f.paw = 0), (f.step = f.swing = null);
        f.ux.to = up[0];
        f.uy.to = up[1];
      } else {
        const want = (mine.feet?.[k] ?? p.feet?.[k] ?? 0) * (this.b.step ?? 1);
        if (f.up) (f.up = 0), (f.x = f.ux.at + s.hx.at + (f.short?.[0] ?? 0)), (f.y = Math.min(0, f.uy.at + s.hy.at * 0.4 + (f.short?.[1] ?? 0))), (f.short = null), (f.step = { from: f.x, high: name === "land" && k[0] === "f" && f.y > -3 ? 0 : f.y, t: 0, ms: name === "land" ? 0.14 : 0.24, land: true, flat: name === "land" });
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
    if (to === "land") (s.press.v -= 2.2), (s.ear.v += 120), (s.tag.v += 240), (s.whisk.v += 9), (s.sway.v += 9), (s.t4.v += 160), (s.t5.v += 260);
    if (to === "sit") (s.ear.v += 40), (s.press.v -= 0.5), (s.sway.v += 4);
    if (to === "rise") (s.head.v += 34), (s.ear.v -= 40);
    if (to === "held") (s.tag.v += 220), (s.t0.v -= 120), (s.sway.v -= 8);
    if (to === "drop") s.ear.v -= 60;
    if (to === "leap") (s.whisk.v -= 6), (s.sway.v -= 7);
  }

  /** Straight there: for pictures, and for the first moment. */
  rest() {
    for (const s of Object.values(this.s)) (s.at = s.to), (s.v = 0);
    const { s } = this;
    s.yaw.at = s.yaw.to = clamp(this.face?.[0] ?? 1, -1, 1);
    s.pitch.at = s.pitch.to = this.face?.[1] ?? 0;
    s.lids.at = s.lids.to = this.sleeps ? 1 : this.shut;
    s.smile.at = s.smile.to = this.happy ? 1 : 0;
    s.pupil.at = s.pupil.to = this.wide();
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
    // (One change after the other: in the middle of the first there's no second.)
    const next = w.mix < 1 ? this.gait : gaitFor(speed / this.b.stride, this.gait);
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
    if (this.walking) (this.s.sway.v += Math.min(10, (this.speed ?? 0) * 0.08)), (this.s.t3.v -= Math.min(120, (this.speed ?? 0) * 0.9)), (this.s.t5.v -= Math.min(200, (this.speed ?? 0) * 1.4));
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
      s.ear.v += 30;
      s.tag.v += 160;
      s.whisk.v -= 4;
      s.sway.v += 6;
      s.t4.v -= 90;
      s.t5.v -= 160;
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
    if (this.move) this.dropMove();
    this.move = { name, one, t: 0, ms: one.ms / 1000, again };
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

  /** Something else comes up in the middle of it: what all of it was just doing fades within a fifth of a second. */
  dropMove() {
    this.move = null;
    if (this.now) this.cut = { now: this.now, left: 1 };
  }

  /** `x` ahead (1) or behind (-1), `y` up (1) or down (-1); null: at nothing. `near`: it turns its head too. */
  lookAt(at) {
    this.look = at;
  }

  /** What was cut short, less and less of it, under whatever has come up since. */
  fading(now, dt) {
    if (!this.cut) return now;
    if ((this.cut.left -= dt * 5) <= 0) return (this.cut = null), now;
    const e = ease(this.cut.left);
    const out = { ...now };
    for (const key in this.cut.now) {
      const was = this.cut.now[key];
      if (typeof was === "number" && key !== "yaw" && key !== "pitch") out[key] = (now?.[key] ?? 0) + was * e;
      else if (Array.isArray(was)) out[key] = was.map((v, i) => (now?.[key]?.[i] ?? 0) + v * e);
    }
    return out;
  }
  /** How wide its pupils want to be: 0 a slit, 1 a full moon. */
  wide() {
    if (this.hunt || HUNTS.has(this.pose)) return 1;
    if (this.happy || this.sleeps || this.purrs) return 0.18;
    return RESTS.has(this.pose) ? 0.42 : (this.dark ? 0.86 : 0.62) + 0.2 * this.s.sad.at;
  }
  step(dt) {
    dt = Math.min(dt, 0.05);
    this.t += dt;
    const { s } = this;
    if (this.wait > 0 && (this.wait -= dt) <= 0) this.next();

    // --- what it looks at: eyes, then head, then neck
    const m = this.move;
    const now = (this.now = this.fading(m ? moveAt(m.one, m.t / m.ms) : null, dt));
    const asleep = (this.shut || this.sleeps) && !now?.awake;
    const look = asleep ? null : this.look;
    s.gx.to = clamp((look ? look.x * 2 : 0) + (now?.eyes?.[0] ?? 0), -2.1, 2.1);
    s.gy.to = clamp((look ? -look.y * 1.7 : 0) + (now?.eyes?.[1] ?? 0), -1.7, 1.6);
    const late = (this.lookT = look ? Math.min(1, (this.lookT ?? 0) + dt * 5) : 0);
    const turned = this.face[0] !== 1;
    s.yaw.to = turned ? this.face[0] : look ? mix(1, look.x < -0.55 ? -1 : clamp(0.45 + look.x * 0.75, -0.2, 1.15), ease(late)) : 1;
    s.pitch.to = this.face[1] + (look ? -look.y * 0.8 * ease(late) : 0);
    if (now?.yaw != null) (s.yaw.to = now.yaw), (s.pitch.to = now.pitch);
    s.pupil.to = clamp(this.wide() + (now?.pupil ?? 0), 0, 1);
    s.smile.to = (this.happy || now?.happy) && !asleep ? 1 : 0;
    s.whisk.to = this.hunt || HUNTS.has(this.pose) ? 1 : this.pose === "eat" || this.pose === "sip" ? -0.6 : asleep ? -0.35 : -0.9 * s.sad.at;

    // (It begins once it sits or lies the way it needs to.)
    if (m && !(this.wait > 0) && (!m.one.pose || (m.ready = (m.ready ?? 0.2) - dt) < 0)) {
      m.t += dt;
      if (m.t >= m.ms) {
        if (m.one.hold) m.t -= m.ms;
        else if (--m.again > 0) m.t -= m.ms;
        else this.endMove();
      }
    }

    const n = dt > 0.02 ? 3 : 2;
    const h = dt / n;
    const was = s.hy.v + s.up.v * 0.1;
    const { all } = this;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < all.length; j++) all[j].step(h);
      // (However far it has to go, a head and a back only turn so fast.)
      for (const key in FASTEST) s[key].v = clamp(s[key].v, -FASTEST[key], FASTEST[key]);
    }
    const jolt = clamp((s.hy.v + s.up.v * 0.1 - was) / Math.max(0.001, dt), -900, 900);
    s.ear.v += jolt * 0.5 * dt;
    s.ear2.to = s.ear.to;
    s.ear2.v += (s.ear.at - s.ear2.at) * 60 * dt;
    s.whisk.v += jolt * 0.045 * dt;
    s.sway.v += clamp(jolt * 0.06 + s.turn.v * 4 - s.lean.v * 0.4, -60, 60) * dt;
    s.t4.v += clamp(s.p1.v * -1.1 - s.hy.v * 6, -500, 500) * dt * 2;
    s.t5.v += clamp(s.p2.v * -1.5 - s.hy.v * 9, -700, 700) * dt * 2;
    s.tag.v += clamp(jolt * 0.3 - s.up.v * 0.9 - s.lean.v * 3, -400, 400) * dt * 5;

    this.going = clamp(this.going + (this.walking ? dt * 5 : -dt * 4), 0, 1);
    // (Running its tail flies behind it: it goes up and down softly, whatever its legs decide.)
    this.flies = (this.flies ?? 0) + ((this.walking && this.gait === "run" ? 1 : 0) - (this.flies ?? 0)) * Math.min(1, dt * 7);
    // (Creeping it carries it low, and from creeping to crouching it stays there.)
    this.creeps = clamp((this.creeps ?? 0) + (CREEPS.has(this.pose) ? dt * 7 : -dt * 2.6), 0, 1);
    this.stepFeet(dt, h, n);
    this.ownLife(dt, asleep);
  }

  /** What nobody asked for: eyes that blink, ears that turn, a tail with thoughts of its own. */
  ownLife(dt, asleep) {
    const { s, t } = this;
    // --- blinking, never in time with anything
    const b = (t - this.blinkAt) / (1 + 1.7 * s.sad.at); // (slower when it isn't well)
    if (b > 0) {
      this.lid = b < 0.08 ? ease(b / 0.08) : b < 0.12 ? 1 : 1 - ease(clamp((b - 0.12) / 0.14, 0, 1));
      if (b > 0.27) {
        this.blinkAt = t + (this.twice ? 2.2 + Math.random() * 5 : Math.random() < 0.2 ? 0.05 : 1.8 + Math.random() * 4.6);
        this.twice = !this.twice && this.blinkAt - t < 0.1;
      }
    } else this.lid = 0;
    s.lids.to = this.sleeps ? 1 : this.shut;

    // --- its tail thinks for a few seconds, a slow wave that ends in the tip, and lies still again
    const wag = s.wag.at;
    if (t > this.tailAt) {
      const quiet = asleep || this.still;
      if (s.tl.to > 0 || quiet) (s.tl.to = 0), (this.tailAt = t + rnd(quiet ? 6 : 2.4, quiet ? 16 : 7));
      else (s.tl.to = rnd(0.45, 1)), (this.tailAt = t + rnd(2.6, 6));
      if (Math.random() < (quiet ? 0.5 : 0.45) && !this.still) (s.t5.v += rnd(240, 420) * (Math.random() < 0.7 ? 1 : -1)), (s.t4.v += rnd(60, 160));
    }
    this.wagging += dt * (0.3 + wag * 0.62);

    // --- and its ears hear something
    if (t > this.earAt) {
      const far = Math.random() < 0.45;
      const key = far ? "sw2" : "sw";
      if (s[key].to || s.sw.to || s.sw2.to) (s.sw.to = s.sw2.to = 0), (this.earAt = t + rnd(1.8, 7));
      else if (this.still) this.earAt = t + 9;
      else if (asleep || Math.random() < 0.34) (s[far ? "ear2" : "ear"].v += rnd(190, 300)), (this.earAt = t + rnd(asleep ? 6 : 2.4, asleep ? 18 : 8));
      else {
        s[key].to = rnd(0.55, 1) * (Math.random() < 0.72 ? 1 : -0.7);
        if (Math.random() < 0.3) s[far ? "sw" : "sw2"].to = s[key].to * 0.7;
        this.earAt = t + rnd(0.6, 2.2);
      }
    }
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
        f.since = Math.min(1, (f.since ?? 1) + dt * 7);
        for (let i = 0; i < n; i++) f.ux.step(h), f.uy.step(h);
        f.paw *= 0.7;
        continue;
      }
      if (walking) {
        f.step = null;
        const p = (this.round + 1 - beat[k]) % 1;
        const at = (p - stands) / (1 - stands);
        // (A foot that would be nearly down already as it sets off just stays where it is.)
        if (at > 0.78 && !f.swing) f.waits = true;
        if (at < 0) f.waits = false;
        const home = this.b.places?.[k] ?? 0;
        if (at < 0 || f.waits) {
          f.swing = null;
          // (Standing: carry() has taken it back with the ground. Its heel comes up last.)
          const u = p / stands;
          const to = u > 0.8 && u < 1 ? (u - 0.8) * 90 : 0;
          f.paw += (to - f.paw) * Math.min(1, dt * 26);
          f.y *= 0.5;
        } else {
          f.swing ??= { from: f.x, high: f.y, at, paw: f.paw };
          const on = clamp((at - f.swing.at) / (1 - f.swing.at), 0, 1);
          const [x, y, paw] = swing(on);
          f.x = mix(f.swing.from, goes / 2 + home, x);
          f.y = y * gait.up * (this.b.lift ?? 1) * (k[0] === "f" ? 1 : 0.86) + f.swing.high * (1 - on);
          f.paw = mix(f.swing.paw, paw, Math.min(1, on * 5));
        }
        continue;
      }
      if (f.swing) (f.step = { from: f.x, high: f.y, t: 0, ms: 0.15, land: true, paw: f.paw }), (f.swing = null);
      const want = f.want ?? 0;
      if (!f.step) f.y *= 0.6;
      // Turning round it goes on small steps, one paw after the other, two at most in the air.
      if (!f.step && lifted < 2 && this.patter?.[0] === k) {
        this.patter.shift();
        f.step = { from: f.x, t: 0, ms: 0.15, lift: 3.1 };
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
        const paw = (one.land ? 14 : 24) * Math.sin(Math.PI * Math.min(1, u * 1.12)) * (u < 0.89 ? 1 : 0);
        f.paw = mix(one.paw ?? 0, paw, Math.min(1, u * 4));
        if (u >= 1) (f.x = one.to), (f.step = null), (f.y = f.paw = 0);
      } else if (Math.abs(want - f.x) > 0.9 && (lifted < 2 || (lifted < 3 && Math.abs(want - f.x) > 9)) && !free) {
        const far2 = Math.abs(want - f.x);
        f.step = { from: f.x, t: 0, ms: 0.14 + Math.min(0.14, far2 * 0.011), lift: Math.min(3.6, 1.1 + far2 * 0.2) };
        lifted++;
      } else if (Math.abs(want - f.x) <= 0.9) f.x += (want - f.x) * Math.min(1, dt * 14);
      else f.paw *= 0.7;
    }
  }

  /** Nothing moves but its breath: the loop may go slowly (engine/ticker.js). */
  get calm() {
    if (this.move || this.cut || this.purrs || this.walking || this.going > 0 || this.wait > 0 || this.t > this.blinkAt - 0.1 || this.t > this.tailAt - 0.1 || this.t > this.earAt - 0.1) return false;
    const { s, feet } = this;
    if (s.wag.to > 0.04 || s.wag.at > 0.04 || s.tl.to > 0 || s.tl.at > 0.02) return false;
    for (const one of this.all) if (!one.calm) return false;
    for (const k of LEGS) if (feet[k].step || (feet[k].up && !(feet[k].ux.calm && feet[k].uy.calm)) || !feet[k].size.calm) return false;
    return true;
  }

  // ---------- where its bones are ----------
  /** Everything draw.js needs of this moment. */
  bones() {
    const { b, s, feet, rows } = this;
    const m = this.now ?? {};
    const g = ease(this.going);
    let w = g ? carried(this.gait, this.round) : null;
    if (w && this.pace.mix < 1) {
      const was = carried(this.pace.from, this.round);
      for (const key in w) w[key] = mix(was[key], w[key], ease(this.pace.mix));
    }
    const go = (key) => (w ? w[key] * g : 0);
    const asleep = Boolean(this.sleeps);
    const breath = 0.5 - Math.cos((this.t * 6.28319) / (this.slow ? 6.4 : asleep ? 4.8 : 3.4)) / 2;
    const deep = (asleep ? 1.7 : 1) * (1 - 0.6 * g) * (this.pant ? 0.4 : 1);
    const pant = this.pant ? Math.sin(this.t * 21) * 0.5 : 0;
    const lively = b.lively ?? 1;
    const sad = s.sad.at;
    const arch = s.arch.at + (m.arch ?? 0);
    const puff = Math.max(0, s.puff.at + (m.puff ?? 0));

    // --- hips, back, chest
    const hip = [b.hip[0] + s.hx.at + go("x") + (m.hip?.[0] ?? 0) + s.lean.at * 1.2, b.hip[1] + s.hy.at + go("y") * lively + (m.hip?.[1] ?? 0) - arch * 1.4];
    const lowDeg = b.back[0] + s.low.at + go("low") * lively + (m.back?.[0] ?? 0) + s.lean.at * -2 + arch * 13;
    const upDeg = b.back[1] + s.up.at + go("up") * lively + (m.back?.[1] ?? 0) - sad * 4 + s.lean.at * -2 - arch * 12;
    const plump = s.plump.at * (1 + 0.05 * puff);
    const press = clamp(s.press.at, 0.8, 1.2) + (this.purrs ? 0.008 * Math.sin(this.t * 140) : 0); // (purring: you feel it more than you see it)
    const short = s.short.at;
    const mid = reach(hip, b.long[0] * short, lowDeg);
    const chest = reach(mid, b.long[1] * short, upDeg);
    // On its side you see its belly, on its back that's on top: what's below and what's above change places.
    const over = clamp(s.roll.at, 0, 2) / 2;
    const fat = (i) => {
      const [f, g2] = b.round[i];
      const belly = f * rows.f[i].at, back = g2 * rows.g[i].at;
      return [mix(belly, back, over), mix(back, belly, over)];
    };
    const floor = (p, r) => Math.min(p[1], GROUND - 0.4 - r);
    const [f0, g0] = fat(0), [f1, g1] = fat(1), [f2, g2] = fat(2), [f3, g3] = fat(3);
    const line = [
      [hip[0], 0, f0 * plump * (1 + 0.006 * breath * deep) * (2 - press), g0 * plump],
      [mid[0], 0, f1 * plump * (1 + 0.026 * breath * deep + pant * 0.02), g1 * plump * (1 + 0.008 * breath * deep)],
      [chest[0], 0, f2 * plump * (1 + 0.018 * breath * deep) * (2 - press), g2 * plump * (1 + 0.006 * breath * deep) + (go("blade") + (m.blade ?? 0)) * (b.blade ?? 1)],
    ];
    line[0][1] = floor(hip, line[0][2]);
    line[1][1] = floor(mid, line[1][2]) - 0.4 * breath * deep;
    line[2][1] = floor(chest, line[2][2]) - 0.3 * breath * deep;
    // --- neck and head
    const bump = s.bump.at;
    const neckDeg = b.neck.at + s.neck.at + go("neck") + (m.neck?.[0] ?? 0) - sad * 26 + s.lean.at * -4 + bump * 12;
    const neckLen = Math.max(2, b.neck.long + s.long.at + (m.neck?.[1] ?? 0) + bump * 2.6);
    const from = [line[2][0] + b.neck.from[0], line[2][1] + b.neck.from[1]];
    const top = reach(from, neckLen, neckDeg);
    top[1] += 0.7 * breath * deep;
    const tilt = s.head.at + go("head") + (m.head ?? 0) + sad * 9 + s.leanR.at + clamp(s.pitch.at * (s.pitch.at < 0 ? 15 : 6), -15, 9) + (this.look?.tilt ?? 0);
    line.push([top[0] - 1, top[1] + 1, f3, g3]);

    // --- legs: a hip or a shoulder, a joint, a foot
    const roll = s.roll.at;
    const side = Math.cos(clamp(roll, 0, 2) * 90 * RAD); // 1: legs under it, 0: towards you, -1: up
    const legs = {};
    for (const k of LEGS) {
      const l = b.legs[k];
      const f = feet[k];
      const hind = k[0] === "b";
      const at = hind ? line[0] : line[2];
      const deg = (hind ? lowDeg - b.back[0] : upDeg - b.back[1]) * (hind ? 0.35 : 0.55);
      // (Sitting its thigh comes up beside it, round as an apple.)
      const [ox, oy] = [l.hip[0], (hind ? mix(l.hip[1], -1.6, s.heel.at) : l.hip[1]) * side];
      const c = Math.cos(deg * RAD), sn = Math.sin(deg * RAD);
      const from2 = [at[0] + ox * c + oy * sn, at[1] - ox * sn + oy * c];
      if (!hind && go("blade")) from2[1] -= go(k === "fn" ? "near" : "far") * 0.9;
      const foot = f.up ? [l.x + f.ux.at + s.hx.at, GROUND + f.uy.at + (roll > 0.02 ? 0 : s.hy.at * 0.4)] : [l.x + f.x, GROUND + f.y];
      const extra = m[k];
      if (extra) (foot[0] += extra[0]), (foot[1] += extra[1]);
      if (!f.up && foot[1] > GROUND) foot[1] = GROUND;
      const paw = f.paw + f.turn.at + (extra?.[2] ?? 0);
      const size = b.paw ?? 1;
      // The wrist is over the paw; a paw that hangs hangs from it. A hind leg stands on its toes, its heel behind them.
      const high = (hind ? mix(7.4, 4.6, s.heel.at) : mix(6.2, 4, s.arms.at)) * size;
      const back2 = (hind ? mix(-2.2, -4.2, s.heel.at) : -1.2 - 2 * s.arms.at * (f.up ? 0 : 1)) * size;
      // (Heel up: it stands on its toes, so the whole paw goes up a little.)
      const tip = Math.sin(clamp(paw, -90, 90) * RAD);
      if (!f.up && tip > 0) foot[1] -= tip * 3.6 * size;
      if (!f.up && tip < 0) foot[1] += tip * 1.6 * size;
      const [pc, ps] = [Math.cos(paw * RAD), Math.sin(paw * RAD)];
      const wrist = [foot[0] + back2 * pc + high * ps, foot[1] + back2 * ps - high * pc];
      if (f.up) {
        // A leg in the air is as long as it is: what it can't reach the body leans towards.
        const [dx, dy] = [wrist[0] - from2[0], wrist[1] - from2[1]];
        const over2 = Math.hypot(dx, dy) / ((l.bones[0] + l.bones[1]) * (hind ? 1.06 : 1.34)); // (a cat's arm comes a long way out of its shoulder)
        // (Not at once, when it has only just come off the ground; and where it really was it begins from when it goes down.)
        const less = over2 > 1 ? (1 - 1 / over2) * (f.since ?? 1) : 0;
        if (less) for (const p of [wrist, foot]) (p[0] -= dx * less), (p[1] -= dy * less);
        f.short = less ? [-dx * less, -dy * less] : null;
      }
      const bones = bend(from2, wrist, l.bones[0], l.bones[1], hind ? 1 : -1);
      // (A paw that passes close by its own shoulder has no side to bend to: there the joint goes the short way, not round.)
      const near = ease(clamp(1.35 - Math.hypot(wrist[0] - from2[0], wrist[1] - from2[1]) / ((l.bones[0] + l.bones[1]) * 0.5), 0, 1));
      if (near) for (const [i, to] of [from2[0] + (hind ? 0.55 : -0.45) * l.bones[0], from2[1] + 0.75 * l.bones[0] * side].entries()) bones.joint[i] = mix(bones.joint[i], to, near);
      const joint = [bones.joint[0], mix(Math.min(bones.joint[1], GROUND - 3.6), bones.joint[1], clamp((roll - 0.1) / 0.6, 0, 1))];
      // (Whichever way a leg folds, its joint gets there on a way you can follow.)
      const since = this.t - (f.seen ?? -9);
      if (since > 0 && since < 0.1) {
        const [dx, dy] = [joint[0] - f.knee[0], joint[1] - f.knee[1]], far = Math.hypot(dx, dy), most = 440 * since;
        if (far > most) (joint[0] = f.knee[0] + (dx * most) / far), (joint[1] = f.knee[1] + (dy * most) / far);
      }
      if (since > 0 || since < -1) (f.seen = this.t), (f.knee = joint);
      legs[k] = { from: from2, joint, wrist, foot, paw, size: clamp(f.size.at, 0, 1.1), long: bones.long, heel: hind ? s.heel.at : 0, up: f.up };
    }

    // --- the tail: six parts, each a little later than the one before
    const T = b.tail;
    const wag = s.wag.at;
    const swingAt = this.wagging * 6.28319;
    const tilted = lowDeg - b.back[0];
    const under = clamp((-s.p0.at - 30) / 40, 0, 1); // (round it to the front it begins low, and thin: it comes from behind)
    const rootAt = (tilted * (1 - under) - mix(T.on ?? 24, -14, under)) * RAD;
    const r0 = (line[0][2] + line[0][3]) / 2;
    const far = r0 * mix(0.86, 0.34, under);
    const tail = [[line[0][0] - Math.cos(rootAt) * far, line[0][1] + Math.sin(rootAt) * far + r0 * 0.2 * under]];
    // (What the pose hasn't said of its back: a step, a stretch, a finger on it. The tail stays more level than the hips.)
    const along = clamp(tilted - s.low.at, -30, 30) * -0.5;
    const thinks = s.tl.at * (1 - 0.6 * sad) + wag * 1.4;
    const walks = g * (1 - sad) * (1 - ease(this.creeps ?? 0));
    const flies = this.flies ?? 0;
    let deg = 0;
    let round = 0; // how far in front of it: then it's drawn over its legs
    for (let i = 0; i < TAIL; i++) {
      deg = rows.p[i].at;
      if (walks) deg = mix(deg, mix(T.walk[i], T.run[i], flies), walks);
      if (i && i < 4) round += deg;
      const life = (1.4 + 4.6 * i) * Math.sin(swingAt - i * 0.72) * thinks + g * (1.2 + i * 1.3) * Math.sin(6.28319 * this.round - i * 0.7);
      deg += rows.t[i].at + life + (m.tail?.[i] ?? 0) + go("tail") * (0.4 + i * 0.3) + along * (1 - i * 0.12) + arch * (i < 3 ? 14 : 6) - sad * (deg > -20 && deg < 120 ? 34 : 0) * (i < 3 ? 1 : 0.6);
      const last = tail[i];
      const p = [last[0] - Math.cos(deg * RAD) * T.long[i], last[1] - Math.sin(deg * RAD) * T.long[i]];
      const r = T.round[i + 1];
      if (!this.airborne && p[1] > GROUND + 0.2 - r) p[1] = GROUND + 0.2 - r;
      tail.push(p);
    }

    // --- the face
    const lidMove = m.lids ?? 0;
    const lids = clamp(Math.max(this.lid, s.lids.at + Math.min(0, lidMove), lidMove, sad * 0.2), 0, 1);
    const ears = go("ears") + sad * 40 + bump * 10;
    return {
      line, legs, tail, wrap: clamp((-round / 3 - 84) / 20, 0, 1), front: this.front || m.front, lowDeg, upDeg, roll, press, under,
      tuck: s.tuck.at,
      head: {
        at: top, tilt, yaw: s.yaw.at, pitch: clamp(s.pitch.at, -1.4, 1.4), gx: s.gx.at, gy: s.gy.at, lids, wink: m.wink ?? 0, smile: clamp(s.smile.at, 0, 1), pupil: clamp(s.pupil.at, 0, 1.05),
        jaw: clamp(Math.max(s.jaw.at, m.jaw ?? 0, this.pant ? 0.62 + pant * 0.16 : 0), 0, 1.4), tongue: m.tongue ?? (this.pant ? 1 : 0), sad, snout: m.snout ?? 0,
        ear: s.ear.at + ears + (m.ears?.[0] ?? 0), ear2: s.ear2.at + ears * 0.85 + (m.ears?.[1] ?? m.ears?.[0] ?? 0), sw: s.sw.at + (m.sw?.[0] ?? 0), sw2: s.sw2.at + (m.sw?.[1] ?? 0),
        whisk: s.whisk.at + (m.whisk ?? 0) + (m.snout ?? 0) * 0.3,
      },
      tag: clamp(s.tag.at + go("ears") * 0.5, -50, 50),
      turn: s.turn.at, turnHead: s.turnHead.at, sway: clamp(s.sway.at, -2.4, 2.4), puff,
      breath,
    };
  }
}
export { POSES };
