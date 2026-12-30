// Its toys, and what it does with them: a ball that's thrown and brought back, a red dot, a feather on a string. The toys obey
// the same ground as the pet; Stage.jsx draws them where they are.
import { clamp } from "../body/bones.js";

const G = 1500;
const R = 8; // the ball

/** Every frame: what rolls, rolls. */
export function toys(l, dt) {
  const t = l.toys;
  const floor = l.room.floor;
  for (const key of ["ball", "yarn", "bowl", "basket", "cushion", "bag"]) {
    const one = t[key];
    if (!one) continue;
    one.size += (one.want - one.size) * (1 - Math.exp(-dt * (one.want ? 13 : 16)));
    if (!one.want && one.size < 0.03) delete t[key];
  }
  const b = t.ball;
  if (b && !b.held) {
    b.vy += G * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const [lo, hi] = [R + 2, l.room.width - R - 2];
    if (b.x < lo || b.x > hi) (b.x = clamp(b.x, lo, hi)), (b.vx *= -0.55), l.say("bounce", { hard: Math.abs(b.vx) / 600 });
    if (b.y > floor - R) {
      b.y = floor - R;
      if (b.vy > 90) (b.vy *= -0.56), (b.vx *= 0.86), l.say("bounce", { hard: Math.abs(b.vy) / 700 });
      else b.vy = 0;
      b.vx *= Math.exp(-dt * 1.7);
      if (Math.abs(b.vx) < 5) b.vx = 0;
    }
    b.spin += (b.vx / R) * dt * 57.3;
  }
  const y = t.yarn;
  if (y) {
    if (y.home) {
      const back = y.from - y.x;
      y.v = Math.sign(back) * Math.min(190, 60 + Math.abs(back) * 3);
      if (Math.abs(back) < 3) (y.v = 0), (y.x = y.from);
    } else y.v *= Math.exp(-dt * 2.1);
    y.x = clamp(y.x + y.v * dt, 12, l.room.width - 12);
    y.spin += (y.v / 9) * dt * 57.3;
    y.long = Math.abs(y.x - y.from);
  }
  const f = t.feather;
  if (f) {
    // It hangs on its string and swings after the finger.
    const [ax, ay] = [f.x - f.px, f.y + f.long - f.py];
    f.vx = (f.vx + ax * 60 * dt) * Math.exp(-dt * 2.6);
    f.vy = (f.vy + ay * 90 * dt) * Math.exp(-dt * 4);
    f.px += f.vx * dt;
    f.py += f.vy * dt;
    f.spin = clamp(f.vx * 0.09, -50, 50);
  }
}
export const moving = (l) => {
  const t = l.toys;
  if (t.ball && (t.ball.vx || t.ball.held || t.ball.y < l.room.floor - R - 0.5)) return true;
  if (t.yarn && (Math.abs(t.yarn.v) > 1 || t.yarn.home)) return true;
  if (t.dot?.on || t.feather) return true;
  return ["ball", "yarn", "bowl", "basket", "cushion", "bag"].some((k) => t[k] && Math.abs(t[k].want - t[k].size) > 0.01);
};

function* outOfBasket(l) {
  yield* l.outOfBed();
}

