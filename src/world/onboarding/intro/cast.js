// The two of them on the slideshow's pages: the same "<" and "3" the opening ends with, on the same
// stage every step after it uses (../journey/stage.js). They drop out of the opening onto page 1, go
// along from page to page, and land on their little world at the sign-in.
//
// While a page turns, where they are is worked out from how far it has turned (`follow`), like
// everything else on the pages: the finger can hold them in the air, turn them back, or throw them on.
// Standing still they're the stage's again, and do something small of their own (the acts below):
// they tap, watch, read, hide and wait. They never stand in front of what a page shows.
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

/** Where they stand on each page: their feet, in the picture's points, and their size. */
const PLACES = [
  { lt: { x: 84, y: 46, s: 0.9 }, three: { x: 268, y: 46, s: 0.9 } }, // on top of the two phones: yours, and theirs
  { lt: { x: 29, y: 388, s: 0.9 }, three: { x: 327, y: 388, s: 0.9 } }, // either side of your phone
  { lt: { x: 66, y: 46, s: 0.8 }, three: { x: 314, y: 382, s: 0.68 } }, // on top of the chat, and next to its themes
  { lt: { x: 96, y: 296, s: 0.6 }, three: { x: 320, y: 354, s: 0.66 } }, // on the candles' shelf, and on mochi's notification
  { lt: { x: 159, y: 213, s: 0.62 }, three: { x: 191, y: 213, s: 0.62 } }, // together, on their cards, under the yarn
];
/** Page 2: once the jar's sticker is there, "<" stands on it. */
const ON_STICKER = { x: 44, y: 287, s: 0.9 };
/** Page 2's phone ends here on the right, and "3" hides behind it... */
const PHONE_EDGE = 296;
/** ...this far, in the stage's points: watching, and shy. */
const PEEKS = -48, HIDES = -86;
/** From each page to the next: when each one sets off and lands (0 to 1), how high, and how they lean. */
const WAYS = [
  { lt: { off: 0.08, on: 0.7, lift: 30, lean: 10 }, three: { off: 0.12, on: 0.9, lift: 26, lean: -12, pushes: true } },
  { lt: { off: 0.08, on: 0.74, lift: 60, lean: 8 }, three: { off: 0.16, on: 0.86, lift: 50, lean: -8 } },
  { lt: { off: 0.1, on: 0.76, lift: 46, lean: 8 }, three: { off: 0.2, on: 0.88, lift: 40, lean: -8 } },
  { lt: { off: 0.18, on: 0.88, lift: 46, lean: 8 }, three: { off: 0.08, on: 0.76, lift: 40, lean: -8 } },
  { lt: { off: 0.4, on: 0.92, lift: 62, lean: 9, runs: true }, three: { off: 0.32, on: 0.88, lift: 66, lean: 6, runs: true } }, // along their cards, and off the edge onto their world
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

Object.assign(ACTS.any.tell, held);
Object.assign(ACTS, {
  // 1: "<" lands on your phone, and that's the tap. "3" sees the heart come, and gets it.
  "intro-signals": {
    set: ({ first }) => ({ lt: { ...place(0).lt, wait: first ? 120 : 0, hops: 1, high: 150 }, three: { ...place(0).three, wait: first ? 210 : 60, hops: 1, high: 150 }, things: {} }),
    play(d, detail, there) {
      const at = clock(detail);
      const down = Math.max(there.lt, at(540));
      if (!detail.first) held.landed(d);
      if (detail.again) {
        d.ltFace({ looks: [[0, HAPPY], [700, OPEN]], gaze: glance(2, 5, 300, 1300) }, 1500);
        d.threeFace({ looks: [[0, HAPPY], [800, OPEN]], gaze: glance(-2, 5, 500, 1500) }, 1700);
        return;
      }
      d.ltFace({ looks: [[0, OPEN], [down, HAPPY], [down + 420, OPEN], [at(1080), HAPPY], [at(1960), OPEN]], gaze: { x: track([down + 60, 0], [down + 160, -2, outQ], [at(780), 2], [at(1060), 7, ioSine], [at(1900), 7], [at(2050), 0]), y: track([down + 60, 0], [down + 160, 6, outQ], [at(780), 2], [at(1060), 3], [at(1900), 3], [at(2050), 0]) } }, at(2100));
      d.threeFace({ looks: [[0, OPEN], [at(680), { eyes: "open", mouth: "oh", cheeks: 1 }], [at(1060), HAPPY], [at(2300), OPEN]], gaze: { x: track([at(640), 0], [at(740), -7, outQ], [at(1040), -2, ioSine], [at(1700), 0]), y: track([at(640), 0], [at(740), 2, outQ], [at(1040), 6, ioSine], [at(1700), 5], [at(1850), 0]) } }, at(2400));
      d.three(jump(at(1090), 30, 380), at(1800));
      // Answered: it's "<"'s turn to be happy.
      d.after(at(1980), () => d.lt(jump(120, 16, 300), 800));
    },
    rest: [
      (d) => {
        // The foot that tapped, again.
        d.lt({ y: add(jump(100, 9, 220).y, jump(420, 12, 240).y), sy: jump(420, 12, 240).sy, sx: jump(420, 12, 240).sx }, 1100);
        d.ltFace({ looks: [[0, OPEN], [400, HAPPY], [1100, OPEN]], gaze: glance(0, 6, 0, 800) }, 1200);
        d.threeFace({ looks: [[620, HAPPY], [1500, OPEN]], gaze: glance(-6, 0, 480, 1400) }, 1600);
      },
      small.eachOther(7),
      small.hop("three", 14),
    ],
  },
  // 2: "3" wrote it, and hides behind the phone while it's read. "<" reads, and gets up on the jar.
  "intro-notes": {
    set: ({ again }) => ({ lt: { ...(again ? toStage(ON_STICKER) : place(1).lt), hops: 1, high: 120 }, three: { ...place(1).three, hops: 1, high: 120, wait: 60 }, things: {} }),
    play(d, detail, there) {
      const at = clock(detail);
      held.landed(d);
      const shy = { eyes: "happy", mouth: "none", cheeks: 1 };
      if (detail.again) {
        d.ltFace({ looks: [[0, HAPPY], [900, OPEN]], gaze: glance(6, -4, 300, 1500) }, 1700);
        d.threeFace({ looks: [[0, HAPPY], [900, OPEN]] }, 1000);
        d.after(there.three + 320, () => (detail.hide(), d.three({ x: track([0, 0], [300, PEEKS, ioSine]) }, 320)));
        return;
      }
      // Behind the phone; further as the letter comes out; and out again, once it's been read.
      d.after(Math.max(there.three, at(300)) + 20, () => {
        detail.hide();
        const from = (ms) => Math.max(0, at(ms) - at(300) - 20);
        d.three({ x: track([0, 0], [260, PEEKS, ioSine], [from(640), PEEKS], [from(900) + 10, HIDES, ioSine], [from(1500) + 20, HIDES], [from(1760) + 60, PEEKS + 8, outQ], [from(2300) + 80, PEEKS, ioSine]), r: track([from(1500) + 20, 0], [from(1760) + 60, -7, outQ], [from(2300) + 80, 0, ioSine]) }, from(2400) + 100);
      });
      d.threeFace({ looks: [[0, HAPPY], [at(300), OPEN], [at(620), shy], [at(1600) + 60, HAPPY], [at(2600), OPEN]], gaze: glance(-6, -5, at(1500) + 20, at(2500)) }, at(2700));
      d.ltFace({ looks: [[0, HAPPY], [at(340), { eyes: "open", mouth: "oh", cheeks: 1 }], [at(1080), HAPPY], [at(2300), OPEN]], gaze: { x: track([at(200), 0], [at(340), 6, outQ], [at(1150), 6], [at(1300), 0]), y: track([at(200), 0], [at(340), -7, outQ], [at(1150), -7], [at(1300), 0]) } }, at(2400));
      d.after(at(1120), () => {
        d.walk("lt", toStage(ON_STICKER), { hops: 1, high: 66, ms: 330 });
        detail.up?.();
      });
    },
    rest: [
      (d) => d.ltFace({ looks: [[0, OPEN], [1100, HAPPY], [1900, OPEN]], gaze: glance(6, -5, 0, 1500) }, 2000),
      (d) => {
        // Peekaboo.
        d.three({ x: track([0, PEEKS], [240, HIDES, ioSine], [760, HIDES], [980, PEEKS + 12, outQ], [1500, PEEKS, ioSine]), r: track([760, 0], [980, -8, outQ], [1500, 0, ioSine]) }, 1520);
        d.threeFace({ looks: [[0, OPEN], [860, HAPPY], [1800, OPEN]], gaze: glance(-6, 0, 800, 1600) }, 1900);
      },
      small.hop("lt", 12),
    ],
  },
  // 3: "<" listens to the voice note up there, and sways; "3" picks the theme.
  "intro-chat": {
    set: () => ({ lt: { ...place(2).lt, hops: 1, high: 150 }, three: { ...place(2).three, hops: 1, high: 120, wait: 60 }, things: {} }),
    play(d, detail) {
      const at = clock(detail);
      held.landed(d);
      if (detail.again) return;
      const v = at(600), pick = at(1090);
      d.lt({ ...GIVE, r: sway(v) }, v + 1400);
      d.ltFace({ looks: [[0, HAPPY], [v - 60, OPEN], [v + 160, HAPPY], [v + 1500, OPEN]], gaze: glance(3, 6, v - 60, v + 1300) }, v + 1700);
      d.three(jump(pick, 24, 340), pick + 700);
      d.threeFace({ looks: [[0, HAPPY], [at(620), OPEN], [pick + 260, HAPPY], [pick + 1300, OPEN]], gaze: glance(-7, 1, at(800), pick + 900) }, pick + 1500);
    },
    rest: [
      (d) => {
        d.lt({ r: sway(0) }, 1400);
        d.ltFace({ looks: [[0, HAPPY], [1500, OPEN]] }, 1600);
      },
      small.hop("three", 12),
    ],
  },
  // 4: "<" is by the candle as it lights; mochi's phone tells them, under "3"'s feet.
  "intro-shrine": {
    set: () => ({ lt: { ...place(3).lt, hops: 1, high: 120 }, three: { ...place(3).three, hops: 1, high: 120, wait: 60 }, things: {} }),
    play(d, detail) {
      const at = clock(detail);
      held.landed(d);
      if (detail.again) return;
      const lit = at(1110), told = at(1290);
      d.lt({ ...GIVE, r: track([lit - 120, 0], [lit + 60, 6, outQ], [lit + 900, 6], [lit + 1200, 0, ioSine]) }, lit + 1220);
      d.ltFace({ looks: [[0, HAPPY], [at(620), OPEN], [lit, { eyes: "open", mouth: "oh", cheeks: 1 }], [lit + 360, HAPPY], [lit + 1500, OPEN]], gaze: glance(7, -3, at(760), lit + 1200) }, lit + 1700);
      d.three(jump(told, 22, 340), told + 700);
      d.threeFace({ looks: [[0, HAPPY], [at(700), OPEN], [told + 240, HAPPY], [told + 1400, OPEN]], gaze: glance(-5, 5, told + 100, told + 1100) }, told + 1600);
    },
    rest: [
      // The candle again: it's nice and warm.
      (d) => {
        d.lt({ r: track([0, 0], [260, 6, ioSine], [1300, 6], [1600, 0, ioSine]) }, 1620);
        d.ltFace({ looks: [[200, HAPPY], [1500, OPEN]], gaze: glance(7, -3, 0, 1400) }, 1700);
      },
      small.hop("three", 12),
    ],
  },
  // 5: side by side now, where their two cards meet, and they look up at what ties the photos.
  "intro-us": {
    set: () => ({ lt: { ...place(4).lt, hops: 1, high: 150 }, three: { ...place(4).three, hops: 1, high: 150, wait: 60 }, things: {} }),
    play(d, detail) {
      const at = clock(detail);
      held.landed(d);
      const up = at(760);
      d.ltFace({ looks: [[0, HAPPY], [up, OPEN], [up + 520, HAPPY], [up + 1500, OPEN]], gaze: { x: track([up, 0], [up + 120, 3, outQ], [up + 520, 3], [up + 640, 6], [up + 1300, 6], [up + 1450, 0]), y: track([up, 0], [up + 120, -6, outQ], [up + 520, -6], [up + 640, 0]) } }, up + 1600);
      d.threeFace({ looks: [[0, HAPPY], [up + 80, OPEN], [up + 620, HAPPY], [up + 1600, OPEN]], gaze: { x: track([up + 80, 0], [up + 200, -3, outQ], [up + 600, -3], [up + 720, -6], [up + 1400, -6], [up + 1550, 0]), y: track([up + 80, 0], [up + 200, -6, outQ], [up + 600, -6], [up + 720, 0]) } }, up + 1700);
      d.lt({ ...GIVE, r: track([up + 560, 0], [up + 760, 5, ioSine], [up + 1300, 5], [up + 1600, 0, ioSine]) }, up + 1620);
      d.three({ ...GIVE, r: track([up + 620, 0], [up + 820, -5, ioSine], [up + 1300, -5], [up + 1600, 0, ioSine]) }, up + 1620);
    },
    rest: [
      (d) => {
        // A bump, shoulder to shoulder.
        d.lt({ r: track([0, 0], [200, -6, outQ], [340, 8, inQ], [620, 0, ioSine]), x: track([200, 0], [340, 6, inQ], [620, 0]) }, 900);
        d.three({ r: wobble(340, 10, 2.2, 5) }, 1100);
        d.ltFace({ looks: [[200, HAPPY], [900, OPEN]] }, 1100);
        d.threeFace({ looks: [[340, HAPPY], [980, OPEN]] }, 1100);
      },
      small.eachOther(6),
      // Up at the heart on the yarn, both.
      (d) => {
        d.ltFace({ looks: [[0, OPEN], [1300, HAPPY], [2100, OPEN]], gaze: glance(3, -7, 0, 1400) }, 2200);
        d.threeFace({ looks: [[240, OPEN], [1400, HAPPY], [2200, OPEN]], gaze: glance(-3, -7, 260, 1500) }, 2300);
      },
    ],
  },
});
/** The stage's own heart, for the flight that ends with it (flights.js). */
export const HELD_HEART = THINGS.heart.html;

export function makeCast(layer) {
  let stage = null;
  let room = null; // { width, k, top, x }: the pictures on the glass
  let lens = null; // where the stage hangs here: { x, y, k }
  let mine = false;
  let climbed = false; // page 2: "<" is up on the jar's sticker
  const drift = { lt: null, three: null }; // where one still was when it was caught, easing off
  let hidden = "";

  /** A picture's point, on this stage. */
  const toUnits = (x, y) => ({ x: (x - MIDDLE) / SIZE, y: y / SIZE });
  const home = (n, who) => (n === 1 && who === "lt" && climbed ? ON_STICKER : PLACES[n][who]);
  /** The sign-in's world, on the same stage (`door`: where its stage stands on the glass). */
  const atDoor = (door, { x, y, s = 1 }) => ({ x: (door.x + x * door.k - lens.x) / lens.k, y: (door.y + y * door.k - lens.y) / lens.k, s: (s * door.k) / lens.k });

  /** Where someone is with the pages at `pos`, on this stage. */
  function spot(who, pos, door, heart) {
    const n = clamp(Math.floor(pos), 0, DOOR - 1), f = pos - n;
    const { off, on, lift, lean, pushes, runs } = WAYS[n][who];
    const p = smooth((clamp(f) - off) / (on - off));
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
    pose.p = p;
    return pose;
  }

  /** Page 2's phone, in front of "3" while it stands there (never while it's in the air). */
  function hide(pos, p) {
    const n = Math.floor(pos), f = pos - n;
    let shape = "";
    if ((n === 1 && p < 0.05) || (n === 0 && p > 0.97)) {
      const edge = (toUnits(PHONE_EDGE, 0).x + ((n === 1 ? -f : 1 - f) * room.width * AHEAD) / lens.k).toFixed(1), far = 4000;
      shape = `polygon(${edge}px ${-far}px, ${far}px ${-far}px, ${far}px ${far}px, ${edge}px ${far}px)`;
    }
    if (hidden === shape) return;
    hidden = shape;
    stage.spots.three.style.clipPath = shape;
  }

  /** In front of everything again. */
  const unhide = () => hide(DOOR, 1);

  /** From where one is to where it should be: not at once. */
  function ease(who, from, to) {
    const dx = from.x - to.x, dy = from.y - to.y;
    drift[who] = Math.hypot(dx, dy) > 1 ? { dx, dy, ds: from.s - to.s, since: performance.now() } : null;
  }

  return {
    get mine() {
      return mine;
    },
    set climbed(up) {
      climbed = up;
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
        if (who === "three") hide(pos, pose.p);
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
    /** They're there: what they do on page `n`. `walk`: they go there by themselves (a dot, not a swipe). */
    play(n, detail, walk = false) {
      if (n === 1 && climbed !== detail.again) {
        // (It's all there already, and "<" isn't up yet: it's on its way.)
        const from = spot("lt", n, null, null);
        climbed = detail.again;
        if (!walk) ease("lt", from, spot("lt", n, null, null));
      }
      if (walk) {
        drift.lt = drift.three = null;
        unhide();
        stage.tell("upright");
      }
      stage.play(`intro-${PAGES[n].id}`, { ...detail, up: () => (climbed = true), hide: () => hide(n, 0) }, { held: !walk });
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
      unhide();
    },
    heartAt: (door) => ({ x: door.x + HEART_UP.x * door.k, y: door.y + HEART_UP.y * door.k, w: THINGS.heart.w * HEART_UP.s * door.k, h: THINGS.heart.h * HEART_UP.s * door.k }),
  };
}
