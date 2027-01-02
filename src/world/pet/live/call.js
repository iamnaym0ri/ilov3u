// Somebody calls it (callTap.js): it comes to whatever is nearest to where they tapped, the edge of a card, the bar, the writing
// row. Where that is, and how it gets there, is worked out here on the phone, from the room it knows already (room.js): a few
// numbers for each edge, far less than a thousandth of a second. How it comes is how it is: well it runs and is up in one or two
// bounds, hungry it trots, weak it gets up slowly, walks, rests on the way and stays on the ground, curled up it only looks.
// scripts/test-pet-call.mjs
import { clamp } from "../body/bones.js";
import { leastOver } from "./places.js";

/** A finger that taps finds the middle of it, so high over its paws (px). */
const MIDDLE = 26;
/** In one bound (px): as high as it likes, and as high as it can. Hungry it does less. Downwards it's always easier. */
const LIKES = { well: 290, low: 200 };
const CAN = { well: 440, low: 250 };
const DOWN = { well: 620, low: 330 };
/** Less than this between two edges is no step on the way. */
const STEP = 44;
/** A little to the side of the finger, when it covers nothing there; or a little more. And among words everywhere, where they are fewest. */
const ASIDE = [46, 120];
const AMONG = 70;
/** Then it has only come to say hello: so long after it has sat down (s) it goes on. */
const HELLO = 2.4;

const into = (one, x) => {
  const by = Math.min(12, (one.x1 - one.x0) / 2);
  return clamp(x, one.x0 + by, one.x1 - by);
};
/** How far it would be from the finger there. */
const farOf = (one, at) => Math.hypot(into(one, at.x) - at.x, one.y - MIDDLE - at.y);

/** How it gets from `y` to `on`: [on], [via, on], or null when that's too much today. */
export function bounds(from, on, edges, low = false) {
  const kind = low ? "low" : "well";
  const ok = (a, b, most) => (a > b ? a - b <= most[kind] : b - a <= DOWN[kind]);
  if (ok(from.y, on.y, LIKES)) return [on];
  let best = null;
  for (const via of edges) {
    if (via === on || via.el === from.el || Math.abs(via.y - from.y) < STEP || Math.abs(via.y - on.y) < STEP) continue;
    if (!ok(from.y, via.y, CAN) || !ok(via.y, on.y, CAN)) continue;
    // The two alike, and not a long way round.
    const much = Math.max(Math.abs(via.y - from.y), Math.abs(via.y - on.y)) + Math.abs(into(via, (from.x + on.x) / 2) - (from.x + on.x) / 2) * 0.5;
    if (!best || much < best.much) best = { via, much };
  }
  if (best && (best.much < Math.abs(from.y - on.y) * 0.8 || !ok(from.y, on.y, CAN))) return [best.via, on];
  return ok(from.y, on.y, CAN) ? [on] : null;
}

/**
 * Where it goes for a tap at `at`: { way: [edges, one after the other], x, up }. `up`: it can't get to the nearest one, so it sits
 * below it and looks up. `levels`: where it is, the ground (`el` null), every edge (life.js). `reach`: "well", "low", "ground".
 */
export function planned(at, { levels, x, reach = "well" }) {
  const here = { ...levels[0], x };
  const ground = levels.find((one) => !one.el);
  const order = [...levels].sort((a, b) => farOf(a, at) - farOf(b, at));
  const near = order[0];
  if (near.el === levels[0].el) return { way: [], on: levels[0], x: into(levels[0], at.x), up: false };
  const edges = levels.filter((one) => one.el);
  if (reach !== "ground") {
    for (const on of order) {
      // (Only the nearest one, or what lies lower than the finger: from there it looks up.)
      if (on !== near && on.y < at.y) continue;
      if (on.el === levels[0].el) return { way: [], on, x: into(on, at.x), up: true };
      const way = bounds(here, { ...on, x: into(on, at.x) }, edges, reach === "low");
      if (way) return { way: way.map((one) => levels.find((it) => it.el === one.el)), on, x: into(on, at.x), up: on !== near };
    }
  }
  // (As near as it can without climbing: along where it is, or on the ground.)
  const on = farOf(levels[0], at) <= farOf(ground, at) ? levels[0] : ground;
  return { way: on === levels[0] ? [] : [ground], on, x: into(on, at.x), up: true };
}

// ---------- and it comes ----------
/** What it says and does when it's there. */
function* arrived(l, up, covers = false) {
  const { rig, called: at } = l;
  const ahead = (at.x - l.x) * l.dir;
  if (Math.abs(at.x - l.x) > 16 && ahead < 0) yield* l.face(at.x);
  if (l.low) {
    yield* l.pose("sit");
    l.watchYou();
    l.wag(0.4);
    yield 1500;
    l.wag(0);
    yield* l.move("sigh");
    return;
  }
  l.wag(1);
  if (up) {
    // That's as near as it gets: it sits below, and looks where the finger was.
    yield* l.pose("sit");
    l.watch(at.x, at.y);
    yield 900;
    yield* l.move(l.cat ? "talk" : "tilt");
    l.watch(at.x, at.y);
    yield 700;
  } else if (!l.cat && l.fits("big")) yield* l.move("glad");
  rig.lookAt(null);
  yield* l.pose("sit");
  l.say("came");
  l.watchYou();
  rig.happy = true;
  if (covers) {
    yield HELLO * 1000;
    rig.happy = false;
    l.wag(0);
    return;
  }
  yield 1100;
  rig.happy = false;
  if (l.cat) yield* l.move("slowBlink");
  yield 900;
  l.wag(0);
}