/** The ball is thrown, it runs, brakes, takes it, brings it back and puts it down. After six it has had enough for now. */
export function* fetch(l) {
  const { rig, scale: u } = l;
  yield* outOfBasket(l);
  rig.sleeps = false;
  yield* l.toGround();
  l.toys.ball = { x: clamp(l.x + l.dir * 60, 30, l.room.width - 30), y: l.y - 90, vx: 0, vy: 0, spin: 0, size: 0, want: 1, thrown: 0 };
  const b = l.toys.ball;
  let throws = 0;
  l.wag(0.8);
  yield* l.pose("stand");
  while (true) {
    // Ready: chest down, bottom up, its eyes on the ball.
    yield* l.face(b.x);
    rig.go("bow");
    let idle = 0;
    while (!b.thrown) {
      l.watch(b.x, b.y);
      if (b.held) {
        // Wherever the ball goes its head goes.
        if ((b.x < l.x ? -1 : 1) !== l.dir && Math.abs(b.x - l.x) > 30) l.turn(-l.dir);
        idle = 0;
      } else idle += 60;
      // Well? Throw it!
      if (idle % 4200 === 3000 && !rig.way.length) rig.doMove(idle > 7000 ? "bounce" : "bark");
      if (idle > 14000) return yield* enough(l);
      yield 60;
    }
    b.thrown = 0;
    throws++;
    const from = clamp(l.x, 60, l.room.width - 60);
    yield 70;
    // After it: not to where it is, to where it will be.
    let caught = false;
    while (!caught) {
      const lands = clamp(b.x + b.vx * 0.34, 24, l.room.width - 24);
      const dir = lands < l.x ? -1 : 1;
      if (Math.abs(b.x - l.x) < 40 * u && b.y > l.room.floor - 34) break;
      if (dir !== l.dir && Math.abs(lands - l.x) > 16) {
        l.goal = null;
        l.turn(dir);
        if (rig.end !== "stand") rig.go("stand");
        yield () => rig.turning < 0.35;
      }
      if (rig.end !== "stand") rig.go("stand");
      rig.s.lean.to = 0.9;
      l.watch(b.x, b.y);
      const stop = b.x - dir * 34 * u;
      l.goal = { x: clamp(Math.abs(b.vx) > 40 ? lands - dir * 20 * u : stop, 26, l.room.width - 26), max: l.breed.stride * u * 8, fast: true };
      yield 50;
      caught = Math.abs(b.x - l.x) < 46 * u && b.y > l.room.floor - 40;
      if (!l.goal && Math.abs(b.vx) < 4 && Math.abs(b.x - l.x) < 60) caught = true;
    }
    // It brakes on its back feet, its paws come down on the ball, its mouth after them, and it has it.
    l.goal = null;
    rig.s.lean.to = 0;
    rig.go("brake", { quick: true });
    b.held = "paws";
    if (Math.abs(b.x - l.x) > 12) yield* l.face(b.x);
    const at = [b.x, b.y, l.time];
    for (let k = 0; k < 1; ) {
      yield 15;
      k = clamp((l.time - at[2]) / 0.36, 0, 1);
      if (k > 0.2 && rig.end !== "pin") rig.go("pin", { quick: true });
      // (It rolls to where its mouth comes down.)
      const [mx, my] = rig.mouthAt();
      const e = k * k * (3 - 2 * k);
      const x = at[0] + (l.x + l.dir * mx * u - at[0]) * e;
      b.spin += ((x - b.x) / R) * 57.3;
      b.x = x;
      b.y = Math.min(l.room.floor - R, at[1] + (l.y - my * u - at[1]) * clamp(k * 5 - 4, 0, 1));
    }
    b.held = "pet";
    b.want = b.size = 0;
    delete l.toys.ball;
    l.holds = "ball";
    l.say("caught", { throws });
    rig.s.tag.v += 200;
    yield 120;
    yield* l.pose("stand");
    // Got you! (The first time, and every now and then.)
    if (throws % 3 === 1) yield* l.move("shakeToy");
    else yield 60;
    l.wag(1);
    yield* l.walk(from, { how: "trot", pace: 1.35 });
    // There you are.
    rig.go("bow");
    yield 300;
    l.holds = null;
    const [mx, my] = rig.mouthAt();
    Object.assign(b, { x: l.x + l.dir * (mx + 1) * u, y: Math.min(l.y - R, l.y - my * u), vx: l.dir * 44, vy: -30, held: null, want: 1, size: 1, thrown: 0 });
    l.toys.ball = b;
    l.say("tick");
    yield 420;
    if (throws >= 6) {
      yield* l.pose("lie");
      l.watchYou();
      rig.pant = true;
      l.wag(0.5);
      l.say("tired");
      yield 9000;
      rig.pant = false;
      return yield* enough(l);
    }
  }
}

