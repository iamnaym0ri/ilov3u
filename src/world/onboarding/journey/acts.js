// What happens on the first-run stage (stage.js), step by step. "<" is you and "3" is your person:
// they share a little world on the sign-in screen, then the 3 goes home and "<" gets everything ready
// for them, sends the invite, and keeps the other half of the bench.
//
// One thread runs through it: the spare key goes under a flowerpot (the recovery code), and the plant
// in that pot grows a little with every step, and by itself while the invite is out. It flowers when
// your person arrives.
//
// An act: `set` (where everyone and everything stands; a thing two steps share moves over by itself),
// `play(d)` (what they do on arriving), `rest` (small things now and then, while someone reads),
// `tell` (what typing, tapping, waiting or an error does), and `tall`, `wide` and `under` (the room it needs:
// how high above the floor it reaches, how far across, and how far below it; `peeping`: the floor is
// the slot's own bottom edge). Points and ms, as in stage.js.
import { add, hop, inQ, io, ioSine, outC, outQ, pop, track, wobble } from "../../../shared/logo/rig.js";
import { routeAt } from "./things.js";

// ---------- small moves anyone can make ----------
export const HAPPY = { eyes: "happy", mouth: "smile", cheeks: 1 };
export const OPEN = { eyes: "open", mouth: "smile", cheeks: 1 };
/** Looking somewhere for a while, then back. */
export const glance = (x, y, t0, t1) => ({ x: track([t0, 0], [t0 + 110, x, outQ], [t1, x], [t1 + 130, 0]), y: track([t0, 0], [t0 + 110, y, outQ], [t1, y], [t1 + 130, 0]) });
/** A jump on the spot: a crouch, the air, a little give. */
export const jump = (t0, high, ms = 360) => {
  const fold = add(track([t0 - 110, 0], [t0 - 10, 0.11, outQ], [t0 + 60, -0.07, outQ], [t0 + ms * 0.6, -0.02], [t0 + ms - 10, 0]), track([t0 + ms - 10, 0], [t0 + ms + 50, 0.11, outQ], [t0 + ms + 170, -0.03], [t0 + ms + 260, 0]));
  return { y: hop(t0, t0 + ms, high), sx: (t) => 1 + fold(t) * 0.6, sy: (t) => 1 - fold(t) };
};
/** A small heart floating up from someone, at (x, y). Made just before it is seen, not as the step begins. */
export const love = (d, x, y, delay = 0, way = 1) => (delay > 90 && !d.calm ? void d.after(delay - 30, () => heart(d, x, y, 30, way)) : heart(d, x, y, delay, way));
const heart = (d, x, y, delay, way) =>
  d.puff("heart", { x: (t) => x + way * (8 * outC(Math.min(1, t / 900)) + Math.sin(t / 170) * 4), y: track([0, y], [1200, y - 58, outC]), s: track([0, 0.2], [190, 1, pop], [900, 0.92], [1200, 0.6]), r: track([0, way * -14], [1200, way * 12]), o: track([0, 0], [80, 1], [850, 1], [1200, 0]) }, 1200, { delay });

/** How long the walk here takes. */
const landed = (there, who = "lt") => there[who] ?? 0;

const look = {
  /** Down at the words, then up at you. */
  words(d) {
    d.ltFace({ looks: [[0, OPEN]], gaze: { x: track([0, 0], [140, 1.5, outQ], [700, 4], [900, -2], [1300, 4], [1450, 0]), y: track([0, 0], [140, 6, outQ], [1300, 6], [1450, 0]) } }, 1500);
  },
  hop(d) {
    d.lt(jump(120, 13, 300), 800);
    d.ltFace({ looks: [[90, HAPPY], [560, OPEN]] }, 800);
  },
  tilt(d) {
    d.lt({ r: track([0, 0], [260, 7, ioSine], [900, 7], [1180, 0, ioSine]) }, 1200);
  },
};

/** A poke: a giggle and a wriggle. */
const tickled = (d) => {
  d.lt({ r: wobble(0, 13, 4.2, 5), sx: track([0, 1], [70, 1.06, outQ], [220, 0.98], [340, 1]), sy: track([0, 1], [70, 0.92, outQ], [220, 1.03], [340, 1]) }, 900);
  d.ltFace({ looks: [[0, HAPPY], [820, OPEN]] }, 1000);
};

/** Waiting for an answer a while: it looks up and thinks, and looks at you. */
const think = (d, on, detail) => {
  if (!on) return;
  const again = () => {
    if (!detail.busy) return;
    d.ltFace({ looks: [[0, OPEN]], gaze: { x: track([0, 0], [200, 4, outQ], [1100, 5], [1300, -3], [2000, -4], [2200, 0]), y: track([0, 0], [200, -6, outQ], [2000, -6], [2200, 0]) } }, 2300);
    d.lt({ r: track([0, 0], [300, 5, ioSine], [1150, 5], [1450, -4, ioSine], [2000, -4], [2300, 0, ioSine]) }, 2300);
    if (!d.calm) d.after(2600, again);
  };
  if (!d.calm) d.after(700, again);
};
/** "Hm, no": a small shake of the head. Never a telling-off. */
const unsure = (d) => {
  d.lt({ x: wobble(0, 6, 3.4, 5), r: wobble(0, -5, 3.4, 5) }, 900);
  d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh", cheeks: 1 }], [620, OPEN]] }, 900);
};

// ---------- the sign-in's little world ----------
export const WORLD = { x: 0, y: -44 };
export const ON_WORLD = { lt: { x: -33, y: -113, s: 0.8 }, three: { x: 33, y: -113, s: 0.8 } };
/** The slideshow's heart, held up between them. */
export const HEART_UP = { x: 1, y: -236, s: 1.3 };

// ---------- the bench ----------
const SEAT = -50;
const MINE = { x: -44, y: SEAT, s: 0.92 };
const BENCH = { benchBack: { x: 12, y: -48, z: "back", from: { y: 20, s: 0.9 }, at: 60 }, benchSeat: { x: 12, y: 2, z: "back", from: { y: 20, s: 0.9 }, at: 60 } };
const POT_BY_BENCH = { x: -150, y: 4, s: 0.86, z: "front" };

/** It pats the empty place beside it. */
function pat(d) {
  const tap = (t0) => track([t0, 0], [t0 + 70, 1, outQ], [t0 + 170, 0, ioSine]);
  const pats = add(tap(260), tap(470));
  const lean = track([0, 0], [220, 10, outQ], [640, 10], [900, 0, ioSine]);
  d.lt({ r: (t) => lean(t) + pats(t) * 4, x: track([0, 0], [220, 7, outQ], [640, 7], [900, 0, ioSine]), sy: (t) => 1 - pats(t) * 0.025 }, 920);
  d.ltFace({ looks: [[0, OPEN], [640, HAPPY], [1300, OPEN]], gaze: { x: track([0, 0], [140, 7, outQ], [640, 7], [780, 0]), y: track([0, 0], [140, 3, outQ], [640, 3], [780, 0]) } }, 1400);
  if (d.has("saved")) d.thing("saved", { y: (t) => -pats(t - 40) * 5, r: (t) => pats(t - 30) * 5 }, 760);
}
/** It hums to itself. */
function swayNote(d) {
  const much = track([0, 0], [300, 1], [1900, 1], [2300, 0]);
  d.lt({ r: (t) => 6 * Math.sin((t / 900) * Math.PI * 2) * much(t) }, 2350);
  d.ltFace({ looks: [[80, HAPPY], [2150, OPEN]] }, 2300);
  [0, 1].forEach((i) =>
    d.puff("music", { x: (t) => -76 - i * 12 - 10 * outC(t / 1300) + Math.sin(t / 190) * 4, y: track([0, -152 - i * 6], [1300, -206 - i * 8, outC]), r: track([0, -12], [650, 10], [1300, -8]), s: track([0, 0.3], [200, 0.9, pop], [1300, 0.8]), o: track([0, 0], [100, 1], [950, 1], [1300, 0]) }, 1300, { delay: 260 + i * 760 }),
  );
}

// ---------- the cake ----------
const cakeLit = (d, lit) => {
  for (let i = 0; i < 4; i++) {
    const on = i < lit;
    d.detail.lit ??= [];
    if (Boolean(d.detail.lit[i]) === on) continue;
    d.detail.lit[i] = on;
    if (on) d.piece("cake", `flame-${i}`, { s: track([0, 0.1], [300, 1, pop]), o: track([0, 0], [40, 1]) }, 320, { blend: false });
    else d.piece("cake", `flame-${i}`, { s: track([0, 1], [120, 0.3]), o: track([0, 1], [120, 0]) }, 120, { blend: false });
  }
};

