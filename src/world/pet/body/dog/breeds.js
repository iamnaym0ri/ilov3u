// What makes a breed: how long its bones are, its body, its skull and snout, its ears, its tail, its coat, and how it goes. rig.js
// moves it, body.js and head.js draw it (their first lines say what the words mean).
// All on one sheet, 100 by 92, looking right, the ground at 86.
//   hip: where the hips are; long: both parts of the back; back: their angles; round: from the spine down to the belly at the hips,
//   the middle, the chest, the neck; trunk.back: the same up to the back, as a part of it
//   legs: [from the hip or chest, where the foot stands, both bones, how thick]; stride: how far a round of steps takes it
import { curls } from "./body.js";
import { cloud, curve, fill, ink, mix, oval, tufts } from "./shapes.js";

// ---------- painted on the head: places as seen from the front, laid on the ball of its face ----------
/** A patch round `pts`, on both sides. */
const patch = (color, pts) => ({ ctx, spot, c }) => {
  ctx.beginPath();
  for (const side of [-1, 1]) curve(ctx, pts.map(([x, y, sharp]) => [...spot(x * side, y).slice(0, 2), sharp]));
  fill(ctx, c[color]);
};
/** One right across the middle: half of its outline, from the top to the bottom. */
const across = (color, half) => ({ ctx, spot, c }) => {
  const pts = half.map(([x, y, sharp]) => [...spot(x, y).slice(0, 2), sharp]);
  for (let i = half.length - 1; i >= 0; i--) if (half[i][0] !== 0) pts.push([...spot(-half[i][0], half[i][1]).slice(0, 2), half[i][2]]);
  ctx.beginPath();
  curve(ctx, pts);
  fill(ctx, c[color]);
};
/** Two dots over its eyes: they go up with its brows. */
const dots = (color, x, y, rx, ry) => ({ ctx, spot, c, b }) => {
  const up = Math.max(b.head.sad, b.head.brow ?? 0);
  for (const side of [-1, 1]) {
    const [px, py, deep] = spot((x - up * 0.8) * side, y - up * 1.6);
    oval(ctx, px, py, rx * mix(0.55, 1, Math.max(0, deep) / 16), ry, side * (0.22 + up * 0.3));
    fill(ctx, c[color]);
  }
};
const all = (...some) => (how) => some.forEach((one) => one(how));

// ---------- painted on the body ----------
/** Its light front and belly: up to `chest` there and to `belly` further back (1: the back, -1: the belly); `n` tufts at the shoulder. */
const bib = (color, { from = 0.12, belly = -0.62, chest = 0.1, neck = 0.5, n = 2, long = 3 } = {}) => ({ ctx, at, c, tr }) => {
  const down = (1 - tr.flat) * 0.9;
  const m = at(0.74, belly + 0.12 + down), z = at(1.02, chest + down);
  const s = tr.s * (tr.flat > 0.5 ? 1 : -1);
  const pts = [at(from - 0.2, -1.5), at(from, belly - 0.3 + down), at(from + 0.24, belly + down), at(0.56, belly - 0.02 + down), [...m, 1], ...tufts(m, z, n, s * long, -0.1), [...z, 1], at(1.16, neck + down), at(1.4, neck + down, 8), at(1.2, -1.6, 10), at(0.7, -1.7)];
  ctx.beginPath();
  curve(ctx, pts);
  fill(ctx, c[color]);
};
/** Light trousers: its bottom from behind. */
const trousers = (color, { up = 0.1, wide = 0.12 } = {}) => ({ ctx, at, c, tr }) => {
  if (tr.flat < 0.6) return;
  ctx.beginPath();
  curve(ctx, [at(-0.2, up, -12), [...at(0, up, -7.5), 1], at(wide - 0.05, -0.45, -4), at(wide, -1.2, -2), at(0, -1.6, -8)]);
  const all = ctx.globalAlpha;
  ctx.globalAlpha = all * tr.rump; // (looking at you it has its bottom behind it)
  fill(ctx, c[color]);
  ctx.globalAlpha = all;
};
/** The shade under it. */
const under = (color, { from = 0.1, to = 0.9, out = -0.72, much = 1 } = {}) => ({ ctx, at, c, tr }) => {
  if (tr.flat < 0.6) return;
  ctx.beginPath();
  curve(ctx, [at(from, out), at((from + to) / 2, out - 0.04), at(to, out - 0.06), at(to, -1.4), at((from + to) / 2, -1.5), at(from, -1.4)]);
  const all = ctx.globalAlpha;
  ctx.globalAlpha = all * much;
  fill(ctx, c[color]);
  ctx.globalAlpha = all;
};
/** What its head throws on its chest. */
const headShade = (color, much = 0.5) => ({ ctx, at, c, tr }) => {
  if (tr.flat < 0.6) return;
  const [x, y] = at(1.12, 0);
  oval(ctx, x, y + 2, 14, 7.5, 0.1 * tr.s);
  ctx.globalAlpha = much;
  fill(ctx, c[color]);
  ctx.globalAlpha = 1;
};

