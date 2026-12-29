// What grew, and what holds a light: a daisy that is asked, a rose that opens all the way, three tulips who sing, a pot
// that gets its rain, a shell with somebody shy in it, a pumpkin with a lodger, a snowflake that can't decide, a jar
// that lets one out, a lantern with two moths.
import { add } from "./perform.js";
import { at, blush, cut, daisy, disc, dot, eyes, fill, flat, g, gift, glad, glint, heart, heartPath, ink, mouth, oval, quaver, shadow, shine, shut, smile, stroke } from "./pen.js";

// ---------- the daisy ----------
const STEM = `${stroke("M48 76C48.6 62 44.6 52 47 38", "leaf", 4, 5.4)}${stroke("M48 76C48.6 62 44.6 52 47 38", "leaf", 2, 2.2)}${cut("dl", "M47.6 62C52 54 60 52 66 54.4C63.4 61.6 56 65.4 47.6 62Z", "leaf", { by: [-1.6, -2.4], line: 1.7 })}`;
const asked = (left, face) => STEM + daisy(`d${left}`, 47, 29, { left, heart: 7.4 }) + face;
const petal = (turn) => `<ellipse cx="48" cy="30" rx="4.4" ry="7" transform="rotate(${turn} 48 30)" fill="${ink("paper", 2)}" stroke="${ink("paper", 4)}" stroke-width="1.4"/>`;

// ---------- the rose ----------
const ROSESTEM = `${stroke("M47 106C50 90 46.4 72 48 48", "leaf", 4, 5.4)}${stroke("M47 106C50 90 46.4 72 48 48", "leaf", 2, 2.2)}${cut("rla", "M48 66C42 58 34 57.6 28 60.4C31 67 39.6 70 48 66Z", "leaf", { by: [-1.6, -2.4], line: 1.7 })}${cut("rlb", "M48 58C53 49.6 61 48 67 50.4C65 58 56.6 62 48 58Z", "leaf", { by: [-1.6, -2.4], line: 1.7 })}`;
/** Round petals in a ring, each over the last. */
const ring = (id, n, x, y, far, r, k, turn = 0) => Array.from({ length: n }, (_, i) => {
  const a = ((i * 360) / n + turn) * (Math.PI / 180);
  return cut(`${id}${i}`, disc(Math.round(10 * (x + Math.sin(a) * far)) / 10, Math.round(10 * (y - Math.cos(a) * far)) / 10, r, r * 0.94), "red", { by: [-r * 0.2, -r * 0.18], line: 1.7, base: k, shade: k + 1 });
}).join("");
const HEART_OF = (x, y, s) => `${cut("rc", disc(x, y, s, s * 0.94), "red", { by: [-1.4, -1.2], line: 1.7 })}${stroke(`M${x - s * 0.5} ${y + s * 0.3}C${x - s * 0.9} ${y - s * 0.6} ${x + s * 0.5} ${y - s * 0.9} ${x + s * 0.55} ${y - s * 0.05}C${x + s * 0.5} ${y + s * 0.6} ${x - s * 0.35} ${y + s * 0.45} ${x - s * 0.15} ${y - s * 0.1}`, "red", 4, 1.6)}`;
const HALF = `${cut("rh0", "M22 24C16 12 26 6 34 10C38 2 58 2 62 10C70 6 80 12 74 24C76 38 62 48 48 47C34 48 20 38 22 24Z", "red", { by: [-3.4, -2.6] })}${cut("rh1", "M31 21C32 12 40 8 48 8C56 8 64 12 65 21C64 32 57 37 48 37C39 37 32 32 31 21Z", "red", { by: [-2.6, -2], line: 1.7 })}${stroke("M37 17C38 25 43 28.6 48 28.6C53 28.6 58 25 59 17M42 17C44 21 52 21 54 16.6M23 25C27 36 38 41 48 40M73 25C70 34 62 41 53 44", "red", 4, 1.6)}`;

// ---------- the tulips' faces ----------
const FACES = [["a", 27, 41, -14, [42, 76], "gold"], ["b", 48, 30, 1, [48, 76], "red"], ["c", 69, 43, 15, [54, 76], "lilac"]];
const face = (x, y, turn, inside) => g(`translate(${x} ${y}) rotate(${turn}) translate(0 -6)`, inside);