// ---------- the letter ----------
/** The note goes in, the flap comes down, the seal is pressed. */
function seal(d, t) {
  d.piece("letter", "note", { y: track([t, -26], [t + 240, 26, inQ]), o: track([t + 190, 1], [t + 240, 0]) }, t + 260, { blend: false });
  d.piece("letter", "flap", { sy: track([0, -0.9], [t + 200, -0.9], [t + 330, 0.05, inQ], [t + 450, 1, outQ]) }, t + 460, { blend: false });
  d.piece("letter", "seal", { s: track([0, 1.9], [t + 470, 1.9], [t + 600, 0.92, inQ], [t + 700, 1.04, outQ], [t + 780, 1]), o: track([0, 0], [t + 470, 0], [t + 520, 1]) }, t + 800, { blend: false });
  d.thing("letter", { y: track([t + 590, 0], [t + 650, 7, outQ], [t + 820, -2], [t + 920, 0]), r: wobble(t + 600, 3, 2.8, 5) }, t + 1300);
  d.lt({ r: track([t + 380, 0], [t + 560, -7, outQ], [t + 610, 8, inQ], [t + 900, 0, ioSine]) }, t + 1000);
  d.ltFace({ looks: [[t, { eyes: "open", mouth: "oh" }], [t + 620, HAPPY], [t + 1400, OPEN]], gaze: glance(7, -3, t, t + 1300) }, t + 1600);
  [-1, 1, 0.4].forEach((way, i) => love(d, 74 + way * 20, -196 - i * 6, t + 620 + i * 110, way));
}

// ---------- the waiting screen's hours ----------
/** At night it sleeps on its side of the bench. */
const asleep = (detail) => detail.hour >= 22 || detail.hour < 6;
const dark = (detail) => detail.hour >= 20 || detail.hour < 6;
/** The sky at this hour, and the lights along the bench once it's dark. */
const skyAt = (detail) =>
  dark(detail)
    ? { moon: { x: -150, y: -184, s: 0.96, z: "back", at: 260, from: { y: 50 } }, stars: { x: 30, y: -182, z: "back", at: 420, from: { y: 10 } } }
    : { sun: { x: -150, y: -184, s: 1.04, z: "back", at: 260, from: { y: 60, r: -60 } }, cloud: { x: 116, y: -150, s: 0.86, z: "back", at: 380, from: { x: 60, s: 1 } } };
const lightsAt = (detail) => (dark(detail) ? { lights: { ...BENCH.benchBack, at: 520, from: { y: -14, s: 0.96 } } } : {});
const skyMoves = (d) =>
  d.after(560, () => {
    d.piece("sun", "rays", { r: (time) => (time / 24000) * 360 }, 24000, { loop: true });
    twinkle(d);
  });
const drift = { y: (t) => -3.5 * Math.sin((t / 2400) * Math.PI * 2), r: (t) => 4 * Math.sin((t / 2400) * Math.PI * 2 + 0.7) - 4 * Math.sin(0.7) };
const sail = (d) => d.thing("plane", drift, 2400, { loop: true });
const letterAt = (way) => {
  const at = routeAt(way);
  return { x: at.x, y: at.y, r: at.turn + 28, s: 0.78 };
};
function twinkle(d) {
  ["a", "b"].forEach((name, i) => d.piece("lights", `glow-${name}`, { o: (t) => 0.62 + 0.38 * Math.sin((t / 2600) * Math.PI * 2 + i * Math.PI) }, 2600, { loop: true }));
  ["a", "b", "c"].forEach((name, i) => d.piece("stars", `star-${name}`, { s: (t) => 0.86 + 0.18 * Math.sin((t / 3200) * Math.PI * 2 + i * 2) }, 3200, { loop: true }));
}
function doze(d, t) {
  d.ltFace({ looks: [[0, OPEN], [t - 500, { eyes: "happy", mouth: "oh" }], [t - 60, { eyes: "asleep", mouth: "smile" }]] }, t);
  d.lt({ r: track([t - 500, 0], [t + 300, -5, ioSine]), y: track([t - 500, 0], [t - 250, -4, ioSine], [t + 100, 0, ioSine]) }, t + 320);
  const breath = (i = 0) => {
    d.puff("zed", { x: (time) => -66 - 16 * (time / 2200) + Math.sin(time / 300) * 4, y: track([0, -146], [2200, -196, outC]), s: track([0, 0.4], [500, 0.9, outQ], [2200, 1.15]), r: track([0, -10], [2200, 10]), o: track([0, 0], [300, 1], [1500, 1], [2200, 0]) }, 2200);
    if (!d.calm) d.after(i % 3 === 2 ? 2600 : 1100, () => breath(i + 1));
  };
  if (!d.calm) d.after(t + 300, () => breath());
}
/** A kiss for wherever they are. */
function kiss(d) {
  d.lt({ r: track([0, 0], [240, -6, outQ], [380, 8, inQ], [800, 0, ioSine]) }, 900);
  d.ltFace({ looks: [[200, { eyes: "happy", mouth: "oh" }], [620, HAPPY], [1200, OPEN]] }, 1300);
  [1, 1.5, 0.7].forEach((way, i) => love(d, -6 + i * 8, -118 - i * 4, 360 + i * 170, way));
}

/** The spare key, where the pot hides it. */
const UNDER_POT = { x: 66, y: -8, r: 84, s: 0.8, z: "back" };
/** The mailbox's flag: across it, or up when there's something in it. */
const flag = (d, up, ms) => d.piece("mailbox", "flag", { r: up ? track([0, -82], [ms * 0.55, 12, outQ], [ms * 0.8, -5, ioSine], [ms, 0, ioSine]) : track([0, ms > 50 ? 0 : -82], [ms, -82, inQ]) }, ms + 10, { blend: false });
/** An ear to the can. Nothing. */
const listen = (d, t) => {
  d.lt({ r: track([t, 0], [t + 240, 9, outQ], [t + 1200, 9], [t + 1500, 0, ioSine]), x: track([t, 0], [t + 240, 5, outQ], [t + 1200, 5], [t + 1500, 0]) }, t + 1520);
  d.ltFace({ looks: [[0, OPEN], [t + 160, { mouth: "none" }], [t + 900, { mouth: "oh" }], [t + 1700, OPEN]], gaze: glance(7, 0, t, t + 1300) }, t + 1900);
};
/** The string between the cans: hanging, or (the codes match) pulled tight. */
const tighten = (d, tight, detail) => {
  detail.tight = tight;
  d.show("cans", "tight", tight);
  d.show("cans", "string", !tight);
};
/** Something whispered down the string: way 1 is from "<" to "3". */
function whisper(d, way, detail) {
  const says = way > 0 ? "lt" : "three", hears = way > 0 ? "three" : "lt";
  d[says]({ r: track([0, 0], [140, way * 6, outQ], [520, way * 6], [800, 0, ioSine]) }, 820);
  d[`${says}Face`]({ looks: [[0, { eyes: "happy", mouth: "oh" }], [520, HAPPY], [1500, OPEN]], gaze: { x: track([0, 0], [120, way * 5, outQ], [1300, way * 5], [1460, 0]) } }, 1600);
  const hums = track([100, 0], [180, 1], [900, 0, outQ]);
  if (detail.tight) d.piece("cans", "tight", { y: (t) => 1.6 * Math.sin(t / 20) * hums(t) }, 920);
  else d.piece("cans", "string", { sy: (t) => 1 + 0.5 * Math.sin(t / 34) * hums(t) }, 920);
  d.puff("heart", { x: track([0, way * -46], [620, way * 46, io]), y: (t) => (detail.tight ? 0 : 16 * Math.sin(Math.PI * Math.min(1, t / 620))) - 58, s: track([0, 0.2], [120, 0.6, pop], [520, 0.6], [640, 0.2]), o: track([0, 0], [60, 1], [560, 1], [640, 0]) }, 660, { delay: 160 });
  d[`${hears}Face`]({ looks: [[0, OPEN], [760, { mouth: "oh" }], [900, HAPPY], [1900, OPEN]], gaze: { x: track([0, 0], [120, way * -4, outQ], [1500, way * -4], [1660, 0]) } }, 2000);
  d[hears](jump(920, 13, 320), 1500);
}

