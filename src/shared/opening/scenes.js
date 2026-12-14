// The opening's scenes (index.js plays one per launch). The logo's two characters do the acting:
// "<" is you, "3" is your person (shared/logo/duo.js).
//
// Every scene starts on the native launch image: the "<3" at rest, no faces, no word. Then they wake.
// And every everyday scene ends on the same picture, the mark with "ilov3u" under it, so one idle
// (a small shared heartbeat) can hold any of them while the first screen loads.
//
// HERO plays on the very first launch and on the first open after signing in. EVERYDAY is the rest:
// one per open, never the same twice running; `when` keeps a scene to its hours on this phone's clock.
// Times are in ms, distances in points on a phone 844 tall (stage.js).
import { actArms, actFace } from "../logo/duo.js";
import { add, bake, hop, inQ, io, ioSine, lin, outC, outQ, pop, track, wobble } from "../logo/rig.js";
import { prop, setMarkup } from "./stage.js";

// ---------- props (real things, in their materials) ----------
const HEART = "M0 9C-7 4-10 0-10-4-10-7.5-7.5-10-4.6-10-2.6-10-1-8.9 0-7.3 1-8.9 2.6-10 4.6-10 7.5-10 10-7.5 10-4 10 0 7 4 0 9Z";
const svg = (box, inner) => `<svg viewBox="${box}" aria-hidden="true" focusable="false">${inner}</svg>`;
const heart = () => svg("-12 -12 24 23", `<path d="${HEART}" fill="var(--op-ruby)"/><path d="M-6.6-4.2c.2-1.7 1.1-2.6 2.4-2.8" fill="none" stroke="#fffbf9" stroke-width="1.5" stroke-linecap="round" opacity=".5"/>`);

/** Where each stands, from the middle of the mark (points). */
const FEET = { lt: { x: -37.9, y: 48.9 }, three: { x: 28.9, y: 48.9 } };

// ---------- directing ----------
/** What a scene's play() gets: the cast, and shorthands that collect every animation. */
function director(root, u, to) {
  const $ = (selector) => root.querySelector(selector);
  const list = [];
  const cast = { lt: $(".opening__spot--lt .duo__one"), three: $(".opening__spot--three .duo__one"), word: $(".duo__word") };
  return {
    ...cast,
    list,
    letters: [...root.querySelectorAll(".duo__letter")],
    move: (node, how) => list.push(bake(node, how, { to, u })),
    face: (one, act) => list.push(...actFace(one, { ...act, to, u })),
    arms: (open) => list.push(...actArms(cast.lt, open, { to, u })),
    prop: (name, how) => root.querySelectorAll(`.opening__prop--${name}`).forEach((node, i) => list.push(bake(node, typeof how === "function" ? how(i) : how, { to, u }))),
  };
}
const fadeIn = (t0, d = 120) => track([t0, 0], [t0 + d, 1, outQ]);
/** Letters hop up from under, one after another. */
function lettersHop(d, t0, step = 34, from = 16) {
  d.letters.forEach((node, i) => {
    const at = t0 + i * step;
    d.move(node, { y: track([at, from], [at + 300, 0, pop]), s: track([at, 0.5], [at + 300, 1, pop]), o: fadeIn(at, 90) });
  });
}
const wordUp = (d, t0) => d.move(d.word, { y: track([t0, 12], [t0 + 320, 0, pop]), o: fadeIn(t0, 160) });

// ---------- everyday ----------

/** "<" leans back and bumps into the 3, who rocks like a little weeble and bumps back. */
const BUMP = {
  id: "bump",
  beat: 1200,
  set: { letters: true, before: prop("heart", 2, 318, 20, 19, heart()) },
  play(d) {
    d.face(d.lt, { looks: [[50, { eyes: "open", mouth: "smile", cheeks: 1 }], [430, { eyes: "happy" }], [900, { eyes: "open" }]], gaze: { x: track([90, 0], [170, 3.4], [430, 3.4], [900, 1], [1000, 1.6]), y: track([90, 0], [170, -1]) } });
    d.face(d.three, { looks: [[70, { eyes: "open", mouth: "smile", cheeks: 1 }], [372, { mouth: "oh" }], [520, { eyes: "happy", mouth: "smile" }], [920, { eyes: "open" }]], gaze: { x: track([372, 0], [430, 2.5], [520, -2], [900, -2]) } });
    d.move(d.lt, {
      x: track([110, 0], [270, -13, outQ], [372, 12, inQ], [470, 5, outQ], [760, 3], [960, 0]),
      r: add(track([110, 0], [270, -10, outQ], [372, 9, inQ], [560, 0, outQ]), wobble(700, -5, 2.6, 8)),
      sx: track([110, 1], [270, 1.04], [345, 1], [380, 0.93], [520, 1.02], [640, 1]),
      sy: track([110, 1], [270, 0.96], [345, 1], [380, 1.04], [520, 0.99], [640, 1]),
    });
    d.move(d.three, {
      x: add(track([366, 0], [450, 10, outQ], [800, 0, io])),
      r: wobble(366, 21, 1.9, 4.6),
      sx: track([366, 1], [398, 0.92, outQ], [520, 1.03], [640, 1]),
      sy: track([366, 1], [398, 1.04, outQ], [520, 0.985], [640, 1]),
    });
    d.prop("heart", { y: track([640, 12], [1120, -14, outC]), s: track([640, 0], [800, 1.1, outQ], [880, 1], [1040, 1], [1180, 0.6]), o: track([640, 0], [700, 1], [1020, 1], [1180, 0]), r: track([640, -14], [1120, 10]) });
    lettersHop(d, 390);
  },
};

