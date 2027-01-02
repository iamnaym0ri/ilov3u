// The two of them on the slideshow's pages: the same "<" and "3" the opening ends with, on the same
// stage every step after it uses (../journey/stage.js). They drop out of the opening onto page 1, go
// along from page to page, and land on their little world at the sign-in.
//
// While a page turns, where they are is worked out from how far it has turned (`follow`), like
// everything else on the pages: the finger can hold them in the air, turn them back, or throw them on.
// Standing still they're the stage's again, and do something small of their own (the acts below):
// they tap, watch, swing and laugh. They never stand in front of what a page shows.
import { ACTS, HAPPY, HEART_UP, ON_WORLD, OPEN, WORLD, glance, jump } from "../journey/acts.js";
import { borrowStage } from "../journey/journey.js";
import { THINGS } from "../journey/things.js";
import { add, inQ, ioSine, outQ, track, wobble } from "../../../shared/logo/rig.js";
import { clamp, lerp, smooth } from "./swipe.js";
import { AHEAD } from "./flights.js";
import { DOOR, PAGES } from "./pages.js";

/** Their size on these pages, next to the stage's own. */
const SIZE = 0.46;
/** In the opening they're this big, on that scale: they come down from there. */
const FROM_OPENING = 2.2;
const BOTH = ["lt", "three"];
const MIDDLE = 177; // of a picture, 354 across
const EDGE = 5; // the upper edge of the window they stand on, in the picture's points

/** Where they stand on each page: their feet, in the picture's points, and their size. Always on the edge of the window, the heart between them (intro.css `.in-heart`); right of "i have an invite", left of "skip". */
const stand = (lt, three) => ({ lt: { x: lt, y: EDGE, s: 0.84 }, three: { x: three, y: EDGE - 5, s: 0.84 } });
const PLACES = [stand(164, 252), stand(176, 230), stand(162, 244), stand(168, 258), stand(160, 242), stand(166, 248), stand(164, 222)];
/** From each page to the next: when each one sets off and lands (0 to 1), how high, and how they lean. `pushes`: behind the flying heart. */
// (Nearly the whole way in the air: on the glass they hop where they are, and the next window comes in under them.)
const ahead = (lift, more) => ({ off: 0.01, on: 0.92, lift, lean: 9, ...more }), after = (lift, more) => ({ off: 0.04, on: 0.98, lift, lean: -9, ...more });
const WAYS = [
  { lt: ahead(26), three: after(26, { lean: -12, pushes: true }) },
  { lt: ahead(44), three: after(36) },
  { lt: after(38), three: ahead(44) },
  { lt: ahead(30), three: after(26, { lean: -12, pushes: true }) },
  { lt: after(42), three: ahead(34) },
  { lt: ahead(40), three: after(46) },
  { lt: { off: 0.4, on: 0.92, lift: 62, lean: 9, runs: true }, three: { off: 0.32, on: 0.88, lift: 66, lean: 6, runs: true } }, // along the edge, and off it onto their world
];

// ---------- what they do on each page ----------
// `since`: how long ago the page turned (its picture's clock); `again`: they've been here, it's all
// there already; `rest`: not before this, they're still landing.
const clock = ({ since = 0, rest = 0 }) => (ms) => Math.max(rest, ms - since);
/** The little give as they land. */
const GIVE = { sx: track([0, 1], [60, 1.1, outQ], [190, 0.98], [290, 1]), sy: track([0, 1], [60, 0.86, outQ], [190, 1.04], [290, 1]) };
const sway = (t) => track([t, 0], [t + 200, -7, ioSine], [t + 480, 7, ioSine], [t + 760, -6, ioSine], [t + 1040, 5, ioSine], [t + 1300, 0, ioSine]);
const small = {
  hop: (who, high = 14) => (d) => {
    d[who](jump(120, high, 300), 800);
    d[`${who}Face`]({ looks: [[90, HAPPY], [620, OPEN]] }, 800);
  },
  /** One nudges the air, the other looks over and laughs. */
  eachOther: (far = 6) => (d) => {
    d.ltFace({ looks: [[0, OPEN], [620, HAPPY], [1500, OPEN]], gaze: glance(far, 0, 0, 1400) }, 1700);
    d.threeFace({ looks: [[500, OPEN], [760, HAPPY], [1600, OPEN]], gaze: glance(-far, 0, 420, 1500) }, 1800);
  },
};
/** On every page, and at the sign-in: pulled at, and let go. */
const held = {
  lifted(d, way) {
    const look = (x) => ({ looks: [[0, { eyes: "open", mouth: "oh", cheeks: 1 }]], gaze: { x: track([0, 0], [130, x, outQ]), y: track([0, 0], [130, -2, outQ]) } });
    d.ltFace(look(way * 7), 160);
    d.threeFace(look(way * 7), 160);
    held.upright(d);
  },
  /** Whatever they were in the middle of (a lean, half behind a phone): out of it, gently. */
  upright(d) {
    d.lt({}, 180);
    d.three({}, 180);
  },
  landed(d) {
    d.lt(GIVE, 300);
    d.three(GIVE, 300);
    d.ltFace({ looks: [[0, HAPPY], [700, OPEN]] }, 800);
    d.threeFace({ looks: [[0, HAPPY], [820, OPEN]] }, 900);
  },
};
const place = (n) => Object.fromEntries(BOTH.map((who) => [who, toStage(PLACES[n][who])]));
const toStage = ({ x, y, s }) => ({ x: (x - MIDDLE) / SIZE, y: y / SIZE, s });

