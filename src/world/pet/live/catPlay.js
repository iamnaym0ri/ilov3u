// What a cat plays: the red dot and the feather. Both are led by a finger; what they are and how they swing is play.js.
// It hunts the way cats do: after what runs away it runs, turning as it goes; what stays it creeps up on, a stretch at a time, and
// waits; its bottom wiggles; and then it leaps to where the thing is going to be. Sometimes that's wrong, and then nothing happened.
import { clamp } from "../body/bones.js";
import { G } from "./going.js";
import { enough } from "./play.js";

const between = (a, b) => a + Math.random() * (b - a);

/** Keeps its eyes on something that moves (`at()`: [x, y] on the screen): where it is, how fast it goes, how long it has been still. */
function follow(at) {
  const [x, y] = at();
  const it = { x, y, v: 0, up: 0, still: 0, t: null };
  it.look = (l) => {
    const [nx, ny] = at();
    const dt = it.t == null ? 0 : l.time - it.t;
    if (dt > 0.001) {
      const k = Math.min(1, dt * 14);
      it.v += ((nx - it.x) / dt - it.v) * k;
      it.up += ((ny - it.y) / dt - it.up) * k;
      it.still = Math.hypot(it.v, it.up) < 46 ? it.still + dt : 0;
    }
    (it.x = nx), (it.y = ny), (it.t = l.time);
    l.watch(nx, ny);
    return it;
  };
  return it;
}

/** Round, but never while it still runs: its speed goes the way it looks, so it would run backwards at once. It runs out first, on
 * the few px it needs for that, and then it turns. */
function* about(l, dir) {
  if (dir === l.dir) return;
  if (l.v > 14) {
    l.goal = { x: l.inside(l.x + l.dir * (l.v * 0.14 + 3)), max: Math.max(l.v, l.breed.stride * l.scale * 6), fast: true };
    yield () => !l.goal || l.v < 14;
  }
  l.goal = null;
  l.turn(dir);
}

/** From where it crouches onto `it`, that is: onto where it will be by then. True: its paws are on it. */
function* pounce(l, it, over = 0) {
  const { rig, scale: u } = l;
  const far = Math.abs(it.x - l.x);
  const rise = clamp(13 + far * 0.1 + over, 14, 120);
  const time = 2 * Math.sqrt((2 * rise) / G);
  const at = () => it.look(l).x + clamp(it.v * time * 0.8, -90, 90);
  yield* about(l, at() < l.x ? -1 : 1);
  const x = at(), dir = l.dir;
  l.jump(l.inside(x - dir * 25 * u), rise);
  while (l.air) (it.look(l), yield 15);
  rig.go("pin", { quick: true });
  yield 30;
  return Math.abs(it.look(l).x - (l.x + l.dir * 27 * u)) < 27 * u && l.room.floor - it.y < 42;
}

/** Where its paws are as it reaches up in the air, in units ahead of it and over the ground. */
const PAWS = [30, 48];
/** Off both feet at something that hangs up there. True: it had it, for a moment. */
function* snatch(l, it) {
  const { rig, scale: u } = l;
  const over = () => l.room.floor - it.y - PAWS[1] * u;
  yield* l.loads(Math.max(30, over()));
  it.look(l);
  const rise = clamp(over(), 20, 140);
  const at = () => it.look(l).x + clamp(it.v * Math.sqrt((2 * rise) / G) * 0.7, -50, 50);
  yield* about(l, at() < l.x ? -1 : 1);
  const x = at();
  l.jump(l.inside(x - l.dir * PAWS[0] * u), rise);
  yield 70;
  rig.go("snatch", { quick: true });
  yield () => l.vy > -80;
  it.look(l);
  return Math.abs(it.x - l.x - l.dir * PAWS[0] * u) < 26 && Math.abs(l.y - PAWS[1] * u - it.y) < 34;
}
function* down(l) {
  yield 70;
  if (l.air) l.rig.go("drop", { quick: true });
  yield () => !l.air;
}

/** Nothing under its paw. It looks, it looks round, and then it had only wanted to wash anyway. */
function* foolish(l) {
  const { rig } = l;
  yield* l.move("peekPaw");
  rig.hunt = false;
  rig.lookAt(null);
  if (Math.random() < 0.5) yield* l.move("doubt");
  else {
    yield* l.pose("sit");
    l.watchYou();
    yield 420;
    rig.lookAt(null);
    yield* l.move("lickNose");
  }
}