/** Two hops, one clap, and the landing knocks the word up. */
const HIGHFIVE = {
  id: "highfive",
  beat: 1200,
  set: {
    letters: true,
    before: [0, 1, 2, 3, 4].map(() => prop("spark", -4, 290, 4, 12, svg("-2 -6 4 12", `<path d="M0-4V4" stroke="var(--op-gold)" stroke-width="3.6" stroke-linecap="round"/>`))).join(""),
  },
  play(d) {
    const up = 225, land = 625, clap = 420;
    const fold = add(track([up - 130, 0], [up - 10, 0.13, outQ], [up + 60, -0.09, outQ], [up + 150, 0]), track([land - 30, 0], [land + 40, 0.14, outQ], [land + 160, -0.05], [land + 280, 0]));
    for (const [one, way] of [[d.lt, 1], [d.three, -1]]) {
      d.move(one, {
        x: track([up, 0], [clap, way * 1.5, outQ], [land, 0]),
        y: hop(up, land, way > 0 ? 54 : 47),
        r: track([95, 0], [up, way * -8], [clap - 70, way * -6], [clap, way * 6.5, inQ], [clap + 80, way * 1], [land, way * -1], [land + 120, way * -2.5], [land + 260, 0]),
        sx: (t) => 1 + fold(t) * 0.7,
        sy: (t) => 1 - fold(t),
      });
      d.face(one, {
        looks: [[50, { eyes: "open", mouth: "smile", cheeks: 1 }], [clap - 10, { eyes: "happy", mouth: "oh" }], [land + 60, { mouth: "smile" }], [960, { eyes: "open" }]],
        gaze: { x: track([90, 0], [170, way * 2.6], [clap, way * 2], [900, way * 1.4]), y: track([130, 0], [up, -3], [clap, -3], [land, 0]) },
      });
    }
    d.prop("spark", (i) => {
      const a = ((i - 2) * 33 * Math.PI) / 180;
      const far = track([clap - 4, 9], [clap + 220, 28, outC]);
      return { x: (t) => Math.sin(a) * far(t), y: (t) => -Math.cos(a) * far(t), r: () => (a * 180) / Math.PI, sy: track([clap, 0.5], [clap + 70, 1.15], [clap + 260, 0.2]), o: track([clap - 4, 0], [clap + 20, 1], [clap + 170, 1], [clap + 270, 0]) };
    });
    d.letters.forEach((node, i) => {
      const at = land - 12 + [26, 8, 0, 0, 8, 26][i];
      d.move(node, { y: add(track([at, 15], [at + 130, -8, outQ], [at + 280, 0, inQ]), hop(at + 280, at + 410, 2.5)), o: fadeIn(at, 60), sy: track([at + 270, 1], [at + 300, 0.92], [at + 390, 1]) });
    });
  },
};