// ---------- the pumpkin with its lid off ----------
const PUMPKIN = "M48 72C56 68.6 64 70.4 68 73.6C78 73.6 85 81 85 91.6C85 103 77 111.4 66 111.4H30C19 111.4 11 103 11 91.6C11 81 18 73.6 28 73.6C32 70.4 40 68.6 48 72Z";
const ZIG = "L20 77L27 81L34 76.6L41 81L48 76.6L55 81L62 76.6L69 81L76 77L92 81";
const RIBS = stroke("M31 74C25 84 25 101 31 111M48 72V111M65 74C71 84 71 101 65 111", "pumpkin", 3, 2.6);
const part = (id, clip, edge) => `<clipPath id="tp-${id}"><path d="${clip}"/></clipPath><g clip-path="url(#tp-${id})">${cut(`${id}b`, PUMPKIN, "pumpkin", { by: [-4.6, -2.6], inside: RIBS })}</g><clipPath id="tp-${id}c"><path d="${PUMPKIN}"/></clipPath><g clip-path="url(#tp-${id}c)">${stroke(edge, "pumpkin", 4, 2)}</g>`;
const GHOST = (f) => `${cut("ghost", "M33 100V66C33 55 39 48.6 48 48.6C57 48.6 63 55 63 66V100C60 104 57 98 54 101C51 104 49 98 46 101C43 104 41 98 38 101C36 103 34 102 33 100Z", "paper", { by: [-3, -2] })}${cut("arm1", "M34 73C29 71 26 74 25.4 78C29 80.4 33 80 35 78Z", "paper", { by: null, line: 1.8 })}${cut("arm2", "M62 73C67 71 70 74 70.6 78C67 80.4 63 80 61 78Z", "paper", { by: null, line: 1.8 })}${f}${blush(48, 68.6, 10, "blush", 2, 2.6)}`;

// ---------- the snowflake, and what else it could have been ----------
const six = (d, w = [7.4, 3.8]) => [0, 60, 120, 180, 240, 300].map((a) => `<path d="${d}" transform="rotate(${a} 48 71)" fill="none" stroke="${ink("ice", 4)}" stroke-width="${w[0]}" stroke-linecap="round" stroke-linejoin="round"/>`).join("") + [0, 60, 120, 180, 240, 300].map((a) => `<path d="${d}" transform="rotate(${a} 48 71)" fill="none" stroke="${ink("ice", 2)}" stroke-width="${w[1]}" stroke-linecap="round" stroke-linejoin="round"/>`).join("");
const around = (inside) => [0, 60, 120, 180, 240, 300].map((a) => g(`rotate(${a} 48 71)`, inside)).join("");
const HEX = flat("M48 62L55.8 66.5V75.5L48 80L40.2 75.5V66.5Z", "ice", 1, 1.8);

// ---------- the jar's lid ----------
const JAR = "M31 47C31 53 24 54 24 63V102C24 108.6 27.4 111.4 34 111.4H62C68.6 111.4 72 108.6 72 102V63C72 54 65 53 65 47Z";
const LID = `${cut("lid", "M27 47C25 49 22.6 49.4 20.6 47.6C24.4 43.4 25.6 39 28 35.6C32 31 64 31 68 35.6C70.4 39 71.6 43.4 75.4 47.6C73.4 49.4 71 49 69 47C66.6 50.4 62.4 50.4 60 47.6C57.4 50.6 52.6 50.6 50 47.6C47.4 50.6 42.6 50.6 40 47.6C37.6 50.4 29.4 50.4 27 47Z", "red", { by: [-3, 0], inside: [[34, 36.4], [47, 35.4], [60, 36.4], [30, 45.4], [44, 46], [55, 46], [66.6, 45.4]].map(([x, y]) => dot(x, y, 1.5, "paper")).join("") })}${stroke("M27.4 40.4C40 43 56 43 68.6 40.4", "paper", 2, 2.2)}`;
const GLASS = `<path d="${JAR}" fill="url(#it-glass)"/><path d="${JAR}" fill="none" stroke="${ink("night", 4)}" stroke-width="2" stroke-linejoin="round"/>${shine("M30 66V88", 2.8)}${stroke("M31 47Q48 51 65 47Q48 43 31 47Z", "night", 4, 1.6)}`;
const FLY = `<circle cx="48" cy="50" r="13" fill="url(#it-firefly)"/><circle cx="48" cy="50" r="2.9" fill="var(--it-flame-white)" stroke="${ink("gold", 3)}" stroke-width="1"/>`;
/** A heart's outline, from its lower end and back to it: x, y at `u` from 0 to 1. */
const heartAt = (u, x, y, s) => {
  const a = (u * 2 - 1) * Math.PI;
  return [x + s * Math.sin(a) ** 3, y - s * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16];
};

// ---------- a moth ----------
const MOTH = (open) => `${flat(open ? "M48 40C41 30 33 32 34 40C35 47 43 47 48 43C53 47 61 47 62 40C63 32 55 30 48 40Z" : "M48 40C45 30 40 28 39.6 35C39.6 42 44 46 48 43C52 46 56.4 42 56.4 35C56 28 51 30 48 40Z", "paper", 2, 1.7)}${flat(open ? "M47 43C41 45 39 51 43 53C46 53 47.6 48 48 45C48.4 48 50 53 53 53C57 51 55 45 49 43Z" : "M47 43C44 46 43.4 50 45.4 51.4C47 51 47.8 48 48 45C48.2 48 49 51 50.6 51.4C52.6 50 52 46 49 43Z", "lilac", 1, 1.6)}${stroke("M48 38V48", "wood", 4, 3)}${stroke("M47.4 37L44.6 32.6M48.6 37L51.4 32.6", "wood", 4, 1.1)}`;