const DOG = {
  species: "dog", hip: [30, 59.5], long: [14.5, 14], back: [1, 4], round: [12, 11, 13.4, 10], stride: 32, stands: 6.2,
  trunk: { back: [0.98, 0.92, 0.9, 0.95], tuck: 0.88, keel: 3 },
  neck: { from: [2, -5], at: 64, long: 4.6 },
  legs: {
    bn: { hip: [-1.6, 2.6], x: 27, bones: [10.5, 9], w: 8.2, thigh: 9.6, high: 7 },
    bf: { hip: [4.6, 2.6], x: 35.5, bones: [10.5, 9], w: 7.8, thigh: 8.6, high: 7 },
    fn: { hip: [-1.6, 4.6], x: 57, bones: [9, 9.6], w: 8.2 },
    ff: { hip: [5.6, 4.6], x: 65.5, bones: [9, 9.6], w: 7.8 },
  },
  tail: { on: 42, deg: [64, 40, 20, 4], long: [7.5, 7.5, 7, 6.5], round: [4.4, 4.8, 4.8, 4, 2.6], stiff: 0.3 },
  band: { at: 0.44, down: 1.5, w: 13 },
  goes: {}, poses: {},
};
const make = (more) => ({
  ...DOG, ...more,
  legs: Object.fromEntries(Object.entries(DOG.legs).map(([k, l]) => [k, { ...l, ...more.legs?.all, ...more.legs?.[k[0]], ...more.legs?.[k] }])),
  ...Object.fromEntries(["trunk", "neck", "tail", "band", "goes"].map((k) => [k, { ...DOG[k], ...more[k] }])),
});

