// One pet for two (design PET-TWO.md). Over to the other one's screen and back in from there; what it does when it hears its name from
// over there; and, while both look at the same page, one place on both screens. Who it goes to, and when, is worked out elsewhere
// (shared/petTwo.js); here is how it goes. scripts/test-pet-two-life.mjs
import { clamp } from "../body/bones.js";

/** So far out of the picture nothing of it is seen any more (units). */
const OUT = 78;
const outside = (l, way) => (way > 0 ? l.room.width + OUT * l.scale : -OUT * l.scale);
/** How it gets along when somebody wants it: [strides a second, does it trot or run]. */
const pace = (l, hurries) => (l.weak ? [1.25, false] : l.low ? [2.5, false] : hurries ? [l.cat ? 5.6 : 5.9, true] : [3.7, true]);

/** Its name, from over there. `at`: where the bubble is, `goes`: it will go; `dear`: it's its favourite who calls. */
export function* listens(l, { at, goes, dear }) {
  const { rig } = l;
  if (l.air) yield () => (l.watch(at.x, at.y), !l.air);
  rig.sleeps = false;
  rig.notice?.("call");
  l.watch(at.x, at.y);
  const ahead = (at.x - l.x) * l.dir > 0;
  if (l.weak) {
    yield 260;
    if (rig.end !== "curl") yield* l.move("liftHead");
    l.watch(at.x, at.y);
    l.wag(0.3);
    yield 1500;
    l.wag(0);
    if (!goes) l.watchYou();
    yield 2600;
    return;
  }
  if (dear) {
    // Its favourite! Whatever it was doing, it's already on its feet.
    l.wag(1);
    if (!ahead) l.turn(-l.dir);
    yield* l.pose("stand");
    yield 3000;
    return;
  }
  yield 160;
  if (!["sit", "stand"].includes(rig.end)) yield* l.pose("sit");
  if (!ahead) l.turn(-l.dir);
  l.watch(at.x, at.y);
  yield l.cat ? 420 : 300;
  // It looks back at you: may it? (Or: no, it stays.)
  l.watchYou();
  l.wag(goes ? 0.5 : 0.25);
  yield goes ? 420 : 700;
  l.watch(at.x, at.y);
  if (goes) {
    yield* l.pose("stand");
    l.wag(0.8);
    yield 3000;
    return;
  }
  yield 800;
  l.watchYou();
  rig.happy = true;
  l.wag(0.9);
  yield 1100;
  rig.happy = false;
  yield* l.move(l.cat ? "slowBlink" : "tilt");
  l.wag(0);
  yield 500;
}

/** Over to the other one, out at the side `way`. `hurries`: it was called, and by whom it was it drops everything. */
export function* crosses(l, way, hurries) {
  const { rig } = l;
  const out = outside(l, way);
  if (l.air) yield () => !l.air;
  rig.sleeps = false;
  rig.lookAt(null);
  if (!hurries && !l.weak) {
    // (Nobody called: it only goes back to whom it loves most. A look at you first.)
    l.watchYou();
    l.wag(0.5);
    yield 700;
    l.wag(0);
    rig.lookAt(null);
  }
  yield* l.outOfBed();
  const [strides, fast] = pace(l, hurries);
  const on = l.room.ledge;
  if (on && !l.weak) {
    // Along its card, and from the end of it in a bow out of the picture.
    const end = way > 0 ? on[1] : on[0];
    if (Math.abs(end - l.x) > 10) yield* l.walk(end, { how: fast ? "run" : "trot", through: fast });
    if (!fast) yield* l.face(out);
    else l.turn(way);
    if (!fast) yield* l.loads(30);
    l.unmount();
    l.jump(out, 30);
    yield () => !l.air || Math.abs(l.x - out) < 6;
  } else {
    if (on) yield* l.climbs();
    if (rig.end !== "stand") (l.turn(way), yield* l.pose("stand"));
    l.goal = { x: out, max: l.breed.stride * l.scale * strides, fast, through: true };
    yield () => !l.goal || Math.abs(l.x - l.room.width / 2) > l.room.width / 2 + (OUT - 8) * l.scale;
  }
  l.say("crossed", { way });
  while (true) yield 60000;
}

/** In from the side `way`, to somewhere it likes near that side (or near `px`, where it is on the other phone); there it sits, glad to see you. */
export function* comesOver(l, way, px = null, after = 60) {
  const { rig } = l;
  const { width } = l.room;
  const near = px ?? (way > 0 ? width * 0.68 : width * 0.32);
  let to = l.find(l.wants, { near, jump: false }) ?? l.edge();
  // (Then really there: it's one pet, and it can't be in two places.)
  if (px != null && Math.abs(to.x - px) > 70) to = { x: px };
  const [strides, fast] = pace(l, false);
  yield after;
  l.goal = { x: clamp(to.x, 24, width - 24), max: l.breed.stride * l.scale * strides, fast };
  yield () => !l.goal;
  if (to.dir && to.dir !== l.dir) l.turn(to.dir);
  yield* l.pose(l.weak ? "chin" : "sit");
  l.watchYou();
  rig.happy = !l.low;
  l.wag(l.low ? 0.35 : 0.9);
  yield 1500;
  rig.happy = false;
  l.wag(0);
  rig.lookAt(null);
  l.rests = l.time + 10;
}
/** Called over, and not well: to the place on the ground nearest the tap, as it can. */
export function* dragsOver(l, px) {
  const [strides] = pace(l, true);
  yield 60;
  l.goal = { x: clamp(px, 30, l.room.width - 30), max: l.breed.stride * l.scale * strides, fast: false };
  yield () => !l.goal;
  yield* l.pose(l.weak && l.fits("lie") ? "chin" : "sit");
  l.watchYou();
  l.wag(0.4);
  yield 2600;
  l.wag(0);
  yield* l.move("sigh");
}

/** Both on one page: it strolls where it strolls on the other phone. */
export function* goesAlong(l, px, act) {
  if (l.room.ledge) yield* l.toGround();
  const on = l.levels(false).at(-1);
  const x = clamp(px, on.x0, on.x1);
  const to = l.spot(x, l.wants, { on });
  if (to && Math.abs(to.x - x) < 70) yield* l.goTo(to, { how: act === "run" ? "trot" : "walk" });
  else yield* l.walk(x, { how: act === "run" ? "trot" : "walk" });
  if (l.told) l.told.done = true;
  yield* l.pose(act === "lie" && l.fits("lie") ? "lie" : "sit");
  l.rests = l.time + 20;
}