/** The 3 jumps; "<" rolls over into a "v" and catches them in its arms. */
const CATCH = {
  id: "catch",
  beat: 1250,
  set: { front: "lt" },
  play(d) {
    const up = 205, land = 530, out = 800, home = 1010;
    const dip = add(track([land - 10, 0], [land + 70, 10, outQ], [land + 190, -2.5], [land + 270, 0]));
    const roll = add(track([130, 0], [400, -90, io], [out - 10, -90], [home + 20, 0, io]), track([land, 0], [land + 90, -5], [land + 200, 5], [out - 20, 0]), wobble(home + 20, 5, 3, 9));
    const about = 47; // it rolls about its middle, this far above its foot
    const slide = track([150, 0], [420, 33, io], [out, 33], [home + 30, 0, io]);
    const low = track([180, 0], [420, 14], [out, 14], [home + 20, 0]);
    d.move(d.lt, {
      x: (t) => slide(t) - Math.sin((roll(t) * Math.PI) / 180) * about,
      y: (t) => -about + Math.cos((roll(t) * Math.PI) / 180) * about + low(t) + dip(t),
      r: roll,
    });
    d.face(d.lt, {
      looks: [[50, { eyes: "open", mouth: "smile", cheeks: 1 }], [300, { mouth: "oh" }], [land + 20, { eyes: "happy", mouth: "smile" }], [home + 40, { eyes: "open" }]],
      gaze: { r: (t) => -roll(t), y: track([180, 0], [320, -4], [land, -2], [out, 0]), x: track([90, 0], [170, 2.6], [320, 0]) },
    });
    const lap = -33; // how high it sits in the arms
    const fold = add(track([100, 0], [up - 10, 0.12, outQ], [up + 50, -0.08, outQ], [up + 170, 0]), track([land - 10, 0], [land + 50, 0.1, outQ], [land + 190, 0]), track([home - 20, 0], [home + 40, 0.09, outQ], [home + 170, 0]));
    d.move(d.three, {
      x: track([up, 0], [up + 120, -6, inQ], [land, -37, lin], [out, -37], [home, 0, lin]),
      y: (t) => (t < land ? track([up, 0], [land, lap, lin])(t) + hop(up, land, 78)(t) : t < out ? lap + dip(t) : track([out, lap], [home, 0, inQ])(t) + hop(out, home, 24)(t)),
      r: track([120, 0], [up, 6], [land, -7, lin], [land + 120, 5], [out, -3], [home, 0], [home + 80, 2.5], [home + 170, 0]),
      sx: (t) => 1 + fold(t) * 0.7,
      sy: (t) => 1 - fold(t),
    });
    d.face(d.three, { looks: [[70, { eyes: "open", mouth: "smile", cheeks: 1 }], [230, { mouth: "oh" }], [land + 20, { eyes: "happy", mouth: "smile" }], [home + 50, { eyes: "open" }]], gaze: { x: track([land, 0], [1060, -1.6]) } });
    // The word comes up as the 3 leaves the ground, and feels the catch.
    d.move(d.word, { y: (t) => track([up - 20, 13], [up + 280, 0, pop])(t) + dip(t - 40) * 0.35, o: fadeIn(up - 20, 140) });
  },
};

/** The 3 blows a kiss; "<" opens wide and eats it. */
const NOM = {
  id: "nom",
  beat: 1220,
  set: { arms: true, front: "lt", behind: prop("heart", 3, 383, 25, 24, heart()) },
  play(d) {
    const blow = 250, bite = 590;
    const apart = (far) => track([130, 0], [300, far, outQ], [bite - 70, far], [bite + 10, far * 0.15, inQ], [bite + 160, 0]);
    d.arms(track([160, 0], [360, 15, outQ], [bite - 60, 18], [bite + 10, -17, inQ], [bite + 100, 3], [bite + 180, -13], [bite + 260, 2], [bite + 340, -7], [bite + 430, 0]));
    d.move(d.lt, {
      x: add(apart(-17), track([bite - 60, 0], [bite + 10, 13, inQ], [bite + 360, 0])),
      r: track([160, 0], [340, -5], [bite - 50, -6], [bite + 20, 4], [bite + 400, 0]),
      sy: track([bite + 380, 1], [bite + 440, 0.94], [bite + 520, 1.03], [bite + 600, 1]),
      sx: track([bite + 380, 1], [bite + 440, 1.05], [bite + 520, 0.98], [bite + 600, 1]),
    });
    d.face(d.lt, { looks: [[50, { eyes: "open", cheeks: 1, mouth: "smile" }], [300, { mouth: "none" }], [bite - 10, { eyes: "happy" }], [bite + 400, { mouth: "smile" }], [1100, { eyes: "open" }]], gaze: { x: track([90, 0], [190, 3.2], [bite, 1], [bite + 300, 0]) } });
    d.prop("heart", {
      x: track([blow, 24], [blow + 190, 6, outQ], [bite - 60, 2], [bite + 20, -8]),
      y: (t) => -4 * Math.sin(Math.max(0, t - blow) / 90) * track([blow, 0], [blow + 120, 1], [bite - 40, 0.6], [bite, 0])(t),
      r: track([blow, 20], [blow + 160, -9], [bite - 50, 6]),
      s: track([blow, 0], [blow + 170, 1, pop], [bite - 10, 1], [bite + 40, 0.3]),
      o: track([blow, 0], [blow + 40, 1], [bite + 10, 1], [bite + 40, 0]),
    });
    d.move(d.three, {
      x: apart(17),
      r: track([130, 0], [blow - 20, 8], [blow + 90, -7, outQ], [blow + 300, 0]),
      y: add(hop(bite + 110, bite + 260, 8), hop(bite + 260, bite + 400, 6)),
      sy: track([bite + 250, 1], [bite + 268, 0.95], [bite + 310, 1], [bite + 395, 1], [bite + 420, 0.95], [bite + 500, 1]),
    });
    d.face(d.three, { looks: [[70, { eyes: "open", mouth: "smile", cheeks: 1 }], [blow - 60, { mouth: "oh" }], [blow + 190, { mouth: "smile" }], [bite + 40, { eyes: "happy" }], [1080, { eyes: "open" }]], gaze: { x: track([90, 0], [190, -2.6], [1100, -1.6]) } });
    lettersHop(d, bite + 10, 30, 14);
  },
};
NOM.set.letters = true;

