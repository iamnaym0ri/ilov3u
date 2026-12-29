// A week without anyone: it gets up slowly, packs a tiny bag, looks round once, and goes to look for the two of them. Seen once, by
// whoever opens the app first after that; the note says the rest (GoneSheet.jsx).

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

/** Where everything lies before it wakes. */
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
  const at = x + 104 * u;
  l.toys.pack = {
    x: at, tied: 0, size: 1,
    bits: [
      { kind: l.cat ? "yarn" : "ball", x: x + 56 * u, y: 0, spin: 0 },
      { kind: "biscuit", cat: l.cat, x: at + 45 * u, y: 0, spin: 14 },
      { kind: "picture", x: at + 69 * u, y: 0, spin: 9 },
    ],
  };
  l.rig.go("curl", { quick: true });
  l.rig.rest();
  l.rig.sleeps = true;
  l.rig.s.lids.at = 1;
}

export function* leaving(l) {
  const { rig, scale: u } = l;
  const pack = l.toys.pack;
  const [toy, treat, photo] = pack.bits;
  yield 260;
  // Slowly, one after the other: its eyes, its head, its elbows.
  rig.sleeps = false;
  yield 400;
  rig.go("sit");
  yield 360;
  l.watchYou();
  yield 560;
  rig.lookAt(null);
  rig.go("stand");
  yield 260;
  l.lift = 0;
  l.goal = { x: pack.x - 70 * u, max: l.breed.stride * u * 1.9, fast: false };
  yield () => !l.goal;
  // Its ball, a biscuit, the picture of the two: its nose only has to ask.
  rig.go("sniff");
  yield 170;
  yield* hop(l, toy, { x: pack.x - 15 * u, y: 5 * u, spin: 160 }, 280, 15 * u);
  l.say("packed");
  yield 40;
  yield* hop(l, treat, { x: pack.x + 16 * u, y: 6 * u, spin: -12 }, 280, 20 * u);
  l.say("packed");
  yield 40;
  yield* hop(l, photo, { x: pack.x + 2 * u, y: 7 * u, spin: -5 }, 330, 26 * u);
  l.say("packed");
  yield 240;
  pack.tied = 1;
  l.say("tied");
  yield 260;
  l.goal = { x: pack.x - 42 * u, max: l.breed.stride * u * 1.9, fast: false };
  yield () => !l.goal;
  l.holds = "bag";
  delete l.toys.pack;
  rig.s.tag.v += 160;
  rig.go("stand");
  yield 240;
  // Once it looks round: to its cushion, and to you.
  rig.lookAt(null);
  rig.doMove("lookBack");
  yield () => rig.move?.name !== "lookBack";
  yield 80;
  const out = l.room.width + 90 * u;
  l.goal = { x: out, max: l.breed.stride * u * 3.2, fast: false };
  let last = l.x;
  yield () => {
    if (l.x - last > 19 * u) (last = l.x), l.say("print", { x: l.x - 18 * u });
    return l.x > l.room.width + 46 * u;
  };
  l.say("left");
  yield () => false;
}