/** Creeps after the dot, wiggles, pounces, and looks for it under its paw. */
export function* laser(l) {
  const { rig, scale: u, breed } = l;
  const stride = breed.stride * u;
  rig.notice?.("call");
  yield* l.outOfBed();
  rig.sleeps = false;
  yield* l.toGround();
  const d = (l.toys.dot ??= { x: l.x + l.dir * 100, y: l.y - 6, on: false });
  const it = follow(() => [d.x, d.y]);
  let lost = 0; // how long it hasn't seen it (seconds)
  let catches = 0;
  let waits = 0; // until when it lies there without moving
  let creeps = 0; // until when it creeps on
  if (!d.on) yield* l.pose("sit");
  while (true) {
    rig.hunt = d.on;
    if (!d.on) {
      // Where did it go?
      if (!lost) (lost = l.time), (it.t = null), (l.goal = null);
      const gone = l.time - lost;
      if (gone > 0.5 && gone < 0.62) (rig.lookAt(null), rig.doMove("look"));
      if (gone > 3.4 && rig.end !== "sit") yield* l.pose("sit");
      if (gone > 14) return yield* enough(l);
      yield 90;
      continue;
    }
    lost = 0;
    it.look(l);
    const dir = it.x < l.x ? -1 : 1;
    const far = Math.abs(it.x - l.x);
    const high = l.room.floor - it.y;
    const fast = d.fast || Math.abs(it.v) > 230;
    if (high > 170) {
      // Too high for anybody: it sits up and follows it with its eyes.
      l.goal = null;
      if (rig.end !== "sit") rig.go("sit");
      if (dir !== l.dir && far > 34 * u) yield* about(l, dir);
      yield 60;
      continue;
    }
    if (high > 64 * u && far < 46 * u) {
      // Up the wall, and it's nearly there: on its back feet, or with a leap.
      yield* about(l, dir);
      l.goal = null;
      if (high < 96 * u) {
        rig.go("reach");
        yield 240;
        rig.doMove("dabUp");
        yield 360;
        rig.go("sit");
        yield 200;
      } else if (yield* snatch(l, it)) {
        l.say("caught", { throws: ++catches });
        yield* down(l);
        yield 160;
      } else yield* down(l);
      continue;
    }
    if (far > (fast ? 84 : 120) * u) {
      // After it, as fast as it goes. (Round it goes on the way: going.js.)
      if (rig.end !== "stand") rig.go("stand");
      l.goal = { x: l.inside(it.x + it.v * 0.12 - dir * 58 * u), max: stride * clamp(Math.abs(it.v) / stride + 2.4, far > 130 ? 5 : 2.4, 8), fast: true };
      yield 34;
      continue;
    }
    if (dir !== l.dir && far > 12 * u) {
      yield* about(l, dir);
      yield () => rig.turning < 0.5;
      continue;
    }
    if (far < 34 * u) {
      // Right before its paws: one, two, quick.
      l.goal = null;
      if (rig.end !== "crouch") rig.go("crouch");
      yield 90;
      rig.doMove(Math.random() < 0.5 ? "dab" : "dab2");
      yield 200;
      if (d.on && Math.abs(it.look(l).x - l.x) < 40 * u) {
        d.under = true;
        l.say("caught", { throws: ++catches });
        yield 330;
        yield* l.move("peekPaw");
        d.under = false;
      }
    } else if (fast) {
      // It shoots past: no time for anything.
      l.goal = null;
      yield* l.loads(8);
      if (yield* pounce(l, it)) (l.say("caught", { throws: ++catches }), (d.under = true));
      yield d.under ? 320 : 60;
      d.under = false;
      if (d.on && Math.abs(it.look(l).x - l.x) > 60 * u) continue; // (gone already: after it!)
    } else if (far > 72 * u) {
      // Low over the ground, one paw after the other, and between them it waits: has it noticed?
      if (rig.end !== "stalk") rig.go("stalk", { quick: true });
      if (l.time > waits && l.time > creeps) (creeps = l.time + between(0.45, 1.1)), (waits = creeps + (it.still > 0.3 ? between(0.15, 0.5) : 0));
      l.goal = l.time < creeps ? { x: l.inside(it.x - dir * 62 * u), max: stride * 1.3, fast: false } : null;
      yield 50;
      continue;
    } else {
      l.goal = null;
      rig.go("crouch");
      yield 130;
      it.look(l);
      if (it.still < 0.2 && d.on) {
        yield 60;
        if (Math.abs(it.x - l.x) > 76 * u) continue;
      }
      // Its bottom can't wait.
      const from = l.time, long = between(0.3, 0.95) / (breed.quick ?? 1);
      rig.doMove("wiggle", { again: 3 });
      while (d.on && l.time - from < long && Math.abs((it.look(l).x - l.x) * l.dir - 57 * u) < 33 * u && Math.abs(it.v) < 160) yield 30;
      if (rig.move?.name === "wiggle") rig.dropMove();
      if (!d.on || Math.abs((it.x - l.x) * l.dir - 57 * u) > 33 * u) continue; // (gone, or slipped past below it)
      if (yield* pounce(l, it, Math.max(0, high - 14 * u))) {
        l.say("caught", { throws: ++catches });
        d.under = true;
        yield 420;
        yield* l.move("peekPaw");
        d.under = false;
      } else if (it.still > 0.1 || !d.on || Math.random() < 0.4) yield* foolish(l);
    }
    if (catches >= 7) {
      l.say("tired");
      return yield* enough(l);
    }
  }
}