/** The word is a plank on a little heart: one end dips, then the other, then it settles. */
const SEESAW = {
  id: "seesaw",
  beat: 1260,
  set: { behind: prop("heart", 0, 519, 25, 24, heart()) },
  play(d) {
    const tilt = track([395, 0], [470, -11, outQ], [520, -11], [615, 10, io], [670, 10], [790, -5.5], [900, 3], [990, 0]);
    const rise = track([80, 16], [330, 0, pop]);
    d.move(d.word, { y: rise, o: fadeIn(80, 130), r: tilt });
    d.prop("heart", { y: track([110, 14], [350, 0, pop], [960, 0], [1120, 8]), s: track([110, 0.2], [350, 1, pop], [1010, 1], [1130, 0]), o: track([110, 0], [170, 1], [1080, 1], [1130, 0]), sy: track([400, 1], [470, 0.86], [560, 1], [615, 0.86], [700, 1]) });
    // Each stands on its end of the plank and rides it round the heart.
    const ride = (one, stand, jump, landAt, thrown, way) => {
      const angle = (t) => (tilt(t) * Math.PI) / 180;
      const on = (t) => track([jump, 0], [landAt, 1, lin], [960, 1], [1130, 0, lin])(t);
      const [vx, vy] = [stand.x, stand.foot - 508];
      const fold = add(track([jump - 110, 0], [jump - 10, 0.13, outQ], [jump + 60, -0.08, outQ], [landAt, 0]), track([landAt - 10, 0], [landAt + 50, 0.12, outQ], [landAt + 170, 0]), track([910, 0], [955, 0.08], [1010, -0.04], [1110, 0], [1150, 0.08], [1240, 0]));
      d.move(one, {
        x: (t) => on(t) * (stand.x - stand.home + (vx * Math.cos(angle(t)) - vy * Math.sin(angle(t)) - vx)),
        y: (t) => on(t) * (stand.foot - stand.floor + (vx * Math.sin(angle(t)) + vy * Math.cos(angle(t)) - vy)) + hop(jump, landAt, 30)(t) + (thrown ? hop(thrown, thrown + 190, 17)(t) : 0) + hop(960, 1130, 16)(t),
        r: (t) => on(t) * tilt(t) + track([jump - 100, 0], [jump, way * 5], [landAt, 0])(t),
        sx: (t) => 1 + fold(t) * 0.7,
        sy: (t) => 1 - fold(t),
      });
    };
    ride(d.lt, { home: -38, x: -51, foot: 462, floor: 434 }, 215, 400, 560, 1);
    ride(d.three, { home: 38, x: 50, foot: 458, floor: 442 }, 330, 525, 0, -1);
    d.face(d.lt, { looks: [[50, { eyes: "open", mouth: "smile", cheeks: 1 }], [560, { mouth: "oh" }], [740, { eyes: "happy", mouth: "smile" }], [1130, { eyes: "open" }]], gaze: { x: track([90, 0], [180, 2], [1100, 1.6]), y: track([120, 0], [215, 3], [400, 0]) } });
    d.face(d.three, { looks: [[70, { eyes: "open", mouth: "smile", cheeks: 1 }], [420, { mouth: "oh" }], [560, { eyes: "happy", mouth: "smile" }], [1130, { eyes: "open" }]], gaze: { x: track([90, 0], [180, -2], [1100, -1.6]), y: track([200, 0], [320, 3], [520, 0]) } });
  },
};

/** They tip over on their side, and "<3" is what it always was: a heart. It beats twice, and they tip back. */
const TURN = {
  id: "heart",
  beat: 1260,
  set: { letters: true, front: "lt" },
  play(d) {
    const over = 560, back = 930, home = 1160;
    const roll = track([100, 0], [225, 8, ioSine], [over - 60, -97, io], [over + 40, -90, ioSine], [back, -90], [home - 40, 5, io], [home + 60, 0, ioSine]);
    const close = track([300, 0], [over, 1, io], [back, 1], [home, 0, io]);
    const beats = (t) => 1 + track([over + 30, 0], [over + 90, 0.11, outQ], [over + 180, 0.01], [over + 235, 0.08, outQ], [over + 350, 0])(t);
    // Both turn about the middle of the mark; the middle of the heart sits a touch higher.
    const about = (fx, fy, dx, dy) => {
      const at = (t) => (roll(t) * Math.PI) / 180;
      const k = beats;
      return {
        x: (t) => k(t) * (fx * Math.cos(at(t)) - fy * Math.sin(at(t)) + dx * close(t)) - fx,
        y: (t) => k(t) * (fx * Math.sin(at(t)) + fy * Math.cos(at(t)) + dy * close(t)) - fy + track([over - 60, 0], [over, -4], [back, -4], [home, 0])(t),
        r: roll,
        s: k,
      };
    };
    d.move(d.lt, about(FEET.lt.x, FEET.lt.y, 0, -15));
    d.move(d.three, about(FEET.three.x, FEET.three.y, 0, 11));
    const eyes = (late) => [[50 + late, { eyes: "open", mouth: "smile", cheeks: 1 }], [over - 120, { eyes: "happy" }], [home - 10 + late, { eyes: "open" }]];
    d.face(d.lt, { looks: eyes(0), gaze: { r: (t) => -roll(t), x: track([90, 0], [180, 2.4], [300, 0], [home, 0], [home + 80, 1.5]) } });
    d.face(d.three, { looks: eyes(20), gaze: { r: (t) => -roll(t), x: track([90, 0], [180, -2.4], [300, 0], [home, 0], [home + 80, -1.5]) } });
    // The first beat sends the word out from its middle.
    d.letters.forEach((node, i) => {
      const at = over + 40 + [90, 60, 25, 0, 25, 70][i];
      d.move(node, { y: track([at, -13], [at + 280, 0, pop]), s: track([at, 0.4], [at + 280, 1, pop]), o: fadeIn(at, 80) });
    });
  },
};