/** What's in the window, both of them look: `to` is where, for "<" and for "3". */
const watch = (to = [2, -2], ms = 1900) => (d) => {
  d.ltFace({ looks: [[0, OPEN], [ms - 700, HAPPY], [ms + 300, OPEN]], gaze: glance(to[0], 7, 0, ms) }, ms + 500);
  d.threeFace({ looks: [[200, OPEN], [ms - 500, HAPPY], [ms + 500, OPEN]], gaze: glance(to[1], 7, 180, ms + 200) }, ms + 700);
};
/** A bump, shoulder to shoulder. */
const bump = (d) => {
  d.lt({ r: track([0, 0], [200, -6, outQ], [340, 8, inQ], [620, 0, ioSine]), x: track([200, 0], [340, 6, inQ], [620, 0]) }, 900);
  d.three({ r: wobble(340, 10, 2.2, 5) }, 1100);
  d.ltFace({ looks: [[200, HAPPY], [900, OPEN]] }, 1100);
  d.threeFace({ looks: [[340, HAPPY], [980, OPEN]] }, 1100);
};
const swing = (d) => {
  d.lt({ r: sway(0) }, 1400);
  d.ltFace({ looks: [[0, HAPPY], [1500, OPEN]] }, 1600);
  d.three({ r: sway(120) }, 1600);
  d.threeFace({ looks: [[160, HAPPY], [1700, OPEN]] }, 1800);
};
/** The foot that taps, by the one who'd like you to. */
const tap = (d) => {
  d.lt({ y: add(jump(100, 9, 220).y, jump(420, 12, 240).y), sy: jump(420, 12, 240).sy, sx: jump(420, 12, 240).sx }, 1100);
  d.ltFace({ looks: [[0, OPEN], [400, HAPPY], [1100, OPEN]], gaze: glance(0, 7, 0, 800) }, 1200);
  d.threeFace({ looks: [[620, HAPPY], [1500, OPEN]], gaze: glance(-6, 0, 480, 1400) }, 1600);
};
/** They did what the page is for. */
held.glad = (d) => {
  d.lt(jump(40, 26, 340), 700);
  d.three(jump(150, 30, 360), 800);
  d.ltFace({ looks: [[0, HAPPY], [1700, OPEN]] }, 1800);
  d.threeFace({ looks: [[90, HAPPY], [1850, OPEN]] }, 1950);
};
/** What they do now and then while a page stands there, and where they look. */
const DOES = [
  { look: [3, -3], rest: [tap, watch([4, -2]), small.eachOther(7)] },
  { look: [-3, -5], rest: [watch([-3, -5], 2400), small.hop("three", 14), small.eachOther(6)] },
  { look: [-4, -6], rest: [watch([-4, -6], 2600), small.eachOther(7), small.hop("lt", 12)] },
  { look: [2, -3], rest: [watch([2, -3], 2200), swing, small.hop("three", 12)] },
  { look: [-3, 3], rest: [bump, watch([-4, 4]), small.eachOther(7)] },
  { look: [3, -3], rest: [small.hop("lt", 15), watch([2, -2]), bump] },
  { look: [1, -1], rest: [watch([0, 0], 2600), swing, small.eachOther(5)] },
];

