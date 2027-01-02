// At home in its bed, for as long as it stays there (its card, live through PetStage.jsx): asleep most of the time, its head on the
// edge; an ear that twitches, a look at you, a yawn. Not well it lies there too, and one sees how it is. A script as in live/idle.js.
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = (list) => {
  let all = list.reduce((sum, [, w]) => sum + w, 0) * Math.random();
  return (list.find(([, w]) => (all -= w) < 0) ?? list[0])[0];
};

/** Asleep for `long` ms: it breathes, now and then an ear twitches, or it dreams. */
function* sleeps(l, pose, long) {
  yield* l.pose(pose);
  l.rig.sleeps = true;
  const until = l.time + long / 1000;
  while (l.time < until) {
    yield rnd(3200, 7600);
    yield* l.move(pick([["twitch", 6], ["sigh", 1.5], ["dream", 1]]));
  }
}

export function* atBed(l) {
  l.holds = null;
  l.wag(0);
  l.rig.sleeps = l.rig.pant = false;
  yield* l.hopIn(l.toys.basket.x);
  if (l.calmly) {
    yield* l.pose("chin");
    l.rig.sleeps = !l.low;
    while (true) yield 60000;
  }
  while (true) {
    const { body, mood } = l.how ?? {};
    if (body === "curled") {
      yield* sleeps(l, "curl", 26000);
      yield* l.move("peek");
      continue;
    }
    if (l.low) {
      // Its chin on the edge, its eyes up at you.
      l.rig.sleeps = false;
      yield* l.pose("chin");
      l.rig.lookAt({ x: -0.35, y: mood === "hiding" ? 0.2 : 0.8 });
      yield rnd(4200, 8600);
      yield* l.move(pick([["sigh", 4], ["liftHead", body === "weak" ? 2 : 1], ["twitch", 2]]));
      continue;
    }
    yield* sleeps(l, Math.random() < (l.night ? 0.5 : 0.78) ? "chin" : "curl", l.night ? 90000 : rnd(14000, 30000));
    if (l.night) continue;
    l.rig.sleeps = false;
    yield 500;
    yield* l.pose("lie");
    yield* l.move("yawn");
    for (let n = 0; n < 3; n++) {
      yield rnd(1800, 4200);
      yield* l.move(pick([["atYou", 5], ["twitch", 3], [l.cat ? "slowBlink" : "lickNose", 2]]));
    }
  }
}