/** Someone's typing: "ilov3u", a key at a time. The 3 is very proud of its own letter. */
const TYPED = {
  id: "typed",
  beat: 1250,
  set: { letters: true, before: prop("caret", 0, 486, 3.4, 40, svg("0 0 3.4 40", `<rect width="3.4" height="40" rx="1.7" fill="var(--op-ink)"/>`)) },
  play(d) {
    const key = (i) => [190, 285, 380, 475, 590, 700][i];
    const stops = [-71, -55.6, -43.6, -9.6, 17.6, 43.6, 75.5];
    const bob = (at) => hop(at - 8, at + 110, 9);
    d.letters.forEach((node, i) => d.move(node, { o: (t) => (t >= key(i) ? 1 : 0), y: track([key(i), 3], [key(i) + 90, 0, outQ]), s: track([key(i), 0.86], [key(i) + 110, 1, pop]) }));
    d.prop("caret", { x: (t) => stops.reduce((at, stop, i) => (i && t >= key(i - 1) ? stop : at), stops[0]), o: (t) => (t < 110 ? 0 : t < 730 ? 1 : t < 860 ? 1 : t < 980 ? 0 : t < 1090 ? 1 : 0) });
    const proud = key(4);
    d.move(d.lt, { y: add(bob(key(0)), bob(key(2)), bob(key(5))), r: track([key(0), 0], [key(1), -3], [key(2), 2], [key(3), -2], [proud, 0], [proud + 130, 6], [proud + 330, 4], [proud + 480, 0]) });
    const fold = add(track([proud - 70, 0], [proud - 10, 0.14, outQ], [proud + 50, -0.09, outQ], [proud + 170, 0]), track([proud + 250, 0], [proud + 310, 0.12, outQ], [proud + 450, 0]));
    d.move(d.three, { y: add(bob(key(1)), bob(key(3)), hop(proud, proud + 280, 34)), r: add(track([key(1), 0], [key(2), 3], [key(3), -2], [proud - 20, 0]), wobble(proud + 20, -9, 3.2, 5)), sx: (t) => 1 + fold(t) * 0.7, sy: (t) => 1 - fold(t) });
    const eyes = (t) => stops.reduce((at, stop, i) => (i && t >= key(i - 1) ? stop : at), -70) / 22;
    d.face(d.lt, { looks: [[50, { eyes: "open", mouth: "smile", cheeks: 1 }], [proud + 60, { eyes: "happy" }], [1040, { eyes: "open" }]], gaze: { x: (t) => (t < proud ? eyes(t) : 3) * track([100, 0], [170, 1], [1040, 1], [1120, 0.5])(t), y: track([110, 0], [180, 3.5], [proud, 3.5], [proud + 80, -1], [1000, 0]) } });
    d.face(d.three, { looks: [[70, { eyes: "open", mouth: "smile", cheeks: 1 }], [proud - 30, { mouth: "oh" }], [proud + 60, { eyes: "happy", mouth: "smile" }], [1060, { eyes: "open" }]], gaze: { x: (t) => (t < proud ? eyes(t) : 0) * track([100, 0], [170, 1])(t), y: track([110, 0], [180, 3.5], [proud - 30, 3.5], [proud + 60, 0]) } });
  },
};

