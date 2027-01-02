// Something good has happened to the two of them, a game won, a streak kept: for two seconds it's glad with them, as it can.
// A dog leaps up, spins in the air, and once more the other way. A cat does its own small dance, tail up, twice round, and then it
// sits there as if that had been nothing. Hungry it's one small hop; weak it only lifts its head, and its tail says the rest.
// askPet("cheer", { x }) from anywhere; nobody has to ask first whether there is a pet, or where it is.

/** Up on the spot and round on the way. */
function* spins(l, up) {
  yield* l.loads(up, 0.5);
  l.jump(l.x, up * l.scale);
  l.turn(-l.dir);
  yield () => !l.air;
  l.say("hops");
}

export function* cheers(l, x) {
  const { rig } = l;
  rig.sleeps = false;
  if (l.air) yield () => !l.air;
  const seen = () => x != null && l.watch(x, l.y - 150);
  if (l.calmly || l.weak) {
    if (!l.calmly && rig.end !== "curl") yield* l.move("liftHead");
    seen();
    l.wag(0.4);
    rig.dozes = 0.5;
    yield 1500;
    rig.dozes = 0;
    l.wag(0);
    return;
  }
  seen();
  rig.notice?.("call");
  if (l.low) {
    l.wag(0.6);
    yield* l.pose("sit");
    yield 200;
    yield* l.loads(20);
    l.jump(l.x, 11 * l.scale);
    yield () => !l.air;
    yield* l.pose("sit");
    rig.happy = true;
    yield 800;
    rig.happy = false;
    l.wag(0);
    return;
  }
  l.wag(1);
  yield* l.outOfBed();
  if (rig.end !== "stand") yield* l.pose("stand");
  rig.lookAt(null);
  if (l.cat) {
    // Left, right, and round: each step a small hop.
    yield* l.move("bounce");
    yield* spins(l, 17);
    rig.happy = true;
    yield* l.pose("stand");
    yield* l.move("bounce");
    yield* spins(l, 21);
    yield* l.pose("sit");
    l.watchYou();
    yield 700;
    rig.happy = false;
    yield* l.move("slowBlink");
  } else {
    yield* spins(l, 38);
    yield 40;
    rig.happy = true;
    yield* spins(l, 27);
    yield* l.pose("stand");
    yield* l.move(l.fits("big") ? "glad" : "bounce");
    rig.happy = false;
    yield* l.pose("sit");
    l.watchYou();
    yield 700;
  }
  l.wag(0);
}
