// What it does when something is for it (scripts as in live/care.js): a new collar, a new bed, a hand held out.

/** It has something new on: down it looks, there it swings, and then it turns this way and that, so that everybody sees it. */
export function* showsIt(l) {
  const s = l.rig.s, swing = (by) => (s.tag.v += by);
  l.rig.sleeps = false;
  swing(330);
  if (l.calmly) {
    yield* l.pose(l.low ? "lie" : "sit");
    l.watchYou();
    return yield 1200;
  }
  if (l.low) {
    // (Too tired to parade: a look down at it, a look up at you.)
    l.rig.lookAt({ x: 0.1, y: -0.9 });
    yield 900;
    l.watchYou();
    yield* l.move("twitch");
    return yield 700;
  }
  yield* l.pose("sit");
  l.rig.lookAt({ x: 0.15, y: -1 });
  yield 620;
  swing(-260);
  l.wag(1);
  l.rig.happy = true;
  l.rig.lookAt({ x: -0.5, y: 0.55 });
  yield* l.move(l.cat ? "nod" : "tilt");
  // The other side of it, too.
  l.turn(-l.dir);
  yield () => l.rig.turning < 0.2;
  swing(300);
  l.rig.lookAt({ x: -0.5, y: 0.55 });
  yield* l.move("atYou");
  l.rig.happy = false;
  l.wag(0.3);
  yield 500;
  l.wag(0);
}

/** Another bed stands there: up it jumps, `swap()` while it's in the air, down into the new one, and once round in it. */
export function* movesIn(l, swap) {
  l.rig.sleeps = false;
  if (l.calmly || l.low || !l.lift) {
    swap();
    return yield 300;
  }
  yield* l.pose("sit");
  yield* l.loads();
  l.jump(l.x, 52 * l.scale + l.lift);
  yield () => l.air && l.rig.airborne && l.y < l.room.floor - l.lift - 26 * l.scale;
  swap();
  yield () => !l.air;
  l.rig.s.tag.v += 260;
  l.rig.happy = true;
  yield* l.move(l.cat ? "nod" : "tilt");
  l.turn(-l.dir);
  yield () => l.rig.turning < 0.2;
  yield* l.pose("lie");
  l.rig.happy = false;
  l.watchYou();
  yield 900;
}

/** Somebody has stopped in front of it: who is that? It gets up, comes a step nearer and has a look. */
export function* meets(l) {
  l.rig.sleeps = false;
  if (l.calmly) {
    yield* l.pose("sit");
    l.watchYou();
    return yield 1500;
  }
  l.rig.notice?.("call");
  yield 160;
  l.watchYou();
  l.wag(1);
  const { width } = l.room, side = l.x < width / 2 - 6 ? 1 : l.x > width / 2 + 6 ? -1 : 0;
  if (side) yield* l.walk(width / 2, { how: l.cat ? "walk" : "trot" });
  else yield* l.move(l.cat ? "atYou" : "bounce");
  yield* l.pose("sit");
  l.watchYou();
  l.rig.s.tag.v += 200;
  yield* l.move(l.cat ? "slowBlink" : "tilt");
  l.wag(0.5);
  yield 1400;
  l.wag(0);
}