add({
  // loves me, loves me not … and the last one says it
  flower: {
    ms: 2400,
    peak: 1260,
    buzz: [1260],
    again: ["sway", "heart", [47, 26]],
    play(s) {
      const o = { at: [48, 72], over: "x-stem" };
      s.put("d7", asked(7, eyes(47, 28.4, 2.8, 1.2) + smile(47, 31.4, 1.2, 1.2)), o).put("d5", asked(5, eyes(47, 28.4, 2.8, 1.2, [0, -0.6]) + dot(47, 32.2, 0.8, "ink")), o).put("d3", asked(3, eyes(47, 28.4, 2.8, 1.2, [0.7, 0]) + stroke("M45.6 32.6Q47 31 48.4 32.6", "ink", 2, 1.2)), o);
      s.put("d1", asked(1, eyes(47, 28.4, 2.8, 1.4, [-0.4, -0.8]) + stroke("M45 32.4Q46 31 47 32.2T49 32", "ink", 2, 1.2)), o).put("d0", asked(0, glad(47, 28, 2.8, 1.8, 1.3) + smile(47, 30.6, 2, 1.3) + blush(47, 31, 5, "blush", 3, 1.4)), o);
      s.off("x-stem", 260, 1880).flip(260, "d7", 470, "d5", 680, "d3", 890, "d1", 1260, "d0", 1880);
      const nod = [[0, {}], [200, { r: 3 }], [270, { r: -5 }], [400, {}], [480, { r: 5 }], [610, {}], [690, { r: -5 }], [820, {}], [900, { r: 5 }], [1040, { r: 1 }], [1180, { sy: 0.94, r: -2 }, "out"], [1330, { sy: 1.07 }], [1480, { r: 4 }], [1660, { r: -4 }], [1800, { s: 0.94 }], [1890, { s: 0.9 }, "out"], [2010, { s: 1.1 }], [2140, { s: 0.98 }], [2280, {}]];
      s.move(["x-stem", "d7", "d5", "d3", "d1", "d0"], nod);
      for (const [i, [t, x, y, dx, r]] of [[260, 58, 16, 22, 60], [470, 62, 32, 26, 140], [680, 47, 45, -22, -100], [890, 33, 30, -28, -70]].entries()) s.put(`p${i}`, at(x - 48, y - 30, petal(r)), { at: [x, y] }).fade(`p${i}`, [[t - 5, 0], [t, 1], [t + 620, 1], [t + 860, 0]]).move(`p${i}`, [[t, {}, "out"], [t + 180, { x: dx * 0.5, y: -9, r: 40 }], [t + 430, { x: dx, y: 14, r: -30 }], [t + 640, { x: dx * 0.72, y: 36, r: 30 }], [t + 860, { x: dx, y: 58, r: -10 }]]);
      s.put("yes", gift("yes", 38, 18, 15), { at: [40, 26] }).fade("yes", [[1255, 0], [1260, 1], [1900, 1], [2240, 0]]).move("yes", [[1260, { s: 0.5 }, "out"], [1480, { x: 5, y: -15, s: 1.35, r: 8 }], [1660, { x: 6, y: -17, s: 1.2, r: -4 }], [1900, { x: 8, y: -22, s: 1.24, r: 5 }], [2240, { x: 6, y: -38, s: 0.9 }]]);
    },
  },

  // it opens, slowly, all the way; one petal is too much for it, and that one is a heart
  rose: {
    ms: 2500,
    peak: 900,
    buzz: [900],
    again: ["sway", "heart", [48, 22]],
    play(s) {
      const o = { at: [48, 104], over: "x-stem" };
      s.put("r1", ROSESTEM + HALF, o);
      s.put("r2", ROSESTEM + ring("q", 6, 48, 27, 13.6, 12, 3, 0) + ring("w", 5, 48, 27, 7.4, 9.6, 2, 30) + HEART_OF(48, 27, 7), o);
      s.put("r3", ROSESTEM + ring("e", 7, 48, 26, 18.4, 13, 3, 12) + ring("t", 6, 48, 26, 11, 11, 2, 40) + ring("y", 4, 48, 26, 5, 8, 2, 20) + HEART_OF(48, 26, 6), o);
      s.off("x-stem", 330, 2140).flip(330, "r1", 600, "r2", 860, "r3", 1840, "r2", 1990, "r1", 2140);
      const breathe = [[0, {}], [200, { sy: 0.97, sx: 1.03 }], [330, { sy: 1.03 }, "out"], [440, {}], [570, { sy: 0.98 }], [660, { sy: 1.03 }, "out"], [800, {}], [860, { sy: 0.97 }, "out"], [1020, { sy: 1.045, sx: 1.03 }], [1200, { r: -2 }], [1420, { r: 2 }], [1620, { r: -1 }], [1840, { sy: 0.98 }], [2140, { sy: 0.98 }, "out"], [2260, { sy: 1.03 }], [2400, {}]];
      s.move(["x-stem", "r1", "r2", "r3"], breathe);
      s.put("fall", cut("fall", heartPath(70, 40, 17), "red", { by: [-1.6, -1.4], line: 1.7 }) + shine("M65 37.6C65 36 66 35 67.4 34.8", 1.6), { at: [70, 40] });
      s.fade("fall", [[1170, 0], [1190, 1], [2200, 1], [2460, 0]]).move("fall", [[1180, { s: 0.9 }, "soft"], [1360, { x: 14, y: 8, r: 34 }], [1560, { x: 3, y: 24, r: -34 }], [1760, { x: 17, y: 42, r: 28 }], [1950, { x: 8, y: 58, r: -24 }, "in"], [2090, { x: 12, y: 66, r: -78 }]]);
      s.wisp("g1", glint(26, 6, 7), { x: 26, y: 6, by: [-3, -5], from: 960, ms: 620, r: 45 }).wisp("g2", glint(76, 10, 5.4), { x: 76, y: 10, by: [3, -5], from: 1080, ms: 560, r: -45 });
    },
  },

  // do, re, mi, and then all three, as loud as they can
  tulips: {
    ms: 2500,
    peak: 1300,
    buzz: [1300],
    again: ["sway", () => quaver(9, 14, "red"), [48, 6]],
    play(s) {
      const turns = { a: 220, b: 540, c: 860 };
      for (const [n, x, y, turn, o, k] of FACES) {
        const where = { at: o, over: `x-tulip-${n}` };
        const [t, all] = [turns[n], 1240];
        s.put(`${n}0`, face(x, y, turn, eyes(0, -1.6, 4, 1.5) + smile(0, 1.6, 1.8, 1.4)), where).put(`${n}1`, face(x, y, turn, shut(0, -2.4, 4.2, 2, 1.5) + mouth(0, 1.8, 2, 2.4)), where).put(`${n}2`, face(x, y, turn, glad(0, -3.4, 4.4, 2, 1.5) + mouth(0, 1.4, 3, 3.6)), where);
        s.flip(110, `${n}0`, t, `${n}1`, t + 280, `${n}0`, all, `${n}2`, 1520, `${n}1`, 1600, `${n}2`, 1900, `${n}0`, 2380);
        const side = { a: -1, b: 0, c: 1 }[n];
        s.move([`x-tulip-${n}`, `${n}0`, `${n}1`, `${n}2`], [[0, {}], [t - 100, { sy: 0.96, r: -side * 2 }, "out"], [t + 60, { sy: 1.1, r: side * 5 }], [t + 230, { sy: 1.03, r: side * 2 }], [t + 290, {}], [all - 80, { sy: 0.94, r: -side * 3 }, "out"], [all + 110, { sy: 1.12, r: side * 9 }], [1500, { sy: 1.05, r: side * 5 - 3 }], [1690, { sy: 1.08, r: side * 7 + 3 }], [1880, { sy: 1.03, r: side * 4 }], [2060, { sy: 0.98 }], [2240, {}]]);
        s.wisp(`${n}n`, quaver(x + side * 4, y - 30, k), { x: x + side * 4, y: y - 30, by: [side * 8 + 2, -18], from: t + 30, ms: 820, r: 14 });
      }
      s.wisp("m1", quaver(18, 6, "lilac"), { x: 18, y: 6, by: [-8, -20], from: 1300, ms: 820, r: -16 }).wisp("m2", heart(48, -8, 14), { x: 48, y: -8, by: [0, -18], from: 1340, ms: 860, r: 8 }).wisp("m3", quaver(78, 8, "gold"), { x: 78, y: 8, by: [8, -20], from: 1380, ms: 820, r: 16 });
    },
  },

  // a cloud of its own: it rains, the small one shoots up and is a flower, and the pot is so glad
  plant: {
    ms: 2500,
    peak: 1300,
    buzz: [1300],
    again: ["squash", "heart", [48, 26]],
    play(s) {
      const cloud = (f) => cut("cloud", "M24 22C14 22 13 9 23 8C24 -3 41 -5 45 3C52 -4 66 -1 65 8C75 8 75 22 64 22Z", "china", { by: [-2.6, -2.6] }) + f;
      s.put("c1", cloud(eyes(45, 11, 5, 1.7) + smile(45, 15, 1.8, 1.5)), { at: [45, 10] }).put("c2", cloud(glad(45, 11, 5, 2.4, 1.6) + mouth(45, 15.6, 1.6, 1.8) + blush(45, 15.4, 10, "blush", 2, 2.4)), { at: [45, 10] });
      const drift = [[100, { x: 40, y: -10, s: 0.5 }, "out"], [420, { x: 0, s: 1.04 }], [520, { sy: 0.92, sx: 1.05 }], [640, {}], [780, { sy: 0.95, sx: 1.04 }], [920, {}], [1060, { sy: 0.95, sx: 1.04 }], [1240, {}, "in"], [1660, { x: -44, y: -12, s: 0.55 }]];
      s.move(["c1", "c2"], drift).fade("c1", [[100, 0], [200, 1], [500, 1], [502, 0]]).fade("c2", [[498, 0], [500, 1], [1480, 1], [1660, 0]]);
      const drops = (list) => list.map(([x, y]) => `<path d="M${x} ${y}C${x + 2.2} ${y + 3.6} ${x + 2.8} ${y + 4.8} ${x + 2.4} ${y + 6}C${x + 1.4} ${y + 8} ${x - 1.4} ${y + 8} ${x - 2.4} ${y + 6}C${x - 2.8} ${y + 4.8} ${x - 2.2} ${y + 3.6} ${x} ${y}Z" fill="${ink("dusk", 2)}" stroke="${ink("dusk", 4)}" stroke-width="1.2"/>`).join("");
      s.put("d1", drops([[27, 26], [39, 36], [50, 27], [61, 40], [33, 50], [57, 56]])).put("d2", drops([[27, 38], [39, 26], [50, 42], [61, 28], [45, 54], [67, 52]])).put("d3", drops([[27, 54], [39, 44], [50, 58], [61, 48], [33, 32], [56, 30]]));
      const rain = [500, 570, 640, 710, 780, 850, 920, 990, 1060, 1130, 1200];
      rain.slice(0, -1).forEach((t, i) => s.on(`d${(i % 3) + 1}`, t, rain[i + 1]));
      const under = { a: 1, b: -1, c: 1 };
      for (const n of ["a", "b", "c"]) s.move(`x-leaf-${n}`, [[480, {}], ...[560, 660, 760, 860, 960, 1060, 1160].map((t, i) => [t, { r: (i % 2 ? 4 : -2) * under[n] }]), [1300, { sy: 1.06 }], [1480, {}]]);
      s.move("x-sprout", [[700, {}], [900, { s: 1.12, r: -4 }], [1060, { s: 1.2, r: 3 }], [1200, { sy: 1.05, sx: 1.25 }, "out"], [1320, { s: 1.62, r: -9 }], [1460, { s: 1.5, r: -4 }], [1660, { s: 1.52, r: 2 }], [1860, { s: 1.5, r: -3 }], [2120, { s: 1.5 }, "soft"], [2380, {}]]);
      s.put("bloom", stroke("M55 82C58 66 64 54 72 46", "leaf", 4, 5) + stroke("M55 82C58 66 64 54 72 46", "leaf", 2, 2) + daisy("plb", 73, 42, { n: 6, r: 8, rx: 5, ry: 6.4, k: "blush", heart: 5 }), { at: [55, 82], under: "x-sprout" });
      s.on("bloom", 1220, 2330).move("bloom", [[1220, { s: 0.2 }, "out"], [1400, { s: 1.12, r: 4 }], [1560, { s: 1, r: -3 }], [1780, { r: 3 }], [1980, { r: -2 }], [2120, {}, "in"], [2330, { s: 0.16 }]]);
      const potty = (f) => fill("M36 92H59V106H36Z", "clay", 2) + f;
      s.put("p1", potty(eyes(47.5, 96.4, 5.5, 2, [0, -1]) + mouth(47.5, 101, 1.6, 1.9))).put("p2", potty(glad(47.5, 96.6, 5.5, 2.8) + smile(47.5, 100.4, 2.8) + blush(47.5, 100.8, 10.4, "red", 1, 2.6)));
      s.flip(300, "p1", 700, "p2", 2380).move("it", [[0, {}], [500, {}], [640, { sy: 0.985 }], [780, {}], [920, { sy: 0.985 }], [1060, {}], [1210, { sy: 0.96, sx: 1.02 }, "out"], [1350, { sy: 1.025 }], [1500, {}]]);
      s.wisp("h", heart(88, 34, 10), { x: 88, y: 34, by: [4, -16], from: 1440, ms: 800, r: 10 });
    },
  },

  // it snaps shut; two eyes look out of the dark; well, all right: and the pearl does its jump
  shell: {
    ms: 2500,
    peak: 1500,
    buzz: [210, 1440],
    again: ["squash", () => `<circle cx="12" cy="12" r="5" fill="none" stroke="${ink("dusk", 3)}" stroke-width="1.8"/><circle cx="10.4" cy="10.4" r="1.2" fill="var(--it-shine)"/>`, [48, 48]],
    play(s) {
      s.put("dark", `<path d="M12 96C16 86 30 82 48 82C66 82 80 86 84 96C76 101 20 101 12 96Z" fill="${ink("ink", 4)}"/>`, { at: [48, 98], over: "x-valve" });
      const look = (x) => [40, 56].map((cx) => `<ellipse cx="${cx}" cy="91.6" rx="4.6" ry="4.2" fill="${ink("china", 1)}"/>${dot(cx + x, 91.8, 2.1, "ink")}`).join("");
      s.put("e0", stroke("M36.4 92Q40 94 43.6 92M52.4 92Q56 94 59.6 92", "china", 1, 1.8), { over: "dark" }).put("e1", look(-2), { over: "dark" }).put("e2", look(2), { over: "dark" });
      s.move("x-valve", [[0, {}], [110, { sy: 1.05 }, "in"], [220, { sy: 0.2 }, "out"], [280, { sy: 0.27 }], [470, { sy: 0.24 }, "out"], [640, { y: -15, sy: 0.36 }], [760, { y: -14, sy: 0.35 }], [1180, { y: -14, sy: 0.35 }], [1260, { y: -10, sy: 0.32 }, "in"], [1440, { sy: 1.12 }, "out"], [1560, { sy: 0.97 }], [1700, { sy: 1.02 }], [1840, {}]]);
      s.on("dark", 480, 1400).move("dark", [[480, { sy: 0.1 }, "out"], [640, { sy: 1 }], [1260, { sy: 0.9 }, "in"], [1400, { sy: 0.3 }]]).off("x-pearl", 160, 1380);
      s.flip(620, "e0", 720, "e1", 930, "e0", 980, "e2", 1190, "e0", 1270);
      const hop = [[0, {}], [1380, { sy: 0.9 }, "out"], [1600, { y: -34, sy: 1.05 }, "in"], [1820, { y: 0, sx: 1.12, sy: 0.86 }, "out"], [1980, { y: -9 }, "in"], [2120, { sx: 1.06, sy: 0.94 }], [2240, {}]];
      s.put("glad", glad(48, 88.6, 3, 1.8, 1.4) + smile(48, 91.6, 1.8, 1.3) + blush(48, 92, 5.6, "blush", 2, 1.5), { at: [48, 98], over: "x-pearl" });
      s.move(["x-pearl", "glad"], hop).flip(1380, "glad", 2360);
      s.move("#3", [[0, {}], [200, {}], [240, { sy: 0.92, sx: 1.02 }, "out"], [380, {}], [1400, {}], [1470, { sy: 0.95 }], [1600, {}], [1820, { sy: 0.95, sx: 1.01 }], [1940, {}]]);
      const bub = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink("ice", 1)}" fill-opacity=".45" stroke="${ink("dusk", 3)}" stroke-width="1.6"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.24}" fill="var(--it-shine)"/>`;
      s.wisp("b1", bub(20, 74, 4), { x: 20, y: 74, by: [-5, -34], from: 1440, ms: 960 }).wisp("b2", bub(77, 70, 5), { x: 77, y: 70, by: [5, -32], from: 1540, ms: 900 }).wisp("b3", bub(66, 46, 3.2), { x: 66, y: 46, by: [-4, -30], from: 1660, ms: 800 }).wisp("b0", bub(80, 88, 3), { x: 80, y: 88, by: [5, -26], from: 680, ms: 760 });
    },
  },

  // the lid goes up: somebody lives there. boo! … and is gone again
  pumpkin: {
    ms: 2400,
    peak: 760,
    buzz: [700, 2060],
    again: ["shiver", "heart", [48, 60]],
    play(s) {
      s.put("in", shadow(48, 34) + `<path d="M14 82C18 72 78 72 82 82C82 92 14 92 14 82Z" fill="${ink("pumpkin", 4)}"/>`, { under: "#0" });
      s.put("g1", GHOST(eyes(48, 64, 5.6, 2.3) + mouth(48, 71, 3, 3.8)), { at: [48, 104], under: "#0" }).put("g2", GHOST(glad(48, 63, 5.6, 2.8, 1.9) + smile(48, 67.4, 2.4)), { at: [48, 104], under: "#0" });
      s.put("body", part("pb", `M0 81L12 81${ZIG}L96 120H0Z`, `M6 81L12 81${ZIG}`), { under: "#0" });
      s.put("lid", cut("stalk", "M44 73C45 66 43 62 38.6 59.4C40.6 56 45 55.4 48.6 57.4C52.6 60.4 53 66 52.6 73Z", "leaf", { by: [-2.4, 0], base: 3, shade: 4 }) + part("pl", `M0 81L12 81${ZIG}V60H0Z`, `M6 81L12 81${ZIG}`), { at: [70, 80] });
      s.off("#0", 190, 2130).on("in", 190, 2130).on("body", 190, 2130).on("lid", 190, 2130);
      const lid = [[190, {}], [270, { y: -3, r: -3 }], [340, { r: 3 }], [420, { y: -3, r: -3 }], [520, { y: 1 }, "out"], [700, { y: -44, r: 13 }], [860, { y: -37, r: 3 }], [1080, { y: -39, r: -3 }], [1300, { y: -37, r: 4 }], [1500, { y: -39, r: -3 }], [1660, { y: -42, r: 6 }, "in"], [2060, { y: 0 }, "out"], [2130, { y: 0 }]];
      s.move("lid", lid).move("x-tendril", [[0, {}], ...lid.map(([t, p, e]) => [t, { ...p, r: (p.r ?? 0) * 1.4 }, e]), [2240, { r: 7 }], [2350, {}]]);
      s.move(["g1", "g2"], [[520, { y: 26, sy: 0.7 }, "out"], [720, { y: -4, sy: 1.1, sx: 0.95 }], [860, { sy: 0.97, sx: 1.03 }], [1000, {}], [1160, { x: -2, r: -3 }], [1360, { x: 2, r: 3 }], [1560, { y: -3 }, "in"], [1880, { y: 30, sy: 0.76 }]]);
      s.flip(520, "g1", 1100, "g2", 1880).fade("x-face", [[0, 0], [300, 0], [420, 1], [2160, 1], [2400, 0]]);
      s.move("body", [[190, {}], [500, { sy: 0.97 }, "out"], [700, { sy: 1.03 }], [860, {}], [2060, {}], [2090, { sy: 0.95, sx: 1.02 }], [2130, {}]], { pivot: [48, 111] });
      s.wisp("h1", heart(76, 40, 11), { x: 76, y: 40, by: [6, -17], from: 1180, ms: 820, r: 12 });
    },
  },

  // no two are the same: at every turn it is another one, and one of them is all hearts
  snowflake: {
    ms: 2300,
    peak: 1240,
    buzz: [1180],
    again: ["beat", "glint", [70, 44]],
    play(s) {
      const c = { at: [48, 71] };
      s.put("f1", six("M48 71V38M48 38L42 46M48 38L54 46M48 52L40 55M48 52L56 55") + HEX, c);
      s.put("f2", around(flat("M48 71L41.4 54L48 37L54.6 54Z", "ice", 2, 1.9) + stroke("M48 64V46", "ice", 1, 2)) + HEX, c);
      s.put("f3", around(stroke("M48 62V50", "ice", 4, 6) + stroke("M48 62V50", "ice", 2, 2.8) + cut("fh", heartPath(48, 42, 17), "red", { by: [-1.4, -1.2], line: 1.8 })) + HEX + heart(48, 71.4, 9), c);
      s.put("f4", six("M48 71V44M48 58L41 50V42M48 58L55 50V42", [6.6, 3.2]) + around(dot(48, 37.4, 4, "ice", 4) + dot(48, 37.4, 2.4, "ice", 2)) + HEX, c);
      const step = (from, to) => [[from, { r: -62, s: 0.84 }, "out"], [from + 230, { r: 6, s: 1.05 }], [to, { r: 0, s: 1 }]];
      s.move("x-turn", [[0, {}], [130, { r: -14 }, "in"], [270, { r: 58, s: 0.86 }], [2010, { r: -62, s: 0.86 }, "out"], [2200, { r: 5, s: 1.03 }], [2300, {}]]).off("x-turn", 270, 2010);
      s.flip(270, "f1", 620, "f2", 970, "f3", 1660, "f4", 2010).move("f1", step(270, 620)).move("f2", step(620, 970)).move("f3", [...step(970, 1300), [1420, { s: 1.07 }], [1540, { s: 1 }], [1660, { r: 20, s: 0.9 }]]).move("f4", step(1660, 2010));
      for (const [i, [x, y, dx, dy, t]] of [[20, 52, -8, 26, 340], [78, 50, 7, 30, 660], [26, 38, -5, 34, 1040], [72, 88, 9, 18, 1140], [62, 32, 5, 36, 1700]].entries()) s.put(`d${i}`, `<circle cx="${x}" cy="${y}" r="${2.4 - (i % 2) * 0.5}" fill="${ink("ice", 1)}" stroke="${ink("ice", 4)}" stroke-width="1.1"/>`, { at: [x, y] }).fade(`d${i}`, [[t, 0], [t + 90, 1], [t + 420, 1], [t + 640, 0]]).move(`d${i}`, [[t, {}], [t + 320, { x: dx, y: dy * 0.5 }], [t + 640, { x: dx * 0.4, y: dy }]]);
      s.wisp("g1", glint(80, 40, 8), { x: 80, y: 40, by: [3, -4], from: 1240, ms: 560, r: 45 });
    },
  },

  // the cloth is lifted, one gets out, writes something in the air, and comes home
  fireflies: {
    ms: 2500,
    peak: 1500,
    buzz: [300, 1480],
    again: ["shiver", () => `<circle cx="12" cy="12" r="11" fill="url(#it-firefly)"/><circle cx="12" cy="12" r="2.6" fill="var(--it-flame-white)" stroke="${ink("gold", 3)}"/>`, [48, 30]],
    play(s) {
      s.put("glass", GLASS, { under: "#3" }).put("lid", LID, { at: [68, 46], over: "#3" });
      s.off("#3", 160, 2330).on("glass", 160, 2330).on("lid", 160, 2330).move("lid", [[160, {}], [260, { sy: 0.94 }, "out"], [460, { x: 16, y: -6, r: 46 }], [600, { x: 15, y: -5, r: 39 }], [1960, { x: 15, y: -5, r: 41 }], [2060, { x: 9, y: -13, r: 24 }, "in"], [2220, { sy: 0.94, sx: 1.02 }, "out"], [2330, {}]]);
      const [cx, cy, size] = [35, -3, 21];
      const n = 12;
      const T = (i) => 760 + i * 62;
      const from = heartAt(0, cx, cy, size);
      const path = [[300, { x: 9, y: 16, s: 0.8 }, "soft"], [520, { x: -2, y: -8 }], [T(0), { x: from[0] - 48, y: from[1] - 50 }, "line"], ...Array.from({ length: n }, (_, i) => { const [x, y] = heartAt((i + 1) / n, cx, cy, size); return [T(i + 1), { x: x - 48, y: y - 50 }, "line"]; }), [1700, { x: cx - 48, y: cy - 52, s: 1.3 }], [1880, { x: cx - 46, y: cy - 46, s: 1.1 }], [2060, { x: -2, y: -8 }, "in"], [2200, { x: 9, y: 16, s: 0.8 }]];
      s.put("fly", FLY, { at: [48, 50], under: "glass" }).off("x-fly-b", 300, 2210).on("fly", 300, 2210).move("fly", path);
      // the line it leaves, longer and longer
      const dots = (upto) => Array.from({ length: Math.round(upto * 2) + 1 }, (_, i) => { const [x, y] = heartAt(i / 24, cx, cy, size); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i % 2 ? 1.5 : 2.1}" fill="${ink("gold", 2)}" stroke="${ink("gold", 3)}" stroke-width=".8"/>`; }).join("");
      for (let i = 1; i <= 6; i++) s.put(`h${i}`, dots(i * 2), { at: [cx, cy], under: "fly" }).on(`h${i}`, T(i * 2 - 1), i < 6 ? T(i * 2 + 1) : 1960);
      s.move("h6", [[T(11), {}], [1560, { s: 1.12 }], [1680, { s: 1 }], [1800, { s: 1.08 }], [1960, { s: 1 }]]);
      s.move("x-fly-a", [[0, {}], [400, { x: 4, y: -6 }], [800, { x: 14, y: -3 }], [1200, { x: 20, y: 6 }], [1600, { x: 8, y: 9 }], [2000, { x: 2, y: 2 }], [2300, {}]]);
      s.move("it", [[0, {}], [140, { sy: 0.97 }], [280, { sy: 1.015 }], [420, {}], [2200, {}], [2260, { sy: 0.97, sx: 1.01 }], [2400, {}]]);
    },
  },

  // it burns up, and there they are at once, two of them, round and round
  lantern: {
    ms: 2500,
    peak: 700,
    buzz: [300],
    again: ["sway", () => `<circle cx="12" cy="12" r="12" fill="url(#it-firefly)"/>`, [48, 60]],
    play(s) {
      s.move("x-wick", [[0, {}], [140, { s: 0.6 }, "out"], [320, { sx: 1.16, sy: 1.42 }], [480, { sx: 1.04, sy: 1.12 }], [640, { sx: 1.12, sy: 1.26 }], [900, { sx: 1.06, sy: 1.16 }], [1200, { sx: 1.12, sy: 1.26 }], [1500, { sx: 1.06, sy: 1.16 }], [1900, { s: 1.1 }], [2300, {}]], { pivot: null });
      s.put("warm", `<circle cx="48" cy="74" r="46" fill="url(#it-firefly)"/>`, { at: [48, 74], under: "x-bail" }).fade("warm", [[180, 0], [340, 0.95], [520, 0.75], [900, 0.9], [1300, 0.75], [1800, 0.85], [2400, 0]]).move("warm", [[180, { s: 0.5 }, "out"], [380, { s: 1.06 }], [900, { s: 0.98 }], [1300, { s: 1.04 }], [2400, { s: 0.9 }]]);
      s.move("x-bail", [[0, {}], [140, { r: 3 }], [320, { r: -7 }, "out"], [560, { r: 5 }], [800, { r: -3 }], [1040, {}]]).move("it", [[0, {}], [140, { sy: 0.97 }], [320, { sy: 1.03 }, "out"], [480, {}]]);
      // each has a place in front of the glass and one behind it, and beats its wings all the way
      for (const [n, dir, lag] of [["a", 1, 0], ["b", -1, 170]]) {
        const start = 340 + lag;
        const steps = Array.from({ length: 21 }, (_, i) => i);
        const spot = (i) => { const a = (i / 8) * 2 * Math.PI * dir + (dir > 0 ? Math.PI : 0); return { x: Math.cos(a) * 38, y: 28 + Math.sin(a) * 10 - i * 1.7, s: 0.62 + Math.sin(a) * 0.1, r: -Math.sin(a) * 22 * dir }; };
        const T = (i) => start + 180 + i * 78;
        const way = [[start, { x: dir > 0 ? -58 : 58, y: 2, s: 0.5, r: dir * 20 }, "out"], ...steps.map((i) => [T(i), spot(i), "line"]), [T(20) + 200, dir > 0 ? { x: -4, y: -16, s: 0.62, r: -8 } : { x: 30, y: -30, s: 0.56, r: 14 }], [2470, dir > 0 ? { x: -4, y: -17, s: 0.62, r: -4 } : { x: 60, y: -44, s: 0.46, r: 24 }]];
        s.put(`${n}o`, MOTH(true), { at: [48, 42] }).put(`${n}s`, MOTH(false), { at: [48, 42] }).put(`${n}O`, MOTH(true), { at: [48, 42], under: "#1" }).put(`${n}S`, MOTH(false), { at: [48, 42], under: "#1" });
        s.move([`${n}o`, `${n}s`, `${n}O`, `${n}S`], way);
        const beats = Math.floor((2470 - start) / 78);
        for (let i = 0; i < beats; i++) {
          const t = start + i * 78;
          const k = (t - start - 180) / 78;
          const behind = k >= 0 && k < 20 && Math.sin((k / 8) * 2 * Math.PI * dir + (dir > 0 ? Math.PI : 0)) < 0;
          const open = i % 2 === 0;
          s.on(`${n}${behind ? (open ? "O" : "S") : open ? "o" : "s"}`, t, t + 78);
        }
      }
    },
  },
});