export const ACTS = {
  /** What every act does unless it says otherwise. */
  any: {
    tell: {
      tap: tickled,
      error: unsure,
      busy: think,
      type: (d) => d.lt({ sx: track([0, 1], [60, 1.02], [160, 1]), sy: track([0, 1], [60, 0.975], [160, 1]) }, 180),
      focus: (d) => d.ltFace({ looks: [[0, OPEN]], gaze: { y: track([0, 0], [160, 6, outQ]), x: track([0, 0], [160, 2, outQ]) } }, 200),
      done: look.hop,
    },
  },

  /** Sign-in: the two of them on their little world. It turns, slowly. */
  world: {
    tall: 252, wide: 250, under: 60,
    // (`heart`: they came from the slideshow, with the heart of its last page between them.)
    set: ({ heart }) => ({
      lt: { ...ON_WORLD.lt, hops: 1, high: 46, wait: heart ? 0 : 120 },
      three: { ...ON_WORLD.three, hops: 1, high: 46, wait: heart ? 60 : 200 },
      things: { globe: { ...WORLD, z: "back", at: 0, from: { y: 40, s: 0.7 } }, ...(heart ? { heart: { ...HEART_UP, at: 260, from: { y: 40, s: 0.4 } } } : {}) },
      grow: 0,
    }),
    play(d, detail, there) {
      const t = Math.max(landed(there), landed(there, "three"));
      d.thing("globe", { r: (time) => -(time / 90000) * 360 }, 90000, { loop: true });
      d.ltFace({ looks: [[0, OPEN], [t, HAPPY], [t + 700, OPEN]], gaze: glance(5, 0, t + 300, t + 1300) }, t + 1600);
      d.threeFace({ looks: [[0, OPEN], [t, HAPPY], [t + 820, OPEN]], gaze: glance(-5, 0, t + 420, t + 1300) }, t + 1600);
      if (d.has("heart")) d.thing("heart", { y: (time) => -2.5 * Math.sin((time / 2800) * Math.PI * 2), s: (time) => 1 + 0.035 * Math.sin((time / 1400) * Math.PI * 2) }, 2800, { loop: true });
      else love(d, 0, -232, t + 60);
    },
    rest: [
      (d) => {
        // A little bump, shoulder to shoulder.
        d.lt({ r: track([0, 0], [200, -6, outQ], [340, 9, inQ], [620, 0, ioSine]), x: track([200, 0], [340, 4, inQ], [620, 0]) }, 900);
        d.three({ r: wobble(340, 10, 2.2, 5) }, 1100);
        d.ltFace({ looks: [[200, HAPPY], [900, OPEN]] }, 1100);
        d.threeFace({ looks: [[340, HAPPY], [980, OPEN]] }, 1100);
        love(d, 2, -224, 380);
      },
      (d) => {
        d.lt(jump(120, 15, 320), 900);
        d.three(jump(260, 17, 320), 900);
        d.ltFace({ looks: [[100, HAPPY], [640, OPEN]] }, 900);
        d.threeFace({ looks: [[240, HAPPY], [760, OPEN]] }, 900);
      },
      (d) => {
        d.ltFace({ looks: [[0, OPEN]], gaze: glance(6, -1, 0, 1300) }, 1600);
        d.threeFace({ looks: [[500, { mouth: "oh" }], [900, OPEN]], gaze: glance(-6, -1, 420, 1500) }, 1700);
      },
    ],
    tell: {
      tap(d) {
        tickled(d);
        d.three({ r: wobble(90, -12, 4, 5) }, 1000);
        d.threeFace({ looks: [[60, HAPPY], [900, OPEN]] }, 1000);
      },
      busy(d, on, detail) {
        if (!on) return;
        const bounce = () => {
          if (!detail.busy) return;
          d.lt(jump(120, 12, 300), 760);
          d.three(jump(280, 13, 300), 760);
          if (!d.calm) d.after(1050, bounce);
        };
        d.ltFace({ looks: [[0, HAPPY]] }, 200);
        d.threeFace({ looks: [[0, HAPPY]] }, 200);
        bounce();
      },
      error(d) {
        unsure(d);
        d.three({ r: wobble(60, 5, 3.2, 5) }, 900);
        d.threeFace({ looks: [[0, { eyes: "open", mouth: "oh", cheeks: 1 }], [700, OPEN]] }, 900);
      },
    },
  },
  /** The account is paused, or the phone was signed out: the same two, still and calm. */
  quiet: {
    tall: 150, wide: 250,
    set: () => ({ lt: { x: -42, s: 0.92, hops: 0, ms: 460 }, three: { x: 44, s: 0.92, hops: 0, ms: 460 }, things: {} }),
    play(d) {
      d.ltFace({ looks: [[0, { eyes: "open", mouth: "none", cheeks: 1 }]], gaze: glance(5, 1, 400, 1800) }, 2200);
      d.threeFace({ looks: [[0, { eyes: "open", mouth: "none", cheeks: 1 }]], gaze: glance(-5, 1, 700, 1800) }, 2200);
    },
    rest: [(d) => d.lt({ r: track([0, 0], [500, 5, ioSine], [1700, 5], [2200, 0, ioSine]) }, 2300)],
    tell: { tap: look.tilt },
  },

  /** "how old are you?": a cake, and a candle for each figure of the year. */
  age: {
    tall: 150, wide: 300,
    set: () => ({ lt: { x: -74 }, things: { cake: { x: 58, y: 0, at: 200, from: { y: 24 } } }, away: { globe: { y: 70, s: 0.8, ms: 300 } } }),
    play(d, detail, there) {
      for (let i = 0; i < 4; i++) {
        d.show("cake", `smoke-${i}`, false);
        if (!detail.lit?.[i]) d.show("cake", `flame-${i}`, false);
      }
      const t = landed(there);
      d.ltFace({ looks: [[0, OPEN], [t + 60, { mouth: "oh" }], [t + 420, HAPPY], [t + 900, OPEN]], gaze: glance(6, 3, t, t + 900) }, t + 1200);
      d.after(t + 80, () => d.lt(jump(120, 18, 320), 800));
    },
    rest: [look.words, look.hop, look.tilt],
    tell: {
      type(d, value, detail) {
        const figures = String(value).length;
        cakeLit(d, figures);
        if (figures === 4) {
          // A deep breath.
          d.lt({ r: track([0, 0], [420, -5, outQ]), sx: track([0, 1], [420, 1.07, outQ]), sy: track([0, 1], [420, 1.05, outQ]) }, 440);
          d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }]], gaze: { x: track([0, 0], [140, 6, outQ]) } }, 440);
        } else {
          d.lt({ y: track([0, 0], [80, -4, outQ], [200, 0, inQ]) }, 220);
          d.ltFace({ looks: [[0, OPEN]], gaze: { x: track([0, 0], [120, 6, outQ]), y: track([0, 0], [120, 1, outQ]) } }, 200);
        }
        detail.figures = figures;
      },
      busy(d, on, detail) {
        if (!on) return;
        // It blows them out, one after another.
        d.lt({ r: track([0, -5], [130, 10, outQ], [520, 8], [760, 0, ioSine]), x: track([0, 0], [130, 7, outQ], [520, 6], [760, 0]), sx: track([0, 1.07], [160, 1]), sy: track([0, 1.05], [160, 0.98], [300, 1]) }, 800);
        d.ltFace({ looks: [[0, { eyes: "happy", mouth: "oh" }], [560, HAPPY]] }, 800);
        for (let i = 0; i < 4; i++) {
          if (!detail.lit?.[i]) continue;
          const at = 110 + i * 75;
          d.piece("cake", `flame-${i}`, { x: track([0, 0], [at, 0], [at + 90, 7]), r: track([0, 0], [at, 0], [at + 90, 34]), s: track([0, 1], [at, 1], [at + 110, 0.2]), o: track([0, 1], [at + 40, 1], [at + 110, 0]) }, at + 120, { blend: false });
          d.piece("cake", `smoke-${i}`, { y: track([at, 4], [at + 700, -22, outC]), x: track([at, 0], [at + 700, 6]), o: track([0, 0], [at + 30, 0], [at + 120, 0.85], [at + 700, 0]) }, at + 720, { blend: false });
        }
        detail.lit = [];
        think(d, on, detail);
      },
      error(d, _, detail) {
        unsure(d);
        cakeLit(d, detail.figures ?? 0);
      },
    },
  },
  /** Not 18 yet: no cake, no jokes. */
  sorry: {
    tall: 140, wide: 200,
    set: () => ({ lt: { x: 0, hops: 1 }, things: {} }),
    play: (d, _, there) => d.ltFace({ looks: [[landed(there), { eyes: "open", mouth: "smile", cheeks: 1 }]] }, landed(there) + 300),
    rest: [(d) => d.lt({ r: track([0, 0], [300, 6, ioSine], [600, -3, ioSine], [900, 5, ioSine], [1250, 0, ioSine]) }, 1300)],
    tell: { tap: look.tilt },
  },

  /** Nothing special: it stands there. */
  still: { tall: 150, wide: 200, set: () => ({ lt: { x: 0 }, things: {} }), rest: [look.words, look.hop, look.tilt] },

  /** Something didn't go through: the string has come off its can. It listens: nothing. */
  untied: {
    tall: 150, wide: 250,
    set: () => ({ lt: { x: -34 }, things: { loose: { x: 24, y: -62, r: -4, s: 1.16, at: 180, from: { x: 30, y: -20, r: 20 } } } }),
    play(d, detail, there) {
      const t = landed(there);
      d.piece("loose", "string", { r: wobble(260, 14, 1.5, 3), sy: track([0, 0.9], [420, 1, outQ]) }, 1900);
      listen(d, t + 260);
    },
    rest: [
      (d) => listen(d, 60),
      look.words,
      (d) => {
        d.piece("loose", "string", { r: wobble(40, 8, 1.7, 3) }, 1700);
        d.lt({ r: track([0, 0], [240, 6, ioSine], [1000, 6], [1260, 0, ioSine]) }, 1300);
      },
    ],
    tell: { tap: (d) => (look.tilt(d), d.piece("loose", "string", { r: wobble(0, 10, 2, 4) }, 1400)) },
  },

  /** This phone keeps something of someone else's: it stands by it, and doesn't touch. */
  minding: {
    tall: 150, wide: 270,
    set: () => ({ lt: { x: -62 }, things: { parcel: { x: 58, y: 2, s: 1.06, at: 160, from: { y: 22 } } }, away: { keys: { y: -70, ms: 220, s: 1 }, globe: { y: 70, s: 0.8, ms: 300 } } }),
    play: (d, detail, there) => d.ltFace({ looks: [[0, OPEN], [landed(there) + 80, { mouth: "oh" }], [landed(there) + 900, OPEN]], gaze: glance(6, 2, landed(there), landed(there) + 1100) }, landed(there) + 1400),
    rest: [look.tilt],
    tell: { tap: look.tilt },
  },

  /** A new phone: the spare key is still where you left it. */
  dig: {
    tall: 176, wide: 300,
    set: () => ({
      lt: { x: -80 },
      things: { pot: { x: 72, y: 0, s: 1.1, at: 180, from: { y: 26 } }, spareKey: { ...UNDER_POT, at: 620, from: { x: 30, s: 1 } } },
      away: { keys: { y: -70, ms: 220, s: 1 } },
      grow: 4,
    }),
    play(d, detail, there) {
      const t = landed(there);
      d.ltFace({ looks: [[0, OPEN], [t + 200, { mouth: "oh" }], [t + 700, HAPPY], [t + 1300, OPEN]], gaze: glance(6, 4, t, t + 1500) }, t + 1800);
      d.thing("pot", { r: wobble(t + 520, 4, 3, 4) }, t + 1400);
    },
    rest: [
      (d) => {
        // It lifts the pot a crack and looks: yes, still there.
        d.lt({ r: track([0, 0], [260, 12, outQ], [1100, 12], [1400, 0, ioSine]), x: track([0, 0], [260, 8, outQ], [1100, 8], [1400, 0]) }, 1450);
        d.thing("pot", { r: track([0, 0], [260, 0], [460, 8, outQ], [900, 8], [1060, 0, inQ]) }, 1100);
        d.ltFace({ looks: [[0, OPEN], [480, { mouth: "oh" }], [900, HAPPY], [1600, OPEN]], gaze: glance(6, 5, 60, 1200) }, 1700);
      },
      look.words,
      look.hop,
    ],
    tell: {
      busy(d, on, detail) {
        if (!on || detail.out) return;
        detail.out = true;
        // The pot tips, and out comes the key.
        d.thing("pot", { r: track([0, 0], [220, 17, outQ], [560, 17], [740, 0, inQ]), x: track([0, 0], [220, 12, outQ], [560, 12], [740, 0, inQ]), sy: track([730, 1], [790, 0.93, outQ], [940, 1.02], [1040, 1]) }, 1060);
        d.put("spareKey", { x: -8, y: -92, r: 24, s: 1.3, z: "back", ms: 520, wait: 200, lift: 26 });
        d.lt({ x: track([0, 0], [200, 14, outQ], [560, 14], [760, 0, io]), r: track([0, 0], [200, 10, outQ], [560, 10], [760, 0, io]) }, 900);
        d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [700, HAPPY], [1500, OPEN]], gaze: { x: track([0, 0], [140, 6, outQ], [1300, 5], [1500, 0]), y: track([0, 0], [140, 4, outQ], [520, 2], [760, -5, outQ], [1300, -5], [1500, 0]) } }, 1600);
        d.after(760, () => d.thing("spareKey", { y: (time) => -5 * Math.sin((time / 2600) * Math.PI * 2), r: (time) => 5 * Math.sin((time / 2600) * Math.PI * 2) }, 2600, { loop: true }));
        d.after(1900, () => think(d, detail.busy, detail));
      },
      error(d, _, detail) {
        unsure(d);
        if (!detail.out) return;
        detail.out = false;
        d.thing("pot", { r: track([0, 0], [160, 12, outQ], [420, 0, io]) }, 440);
        d.put("spareKey", { ...UNDER_POT, ms: 420 });
      },
    },
  },

  /** Starting over: the plant is a sprout again. Quiet: this one is for reading. */
  anew: {
    tall: 150, wide: 270,
    set: () => ({ lt: { x: -56 }, things: { pot: { x: 66, y: 0, s: 1.1 } }, away: { spareKey: { y: 10, s: 0.6 }, keys: { y: -70, ms: 220, s: 1 } }, grow: 1 }),
    play: (d, detail, there) => d.ltFace({ looks: [[0, OPEN]], gaze: glance(6, 4, landed(there) + 200, landed(there) + 1700) }, landed(there) + 2000),
    rest: [look.words, look.tilt],
    tell: { tap: look.tilt },
  },

  /** Getting the keys ready: two of them on a ring, one for each of you. */
  keys: {
    tall: 178, wide: 270,
    set: () => ({ lt: { x: -58 }, things: { keys: { x: 60, y: -162, s: 1.2, at: 160, from: { y: -90, s: 0.9 } } } }),
    play(d, detail, there) {
      const t = landed(there);
      const swing = (late) => (time) => 8 * (Math.sin((time / 1600) * Math.PI * 2 - late) + Math.sin(late));
      d.after(300, () => {
        d.thing("keys", { r: swing(0) }, 1600, { loop: true });
        d.piece("keys", "one", { r: swing(0.9) }, 1600, { loop: true });
        d.piece("keys", "two", { r: swing(1.5) }, 1600, { loop: true });
      });
      if (d.calm) return d.ltFace({ looks: [[0, OPEN]], gaze: { x: () => 5, y: () => -5 } }, 100);
      const reach = () => {
        d.lt(jump(120, 22, 360), 900);
        d.ltFace({ looks: [[0, OPEN], [100, { mouth: "oh" }], [480, HAPPY], [1100, OPEN]], gaze: { x: track([0, 0], [120, 5, outQ]), y: track([0, 0], [120, -6, outQ]) } }, 1200);
        d.after(1700, reach);
      };
      d.after(t + 60, reach);
      return undefined;
    },
  },

  /** The recovery code: a spare key, and the flowerpot it hides under. */
  spare: {
    tall: 160, wide: 310,
    set: () => ({
      lt: { x: -92 },
      things: { pot: { x: 84, y: 0, s: 1.04, at: 200, from: { y: 26 } }, spareKey: { x: 0, y: -84, r: 24, s: 1.3, z: "back", at: 320, from: { y: -50, r: -120 } } },
      away: { keys: { y: -70, ms: 220, s: 1 } },
    }),
    play(d, detail, there) {
      const t = landed(there);
      d.thing("spareKey", { y: (time) => -5 * Math.sin((time / 2600) * Math.PI * 2), r: (time) => 5 * Math.sin((time / 2600) * Math.PI * 2) }, 2600, { loop: true });
      d.ltFace({ looks: [[0, OPEN], [t + 80, { mouth: "oh" }], [t + 460, HAPPY], [t + 1000, OPEN]], gaze: glance(6, -2, t, t + 1300) }, t + 1600);
    },
    rest: [
      look.words,
      (d) => {
        // It eyes the pot, then you: the hiding place.
        d.ltFace({ looks: [[0, OPEN], [900, HAPPY], [1500, OPEN]], gaze: { x: track([0, 0], [120, 7, outQ], [800, 7], [920, 0]), y: track([0, 0], [120, 4, outQ], [800, 4], [920, 0]) } }, 1700);
        d.thing("pot", { r: wobble(260, 4, 3, 5) }, 1100);
      },
      look.hop,
    ],
    tell: {
      busy(d, on, detail) {
        if (!on || detail.hidden) return;
        detail.hidden = true;
        // The pot tips, the key slides under, the pot sits down on it.
        d.thing("pot", { r: track([0, 0], [240, 17, outQ], [620, 17], [800, 0, inQ]), x: track([0, 0], [240, 12, outQ], [620, 12], [800, 0, inQ]), sy: track([790, 1], [850, 0.93, outQ], [1000, 1.02], [1100, 1]), sx: track([790, 1], [850, 1.04, outQ], [1000, 0.99], [1100, 1]) }, 1120);
        d.put("spareKey", { x: 78, y: -8, r: 84, s: 0.8, z: "back", ms: 430, wait: 180, lift: -6 });
        d.lt({ x: track([0, 0], [220, 16, outQ], [640, 16], [840, 0, io]), r: track([0, 0], [220, 11, outQ], [640, 11], [840, 0, io]) }, 1000);
        d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [820, HAPPY], [1500, OPEN]], gaze: { x: track([0, 0], [140, 6, outQ], [1200, 6], [1400, 0]), y: track([0, 0], [140, 4, outQ], [1200, 4], [1400, 0]) } }, 1600);
        d.after(1900, () => think(d, detail.busy, detail));
      },
      error(d, _, detail) {
        unsure(d);
        if (!detail.hidden) return;
        detail.hidden = false;
        d.thing("pot", { r: track([0, 0], [160, 12, outQ], [420, 0, io]) }, 440);
        d.put("spareKey", { x: 0, y: -84, r: 24, s: 1.3, z: "back", ms: 420 });
      },
    },
  },

  /** Your name: it goes straight onto a name tag. */
  name: {
    tall: 176, wide: 376,
    set: () => ({
      lt: { x: -104, s: 0.94 },
      things: { tag: { x: 26, y: -158, r: -4, s: 1.24, at: 260, from: { y: -30, r: 16 } }, pot: { x: 146, y: 0, s: 0.74 } },
      away: { spareKey: { ms: 10, s: 1 }, keys: { y: -70, ms: 220, s: 1 } },
      grow: 1,
    }),
    play(d, detail, there) {
      const t = landed(there);
      d.ltFace({ looks: [[0, OPEN], [t + 60, HAPPY], [t + 640, OPEN]], gaze: glance(6, -3, t, t + 1000) }, t + 1300);
      d.after(t + 120, () => d.lt(jump(120, 14, 320), 800));
    },
    rest: [
      look.words,
      (d) => {
        d.thing("tag", { r: wobble(60, 5, 2.4, 4) }, 1200);
        d.ltFace({ looks: [[0, OPEN], [160, HAPPY], [900, OPEN]], gaze: glance(6, -3, 0, 900) }, 1200);
      },
      look.hop,
    ],
    tell: {
      type(d, value, detail) {
        const shorter = value.length < (detail.length ?? 0);
        detail.length = value.length;
        d.write({ name: value });
        d.thing("tag", { r: wobble(0, shorter ? -1.6 : 2.4, 4, 8), s: track([0, 1], [70, shorter ? 0.975 : 1.045, outQ], [240, 1]) }, 420);
        d.lt({ y: track([0, 0], [80, -3.5, outQ], [190, 0, inQ]) }, 200);
        d.ltFace({ looks: [[0, OPEN]], gaze: { x: track([0, 0], [100, 6, outQ]), y: track([0, 0], [100, -3, outQ]) } }, 160);
      },
      focus: (d) => d.ltFace({ looks: [[0, OPEN]], gaze: { x: track([0, 0], [160, 6, outQ]), y: track([0, 0], [160, -2, outQ]) } }, 200),
    },
  },

  /** Your picture: an instant photo that develops. */
  picture: {
    tall: 196, wide: 384,
    set: () => ({
      lt: { x: -96, s: 0.94 },
      things: { photo: { x: 30, y: -96, r: 5, s: 1.42, z: "back", at: 180, from: { y: 34, r: -14 } }, pot: { x: 150, y: 0, s: 0.74 } },
      // The name moves from its tag onto the photo.
      away: { tag: { into: { x: 26, y: -44 }, ms: 260 } },
      grow: 2,
    }),
    play(d, detail, there) {
      const t = landed(there);
      d.ltFace({ looks: [[0, OPEN], [t + 100, { mouth: "oh" }], [t + 500, HAPPY], [t + 1000, OPEN]], gaze: glance(6, -2, t, t + 1200) }, t + 1500);
    },
    rest: [
      look.words,
      (d) => {
        // It poses: one side, the other, smile.
        d.lt({ r: track([0, 0], [180, -9, outQ], [620, -9], [800, 9, outQ], [1280, 9], [1480, 0, ioSine]) }, 1500);
        d.ltFace({ looks: [[120, HAPPY], [1400, OPEN]] }, 1500);
      },
      look.tilt,
    ],
    tell: {
      picked(d, url) {
        d.write({ picture: url });
        d.piece("photo", "fresh", { o: track([0, 1], [160, 1], [1100, 0, ioSine]) }, 1100, { blend: false });
        d.thing("photo", { r: wobble(0, 9, 2.6, 4), s: track([0, 0.9], [240, 1, pop]) }, 1200);
        d.lt(jump(160, 22, 360), 900);
        d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [300, HAPPY], [1300, OPEN]], gaze: glance(6, -2, 0, 1200) }, 1500);
        love(d, -64, -118, 520, -1);
      },
    },
  },

  /** Your birthday: a page off the calendar. */
  birthday: {
    tall: 176,
    set: () => ({
      lt: { x: -40, s: 0.94 },
      things: { calendar: { x: 62, y: -12, r: 3, s: 1.16, at: 180, from: { y: 26 } }, photo: { x: -126, y: -54, r: -8, s: 0.78, z: "back" }, pot: { x: 150, y: 0, s: 0.74 } },
      grow: 3,
    }),
    play(d, detail, there) {
      const t = landed(there);
      d.ltFace({ looks: [[0, OPEN], [t + 80, HAPPY], [t + 700, OPEN]], gaze: glance(6, 2, t, t + 1000) }, t + 1300);
      if (d.written.day) d.show("calendar", "day-heart", false);
    },
    rest: [look.words, look.hop, (d) => d.thing("calendar", { r: wobble(40, 4, 2.6, 4) }, 1200)],
    tell: {
      day(d, value) {
        // The page turns: the old one folds up out of the way, the new one drops in.
        d.piece("calendar", "page", { sy: track([0, 1], [110, 0.02, inQ], [130, 0.02], [360, 1, pop]) }, 380, { blend: false });
        d.after(115, () => {
          d.write({ month: value.month || "your day", day: value.day ? String(value.day) : "" });
          d.show("calendar", "day-heart", !value.day);
        });
        d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [300, HAPPY], [1000, OPEN]], gaze: glance(6, 2, 0, 900) }, 1200);
        if (value.month && value.day) {
          d.lt(jump(220, 24, 360), 900);
          love(d, 62, -126, 320);
        }
      },
    },
  },

  /** The pairing home: a bench, and room on it. */
  bench: {
    tall: 184,
    set: () => ({
      lt: { ...MINE, high: 40, hops: 1 },
      things: { ...BENCH, pot: POT_BY_BENCH },
      away: { photo: { into: { x: -44, y: -90 }, ms: 260 }, calendar: { into: { x: -44, y: -90 }, ms: 260 } },
      grow: 3,
    }),
    play(d, detail, there) {
      const t = landed(there);
      d.thing("benchSeat", { sy: track([t, 1], [t + 60, 0.95, outQ], [t + 220, 1.02], [t + 320, 1]) }, t + 340);
      d.ltFace({ looks: [[0, OPEN], [t + 60, HAPPY], [t + 500, OPEN]] }, t + 520);
      d.after(t + 640, () => pat(d));
    },
    rest: [pat, look.words, swayNote, look.hop],
  },

  /** Making the invite: the letter is written, folded in, closed and sealed. `made`: it's ready. */
  letter: {
    tall: 224, wide: 390,
    set: () => ({
      lt: { ...MINE },
      things: { ...BENCH, pot: POT_BY_BENCH, letter: { x: 74, y: -146, r: 4, s: 1.12, at: 120, from: { y: 30, r: -10 } } },
      away: { plane: { into: { x: 74, y: -146 }, ms: 200 } },
      grow: 3,
    }),
    play(d, detail) {
      d.ltFace({ looks: [[0, OPEN]], gaze: { x: track([0, 0], [140, 7, outQ]), y: track([0, 0], [140, -3, outQ]) } }, 300);
      if (detail.made) return seal(d, 260);
      // Open, with the note half written.
      d.show("letter", "seal", false);
      d.piece("letter", "flap", { sy: () => -0.9 }, 10, { blend: false });
      const write = () => {
        if (detail.made) return;
        d.piece("letter", "note", { y: track([0, -26], [260, -34, outQ], [700, -28, io], [1100, -26]), r: track([0, 0], [260, -1.6], [700, 1.4], [1100, 0]) }, 1100, { blend: false });
        d.lt({ r: track([0, 0], [160, 7, outQ], [330, 3], [500, 7], [680, 3], [900, 0]) }, 1000);
        if (!d.calm) d.after(1250, write);
      };
      return write();
    },
    rest: [
      look.words,
      (d, detail) => {
        if (!detail.made) return;
        d.thing("letter", { y: track([0, 0], [300, -7, outQ], [900, 0, ioSine]), r: wobble(60, 4, 2.2, 4) }, 1200);
        d.ltFace({ looks: [[0, HAPPY], [900, OPEN]], gaze: glance(7, -3, 0, 900) }, 1200);
      },
      look.hop,
    ],
    tell: {
      made(d, _, detail) {
        detail.made = true;
        detail.busy = false;
        seal(d, 0);
      },
      busy() {},
    },
  },

  /** Sent: the letter folds itself into a plane and goes. The note: what their arriving will look like. */
  sent: {
    tall: 262,
    set: () => ({
      lt: { ...MINE },
      things: { ...BENCH, pot: POT_BY_BENCH, plane: { x: 74, y: -156, s: 1.75, r: 0, at: 150, from: { s: 0.5, r: -50 } }, note: { x: 14, y: -222, at: 1560, from: { y: -60, s: 0.9 } } },
      away: { letter: { s: 0.5, r: 40, ms: 190, y: -8 } },
      grow: 4,
    }),
    play(d) {
      // A loop for good luck, and off over the edge. (The next step has it setting out from "<"'s side.)
      const turn = (t) => ioSine(Math.max(0, Math.min(1, (t - 380) / 620)));
      d.thing("plane", { x: (t) => 34 * Math.sin(turn(t) * Math.PI * 2) + track([960, 0], [1420, 230, inQ])(t), y: (t) => -34 * (1 - Math.cos(turn(t) * Math.PI * 2)) + track([960, 0], [1420, -96, inQ])(t), r: (t) => track([0, 0], [220, 9, outQ], [380, 0], [960, 0], [1120, 14, outQ])(t) - 360 * turn(t), s: track([0, 1], [960, 1], [1420, 0.72]) }, 1440);
      d.after(1480, () => d.drop("plane", { ms: 10 }));
      d.lt({ ...jump(980, 24, 380), r: track([420, 0], [700, -7, ioSine], [960, 4, ioSine], [1240, 8, outQ], [1650, 0, ioSine]) }, 1700);
      d.ltFace({ looks: [[0, HAPPY], [380, { eyes: "open", mouth: "oh" }], [1000, HAPPY], [2100, OPEN]], gaze: { x: track([0, 6], [500, 8], [700, 3], [900, 7], [1400, 8], [1800, 2], [2300, 0]), y: track([0, -3], [640, -8], [900, -4], [1300, -7], [2100, -7], [2300, 0]) } }, 2400);
      d.after(1740, () => d.thing("note", { y: wobble(0, -4, 3, 6), r: wobble(0, 1.4, 3, 6) }, 700));
    },
    rest: [
      (d) => {
        d.thing("note", { y: track([0, 0], [160, -7, outQ], [420, 0, io]), r: wobble(60, 1.6, 3.2, 5) }, 900);
        d.ltFace({ looks: [[0, OPEN], [200, HAPPY], [1000, OPEN]], gaze: glance(3, -7, 0, 1000) }, 1300);
      },
      pat,
    ],
  },

  /** Waiting for your person. The bench, the sky at this hour, the letter on its way, the plant. */
  waiting: {
    tall: 262,
    set(detail) {
      return {
        lt: { ...MINE },
        things: {
          ...skyAt(detail),
          ...BENCH,
          ...lightsAt(detail),
          route: { x: 0, y: 0, z: "back", at: 200, from: { s: 1 } },
          saved: { x: 68, y: SEAT + 2, at: 420, from: { y: -34, r: 12 } },
          pot: POT_BY_BENCH,
          ...(detail.over ? { plane: { x: 118, y: -14, r: 24, s: 0.78, at: 320, from: { y: -80, r: -40 } } } : { plane: { ...letterAt(detail.way ?? 0.04), at: 320, from: { x: -60, y: 20 }, ms: 900, lift: 0 } }),
        },
        away: { note: { y: -60, ms: 240 }, letter: { s: 0.3, r: 60, ms: 180 } },
        grow: detail.grown ?? 4,
      };
    },
    play(d, detail, there) {
      const t = landed(there);
      if (!detail.over) sail(d);
      else d.thing("plane", { r: wobble(560, 12, 2.2, 4) }, 1500);
      skyMoves(d);
      if (asleep(detail)) return doze(d, t + 1100);
      d.ltFace({ looks: [[0, OPEN], [t + 500, HAPPY], [t + 1100, OPEN]], gaze: glance(7, 1, t + 420, t + 1500) }, t + 1800);
      return d.after(t + 560, () => pat(d));
    },
    // Each does nothing at night: it's asleep.
    rest: [
      (d) => {
        // Is that them? It leans out and looks down the road.
        d.lt({ r: track([0, 0], [260, 12, outQ], [1200, 12], [1520, 0, ioSine]), x: track([0, 0], [260, 6, outQ], [1200, 6], [1520, 0]) }, 1560);
        d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [1250, OPEN]], gaze: glance(8, -1, 60, 1250) }, 1600);
      },
      pat,
      kiss,
      (d) => {
        // Over to the plant: any bigger?
        d.lt({ r: track([0, 0], [240, -10, outQ], [1100, -10], [1400, 0, ioSine]) }, 1450);
        d.ltFace({ looks: [[0, OPEN], [500, HAPPY], [1200, OPEN]], gaze: glance(-8, 2, 60, 1100) }, 1500);
        d.thing("pot", { sy: track([420, 1], [520, 0.95, outQ], [700, 1.04], [840, 1]), r: wobble(460, 3, 3, 4) }, 1400);
      },
      swayNote,
      (d, detail) => {
        // The letter shows off.
        if (detail.over) return;
        const turn = (t) => Math.min(1, t / 1000);
        d.thing("plane", { x: (t) => 15 * Math.sin(turn(t) * Math.PI * 2), y: (t) => -15 * (1 - Math.cos(turn(t) * Math.PI * 2)), r: (t) => -360 * ioSine(turn(t)) }, 1040);
        d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [900, HAPPY], [1500, OPEN]], gaze: glance(5, -8, 60, 1100) }, 1600);
        d.after(1100, () => sail(d));
      },
    ].map((bit) => (d, detail) => !asleep(detail) && bit(d, detail)),
    tell: {
      /** Back in the app after a while: it's glad to see you. */
      back(d, _, detail) {
        if (asleep(detail)) return;
        d.lt({ ...jump(160, 30, 400), r: track([620, 0], [760, -9, outQ], [920, 9], [1080, -6], [1260, 0, ioSine]) }, 1400);
        d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [200, HAPPY], [1700, OPEN]] }, 1900);
        love(d, -60, -150, 420, -1);
      },
      /** A poke: something different each time. */
      tap(d, _, detail) {
        if (asleep(detail)) {
          // Half awake, a smile, and off again.
          d.lt({ y: track([0, 0], [110, -9, outQ], [260, 0, inQ]), r: track([0, 0], [900, 0], [1700, -5, ioSine]) }, 1800);
          d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [420, HAPPY], [1500, { eyes: "asleep", mouth: "smile" }]] }, 1800);
          return;
        }
        detail.taps = (detail.taps ?? 0) + 1;
        [tickled, kiss, () => d.say("back"), pat][(detail.taps - 1) % 4](d);
      },
      /** Time passes: the letter moves along, the plant grows. */
      time(d, { way, grown }, detail) {
        if (detail.over) return;
        d.put("plane", { ...letterAt(way), ms: 900, lift: 0 });
        if (grown > d.grown) d.grow(grown);
      },
      busy() {},
    },
  },

  /** Opening an invite: the mailbox. Something in it, and the flag goes up. */
  open: {
    tall: 172, wide: 384,
    set: () => ({
      lt: { x: -52 },
      things: { mailbox: { x: 70, y: 0, s: 1.14, at: 160, from: { y: 26 } }, pot: { x: -152, y: 0, s: 0.74 } },
      away: { photo: { into: { x: -52, y: -60 }, ms: 260 }, calendar: { into: { x: -52, y: -60 }, ms: 260 }, portrait: { into: { x: 60, y: -90 }, ms: 260 } },
      grow: 3,
    }),
    play(d, detail, there) {
      const t = landed(there);
      flag(d, false, 10);
      d.ltFace({ looks: [[0, OPEN], [t + 60, { mouth: "oh" }], [t + 480, HAPPY], [t + 1000, OPEN]], gaze: glance(7, -1, t, t + 1200) }, t + 1500);
      d.after(t + 120, () => d.lt(jump(120, 14, 320), 800));
    },
    rest: [
      (d) => {
        // Anything? It leans over and looks in.
        d.lt({ r: track([0, 0], [260, 13, outQ], [1100, 13], [1400, 0, ioSine]), x: track([0, 0], [260, 12, outQ], [1100, 12], [1400, 0]) }, 1450);
        d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [1150, OPEN]], gaze: glance(8, 0, 60, 1150) }, 1500);
        d.thing("mailbox", { r: wobble(420, 3, 3, 4) }, 1400);
      },
      look.words,
      look.hop,
    ],
    tell: {
      type(d) {
        d.thing("mailbox", { r: wobble(0, 2.4, 4, 8) }, 420);
        d.ltFace({ looks: [[0, OPEN]], gaze: { x: track([0, 0], [120, 6, outQ]), y: track([0, 0], [120, 2, outQ]) } }, 200);
      },
      busy(d, on, detail) {
        if (!on) return;
        flag(d, true, 420);
        const rattle = () => {
          if (!detail.busy) return;
          d.thing("mailbox", { r: wobble(0, 5, 4, 5), y: track([0, 0], [70, -4, outQ], [190, 0, inQ]) }, 700);
          d.lt(jump(120, 12, 300), 760);
          if (!d.calm) d.after(1000, rattle);
        };
        d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [360, HAPPY]], gaze: { x: track([0, 0], [120, 7, outQ]) } }, 500);
        d.after(160, rattle);
      },
      error(d) {
        unsure(d);
        flag(d, false, 380);
      },
    },
  },

  /** It's from them: the 3 hops in behind its own picture. (detail.words: their name and picture.) */
  found: {
    tall: 196, wide: 390,
    set: () => ({
      lt: { x: -100, s: 0.88 },
      three: { x: 130, s: 0.88, hops: 2, high: 30, wait: 240 },
      things: { portrait: { x: 18, y: -92, r: -4, s: 1.24, at: 120, from: { x: 56, y: 40, r: 26, s: 0.3 } }, pot: { x: -163, y: 0, s: 0.54, z: "back" } },
      away: { mailbox: { y: 26, ms: 220 }, benchBack: { y: 14, ms: 200 }, benchSeat: { y: 14, ms: 200 }, photo: { x: -60, ms: 240 }, calendar: { y: 24, ms: 200 } },
      grow: 3,
    }),
    play(d, detail, there) {
      const t = landed(there, "three");
      d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [t + 160, HAPPY], [t + 1300, OPEN]], gaze: glance(7, -2, 60, t + 900) }, t + 1600);
      d.threeFace({ looks: [[0, OPEN], [t + 60, HAPPY], [t + 1200, OPEN]], gaze: glance(-6, -1, t + 40, t + 1300) }, t + 1600);
      d.three({ r: wobble(t, 10, 2.4, 4) }, t + 900);
      d.thing("portrait", { r: wobble(t + 30, -6, 2.2, 4) }, t + 1200);
      d.after(t + 120, () => d.lt(jump(120, 22, 360), 900));
      [-1, 1].forEach((way, i) => love(d, 126 + way * 14, -138, t + 160 + i * 130, way));
    },
    rest: [
      (d) => {
        // "That's me!"
        d.three({ r: track([0, 0], [180, -9, outQ], [700, -9], [940, 0, ioSine]) }, 1000);
        d.threeFace({ looks: [[120, HAPPY], [1000, OPEN]], gaze: glance(-7, -2, 0, 800) }, 1200);
        d.thing("portrait", { r: wobble(200, -4, 2.4, 4) }, 1300);
        d.ltFace({ looks: [[300, HAPPY], [1200, OPEN]], gaze: glance(7, -2, 200, 1100) }, 1400);
      },
      (d) => {
        // They wave at each other with their whole selves.
        d.lt({ r: wobble(0, 9, 2.2, 3) }, 1300);
        d.ltFace({ looks: [[0, HAPPY], [1200, OPEN]] }, 1300);
        d.three({ r: wobble(380, -10, 2.2, 3) }, 1600);
        d.threeFace({ looks: [[320, HAPPY], [1500, OPEN]] }, 1600);
      },
    ],
    tell: {
      tap(d) {
        tickled(d);
        d.three({ r: wobble(90, -12, 4, 5) }, 1000);
        d.threeFace({ looks: [[60, HAPPY], [900, OPEN]] }, 1000);
      },
      busy(d, on, detail) {
        if (!on) return;
        const bounce = () => {
          if (!detail.busy) return;
          d.lt(jump(120, 16, 320), 780);
          d.three(jump(250, 18, 320), 780);
          if (!d.calm) d.after(960, bounce);
        };
        d.ltFace({ looks: [[0, HAPPY]] }, 200);
        d.threeFace({ looks: [[0, HAPPY]] }, 200);
        bounce();
      },
      error(d) {
        unsure(d);
        d.threeFace({ looks: [[0, { eyes: "open", mouth: "oh", cheeks: 1 }], [700, OPEN]] }, 900);
      },
    },
  },
  /** The invite's web page: your person, with a letter for you. */
  invited: {
    tall: 180, wide: 340,
    set: () => ({
      lt: { x: -92, s: 0.94, hops: 2 },
      three: { x: 100, s: 0.94, hops: 2, wait: 160 },
      things: { letter: { x: 6, y: -128, r: -3, s: 0.94, at: 560, from: { x: 70, y: 24, r: 20, s: 0.4 } } },
    }),
    play(d, detail, there) {
      const t = Math.max(landed(there, "three"), 700);
      d.threeFace({ looks: [[0, OPEN], [t, HAPPY], [t + 1200, OPEN]], gaze: glance(-6, -3, t - 200, t + 1200) }, t + 1500);
      d.ltFace({ looks: [[0, OPEN], [t, { mouth: "oh" }], [t + 460, HAPPY], [t + 1400, OPEN]], gaze: glance(7, -3, t - 100, t + 1300) }, t + 1700);
      d.after(t + 220, () => d.lt(jump(120, 20, 350), 860));
      love(d, 8, -196, t + 260);
      d.show("letter", "note", false); // it's sealed
    },
    rest: [
      (d) => {
        d.thing("letter", { y: track([0, 0], [300, -7, outQ], [900, 0, ioSine]), r: wobble(60, 5, 2.2, 4) }, 1300);
        d.ltFace({ looks: [[0, OPEN], [200, HAPPY], [1100, OPEN]], gaze: glance(7, -3, 0, 1000) }, 1300);
        d.threeFace({ looks: [[120, HAPPY], [1100, OPEN]], gaze: glance(-6, -3, 80, 1000) }, 1300);
      },
      (d) => {
        d.lt({ r: wobble(0, 8, 2.2, 3) }, 1300);
        d.three({ r: wobble(380, -9, 2.2, 3) }, 1600);
      },
    ],
    tell: { tap: (d) => (tickled(d), d.three({ r: wobble(90, -12, 4, 5) }, 1000)) },
  },

  /** Your person is here: up onto the bench in the place kept for them, and the bud opens. */
  here: {
    tall: 240,
    set: (detail) => ({
      lt: { ...MINE },
      three: { x: 68, y: SEAT, s: 0.92, hops: 3, high: 36, ms: 760, wait: 120 },
      things: { ...skyAt(detail), ...BENCH, ...lightsAt(detail), pot: POT_BY_BENCH },
      away: { saved: { y: -90, s: 0.9, r: 16, ms: 420 }, plane: { into: { x: 150, y: -110 }, ms: 260 } },
    }),
    play(d, detail, there) {
      const t = landed(there, "three");
      skyMoves(d);
      d.lt({ ...jump(Math.max(120, t - 420), 26, 380), r: track([t, 0], [t + 110, 9, outQ], [t + 420, 4, ioSine], [t + 900, 0, ioSine]) }, t + 920);
      d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh", cheeks: 1 }], [t - 60, HAPPY]], gaze: { x: track([0, 0], [140, 8, outQ], [t + 600, 8], [t + 760, 2]), y: track([0, 0], [140, 1, outQ], [t + 600, 1], [t + 760, 0]) } }, t + 800);
      d.threeFace({ looks: [[0, HAPPY]], gaze: { x: track([0, 0], [t, 0], [t + 120, -6, outQ], [t + 700, -6], [t + 860, 0]) } }, t + 900);
      d.three({ r: wobble(t, 12, 2.4, 4) }, t + 1000);
      d.thing("benchSeat", { sy: track([t, 1], [t + 60, 0.93, outQ], [t + 220, 1.03], [t + 340, 1]) }, t + 360);
      d.thing("pot", { sy: track([t + 130, 1], [t + 210, 0.93, outQ], [t + 420, 1.05], [t + 560, 1]), r: wobble(t + 160, 4, 3, 4) }, t + 1200);
      d.after(t + 180, () => d.grow(5));
      [-1, 1, 0.4, -0.5, 0.8].forEach((way, i) => love(d, 12 + way * 30, -178 - (i % 3) * 8, t + 20 + i * 110, way));
      if (detail.hour >= 20 || detail.hour < 6) d.after(t + 700, () => twinkle(d));
    },
    rest: [
      (d) => {
        // A little bump, shoulder to shoulder.
        d.lt({ r: track([0, 0], [200, -5, outQ], [340, 9, inQ], [620, 0, ioSine]) }, 900);
        d.three({ r: wobble(340, 9, 2.2, 5) }, 1100);
        love(d, 12, -184, 360);
      },
      (d) => {
        // Both hum the same tune.
        const much = track([0, 0], [300, 1], [1900, 1], [2300, 0]);
        const sway = { r: (t) => 5 * Math.sin((t / 900) * Math.PI * 2) * much(t) };
        d.lt(sway, 2350);
        d.three(sway, 2350);
      },
    ],
    tell: { tap: (d) => (tickled(d), love(d, 12, -184, 80)), busy() {} },
  },

  /** Both here, and their phone still has something to do: they string up the lights and wait. */
  setting: {
    tall: 240,
    set: (detail) => ({
      lt: { ...MINE },
      three: { x: 68, y: SEAT, s: 0.92 },
      things: { ...skyAt(detail), ...BENCH, lights: { ...BENCH.benchBack, at: 380, from: { y: -16, s: 0.96 } }, pot: POT_BY_BENCH },
      away: { saved: { y: -90, s: 0.9, r: 16, ms: 420 }, portrait: { into: { x: 68, y: -100 }, ms: 260 } },
      grow: 5,
    }),
    play(d, detail, there) {
      const t = Math.max(landed(there), landed(there, "three"));
      skyMoves(d);
      if (asleep(detail)) {
        doze(d, t + 900);
        d.threeFace({ looks: [[0, OPEN], [t + 1100, { eyes: "asleep", mouth: "smile", cheeks: 1 }]] }, t + 1300);
        d.three({ r: track([t + 800, 0], [t + 1500, -6, ioSine]) }, t + 1520);
        return;
      }
      d.ltFace({ looks: [[0, HAPPY], [t + 900, OPEN]], gaze: glance(5, -7, t + 300, t + 1500) }, t + 1700);
      d.threeFace({ looks: [[0, HAPPY], [t + 1000, OPEN]], gaze: glance(-5, -7, t + 400, t + 1600) }, t + 1800);
    },
    rest: [
      (d) => {
        // Shoulder to shoulder.
        d.lt({ r: track([0, 0], [200, -5, outQ], [340, 9, inQ], [620, 0, ioSine]) }, 900);
        d.three({ r: wobble(340, 9, 2.2, 5) }, 1100);
        d.ltFace({ looks: [[200, HAPPY], [900, OPEN]] }, 1100);
        d.threeFace({ looks: [[340, HAPPY], [980, OPEN]] }, 1100);
        love(d, 12, -184, 360);
      },
      (d) => {
        // Look at the lights.
        d.ltFace({ looks: [[0, OPEN], [300, { mouth: "oh" }], [1100, OPEN]], gaze: glance(4, -8, 0, 1300) }, 1600);
        d.threeFace({ looks: [[300, HAPPY], [1400, OPEN]], gaze: glance(-5, -8, 240, 1300) }, 1700);
      },
      (d) => {
        const much = track([0, 0], [300, 1], [1900, 1], [2300, 0]);
        const sway = { r: (t) => 5 * Math.sin((t / 900) * Math.PI * 2) * much(t) };
        d.lt(sway, 2350);
        d.three(sway, 2350);
      },
    ].map((bit) => (d, detail) => !asleep(detail) && bit(d, detail)),
    tell: { tap: (d, _, detail) => !asleep(detail) && (tickled(d), love(d, 12, -184, 80)), busy() {} },
  },

  /** The safety code: two cans and one string. What goes in here comes out there, and nowhere else. */
  line: {
    tall: 122, wide: 336, under: 14,
    set: () => ({
      lt: { x: -117, s: 0.84 },
      three: { x: 108, s: 0.84 },
      things: { cans: { x: -4, y: -50, s: 1.04, at: 260, from: { y: -20, s: 0.7 } } },
      away: { saved: { y: -90, s: 0.9, ms: 300 } },
    }),
    play(d, detail, there) {
      const t = Math.max(landed(there), landed(there, "three"));
      d.ltFace({ looks: [[0, OPEN]], gaze: { x: track([0, 0], [140, 4, outQ]) } }, 300);
      d.threeFace({ looks: [[0, OPEN]], gaze: { x: track([0, 0], [140, -4, outQ]) } }, 300);
      tighten(d, false, detail);
      d.after(Math.max(t, 560) + 120, () => whisper(d, 1, detail));
    },
    rest: [(d, detail) => !detail.off && whisper(d, -1, detail), look.words, (d, detail) => !detail.off && whisper(d, 1, detail)],
    tell: {
      tap: (d, _, detail) => !detail.off && whisper(d, (detail.way = -(detail.way ?? 1)), detail),
      busy() {},
      /** They've matched before. */
      matched: (d, _, detail) => tighten(d, true, detail),
      match(d, _, detail) {
        detail.off = false;
        // The string goes tight, and it hums.
        d.piece("cans", "string", { sy: track([0, 1], [90, 0.3, inQ]) }, 90);
        d.after(80, () => {
          tighten(d, true, detail);
          d.piece("cans", "tight", { y: (t) => 4 * Math.sin(t / 17) * track([0, 1], [760, 0, outQ])(t) }, 780);
        });
        d.lt(jump(260, 24, 380), 1100);
        d.three(jump(340, 26, 380), 1200);
        d.ltFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [220, HAPPY], [2200, OPEN]], gaze: glance(6, 0, 0, 1800) }, 2400);
        d.threeFace({ looks: [[0, { eyes: "open", mouth: "oh" }], [260, HAPPY], [2300, OPEN]], gaze: glance(-6, 0, 0, 1900) }, 2500);
        [-1, 1, 0.3].forEach((way, i) => love(d, way * 24, -66 - i * 6, 240 + i * 120, way));
      },
      /** Not the same: both of them stop and look at you. Nothing playful about it, from here on. */
      mismatch(d, _, detail) {
        detail.off = true;
        tighten(d, false, detail);
        const still = { eyes: "open", mouth: "none", cheeks: 1 };
        d.piece("cans", "string", { sy: track([0, 1], [260, 1.5, ioSine]) }, 280);
        d.ltFace({ looks: [[0, still]] }, 200);
        d.threeFace({ looks: [[0, still]] }, 200);
      },
      error: unsure,
    },
  },
  /** Two of you, already: nothing to do. */
  pair: {
    tall: 150, wide: 250,
    set: () => ({ lt: { x: -42, s: 0.96 }, three: { x: 46, s: 0.96 }, things: {} }),
    play(d, detail, there) {
      const t = Math.max(landed(there), landed(there, "three"));
      d.lt({ r: track([t, 0], [t + 140, 8, inQ], [t + 440, 0, ioSine]) }, t + 460);
      d.three({ r: wobble(t + 140, 10, 2.2, 5) }, t + 1000);
      d.ltFace({ looks: [[0, OPEN], [t + 60, HAPPY], [t + 1000, OPEN]] }, t + 1100);
      d.threeFace({ looks: [[0, OPEN], [t + 140, HAPPY], [t + 1100, OPEN]] }, t + 1200);
    },
    rest: [look.words, look.hop],
  },

  /** The last step is done: your person comes over, and the two of them are the logo again. */
  together: {
    tall: 170, wide: 260,
    set: () => ({ lt: { x: -40, hops: 2, high: 20 }, three: { x: 43, hops: 2, high: 26, wait: 60 }, things: {} }),
    play(d, detail, there) {
      const t = Math.max(landed(there), landed(there, "three"));
      d.lt({ r: track([t - 60, 0], [t, 7, inQ], [t + 160, -4, outQ], [t + 420, 0, ioSine]) }, t + 460);
      d.three({ r: wobble(t, 11, 2.2, 5) }, t + 900);
      d.ltFace({ looks: [[0, OPEN], [t, HAPPY]] }, t + 200);
      d.threeFace({ looks: [[0, OPEN], [t, HAPPY]] }, t + 200);
      [-1, 1, 0.3].forEach((way, i) => love(d, way * 26, -150 - i * 8, t + 20 + i * 90, way));
    },
    tell: {
      leave(d) {
        const up = { y: track([0, 0], [90, 5, outQ], [300, -58, outQ], [460, -70]), sy: track([0, 1], [90, 0.9, outQ], [180, 1.07, outQ], [460, 1.03]), sx: track([0, 1], [90, 1.06, outQ], [180, 0.96, outQ], [460, 0.98]) };
        d.lt(up, 460);
        d.three(up, 460);
      },
    },
  },

  /** The code to scan: it peeps over the top of the card. */
  peek: {
    tall: 100, wide: 220, under: 0, peeping: true,
    set: () => ({ lt: { x: 0, y: 40, hops: 0, ms: 420 }, things: {} }),
    play: (d) => d.ltFace({ looks: [[0, OPEN], [500, HAPPY], [1100, OPEN]], gaze: { y: track([300, 0], [460, 5, outQ]) } }, 1300),
    rest: [
      (d) => {
        d.lt({ y: track([0, 0], [180, 34, io], [700, 34], [900, -6, outQ], [1060, 0]) }, 1100);
        d.ltFace({ looks: [[700, HAPPY], [1500, OPEN]], gaze: { y: () => 4 } }, 1600);
      },
      (d) => d.ltFace({ looks: [[0, OPEN]], gaze: { x: track([0, 0], [200, -7, outQ], [800, -7], [1000, 7, io], [1600, 7], [1800, 0]), y: () => 5 } }, 1900),
    ],
  },
};