export const BREEDS = {
  // Low and long, a fox's face, ears like sails, and the fluffiest trousers there are. It waddles.
  corgi: make({
    loves: { bum: 7, sploot: 5, zoom: 1.6, bark: 1.4 },
    goes: { bob: 1.15, roll: 1.2, nod: 1.2 }, wagBody: 1.5, wagFast: 2.5,
    hip: [28, 66], long: [16, 15.5], back: [0, 3], round: [12.8, 12, 13.8, 13], stride: 25, step: 0.8, lift: 0.7,
    poses: { sip: { neck: [-29, 13.2] }, pin: { neck: [-51, 8.2] }, eat: { neck: [-60, 6.8] }, sit: { back: [23, 51], short: 0.95 }, scratch: { back: [14, 26] }, fold: { back: [7, 12] }, sink: { back: [9, 12] }, stretch: { back: [-17, -13], feet: { fn: 10, ff: 14, bn: 0, bf: 0 } }, stretch2: { feet: { fn: 3, ff: 5, bn: -5, bf: -1 } } },
    trunk: { back: [0.98, 0.9, 0.86, 0.95], tuck: 0.94, keel: 4, ruff: 3.4, breeches: [3, 2.6] },
    neck: { from: [2, -5], at: 62, long: 5 },
    legs: {
      b: { bones: [7, 5.4], w: 8.6, high: 4.8, sock: 0.62 }, f: { bones: [5.4, 5.6], w: 8.8, high: 4.8, sock: 0.42 },
      bn: { hip: [-1.4, 2.4], x: 24.5, thigh: 10 }, bf: { hip: [4.6, 2.4], x: 33.5, thigh: 8.8 },
      fn: { hip: [-1, 4], x: 57.5 }, ff: { hip: [6, 4], x: 66 },
    },
    colors: {
      ink: "#4c1c22", line: "#b0641f", coat: "#f2a24c", hi: "#fbc37e", shade: "#dc8534", far: "#d98435", light: "#fff8ee", lightShade: "#ecd8c6",
      sock: "#fff8ee", sockFar: "#e6d2c2", ear: "#f2a24c", earFar: "#e08e3c", inner: "#f9b9a8", innerShade: "#e98f82", muzzle: "#fff8ee", chin: "#f0dfd0", nose: "#3a1822", bean: "#f28d92", muzzleShade: "#f0d3ba", headShade: "#d98a45", furLine: "#dcb99c", fur: "#c47a36",
    },
    tail: { on: 40, deg: [38, 54, 60, 60], long: [3, 2.6, 2.2, 1.6], round: [4.8, 5, 4.6, 3.8, 2.4], stiff: 0.1 },
    coat: all(under("shade", { out: -0.4 }), bib("light", { from: 0.1, belly: -0.66, chest: 0.12, neck: 0.3 }), trousers("light")),
    ruff: { color: "light", wide: 0.96, long: 8 },
    ears: { at: [16, -12, 0], long: 18.5, lean: 23, inner: 0.62, line: [[0, 7.8, 7.4], [0.3, 8, 7.6], [0.62, 6.4, 6], [0.88, 3.8, 3.7], [1, 2.4, 2.4]] },
    head: {
      at: [2.4, -12.6], turn: 25, ball: [25, 18.6, 19],
      skull: [[0, -21], [9.4, -19.2, 0, -2], [18.4, -12.8, 0, -3], [23.8, -3.6, 0, -3.5], [25.2, 3.6, 0, -3], [28.6, 9.2, 0, -3, 1], [24.8, 9.6, 0, -3, 1], [25.6, 13.8, 0, -2, 1], [20.4, 14.2, 0, -1], [13, 17.4, 1, 0], [6, 18.2, 1, 0], [0, 18.4, 1, 0]],
      fur: [[20.6, 5.4, 1.9, 1.7], [20.2, 9.6, 1.9, 1.5]],
      snout: { base: [9.4, 14, 7], tip: [7, 21.6, 3.2], pads: [3.6, 10.4, 19.6, 4.5], chin: [14.2, 18, 3.2], nose: 1, dots: 1, grin: 0.36 },
      eyes: { at: [12.6, 2, 13], shape: "round", size: 1.32, iris: "#8a4a24", glow: "#e09a52" },
      marks: across("light", [[0, -21], [1.9, -18], [2, -10], [2.7, -3], [4.8, 4], [10, 9.6], [18, 9.4], [30, 5.4], [32, 17], [14, 24], [0, 24]]),
      blush: 18.6, blushY: 9,
    },
  }),
  // Tight and neat, round cheeks, small eyes that know better, a tail like a snail.
  shiba: make({
    loves: { proud: 7, bark: 0.1, bone: 1, bring: 0.4, paw: 0.4 },
    goes: { bob: 0.75, roll: 0.2, nod: 0.5, high: 4 }, wagBody: 0.7,
    poses: { sip: { neck: [-56, 12.5] }, pin: { neck: [-76, 8.7] }, eat: { neck: [-80, 8.8] } },
    hip: [30.5, 60], long: [14, 13.6], round: [11.6, 10.6, 13.4, 12.6], stride: 30, seat: 1,
    trunk: { back: [1, 0.94, 0.9, 1], tuck: 0.84, keel: 3.6, ruff: 2.2 },
    neck: { from: [2, -5], at: 68, long: 4.6 },
    legs: { b: { sock: 0.45 }, f: { sock: 0.34 } },
    colors: {
      ink: "#4a1c1e", line: "#a4551c", coat: "#e78f3f", hi: "#f5b26c", shade: "#cc7429", far: "#c9732b", light: "#fff4e2", lightShade: "#efd6b8",
      sock: "#fff4e2", sockFar: "#e8d0b4", ear: "#e78f3f", earFar: "#d37c30", inner: "#f7bca2", innerShade: "#dd9079", muzzle: "#fff4e2", chin: "#efdac0", nose: "#331520", bean: "#f28d92", muzzleShade: "#edcfae", headShade: "#cf7a3a", furLine: "#dcb48c", fur: "#b9652b",
    },
    tail: { on: 64, deg: [66, 118, 196, 276], long: [9, 9.4, 8.6, 6.4], round: [4.8, 6, 6.2, 5.6, 3.6], stiff: 0.8, under: "light", underAt: 0.1, underFrom: 5, roll: 9 },
    coat: all(under("shade", { out: -0.42 }), bib("light", { from: 0.06, belly: -0.6, chest: 0.2, neck: 0.1 })),
    ruff: { color: "light", wide: 0.96, long: 9 },
    ears: { at: [16.2, -12, 0], long: 13.5, lean: 20, inner: 0.56, line: [[0, 7.6, 7.2], [0.35, 6.8, 6.2], [0.7, 4.8, 4.4], [0.92, 3, 2.9], [1, 2.1, 2.1]] },
    head: {
      at: [2.4, -12.4], turn: 25, ball: [25, 18.6, 19],
      skull: [[0, -21], [9.4, -19.2, 0, -2], [18.4, -12.8, 0, -3], [23.8, -3.6, 0, -3.5], [25.2, 3.6, 0, -3], [28.6, 9.2, 0, -3, 1], [24.8, 9.6, 0, -3, 1], [25.6, 13.8, 0, -2, 1], [20.4, 14.2, 0, -1], [13, 17.4, 1, 0], [6, 18.2, 1, 0], [0, 18.4, 1, 0]],
      fur: [[20.6, 5.4, 1.9, 1.7], [20.2, 9.6, 1.9, 1.5]],
      snout: { base: [9.6, 14, 7], tip: [7.2, 21.2, 3.2], pads: [3.6, 10.6, 19.2, 4.5], chin: [14.4, 17.6, 3.2], nose: 0.96 },
      eyes: { at: [12.4, 2.2, 13.4], shape: "keen", size: 1.22, slant: -2, iris: "#7a3d1c", glow: "#c67e42" },
      marks: all(across("light", [[0, 4.6], [5, 5.6], [10, 8.6], [17, 7.4], [24, 3], [31, 1], [32, 18], [14, 24], [0, 24]]), dots("light", 10.2, -8.6, 2.8, 2)),
      blush: 18.6, blushY: 9,
    },
  }),
  // As long as it's brave: a fine long snout, velvet ears, a chest like a ship.
  dachshund: make({
    loves: { guard: 7, dig: 4, tail: 1, bark: 2.4 },
    goes: { bob: 0.9, roll: 0.6, reach: 1.15, far: { walk: 0.92, trot: 1.2, run: 2.5 } }, wagFast: 2.7,
    hip: [21, 70], long: [21.5, 21], back: [0, 2], round: [10.8, 10, 12.4, 10.8], stride: 24, step: 0.8, lift: 0.62, quick: 1.12,
    poses: { sip: { neck: [-9, 10.1] }, pin: { neck: [-38, 1.8] }, eat: { neck: [-31, 2.1] }, sit: { back: [19, 46], short: 0.92 }, scratch: { back: [9, 20] }, fold: { back: [4, 8] }, sink: { back: [6, 8] }, stretch: { back: [-17, -13], feet: { fn: 10, ff: 14, bn: 0, bf: 0 } }, stretch2: { feet: { fn: 3, ff: 5, bn: -5, bf: -1 } } },
    trunk: { back: [0.98, 0.94, 0.86, 0.92], tuck: 0.9, keel: 4.4 },
    neck: { from: [1.6, -5], at: 60, long: 7 },
    legs: {
      b: { bones: [6, 4.8], w: 7.6, high: 4.2, sock: 0.36 }, f: { bones: [4.8, 5], w: 7.8, high: 4.2, sock: 0.25 },
      bn: { hip: [-1.4, 2.4], x: 18.5, thigh: 8.4 }, bf: { hip: [4.4, 2.4], x: 26.5, thigh: 7.4 },
      fn: { hip: [-1, 3.6], x: 61 }, ff: { hip: [6, 3.6], x: 69 },
    },
    colors: {
      ink: "#33121a", line: "#46211f", coat: "#81493a", hi: "#a3654f", shade: "#683729", far: "#653629", light: "#e8a765", lightShade: "#cc884b",
      sock: "#e8a765", sockFar: "#c2844c", ear: "#6b382c", earFar: "#582c25", muzzle: "#e8a765", chin: "#d1904f", nose: "#2a0f17", bean: "#e98a8c", muzzleShade: "#c47c42", headShade: "#5c2a24", furLine: "#c07b3f", toe: "#a5622f",
    },
    tail: { on: 34, deg: [34, 20, 8, -4], long: [7.4, 7.4, 7, 6.4], round: [3.8, 3.3, 2.7, 2.1, 1.3] },
    coat: all(under("shade", { out: -0.42 }), bib("light", { from: 0.3, belly: -0.86, chest: -0.35, neck: -0.7, n: 1, long: 1.5 })),
    ruff: { color: "light", wide: 0.92, long: 7, smooth: 1 },
    ears: { hangs: 1, at: [22.4, -9, 2], long: 24, lean: 9, line: [[0, 2.8, 2.8], [0.2, 5.8, 4], [0.55, 7.4, 5.4], [0.84, 6.8, 5.4], [1, 3.8, 3.6]] },
    head: {
      at: [2.8, -12], turn: 25, ball: [24.2, 18.6, 18.6],
      skull: [[0, -21], [9.4, -19.2, 0, -2], [18, -12.8, 0, -3], [23.2, -3.4, 0, -3], [24.2, 4.4, 0, -3], [21.8, 11.4, 0, -2], [15.4, 16.2, 0, -1], [7, 18.2, 1, 0], [0, 18.4, 1, 0]],
      snout: { base: [9.4, 14, 6.6], tip: [7.4, 24.6, 3.2], pads: [3.3, 10.4, 21.8, 4.3], chin: [14, 20.2, 3], nose: 1 },
      eyes: { at: [12, 1.8, 13.4], shape: "kind", size: 1.28, slant: 3, iris: "#7a3f1e", glow: "#c98247" },
      marks: all(across("light", [[0, 5.4], [6, 6.4], [12, 9.4], [19, 9.6], [18, 15], [9, 20], [0, 22]]), dots("light", 9.8, -8.6, 2.8, 2)),
      onSnout: ({ ctx, L, c }, m) => {
        // The bridge of its nose is dark.
        const [a, z] = [m.base, m.tip];
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(a[0] - L.c * 5.4 - L.s * 3, a[1] - 7);
        ctx.quadraticCurveTo(mix(a[0], z[0], 0.7) - L.c * 3.4, mix(a[1], z[1], 0.6) - 1.4, z[0] - L.c * 1.6, z[1] + 0.8);
        ctx.lineTo(z[0] + 4, z[1] - 4.4);
        ctx.lineTo(a[0] + L.c * 5.4, a[1] - 7);
        ctx.closePath();
        ctx.clip();
        fill(ctx, c.coat, m.shape);
        ctx.restore();
      },
      blush: 17.6, blushY: 9.4,
    },
  }),
  // It knows it's pretty: a high topknot, a slender snout, long legs with pompons, and it holds its head like a dancer.
  poodle: make({
    loves: { primp: 7, paw: 2.4, dig: 0.3 },
    goes: { bob: 1.25, roll: 0.3, nod: 0.5, high: 6 }, prance: 1.45,
    poses: { sip: { neck: [-63, 9.6] }, pin: { neck: [-92, 6.9] }, eat: { neck: [-89, 6.8] } },
    hip: [31, 58], long: [13.4, 13.4], back: [2, 6], round: [9.4, 8.6, 13.2, 10.4], stride: 32, quick: 1.05,
    trunk: { back: [0.98, 0.94, 0.86, 1], curls: 1.5, shine: 0, ring: [[0, 1], [0.24, 1], [0.5, 1], [0.76, 1.04], [1, 1.1], [1.24, 1.05], [1.36, 0.2, 5], [1.24, -0.95, 3], [1.08, -0.98, 5.5], [0.92, -1.06, 3], [0.74, -1.1], [0.5, -0.9], [0.24, -0.86], [0.02, -0.98], [-0.08, -0.7, -6.5], [-0.06, 0.2, -8.6]] },
    neck: { from: [2, -6], at: 68, long: 6.4 },
    legs: { b: { w: 6.6, thigh: 9, knee: 4.6, cuff: 5.4, high: 6.4 }, f: { w: 6.4, arm: 6.2, elbow: 3.6, cuff: 5.4 }, bn: { x: 27.500 }, bf: { x: 36 } },
    colors: {
      ink: "#54262a", line: "#b1764c", coat: "#e9b387", hi: "#f7d0ac", shade: "#d3976a", far: "#cf9468", light: "#f7d3b2", lightShade: "#e4b48e", curlFill: "#efbd94",
      ear: "#dda072", earFar: "#c98c60", muzzle: "#f6cfae", chin: "#e3b48f", nose: "#4a2229", bean: "#ef9390", muzzleShade: "#dfa67c", headShade: "#cd8c62", leg: "#f3c7a2", pawFar: "#dba67f",
    },
    tail: { on: 50, deg: [74, 40, 10, 0], long: [8, 6.5, 2, 1.6], round: [2.8, 2.6, 2.6, 2.6, 2.6], pom: 6.6, stiff: 0.4 },
    coat: ({ ctx, at, c, tr }) => {
      if (tr.flat < 0.6) return;
const all = ctx.globalAlpha;
      ctx.globalAlpha = all * tr.seen;
      curls(ctx, [[...at(0.2, 0.3), 3], [...at(0.45, -0.2), 2.8], [...at(0.62, 0.45), 3], [...at(0.92, 0.1), 3.2], [...at(0.98, -0.7), 3], [...at(0.05, -0.35), 2.6]], c.shade, 1.700);
      ctx.globalAlpha = all;
    },
    ruff: { color: "curlFill", shade: "shade", wide: 1.05, long: 8, curl: 1.7 },
    ears: { hangs: 1, at: [21.4, -5, 2], long: 19, lean: 7, line: [[0, 4, 4], [0.5, 5, 5], [1, 5, 5]], curls: [[0.12, 5.8, 0, 6], [0.5, 7.2, 0.6, 7], [0.92, 6.8, 0.4, 7]] },
    head: {
      at: [2.4, -11.8], turn: 26, ball: [22.4, 17.6, 18.2],
      skull: [[0, -16.6], [9.4, -15.2, 0, -2], [17.4, -9.8, 0, -3], [21.8, -2, 0, -3], [22.4, 5, 0, -3], [20, 11.4, 0, -2], [14, 15.8, 0, -1], [6, 17.4, 1, 0], [0, 17.6, 1, 0]],
      snout: { base: [9.6, 14, 6], tip: [7.8, 23.6, 3], pads: [3.2, 10.6, 21, 4], chin: [14, 19.4, 2.8], nose: 0.94 },
      eyes: { at: [11.6, 2, 13], shape: "round", size: 1.26, iris: "#7c4421", glow: "#d6924c", lash: 1 },
      top: ({ ctx, L, c, fine }, part) => {
        const [x, y] = L.at(0, -15.5, -1);
        ctx.beginPath();
        cloud(ctx, x, y - 2.4, 18, 10.6, 10, 14, 1.35);
        if (part === "ink") return ink(ctx, 4, c.ink);
        fill(ctx, c.curlFill);
        oval(ctx, x - 6.500, y - 8.500, 6, 2.500, -0.42);
        fill(ctx, c.hi);
        curls(ctx, fine ? [[x - 7, y - 1.500, 3], [x + 5.500, y - 5, 3], [x + 1, y + 1.500, 3]] : [[x - 9, y - 2, 3], [x + 6.500, y - 6.500, 2.800], [x + 0.500, y - 1, 3], [x + 9.5, y + 0.500, 2.600], [x - 2.500, y + 4.500, 2.600]], c.shade, 1.600);
      },
      blush: 16.4, blushY: 9,
    },
  }),
  // A wolf who talks: thick fur, a mask, ice in its eyes, a tail like a flag.
  husky: make({
    loves: { talk: 7, zoom: 2, dig: 2 },
    goes: { bob: 0.85, nod: 0.8, reach: 1.1, high: 2, far: { walk: 1.08, trot: 1.5, run: 2.7 } },
    poses: { sip: { neck: [-62, 10.6] }, pin: { neck: [-82, 8.1] }, eat: { neck: [-87, 8.1] } },
    hip: [29.5, 57.5], long: [15, 14.6], round: [12.8, 12, 15, 14], stride: 35, quick: 0.95,
    trunk: { back: [0.98, 0.92, 0.92, 1], tuck: 0.86, keel: 4, ruff: 4, breeches: [3, 2.2] },
    legs: { b: { w: 8.8, thigh: 10.2, sock: 0.05 }, f: { w: 9, sock: 0 }, bn: { x: 26.5 }, bf: { x: 35 }, fn: { x: 58 }, ff: { x: 66.5 } },
    colors: {
      ink: "#2c2038", line: "#5b6480", coat: "#78839d", hi: "#a3aec4", shade: "#66648a", far: "#666488", light: "#fffdfb", lightShade: "#e2d7e2",
      sock: "#fdfcfb", sockFar: "#dbd0dd", ear: "#6b7590", earFar: "#5b6580", inner: "#f4d3cd", innerShade: "#d8a7a6", muzzle: "#fdfcfb", chin: "#ecdfe4", nose: "#241a2b", bean: "#ef9aa2", muzzleShade: "#e3d3dc", headShade: "#9c86a6", furLine: "#cfbfcf", fur: "#565a7c", toe: "#8b93a8",
    },
    tail: { on: 58, deg: [62, 92, 138, 186], long: [8.4, 9, 8.4, 6.6], round: [4.8, 6.2, 6.8, 5.6, 2.2], stiff: 0.3, plume: { hang: [0, 1.4, 2.2, 1.8, 0.4], locks: 3, long: 1.3, from: 4 }, under: "light", underAt: 0.1, underFrom: 4 },
    coat: all(bib("light", { from: 0.04, belly: -0.36, chest: 0.34, neck: 0.1, n: 2, long: 3 }), trousers("light", { up: 0, wide: 0.2 })),
    ruff: { color: "light", wide: 1.02, long: 10 },
    ears: { at: [15.4, -12.6, 0], long: 15, lean: 15, inner: 0.54, line: [[0, 7.6, 7.2], [0.34, 7, 6.6], [0.7, 4.8, 4.6], [0.92, 2.8, 2.8], [1, 1.9, 1.9]] },
    head: {
      at: [2.4, -12.8], turn: 25, ball: [25, 18.6, 19],
      skull: [[0, -21], [9.4, -19.2, 0, -2], [18.4, -12.8, 0, -3], [23.8, -3.6, 0, -3.5], [25.2, 3.6, 0, -3], [28.6, 9.2, 0, -3, 1], [24.8, 9.6, 0, -3, 1], [25.6, 13.8, 0, -2, 1], [20.4, 14.2, 0, -1], [13, 17.4, 1, 0], [6, 18.2, 1, 0], [0, 18.4, 1, 0]],
      fur: [[20.6, 5.4, 1.9, 1.7], [20.2, 9.6, 1.9, 1.5]],
      snout: { base: [9.6, 14, 7.2], tip: [6.8, 22, 3.4], pads: [3.8, 10.6, 19.8, 4.7], chin: [14.6, 18, 3.3], nose: 1.06, dots: 1 },
      eyes: { at: [12.6, 2, 13], shape: "keen", size: 1.3, slant: -2, iris: "#5ab3f0", glow: "#c9efff", edge: "#23406b", pupil: 0.8 },
      marks: all(across("light", [[0, 2.4], [2.6, 0], [5.4, -5.4], [11, -7], [17.5, -5.6], [23, -1], [33, -2.4], [34, 18], [14, 25], [0, 25]]), dots("light", 9.8, -11.4, 2.9, 1.9)),
      onSnout: ({ ctx, L, c }, m) => {
        // A grey line runs down to its nose.
        const [a, z] = [m.base, m.tip];
        ctx.beginPath();
        ctx.moveTo(a[0] - L.c * 1.8, a[1] - 7.8);
        ctx.quadraticCurveTo(mix(a[0], z[0], 0.5) - L.c * 1.2, mix(a[1], z[1], 0.5) - 4, z[0] - 0.6, z[1] - 2);
        ctx.lineTo(z[0] + 1.6, z[1] - 2.600);
        ctx.lineTo(a[0] + L.c * 2, a[1] - 7.8);
        ctx.closePath();
        ctx.globalAlpha = 0.5;
        fill(ctx, c.hi);
        ctx.globalAlpha = 1;
      },
      blush: 18.6, blushY: 9,
    },
  }),
  // A small heavyweight: bat's ears, jowls, a chest like a barrel, hardly any tail. It snorts.
  frenchie: make({
    loves: { snort: 7, snore: 0.75, sploot: 3, bone: 3 },
    goes: { bob: 1.1, roll: 1, nod: 1.6, reach: 0.75 }, wagBody: 2, wagFast: 2.4,
    poses: { sip: { neck: [-59, 14.6] }, pin: { neck: [-70, 11.2] }, eat: { neck: [-83, 10.9] } },
    hip: [32, 63.5], long: [12.4, 12.6], back: [2, 8], round: [11.4, 12, 15.6, 14.4], stride: 27, step: 0.86, lift: 0.8,
    trunk: { back: [1, 0.96, 0.86, 1], tuck: 0.86, keel: 3 },
    neck: { from: [2.4, -5], at: 66, long: 3.8 },
    legs: {
      b: { bones: [8.4, 6.6], w: 8.6, high: 5.6 }, f: { bones: [7.4, 8], w: 9.6, high: 5 },
      bn: { hip: [-2, 2.4], x: 28.5, thigh: 9.6 }, bf: { hip: [4.4, 2.4], x: 37, thigh: 8.4 },
      fn: { hip: [-2.6, 4.4], x: 54 }, ff: { hip: [7, 4.4], x: 65.500 },
    },
    stands: 7.6,
    colors: {
      ink: "#2f2036", line: "#5a5668", coat: "#8a879a", hi: "#adaabb", shade: "#716b80", far: "#706a7f", light: "#fbf1ea", lightShade: "#dccfcd",
      ear: "#8a879a", earFar: "#7a778a", inner: "#f5b9b6", innerShade: "#dd9298", muzzle: "#fbf1ea", chin: "#ecdfda", wrinkle: "#c9b7bd", nose: "#2a1c2e", bean: "#ef9aa2", muzzleShade: "#e6cfcd", headShade: "#6b6076", furLine: "#dcc7c6",
    },
    tail: { on: 26, deg: [30, 30, 30, 30], long: [2.4, 2, 1.6, 1.2], round: [3.6, 3.6, 3.2, 2.8, 2] },
    coat: all(under("shade", { out: -0.45 }), bib("light", { from: 0.66, belly: -1, chest: 0.05, neck: -0.1, n: 1, long: 2.4 })),
    ruff: { color: "light", wide: 0.84, long: 7, smooth: 1 },
    ears: { at: [16.6, -11.6, 0], long: 13.4, lean: 20, inner: 0.62, line: [[0, 7, 6.6], [0.45, 8.2, 7.8], [1, 6.6, 6.4]] },
    head: {
      at: [2, -13], turn: 24, ball: [26.6, 18, 18],
      skull: [[0, -19], [10.4, -17.8, 0, -2], [20.4, -12.4, 0, -2.5], [25.4, -3.8, 0, -3], [26.6, 4.4, 0, -3], [25, 11.8, 0, -2], [18.6, 16.6, 0, -1], [9, 18.2, 1, 0], [0, 18.4, 1, 0]],
      snout: { base: [8.4, 12, 8.6], tip: [5.8, 18.4, 4.2], pads: [6, 10.4, 16, 6.1], chin: [15.6, 15.4, 4.6], nose: 1.24, dots: 1 },
      eyes: { at: [14.6, 1, 12], shape: "round", size: 1.34, out: 14, iris: "#7a4329", glow: "#cf8b58" },
      marks: across("light", [[0, -22], [3.2, -17.6], [2.8, -9], [3.6, -2], [6.6, 3], [12, 7], [14, 14], [0, 20]]),
      brows: ({ ctx, L, c, fine }) => {
        // Two wrinkles over its nose.
        if (fine) return;
        ctx.beginPath();
        for (const [y, w] of [[-7.4, 4.6], [-4.6, 3.6]]) {
          const [a, m, z] = [L.at(-w, y + 1.2, 16), L.at(0, y - 1.2, 17), L.at(w, y + 1.2, 16)];
          ctx.moveTo(a[0], a[1]);
          ctx.quadraticCurveTo(m[0], m[1], z[0], z[1]);
        }
        ctx.lineCap = "round";
        ctx.globalAlpha = 0.55;
        ink(ctx, 1.2, c.wrinkle ?? c.line);
        ctx.globalAlpha = 1;
      },
      blush: 20.4, blushY: 9.2,
    },
  }),
  // All heart: a broad kind head, soft ears, feathers on its chest, its trousers and its tail.
  golden: make({
    loves: { dance: 6, bring: 5, paw: 2.6 },
    goes: { bob: 1.1, roll: 0.6, nod: 1.2 }, wagBody: 1.5, wagFast: 1.8,
    poses: { sip: { neck: [-61, 10.4] }, pin: { neck: [-65, 8.9] }, eat: { neck: [-87, 7.7] } },
    hip: [29.5, 58], long: [15, 14.6], round: [12.6, 11.8, 14.8, 13.4], stride: 34, quick: 0.92,
    trunk: { back: [0.98, 0.92, 0.9, 0.95], tuck: 0.92, keel: 4.6, ruff: 5, breeches: [3, 2.4], belly: [3, 1.8] },
    legs: { b: { w: 8.8, thigh: 10.4, sock: 0.72 }, f: { w: 9, sock: 0.62 }, bn: { x: 26.5 }, bf: { x: 35 }, fn: { x: 58 }, ff: { x: 66.5 } },
    colors: {
      ink: "#54262a", line: "#b0702a", coat: "#f1b765", hi: "#fdd48e", shade: "#dc9c45", far: "#d6984a", light: "#fde6ba", lightShade: "#efcd94",
      sock: "#fbe0ae", sockFar: "#e6c288", ear: "#dc9640", earFar: "#c68136", muzzle: "#fcdba4", chin: "#ecc388", nose: "#41202a", bean: "#ee9490", muzzleShade: "#ecbd78", headShade: "#d68f42", furLine: "#dda960", fur: "#c98a3c",
    },
    tail: { on: 42, deg: [34, 30, 10, -12], long: [8.4, 8.6, 8, 7], round: [3.8, 3.4, 3, 2.4, 1.4], stiff: 0.1, plume: { hang: [0.6, 3.4, 5.4, 4.6, 1.4], locks: 3, long: 1.7 }, under: "light", underAt: 0.5 },
    coat: all(under("shade", { out: -0.5, much: 0.7 }), bib("light", { from: 0.2, belly: -0.78, chest: -0.05, neck: -0.1 })),
    ruff: { color: "light", wide: 1, long: 11 },
    ears: {
      hangs: 1, at: [22.4, -9.4, 2], long: 21, lean: 15, fur: 3, line: [[0, 2.6, 2.6], [0.24, 6.2, 4.8], [0.58, 8, 6], [0.86, 6.4, 5.4], [1, 3, 3]],
      paint: ({ ctx, c, fine }, one) => {
        // Waves in its hair.
        if (fine) return;
        const [a, b, d] = [one.line[1], one.line[2], one.line[3]], s = one.side;
        ctx.beginPath();
        ctx.moveTo(a[0] + s * 1.5, a[1] + 3);
        ctx.quadraticCurveTo(b[0] + s * 4.5, b[1] - 2, b[0] + s * 2, b[1] + 3.5);
        ctx.moveTo(b[0] - s * 1.8, b[1] - 1.5);
        ctx.quadraticCurveTo(d[0] - s * 0.2, d[1] - 4, d[0] - s * 1.8, d[1] + 0.6);
        ctx.lineCap = "round";
        ink(ctx, 1.2, c.line);
      },
    },
    head: {
      at: [2.4, -12.6], turn: 25, ball: [24.2, 18.6, 18.6],
      fur: [[14.6, 14.4, 1.4, 1.8], [18, 12.4, 1.6, 1.6]],
      skull: [[0, -21.2], [9.6, -19.4, 0, -2], [18.4, -12.8, 0, -3], [23.4, -3.4, 0, -3], [24.4, 4.4, 0, -3], [22.6, 11.4, 0, -2], [17, 16.2, 0, -1], [8, 18.4, 1, 0], [0, 18.8, 1, 0]],
      snout: { base: [9.4, 14, 8], tip: [6.6, 22, 4], pads: [4.2, 10.6, 19.8, 5.2], chin: [15, 18, 3.8], nose: 1.16, dots: 1, grin: 0.46 },
      eyes: { at: [12.6, 1.8, 13], shape: "kind", size: 1.3, slant: 4, iris: "#7c4421", glow: "#d6924c" },
      marks: across("muzzle", [[0, 2], [6, 4], [12.6, 8.6], [16.4, 13], [13, 18], [0, 23]]),
      blush: 17.6, blushY: 9.4,
    },
  }),
};