/** It has no strength to spare: it looks who that is, and the tip of its tail says it has heard. */
function* hears(l) {
  const { rig } = l;
  rig.notice?.("call");
  if (l.packs) {
    // (Its bundle is packed, and somebody calls: a long look, and its tail hopes.)
    yield 340;
    l.watch(l.called.x, l.called.y);
    l.wag(0.5);
    yield 2200;
    l.watchYou();
    yield 2400;
    l.wag(0);
    return;
  }
  yield 500;
  yield* l.move("peek");
  rig.sleeps = false;
  l.watch(l.called.x, l.called.y);
  l.wag(l.cat ? 0.3 : 0.45);
  rig.s.t3.v += 160;
  yield 620;
  l.wag(0);
  yield 1700;
  rig.sleeps = true;
  rig.lookAt(null);
  yield 2600;
}

/** Slowly: its head, then itself, a few steps, a rest, a few steps. */
function* drags(l, to) {
  const { rig } = l;
  rig.notice?.("call");
  yield 380;
  rig.sleeps = false;
  yield* l.move("liftHead");
  l.watch(l.called.x, l.called.y);
  yield 800;
  if (l.room.ledge && to.way.length) yield* l.climbs();
  yield* l.outOfBed();
  yield* l.pose("sit");
  yield 700;
  for (let n = 0; n < 9 && Math.abs(to.x - l.x) > 6; n++) {
    const left = to.x - l.x;
    const some = Math.abs(left) < 120 ? left : Math.sign(left) * (78 + Math.random() * 26);
    rig.lookAt(null);
    yield* l.walk(l.x + some, { pace: 0.86 });
    if (Math.abs(to.x - l.x) < 6) break;
    // It stops, its head hangs; then it looks how far it still is.
    yield* l.pose("sit");
    yield* l.move("sigh");
    l.watch(l.called.x, l.called.y);
    yield 700;
  }
  if (Math.abs(l.called.x - l.x) > 16) yield* l.face(l.called.x);
  yield* l.pose(l.fits("lie") ? "chin" : "sit");
  l.watch(l.called.x, l.called.y);
  yield 1300;
  l.watchYou();
  l.wag(0.35);
  yield 1500;
  l.wag(0);
  yield 2400;
}

export function* called(l) {
  const { rig } = l;
  if (l.air) {
    // Mid-leap: it looks there already, comes down, and goes on from wherever that is.
    yield () => (l.watch(l.called.x, l.called.y), !l.air);
    yield 40;
  }
  if (l.how?.body === "curled" && !l.calmly) return yield* hears(l);
  const to = l.plan();
  if (l.calmly) return yield* l.appears(to);
  if (l.weak) return yield* drags(l, to);
  const { low } = l;
  const slept = rig.sleeps;
  rig.sleeps = false;
  rig.notice?.("call");
  l.wag(low ? 0.3 : 1);
  l.watch(l.called.x, l.called.y);
  yield slept ? 420 : low ? 360 : l.cat ? 150 : 90;
  yield* l.outOfBed();
  const how = low ? "trot" : "run";
  for (const [n, edge] of to.way.entries()) {
    const last = n === to.way.length - 1;
    // (Up on the first card it counts from the top of the page, no longer of the screen: the next edge is looked up again.)
    const on = n ? l.levels(true).find((one) => one.el === edge.el) : edge;
    if (!on) return;
    const x = last ? to.x : into(on, (l.x + to.x) / 2);
    if (!(yield* l.bound({ x, on }, how))) return; // (that edge has gone in the meantime)
    if (!last) yield low ? 620 : 40;
  }
  const on = l.levels(false)[0];
  const x = l.nextTo(clamp(l.called.x, on.x0, on.x1), on);
  if (Math.abs(x - l.x) > 7) yield* l.walk(x, { how: to.way.length && Math.abs(x - l.x) < 90 ? "trot" : how, pace: how === "run" ? 1.3 : low ? 1.6 : 1 });
  l.rests = l.time + 14 + Math.random() * 10;
  const covers = l.misplaced;
  l.visit = covers ? l.time + 60 : null;
  yield* arrived(l, to.up, covers);
  // (Nobody else has to ask it to go: it stood over their words.)
  if (covers && l.misplaced) (l.visit = l.time), (l.rests = l.time);
}

/** Close to there, where it covers nothing; else where it covers the least. */
export const besides = (l, x, on) => {
  const near = (by) => ({ ...on, x0: Math.max(on.x0, x - by), x1: Math.min(on.x1, x + by) });
  for (const by of ASIDE) {
    const at = l.spot(x, [["neat"]], { on: near(by) });
    if (at) return at.x;
  }
  const { busy = [], width } = l.room;
  return leastOver(l.shape("neat"), { ...near(AMONG), y: on.y, busy, near: x, u: l.scale, wide: width })?.x ?? x;
};