/** 5 to 11 in the morning: a big stretch, the word stretching along, and the sun coming up behind. */
const MORNING = {
  id: "morning",
  beat: 1260,
  when: (hour) => hour >= 5 && hour < 11,
  set: {
    letters: true,
    arms: true,
    behind: prop("sun", 78, 322, 62, 62, svg("-31 -31 62 62", `<circle r="14.5" fill="var(--op-gold)"/>${Array.from({ length: 8 }, (_, i) => `<path d="M0-21V-26" transform="rotate(${i * 45 + 22})" stroke="var(--op-gold)" stroke-width="3.8" stroke-linecap="round"/>`).join("")}`)),
  },
  play(d) {
    const top = 640, let_go = 790;
    const reach = (late) => track([70, 0], [270 + late, 0.1, ioSine], [top - 60 + late, -0.15, io], [let_go - 20 + late, -0.165], [let_go + 80 + late, 0.1, inQ], [let_go + 200 + late, -0.035], [let_go + 320 + late, 0]);
    for (const [one, way, late] of [[d.lt, 1, 0], [d.three, -1, 50]]) {
      const fold = reach(late);
      const shiver = (t) => (t > top - 60 + late && t < let_go + late ? Math.sin(t / 11) * 0.7 : 0);
      d.move(one, { sx: (t) => 1 + fold(t) * 0.55, sy: (t) => 1 - fold(t), r: (t) => track([70, 0], [270, way * 3], [top, way * -4], [let_go + late, way * -4], [let_go + 130 + late, way * 2], [let_go + 300 + late, 0])(t) + shiver(t) });
      d.face(one, {
        looks: [[40, { eyes: "asleep", cheeks: 1, mouth: "smile" }], [390 + late, { mouth: "oh", wide: 1.35 }], [let_go + 20 + late, { eyes: "open", mouth: "smile" }]],
        blinks: [let_go + 210 + late],
        gaze: { y: track([70, 0], [270, 1.5], [top, -2], [let_go, 0]), x: track([let_go + 120, 0], [let_go + 220, way * 1.6]) },
      });
    }
    d.arms(track([300, 0], [top, 12, io], [let_go, 13], [let_go + 80, -4, inQ], [let_go + 200, 2], [let_go + 300, 0]));
    d.prop("sun", { y: track([260, 44], [820, 0, outC]), x: track([260, -22], [820, 0, outC]), r: track([260, -50], [1260, 22, outC]), s: track([260, 0.6], [820, 1, outC]), o: track([300, 0], [460, 1]) });
    d.letters.forEach((node, i) => {
      const at = 360 + i * 42;
      d.move(node, { sy: track([at, 0.15], [at + 250, 1.22, outQ], [let_go + 20 + i * 12, 1.2], [let_go + 110 + i * 12, 0.9, inQ], [let_go + 250 + i * 12, 1]), sx: track([at, 1.15], [at + 250, 0.94], [let_go + 20 + i * 12, 0.94], [let_go + 110 + i * 12, 1.05], [let_go + 250 + i * 12, 1]), o: fadeIn(at, 90) });
    });
  },
};

const STAR = "M0-10Q1.8-1.8 10 0 1.8 1.8 0 10-1.8 1.8-10 0-1.8-1.8 0-10Z";
/** 9 at night to 5: one yawns, so of course the other does, and the 3 nods off on your shoulder. */
const NIGHT = {
  id: "night",
  beat: 1280,
  when: (hour) => hour >= 21 || hour < 5,
  idle: "sleep",
  set: {
    arms: true,
    letters: true,
    behind:
      prop("moon", 64, 288, 34, 34, svg("-17 -17 34 34", `<path d="M5.5-14.5A15.5 15.5 0 1 0 14.5 5.5 12.4 12.4 0 0 1 5.5-14.5Z" fill="var(--op-gold)"/>`)) +
      prop("star", 96, 306, 11, 11, svg("-11 -11 22 22", `<path d="${STAR}" fill="var(--op-gold)"/>`)) +
      prop("star", 30, 270, 8, 8, svg("-11 -11 22 22", `<path d="${STAR}" fill="var(--op-gold)"/>`)),
    before: [15, 11].map((size, i) => prop("z", -58 + i * 13, 318, size, size, svg("-10 -10 20 20", `<path d="M-6-6.5H6L-6 6.5H6" fill="none" stroke="var(--op-z)" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>`))).join(""),
  },
  play(d) {
    const yawn = (at, k) => track([at, 0], [at + 130, k * 0.5], [at + 250, -k, ioSine], [at + 340, -k], [at + 460, 0]);
    const first = 110, second = 400, lean = 850;
    const a = yawn(first, 0.085), b = yawn(second, 0.085);
    d.arms(track([first + 60, 0], [first + 250, 11, ioSine], [first + 340, 11], [first + 480, 0], [lean, 0], [lean + 260, 0]));
    d.move(d.lt, { sx: (t) => 1 + a(t) * 0.6, sy: (t) => 1 - a(t), r: track([first, 0], [first + 250, -6], [first + 340, -6], [first + 480, 0], [lean + 60, 0], [lean + 320, 2.5]) });
    d.move(d.three, { sx: (t) => 1 + b(t) * 0.6, sy: (t) => 1 - b(t), r: track([second, 0], [second + 250, 6], [second + 340, 6], [lean, 0], [lean + 190, -8.5, io], [lean + 270, -6], [lean + 360, -7]), x: track([lean, 0], [lean + 200, -2.5]) });
    d.face(d.lt, { looks: [[50, { eyes: "open", cheeks: 1, mouth: "smile" }], [first + 90, { eyes: "asleep", mouth: "oh", wide: 1.4 }], [first + 400, { eyes: "open", mouth: "smile" }], [lean + 150, { eyes: "asleep" }]], gaze: { x: track([second + 100, 0], [second + 220, 2.6], [lean + 150, 1]) } });
    d.face(d.three, { looks: [[70, { eyes: "open", cheeks: 1, mouth: "smile" }], [second + 90, { eyes: "asleep", mouth: "oh", wide: 1.4 }], [second + 400, { mouth: "smile" }]], gaze: { x: track([first + 60, 0], [first + 160, -2.6], [second + 80, 0]) } });
    d.prop("moon", { y: track([120, -16], [620, 0, outC]), r: track([120, -24], [620, 0, outC], [1280, 3]), o: fadeIn(120, 260) });
    d.prop("star", (i) => ({ s: track([420 + i * 160, 0], [700 + i * 160, 1, pop]), r: track([420 + i * 160, -40], [760 + i * 160, 0, outC]), o: fadeIn(420 + i * 160, 80) }));
    d.letters.forEach((node, i) => {
      const at = 330 + i * 75;
      d.move(node, { y: track([at, -9], [at + 420, 0, outC]), r: track([at, i % 2 ? 7 : -7], [at + 420, 0, outC]), o: track([at, 0], [at + 260, 1]) });
    });
  },
};