Object.assign(ACTS.any.tell, held);
Object.assign(
  ACTS,
  Object.fromEntries(
    PAGES.map(({ id }, n) => [
      `intro-${id}`,
      {
        set: ({ first } = {}) => ({ lt: { ...place(n).lt, wait: first ? 120 : 0, hops: 1, high: 130 }, three: { ...place(n).three, wait: first ? 210 : 60, hops: 1, high: 130 }, things: {} }),
        play(d, detail) {
          const at = clock(detail);
          if (!detail.first) held.landed(d);
          if (detail.again) return;
          // Down at the window first, then up at each other.
          const [lt, three] = DOES[n].look, down = at(700);
          d.ltFace({ looks: [[0, HAPPY], [down, OPEN], [down + 1300, HAPPY], [down + 2300, OPEN]], gaze: { x: track([down, 0], [down + 140, lt, outQ], [down + 1200, lt], [down + 1320, 6, outQ], [down + 2000, 6], [down + 2150, 0]), y: track([down, 0], [down + 140, 7, outQ], [down + 1200, 7], [down + 1320, 0, outQ]) } }, down + 2400);
          d.threeFace({ looks: [[0, HAPPY], [down + 90, OPEN], [down + 1450, HAPPY], [down + 2450, OPEN]], gaze: { x: track([down + 90, 0], [down + 230, three, outQ], [down + 1380, three], [down + 1500, -6, outQ], [down + 2200, -6], [down + 2350, 0]), y: track([down + 90, 0], [down + 230, 7, outQ], [down + 1380, 7], [down + 1500, 0, outQ]) } }, down + 2600);
        },
        rest: DOES[n].rest,
      },
    ]),
  ),
);
/** The stage's own heart, for the flight that ends with it (flights.js). */
export const HELD_HEART = THINGS.heart.html;