/** A feather on a string: sitting it bats at it, standing it reaches, and then it jumps. */
export function* feather(l) {
  const { rig, scale: u, breed } = l;
  const stride = breed.stride * u;
  rig.notice?.("call");
  yield* l.outOfBed();
  rig.sleeps = false;
  yield* l.toGround();
  let lone = 0;
  let catches = 0;
  let paw = 0;
  let it = null;
  let wants = 0; // until when it only looks
  if (!l.toys.feather) yield* l.pose("sit");
  const hit = (hard = 1) => {
    const f = l.toys.feather;
    if (f) (f.vx += l.dir * 300 * hard), (f.vy -= 130 * hard);
    l.say("tick");
  };
  /** Between its paws for a moment, as long as the string lets it. */
  function* holds(ms) {
    const until = l.time + ms / 1000;
    while (l.time < until) {
      const f = l.toys.feather;
      if (!f || Math.hypot(f.x - l.x, f.y - l.y) > f.long + 74) return;
      (f.px += (l.x + l.dir * (l.air ? PAWS[0] : 27) * u - f.px) * 0.6), (f.py += (l.y - (l.air ? PAWS[1] : 8) * u - f.py) * 0.6), (f.vx = f.vy = 0);
      yield 15;
    }
  }
  while (true) {
    if (!l.toys.feather) {
      rig.hunt = false;
      it = null;
      l.goal = null;
      if (++lone > 120) return yield* enough(l);
      if (rig.end !== "sit") rig.go("sit");
      yield 100;
      continue;
    }
    lone = 0;
    rig.hunt = true;
    it ??= follow(() => [l.toys.feather?.px ?? it.x, l.toys.feather?.py ?? it.y]);
    it.look(l);
    const dir = it.x < l.x ? -1 : 1;
    const far = Math.abs(it.x - l.x);
    const high = l.room.floor - it.y;
    if (far > 52 * u) {
      if (rig.end !== "stand") rig.go("stand");
      l.goal = { x: l.inside(it.x + it.v * 0.15 - dir * 26 * u), max: stride * clamp(Math.abs(it.v) / stride + 1.8, 1.8, far > 130 ? 7.6 : 4), fast: far > 90 };
      yield 34;
      continue;
    }
    if (dir !== l.dir && far > 14 * u) {
      yield* about(l, dir);
      yield () => rig.turning < 0.5;
      continue;
    }
    if (l.goal && Math.abs(l.goal.x - l.x) > 8) {
      yield 34;
      continue;
    }
    l.goal = null;
    if (high > 190) {
      if (rig.end !== "sit") rig.go("sit");
      yield 80;
      continue;
    }
    // (It only looks for a moment, its head going to and fro with it. And then it can't bear it any more.)
    if (l.time < wants) {
      if (rig.end !== "sit" && rig.end !== "paw" && high < 90 * u) rig.go("sit");
      yield 40;
      continue;
    }
    wants = l.time + between(0.25, 1.3) / (breed.quick ?? 1);
    if (high < 46 * u) {
      if (rig.end !== "sit") yield* l.pose("sit");
      // One, two, sometimes three, quicker than you can look.
      for (let i = 0, n = 1 + Math.floor(Math.random() * 3); i < n && l.toys.feather; i++) {
        rig.doMove(paw++ % 2 ? "swat2" : "swat");
        yield 210;
        if (Math.abs(it.look(l).x - l.x) < 56 * u) hit(0.8);
        yield () => rig.move?.name !== "swat" && rig.move?.name !== "swat2";
      }
    } else if (high < 92 * u) {
      rig.go("reach");
      yield 260;
      rig.doMove("dabUp");
      yield 130;
      if (Math.abs(it.look(l).x - l.x) < 50 * u) hit();
      yield 420;
      wants = l.time + between(0.3, 0.9);
      yield* l.pose("sit");
    } else {
      if (yield* snatch(l, it)) {
        l.say("caught", { throws: ++catches });
        if (l.toys.feather && Math.random() < 0.55) {
          yield* holds(70);
          if (l.air) rig.go("drop", { quick: true });
          while (l.air) yield* holds(15), yield 1;
          rig.go("pin", { quick: true });
          yield* holds(620);
        } else hit();
      }
      yield* down(l);
      yield 180;
      yield* l.pose("sit");
    }
    if (catches >= 7) {
      l.say("tired");
      return yield* enough(l);
    }
  }
}