// ---------- the hero ----------

/**
 * The first launch, and the first open after signing in: the whole app in three seconds. Two of them,
 * then far apart; one sends a little heart across, the other feels it, and they run into a hug. The
 * word comes out of the hug, its own 3 last.
 */
const HERO_DOTS = 7;
export const HERO = {
  id: "hero",
  beat: 3000,
  haptics: [[1430, "light"], [1960, "medium"], [2440, "light"]],
  set: {
    letters: true,
    arms: true,
    front: "lt",
    behind:
      Array.from({ length: HERO_DOTS }, (_, i) => {
        const p = (i / (HERO_DOTS - 1)) * 2 - 1;
        return prop("dot", p * 60, 386 - 15 * (1 - p * p), 5, 5, svg("-5 -5 10 10", `<circle r="4.4" fill="var(--op-dot)"/>`));
      }).join(""),
    before: prop("heart", 0, 384, 26, 25, heart()) + prop("mini", -13, 316, 15, 14, heart()) + prop("mini", 17, 310, 12, 11, heart()),
  },
  play(d) {
    const part = 430, send = 1010, felt = 1430, run = 1600, hug = 1960, ease = 2300;
    const far = 80;
    // Each: apart, the little reactions, back off a step, the run in two skips, the hug, and home.
    const path = (way, deep) => track([part, 0], [part + 420, -way * far, io], [run - 40, -way * far], [run + 60, -way * (far + 9), outQ], [hug, way * deep, (p) => p * p * 0.55 + p * 0.45], [ease, way * deep], [ease + 260, 0, pop]);
    const small = track([part, 1], [part + 420, 0.84, io], [run + 60, 0.84], [hug, 1, inQ]);
    const squeeze = track([hug - 20, 0], [hug + 70, 0.11, outQ], [hug + 190, 0.04], [hug + 300, 0.07], [ease + 60, 0], [ease + 160, -0.03], [ease + 280, 0]);
    const skips = (h) => add(hop(run + 70, run + 215, h), hop(run + 215, hug, h * 1.5));
    const toss = track([send - 120, 0], [send - 20, 0.1, outQ], [send + 50, -0.06, outQ], [send + 190, 0]);
    d.move(d.lt, {
      x: path(1, 14),
      y: add(skips(9), track([hug, 0], [hug + 70, 2], [ease + 100, 0])),
      r: add(track([part, 0], [part + 210, 8], [part + 420, 0], [send - 110, -7], [send + 40, 7, outQ], [send + 220, 0], [run - 40, 0], [run + 60, -9], [run + 150, 9], [hug, 4], [hug + 120, -3], [hug + 260, 2], [ease + 60, 0]), wobble(ease + 120, 3, 2.6, 7)),
      s: small,
      sx: (t) => 1 + toss(t) * 0.7 - squeeze(t) * 0.8,
      sy: (t) => 1 - toss(t) + squeeze(t) * 0.35,
    });
    d.arms(track([run + 40, 0], [hug - 50, 15, io], [hug + 60, -12, inQ], [hug + 190, -7], [ease, -9], [ease + 240, 2], [ease + 340, 0]));
    const joy = add(track([felt - 10, 0], [felt + 40, 0.11, outQ], [felt + 110, -0.08], [felt + 190, 0]));
    d.move(d.three, {
      x: path(-1, 17),
      y: add(hop(felt + 60, felt + 250, 24), skips(11)),
      r: add(track([part, 0], [part + 210, -8], [part + 420, 0], [run - 40, 0], [run + 60, 9], [run + 150, -9], [hug, -5], [hug + 120, 3], [hug + 260, -2], [ease + 60, 0]), wobble(felt, 7, 4, 7), wobble(ease + 120, -3, 2.6, 7)),
      s: small,
      sx: (t) => 1 + joy(t) * 0.7 - squeeze(t) * 0.8,
      sy: (t) => 1 - joy(t) + squeeze(t) * 0.35,
    });
    d.face(d.lt, {
      looks: [[60, { eyes: "open", mouth: "smile", cheeks: 1 }], [part + 80, { mouth: "none" }], [send - 130, { mouth: "smile" }], [felt + 90, { eyes: "happy" }], [run + 40, { eyes: "open", mouth: "oh" }], [hug - 10, { eyes: "happy", mouth: "smile" }], [ease + 190, { eyes: "open" }]],
      blinks: [840, 2760],
      gaze: { x: track([130, 0], [230, 3.4], [hug, 3.4], [ease + 150, 3], [ease + 330, 0]), y: track([send, 0], [send + 180, -2.5], [felt, 0]) },
    });
    d.face(d.three, {
      looks: [[90, { eyes: "open", mouth: "smile", cheeks: 1 }], [part + 100, { mouth: "none" }], [send + 200, { mouth: "oh" }], [felt + 20, { eyes: "happy", mouth: "smile", cheeks: 1 }], [run + 50, { eyes: "open", mouth: "oh" }], [hug - 10, { eyes: "happy", mouth: "smile" }], [ease + 220, { eyes: "open" }]],
      blinks: [900, 2790],
      gaze: { x: track([170, 0], [270, -3.4], [hug, -3.4], [ease + 150, -3], [ease + 330, 0]), y: track([send, 0], [send + 180, -2.5], [felt, 0]) },
    });
    // The distance between them: dots that open out as they part, hop as the heart goes by, and go as they run.
    const heartX = track([send, -78], [felt, 78, lin]);
    d.prop("dot", (i) => {
      const x = ((i / (HERO_DOTS - 1)) * 2 - 1) * 60;
      const out = part + 150 + Math.abs(x) * 3.2;
      const pass = send + ((x + 78) / 156) * (felt - send);
      const gone = hug - 130 - Math.abs(x) * 2.1;
      return { s: track([out, 0], [out + 170, 1, pop], [pass - 40, 1], [pass + 30, 1.7, outQ], [pass + 190, 1], [gone, 1], [gone + 90, 0]), o: track([out, 0], [out + 50, 1], [gone + 50, 1], [gone + 90, 0]) };
    });
    d.prop("heart", {
      x: heartX,
      y: (t) => hop(send, felt, 44)(t) + track([send, 2], [felt, 2])(t),
      r: track([send, -24], [felt, 16]),
      s: track([send - 60, 0], [send + 60, 1, pop], [felt - 30, 1], [felt + 30, 0.2]),
      o: track([send - 60, 0], [send - 20, 1], [felt, 1], [felt + 30, 0]),
    });
    d.prop("mini", (i) => ({
      y: track([hug + 60 + i * 110, 26], [hug + 640 + i * 110, -20, outC]),
      x: track([hug + 60 + i * 110, i ? -10 : 8], [hug + 640 + i * 110, i ? 7 : -8, outC]),
      r: track([hug + 60 + i * 110, i ? 20 : -20], [hug + 640 + i * 110, i ? -8 : 12]),
      s: track([hug + 60 + i * 110, 0], [hug + 230 + i * 110, 1, pop]),
      o: track([hug + 60 + i * 110, 0], [hug + 110 + i * 110, 1], [hug + 470 + i * 110, 1], [hug + 640 + i * 110, 0]),
    }));
    const home = [-66, -54, -31, 0, 27, 56];
    d.letters.forEach((node, i) => {
      if (i === 4) {
        // Its own 3, last: it drops out of the hug and the others make room.
        const at = hug + 250, down = hug + 480;
        d.move(node, { y: (t) => track([at, -34], [down, 0, inQ])(t) + hop(down, down + 150, 5)(t), s: track([at, 0.4], [at + 150, 1, outQ]), o: fadeIn(at, 70), r: track([at, -20], [down, 0]), sy: track([down - 10, 1], [down + 35, 0.86, outQ], [down + 120, 1]) });
        return;
      }
      const at = hug + 30 + Math.abs(home[i]) * 1.6;
      const nudge = wobble(hug + 480, i < 4 ? -2.4 : 2.4, 3.4, 8);
      d.move(node, { x: add(track([at, -home[i] * 0.22], [at + 330, 0, outC]), nudge), y: track([at, -30], [at + 330, 0, pop]), s: track([at, 0.3], [at + 330, 1, pop]), r: track([at, home[i] * -0.12], [at + 330, 0, pop]), o: fadeIn(at, 80) });
    });
  },
};

export const EVERYDAY = [BUMP, HIGHFIVE, CATCH, NOM, SEESAW, TURN, TYPED, MORNING, NIGHT];
export const SCENES = [HERO, ...EVERYDAY];

/** A scene's whole stage. */
export const sceneMarkup = (scene, ink, screen) => setMarkup({ ink, screen, ...(scene?.set ?? {}) });
/** Starts a scene: every animation it plays, `u` px to a point. */
export function playScene(scene, root, u) {
  const d = director(root, u, scene.beat + 40);
  scene.play(d);
  return d.list;
}
