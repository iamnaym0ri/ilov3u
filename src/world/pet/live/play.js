// Its toys, and what it does with them: a ball that's thrown and brought back, a red dot, a feather on a string. The toys obey
// the same ground as the pet; Stage.jsx draws them where they are.
import { clamp } from "../body/bones.js";
import { dreams, flutters } from "./butterfly.js";
import { G as JUMPS } from "./going.js";

export { feather, laser } from "./catPlay.js";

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
  // (Its bundle, as it stands by its cushion on its last day; as it goes it's packed anew: leaving.js.)
  if (t.pack?.want === 0 && (t.pack.size -= dt * 6) < 0.05) delete t.pack;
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
  flutters(l, dt);
  dreams(l, dt);
}
export const moving = (l) => {
  const t = l.toys;
  if (t.ball && (t.ball.vx || t.ball.held || t.ball.y < l.room.floor - R - 0.5)) return true;
  if (t.yarn && (Math.abs(t.yarn.v) > 1 || t.yarn.home)) return true;
  if (t.dot?.on || t.feather || t.fly || t.pack?.want === 0 || (t.dream && Math.abs(t.dream.want - t.dream.size) > 0.01)) return true;
  return ["ball", "yarn", "bowl", "basket", "cushion", "bag"].some((k) => t[k] && Math.abs(t[k].want - t[k].size) > 0.01);
};

function* outOfBasket(l) {
  yield* l.outOfBed();
}

/** The ball comes down where a leap would meet it: how high that is, and where it has to leap to. */
function inReach(l, b) {
  if (l.low || l.weak || l.calmly || b.held || b.vy < -260) return null;
  const u = l.scale;
  for (let t = 0.1; t <= 0.34; t += 0.03) {
    const [x, y] = [b.x + b.vx * t, b.y + b.vy * t + (G * t * t) / 2];
    const rise = l.room.floor - y - 40 * u;
    if (rise < 16 || rise > 120 || Math.abs(Math.sqrt((2 * rise) / JUMPS) - t) > 0.035) continue;
    const to = x - Math.sign(x - l.x || l.dir) * 22 * u;
    if (Math.abs(to - l.x) < 90 && (x - l.x) * l.dir > 0) return { x: to + (to - l.x), rise };
  }
  return null;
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
    // After it: not to where it is, to where it will be. It turns while it runs (going.js), and what comes down within its reach
    // it takes out of the air.
    let caught = false;
    let leapt = false;
    while (!caught) {
      // (It comes back from the wall, towards it? Then straight at it.)
      const comes = (b.x - l.x) * l.dir > 0 && b.vx * l.dir < 0;
      const lands = clamp(b.x + (comes ? 0 : b.vx * 0.34), 24, l.room.width - 24);
      const dir = lands < l.x ? -1 : 1;
      // (The quicker it comes the sooner it brakes: it slides the last bit, onto the ball.)
      const slides = (32 + l.v * 0.16) * u;
      if (Math.abs(b.x - l.x) < slides && b.y > l.room.floor - 34 && (b.x - l.x) * l.dir > 0) break;
      const up = leapt ? null : inReach(l, b);
      if (up) {
        leapt = true;
        l.jump(l.inside(up.x), up.rise);
        while (l.air) {
          const [mx, my] = rig.mouthAt();
          if (Math.hypot(l.x + l.dir * mx * u - b.x, l.y - my * u - b.y) < 24) {
            caught = "air";
            b.held = "pet";
            b.want = b.size = 0;
            delete l.toys.ball;
            l.holds = "ball";
            l.say("caught", { throws });
            yield () => !l.air;
          } else yield 12;
        }
        if (caught) break;
        yield 60;
        continue;
      }
      if (rig.end !== "stand") rig.go("stand", { quick: true });
      l.watch(b.x, b.y);
      const to = clamp(Math.abs(b.vx) > 40 && !comes ? lands - dir * 20 * u : b.x - dir * 26 * u, 26, l.room.width - 26);
      if (Math.abs(to - l.x) > 3) l.goal = { x: to, max: l.breed.stride * u * 8.4, fast: true, through: true };
      yield 34;
      caught = Math.abs(b.x - l.x) < 34 * u && b.y > l.room.floor - 40;
      if (!l.goal && Math.abs(b.vx) < 4 && Math.abs(b.x - l.x) < 60) caught = true;
    }
    if (caught !== "air") {
      // It brakes on its back feet, its paws come down on the ball, its mouth after them, and it has it.
      l.goal = null;
      rig.go("brake", { quick: true });
      b.held = "paws";
      // (Was it just hopping? Then it comes down between its paws.)
      const falls = (y) => Math.min(l.room.floor - R, y + 6);
      while (l.v >= 24) (b.y = falls(b.y)), yield 15;
      if (Math.abs(b.x - l.x) > 12) yield* l.face(b.x);
      const at = [b.x, b.y, l.time];
      for (let k = 0; k < 1; ) {
        yield 15;
        k = clamp((l.time - at[2]) / 0.34, 0, 1);
        if (k > 0.16 && rig.end !== "pin") rig.go("pin", { quick: true });
        // (It rolls to where its mouth comes down.)
        const [mx, my] = rig.mouthAt();
        const e = k * k * (3 - 2 * k);
        at[1] = falls(at[1]);
        const x = at[0] + (l.x + l.dir * mx * u - at[0]) * e;
        b.spin += ((x - b.x) / R) * 57.3;
        b.x = x;
        b.y = Math.min(l.room.floor - R, at[1] + (l.y - my * u - at[1]) * clamp(k * 5 - 4, 0, 1));
      }
      l.say("caught", { throws });
    }
    b.held = "pet";
    b.want = b.size = 0;
    delete l.toys.ball;
    l.holds = "ball";
    rig.s.tag.v += 200;
    yield 90;
    yield* l.pose("stand");
    // Got you! (The first time, and every now and then.)
    if (throws % 3 === 1) yield* l.move("shakeToy");
    else yield 60;
    l.wag(1);
    yield* l.walk(from, { how: "trot", pace: 1.6 });
    // There you are.
    rig.go("bow");
    yield 300;
    l.holds = null;
    const [mx, my] = rig.mouthAt();
    Object.assign(b, { x: l.x + l.dir * (mx + 1) * u, y: Math.min(l.y - R, l.y - my * u), vx: l.dir * 44, vy: -30, held: null, want: 1, size: 1, thrown: 0 });
    l.toys.ball = b;
    l.say("tick");
    const gave = l.time;
    yield () => b.thrown || b.held || l.time - gave > 0.42;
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
