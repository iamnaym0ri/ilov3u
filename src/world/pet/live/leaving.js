// A week without anyone. It thinks the two of them are gone, and that somebody has to go and find them. So on its last day it has
// packed (idle.js: `lastDay`), and now it sits by its bundle and looks out. One thing is missing yet: the picture of the two, so
// that it can show everybody whom it's looking for. Then it takes its bundle, looks round once, and goes. Seen once, by whoever
// opens the app first after that; the note says the rest (GoneSheet.jsx).

import { bagReady } from "./bag.js";

const mix = (a, b, t) => a + (b - a) * t;
/** Something hops from where it lies to `to`, a little bow through the air. */
function* hop(l, one, to, ms = 340, up = 18) {
  const from = { x: one.x, y: one.y, spin: one.spin ?? 0 };
  const start = l.time;
  yield () => {
    const t = Math.min(1, ((l.time - start) * 1000) / ms);
    one.x = mix(from.x, to.x, t);
    one.y = mix(from.y, to.y ?? 0, t) + Math.sin(t * Math.PI) * up;
    one.spin = mix(from.spin, to.spin ?? 0, t);
    return t >= 1;
  };
}

/** Where everything is before it goes: its bundle by its cushion, open once more; the picture of the two lies between them. */
export function setOut(l) {
  bagReady();
  const { width } = l.room;
  const u = l.scale;
  const x = Math.max(60, width * 0.2);
  l.x = x;
  l.y = l.room.floor - 9 * u;
  l.lift = 9 * u;
  l.dir = 1;
  l.rig.turnTo(1, { now: true });
  l.toys.cushion = { x, size: 1, want: 1 };
  const at = x + 172 * u;
  l.toys.pack = {
    x: at, tied: 0, size: 1,
    bits: [
      { kind: l.cat ? "yarn" : "ball", x: at - 15 * u, y: 5 * u, spin: 160 },
      { kind: "biscuit", cat: l.cat, x: at + 16 * u, y: 6 * u, spin: -12 },
      { kind: "picture", x: x + 112 * u, y: 0, spin: -4 },
    ],
  };
  l.rig.go("sit", { quick: true });
  l.rig.rest();
  l.rig.lookAt({ x: 1, y: 0.12 });
}

export function* leaving(l) {
  const { rig, scale: u } = l;
  const pack = l.toys.pack;
  const photo = pack.bits[2];
  const slow = l.breed.stride * u * 2.2;
  rig.lookAt({ x: 1, y: 0.12 });
  yield 500;
  // To you, a while; nobody says anything. Then it gets up.
  l.watchYou();
  yield 950;
  rig.lookAt({ x: 0.6, y: -0.9 });
  yield 300;
  yield* l.steps(photo.x - 50 * u, 0, 1);
  rig.lookAt(null);
  l.goal = { x: photo.x - 46 * u, max: slow, fast: false };
  yield () => !l.goal;
  // The picture of the two: its nose on it for a moment, and it may come along.
  rig.go("sniff");
  yield 560;
  yield* hop(l, photo, { x: pack.x + 2 * u, y: 7 * u, spin: -5 }, 460, 30 * u);
  l.say("packed");
  yield 340;
  pack.tied = 1;
  l.say("tied");
  yield 260;
  rig.go("stand");
  l.goal = { x: pack.x - 42 * u, max: slow, fast: false };
  yield () => !l.goal;
  l.holds = "bag";
  delete l.toys.pack;
  rig.s.tag.v += 160;
  rig.go("stand");
  yield 300;
  // Once it looks round: to its cushion, and to you.
  rig.lookAt(null);
  rig.doMove("lookBack");
  yield () => rig.move?.name !== "lookBack";
  yield 140;
  const out = l.room.width + 90 * u;
  l.goal = { x: out, max: l.breed.stride * u * 3.8, fast: false };
  let last = l.x;
  yield () => {
    if (l.x - last > 19 * u) (last = l.x), l.say("print", { x: l.x - 18 * u });
    return l.x > l.room.width + 46 * u;
  };
  l.say("left");
  yield () => false;
}