export function makeCast(layer) {
  let stage = null;
  let room = null; // { width, k, top, x }: the pictures on the glass
  let lens = null; // where the stage hangs here: { x, y, k }
  let mine = false;
  const drift = { lt: null, three: null }; // where one still was when it was caught, easing off

  /** A picture's point, on this stage. */
  const toUnits = (x, y) => ({ x: (x - MIDDLE) / SIZE, y: y / SIZE });
  const home = (n, who) => PLACES[n][who];
  /** The sign-in's world, on the same stage (`door`: where its stage stands on the glass). */
  const atDoor = (door, { x, y, s = 1 }) => ({ x: (door.x + x * door.k - lens.x) / lens.k, y: (door.y + y * door.k - lens.y) / lens.k, s: (s * door.k) / lens.k });

  /** Where someone is with the pages at `pos`, on this stage. */
  function spot(who, pos, door, heart) {
    const n = clamp(Math.floor(pos), 0, DOOR - 1), f = pos - n;
    const { off, on, lift, lean, pushes, runs } = WAYS[n][who];
    // (Setting off at once, they keep up with the finger from its first point on.)
    const t = clamp((clamp(f) - off) / (on - off)), p = runs ? smooth(t) : 1 - (1 - t) ** 1.6;
    const ride = (pages) => (pages * room.width * AHEAD) / lens.k;
    const from = { ...toUnits(home(n, who).x, home(n, who).y), s: home(n, who).s };
    const to = n + 1 === DOOR ? (door ? atDoor(door, ON_WORLD[who]) : from) : { ...toUnits(home(n + 1, who).x, home(n + 1, who).y), s: home(n + 1, who).s };
    const air = Math.sin(Math.PI * p);
    const pose = { x: lerp(from.x + ride(runs ? 0 : -f), to.x + ride(1 - f), p), y: lerp(from.y, to.y, p) - (lift / SIZE) * air, s: lerp(from.s, to.s, p), r: lean * air };
    if (runs && f < off) {
      // They stay where they are on the glass, and the cards go by under their feet.
      const step = Math.sin((clamp(f) / off) * Math.PI * (who === "lt" ? 3 : 2));
      pose.y -= (7 / SIZE) * Math.abs(step);
      pose.r = lean * clamp(f / 0.08) * (1 - clamp((f - off + 0.08) / 0.08));
    }
    if (pushes && heart) {
      // Behind the heart, hands on it, for the middle of the way.
      const much = smooth((p - 0.12) / 0.3) * (1 - smooth((p - 0.62) / 0.3));
      pose.x = lerp(pose.x, (heart.x - lens.x + 30 * room.k) / lens.k, much);
      pose.y = lerp(pose.y, (heart.y - lens.y + 34 * room.k) / lens.k, much);
    }
    // A crouch before it, long in the air.
    const fold = track([0, 0], [0.1, 0.1], [0.28, -0.07], [0.7, -0.05], [1, 0])(p);
    pose.sx = 1 + fold * 0.6;
    pose.sy = 1 - fold;
    return pose;
  }

  /** From where one is to where it should be: not at once. */
  function ease(who, from, to) {
    const dx = from.x - to.x, dy = from.y - to.y;
    drift[who] = Math.hypot(dx, dy) > 1 ? { dx, dy, ds: from.s - to.s, since: performance.now() } : null;
  }

  return {
    get mine() {
      return mine;
    },
    /** The pictures' place on the glass. */
    size(next) {
      room = next;
      lens = { x: room.x, y: room.top, k: SIZE * room.k };
      if (mine) stage.place(lens.x, lens.y, lens.k);
    },
    /** The stage comes into the slideshow's hands. `from`: where it stood (the sign-in's). */
    take(from = null) {
      stage = borrowStage();
      mine = true;
      stage.lens.getAnimations().forEach((animation) => animation.cancel());
      if (from) {
        const poses = stage.holdStill();
        for (const who of BOTH) stage.carry(who, atDoor(from, poses[who]));
      }
      layer.append(stage.node);
      stage.place(lens.x, lens.y, lens.k);
    },
    /** The first page: they come down out of the opening. */
    first() {
      stage.play(`intro-${PAGES[0].id}`, { first: true }, { falls: FROM_OPENING });
    },
    /** Where they are now is where a turn starts from, whatever they were doing. */
    grab(pos, door, heart, way) {
      const poses = stage.holdStill();
      for (const who of BOTH) ease(who, poses[who], spot(who, pos, door, heart));
      stage.tell("lifted", way);
    },
    get drifting() {
      return Boolean(drift.lt || drift.three);
    },
    /** With the pages at `pos`. `heart`: the flying one, on the glass; `held`: they have it themselves. */
    follow(pos, door, heart, held) {
      const now = performance.now();
      for (const who of BOTH) {
        const pose = spot(who, pos, door, heart);
        const off = drift[who];
        if (off) {
          const t = (now - off.since) / 58;
          const left = (1 + t) * Math.exp(-t);
          pose.x += off.dx * left;
          pose.y += off.dy * left;
          pose.s += off.ds * left;
          if (left < 0.01) drift[who] = null;
        }
        stage.carry(who, pose);
      }
      // Their world rolls in with the sign-in.
      const f = pos - (DOOR - 1);
      if (door && f > 0.06) {
        const away = 1 - f;
        const at = atDoor(door, WORLD);
        const size = THINGS.globe.w / 2 - 13;
        stage.carryThing("globe", { x: at.x + (away * room.width * AHEAD) / lens.k, y: at.y, s: at.s, r: ((away * room.width * AHEAD) / (size * door.k)) * (180 / Math.PI) * 0.5 }, "back");
        const heartAt = atDoor(door, HEART_UP);
        stage.carryThing("heart", held && { ...heartAt, x: heartAt.x + (away * room.width * AHEAD) / lens.k });
      } else {
        stage.carryThing("globe", null);
        stage.carryThing("heart", null);
      }
    },
    landed: () => stage.tell("landed"),
    cheer: () => stage.tell("glad"),
    /** They're there: what they do on page `n`. `walk`: they go there by themselves (a dot, not a swipe). */
    play(n, detail, walk = false) {
      if (walk) {
        drift.lt = drift.three = null;
        stage.tell("upright");
      }
      stage.play(`intro-${PAGES[n].id}`, detail, { held: !walk });
    },
    /** Only pulled at: they carry on. */
    carryOn: () => stage.carryOn(),
    /**
     * To the sign-in: from here they're on its own stage (journey.js), and stand on it already. With
     * `door` they don't yet: they set off from where they are on the glass, told in its measure.
     */
    give(door = null) {
      mine = false;
      if (door) {
        const poses = stage.holdStill();
        stage.tell("upright");
        for (const who of BOTH) stage.carry(who, { x: (lens.x + poses[who].x * lens.k - door.x) / door.k, y: (lens.y + poses[who].y * lens.k - door.y) / door.k, s: (poses[who].s * lens.k) / door.k });
      } else {
        for (const who of BOTH) stage.carry(who, ON_WORLD[who]);
        stage.carryThing("globe", WORLD, "back");
        stage.carryThing("heart", HEART_UP);
      }
      drift.lt = drift.three = null;
    },
    heartAt: (door) => ({ x: door.x + HEART_UP.x * door.k, y: door.y + HEART_UP.y * door.k, w: THINGS.heart.w * HEART_UP.s * door.k, h: THINGS.heart.h * HEART_UP.s * door.k }),
  };
}