/** Creeps after the dot, wiggles, pounces, and looks for it under its paw. */
export function* laser(l) {
  const { rig, scale: u } = l;
  yield* outOfBasket(l);
  rig.sleeps = false;
  yield* l.toGround();
  l.toys.dot ??= { x: l.x + l.dir * 100, y: l.y - 6, on: false };
  const d = l.toys.dot;
  let seen = 0;
  let catches = 0;
  yield* l.pose("sit");
  const away = () => (d.x - l.x) * l.dir;
  while (true) {
    rig.hunt = d.on;
    if (!d.on) {
      // Where did it go?
      seen += 1;
      if (seen === 6) (rig.go("stand"), l.rig.lookAt(null), rig.doMove("look"));
      if (seen === 40) yield* l.pose("sit");
      if (seen > 160) return yield* enough(l);
      yield 90;
      continue;
    }
    seen = 0;
    l.watch(d.x, d.y);
    const dir = d.x < l.x ? -1 : 1;
    if (dir !== l.dir && Math.abs(d.x - l.x) > 20 * u) {
      l.goal = null;
      l.turn(dir);
      yield () => rig.turning < 0.35;
    }
    const high = l.room.floor - d.y;
    const far = Math.abs(away());
    if (high > 170) {
      // Too high for anybody: it sits up and follows it with its eyes.
      l.goal = null;
      if (rig.end !== "sit") rig.go("sit");
      yield 120;
      continue;
    }
    if (far > 128) {
      if (rig.end !== "stand") rig.go("stand");
      l.goal = { x: l.inside(d.x - dir * 84 * u), max: l.breed.stride * u * (d.fast ? 6.4 : 2.2), fast: true };
      yield 90;
      continue;
    }
    if (far > 78 * u || (d.fast && far > 40 * u)) {
      // Low over the ground, one paw after the other.
      if (rig.end !== "stalk") rig.go("stalk", { quick: true });
      l.goal = { x: l.inside(d.x - dir * 66 * u), max: l.breed.stride * u * (d.fast ? 2.8 : 1.25), fast: false };
      yield 90;
      if (l.goal) continue;
    }
    l.goal = null;
    rig.go("crouch");
    yield 200;
    if (d.fast || !d.on) continue;
    yield* l.move("wiggle");
    if (!d.on) continue;
    // There!
    const to = l.inside(d.x - dir * 26 * u);
    l.turn(d.x < l.x ? -1 : 1);
    l.jump(to, clamp(high - 14 * u, 16, 130));
    yield () => !l.air;
    const got = d.on && Math.abs(d.x - (l.x + l.dir * 26 * u)) < 30 * u && l.room.floor - d.y < 40;
    rig.go("pin", { quick: true });
    if (got) {
      l.say("caught", { throws: ++catches });
      d.under = true;
    }
    yield 420;
    yield* l.move("peekPaw");
    d.under = false;
    if (catches >= 7) {
      l.say("tired");
      return yield* enough(l);
    }
    yield* l.pose("stand");
    yield 120;
  }
}

/** A feather on a string: sitting it bats at it, standing it reaches, and then it jumps. */
export function* feather(l) {
  const { rig, scale: u } = l;
  yield* outOfBasket(l);
  rig.sleeps = false;
  yield* l.toGround();
  let lone = 0;
  let catches = 0;
  yield* l.pose("sit");
  while (true) {
    const f = l.toys.feather;
    if (!f) {
      if (++lone > 120) return yield* enough(l);
      if (rig.end !== "sit") rig.go("sit");
      yield 100;
      continue;
    }
    lone = 0;
    rig.hunt = true;
    l.watch(f.px, f.py);
    const dir = f.px < l.x ? -1 : 1;
    if (dir !== l.dir && Math.abs(f.px - l.x) > 16 * u) {
      l.goal = null;
      l.turn(dir);
      yield () => rig.turning < 0.35;
    }
    const far = Math.abs(f.px - l.x);
    const high = l.room.floor - f.py;
    if (far > 50 * u) {
      if (rig.end !== "stand") rig.go("stand");
      l.goal = { x: l.inside(f.px - dir * 26 * u), max: l.breed.stride * u * (far > 130 ? 5 : 1.8), fast: far > 130 };
      yield 90;
      continue;
    }
    l.goal = null;
    const hit = () => {
      const now = l.toys.feather;
      if (now) (now.vx += l.dir * 260), (now.vy -= 120);
      l.say("tick");
    };
    if (high < 44 * u) {
      yield* l.pose("sit");
      rig.doMove("bat");
      yield 290;
      hit();
      yield () => rig.move?.name !== "bat";
    } else if (high < 88 * u) {
      yield* l.pose("sit");
      rig.go("reach");
      yield 300;
      hit();
      yield 420;
      yield* l.pose("sit");
    } else if (high < 190) {
      rig.go("crouch");
      yield 180;
      yield* l.move("wiggle");
      if (!l.toys.feather) continue;
      l.jump(l.inside(l.toys.feather.px), clamp(high - 56 * u, 20, 130));
      if (l.cat) (yield 70, rig.go("snatch", { quick: true }));
      yield () => l.vy > -60;
      if (l.toys.feather && Math.abs(l.toys.feather.px - l.x) < 40) (hit(), l.say("caught", { throws: ++catches }));
      if (l.cat) (yield 110, l.air && rig.go("drop", { quick: true }));
      yield () => !l.air;
      yield 200;
      yield* l.pose("sit");
    } else {
      if (rig.end !== "sit") rig.go("sit");
      yield 200;
    }
    if (catches >= 7) {
      l.say("tired");
      return yield* enough(l);
    }
  }
}

/** The toy goes away, and it has had a lovely time. */
export function* enough(l) {
  const t = l.toys;
  if (t.ball) t.ball.want = 0;
  delete t.dot;
  delete t.feather;
  l.holds = null;
  l.rig.pant = false;
  l.rig.hunt = false;
  l.goal = null;
  l.say("over");
  yield* l.pose("sit");
  l.watchYou();
  l.wag(0.6);
  yield* l.move(l.cat ? "slowBlink" : "lickNose");
  l.wag(0);
  if (l.cat) yield* l.move("wash");
  else yield* l.pose("lie");
}
