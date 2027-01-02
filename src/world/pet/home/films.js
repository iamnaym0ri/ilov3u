// The small moving pictures on the cards that tell how it is with a pet (HowCards.jsx): its own animal plays each of them. Scripts as
// in live/care.js; `f` moves what's drawn around it: { hand(who, x, y, ms), tap(who), away(who), heart(x, y), show(what, on) }, who:
// "mine" or "theirs". The ground is 300 wide. With little motion each stands still in the one picture that says it (`calm`).

const here = (l, x, dir = 1, pose = "sit") => {
  l.x = x;
  l.lift = 0;
  l.y = l.room.floor;
  l.dir = dir;
  l.rig.turnTo(dir, { now: true });
  l.rig.go(pose, { quick: true });
  l.rig.rest();
};
const glad = (l, on = true) => ((l.rig.happy = on), l.wag(on ? 1 : 0));
/** How it is for a while, in a picture only. */
const feels = (l, body) => l.setHow(body ? { body, mood: "fine", needs: {}, hours: {} } : null);

export const FILMS = {
  /** Out of one phone, into the other: the same one. */
  one: {
    start(l) {
      l.room.within = [-90, 390];
      here(l, 79, 1);
    },
    calm: (l) => here(l, 79, 1),
    *play(l, f) {
      l.watchYou();
      glad(l);
      yield 1300;
      f.heart(l.x + 14, l.y - 76);
      yield 900;
      glad(l, false);
      yield* l.walk(221, { how: "trot" });
      yield* l.pose("sit");
      l.watchYou();
      glad(l);
      yield 700;
      f.heart(l.x + 14, l.y - 76);
      yield 2100;
      glad(l, false);
      yield* l.walk(79, { how: "trot" });
      yield* l.pose("sit");
    },
  },
  /** One of them puts a bowl down: that's whose feet it lies at. */
  loves: {
    start(l) {
      here(l, 160, 1);
    },
    calm(l, f) {
      here(l, 96, -1, "lie");
      glad(l);
      f.hand("mine", 40, 92, 0);
      f.hand("theirs", 258, 82, 0);
    },
    *play(l, f) {
      f.hand("theirs", 258, 82, 500);
      yield 500;
      yield* l.face(262);
      l.watchYou();
      yield 700;
      f.hand("mine", 62, 74, 520);
      yield 640;
      f.tap("mine");
      const bowl = (l.toys.bowl = { x: 92, size: 0, want: 1, full: 1, kind: "food" });
      yield 260;
      f.hand("mine", 34, 82, 420);
      yield* l.walk(92 + 43 * l.scale, { how: "trot" });
      yield* l.pose("eat");
      for (let n = 1; n <= 4; n++) {
        yield* l.move("eat");
        bowl.full = 1 - n / 4;
      }
      yield* l.pose("stand");
      f.heart(l.x - 14, l.y - 76);
      bowl.want = 0;
      yield* l.walk(96, { how: "walk" });
      yield* l.pose("lie");
      glad(l);
      f.heart(l.x - 20, l.y - 60);
      yield 900;
      // (The other one waves. It's seen, and it stays where it is.)
      f.tap("theirs");
      yield 300;
      f.tap("theirs");
      l.rig.lookAt({ x: -1, y: 0.2 });
      yield 1300;
      l.rig.lookAt(null);
      yield 700;
      f.away("mine"), f.away("theirs");
      glad(l, false);
      yield 800;
    },
  },
  /** Twice on the screen, and it's there: quick when it's well, slowly when it isn't. */
  comes: {
    start(l) {
      here(l, 62, 1);
    },
    calm(l, f) {
      here(l, 200, 1);
      glad(l);
      f.hand("mine", 244, 70, 0);
    },
    *play(l, f) {
      for (const [x, stands, tired] of [[246, 196, false], [54, 104, true]]) {
        feels(l, tired ? "hungry" : null);
        yield 900;
        f.hand("mine", x, 66, 460);
        yield 520;
        f.tap("mine");
        yield 230;
        f.tap("mine");
        l.rig.notice?.("call");
        yield 260;
        yield* l.walk(stands, { how: tired ? "walk" : "run" });
        yield* l.face(x);
        yield* l.pose("sit");
        l.watchYou();
        if (!tired) glad(l), f.heart(l.x + 16, l.y - 76);
        yield 1500;
        glad(l, false);
        f.away("mine");
      }
      feels(l, null);
      yield 600;
    },
  },
  /** A hand over its back. */
  melts: {
    start(l) {
      here(l, 150, 1, "stand");
    },
    calm(l, f) {
      here(l, 150, 1, "lie");
      glad(l);
      f.hand("mine", 146, 92, 0);
    },
    *play(l, f) {
      yield 1300;
      f.hand("mine", l.x, l.y - 47 * l.scale, 480);
      yield 520;
      // (From here on it's being stroked as ever, live/care.js: that takes over, and when it's done this begins again.)
      f.strokes();
      yield 60000;
    },
  },
  /** Days alone: small, tired, and off it goes with its little bag. Both call, and it's back. */
  leaves: {
    start(l) {
      l.room.within = [-120, 430];
      here(l, 130, 1, "lie");
    },
    calm(l, f) {
      here(l, 130, 1, "lie");
      feels(l, "weak");
      f.show("dim", true);
    },
    *play(l, f) {
      f.show("note", false);
      feels(l, "weak");
      f.show("dim", true);
      l.holds = null;
      yield* l.pose("lie");
      l.rig.lookAt({ x: -0.3, y: 0.4 });
      yield 1500;
      yield* l.move("sigh");
      yield* l.pose("stand");
      l.holds = "bag";
      yield 500;
      yield* l.walk(352, { how: "walk", pace: 2.600, through: true });
      f.show("note", true);
      yield 1700;
      // Both of them call.
      f.hand("mine", 84, 84, 460), f.hand("theirs", 216, 84, 460);
      yield 560;
      f.tap("mine"), f.tap("theirs");
      yield 650;
      f.tap("mine"), f.tap("theirs");
      f.show("dim", false);
      feels(l, null);
      l.holds = null;
      yield 300;
      f.away("mine"), f.away("theirs"), f.show("note", false);
      l.turn(-1);
      yield* l.walk(150, { how: "run" });
      yield* l.pose("sit");
      l.watchYou();
      glad(l);
      f.heart(l.x - 16, l.y - 78);
      yield 500;
      f.heart(l.x + 18, l.y - 70);
      yield 2300;
      glad(l, false);
    },
  },
};

/** The drawn hand goes over its back for a while, as a finger would. Returns the way to end it. */
export function strokes(l, f) {
  const from = performance.now();
  let n = 0;
  const timer = setInterval(() => {
    const t = performance.now() - from, x = l.x + Math.sin(t / 420) * 17 * l.scale, y = l.y - 46 * l.scale + Math.cos(t / 210) * 2;
    if (t > 4200) return clearInterval(timer), f.away("mine");
    f.hand("mine", x, y, 90);
    l.stroke(x, y);
    if (++n % 15 === 0) f.heart(l.x + (n % 2 ? 24 : -22), l.y - 62 * l.scale);
  }, 80);
  return () => clearInterval(timer);
}
export const FILM_KEYS = Object.freeze(Object.keys(FILMS));
