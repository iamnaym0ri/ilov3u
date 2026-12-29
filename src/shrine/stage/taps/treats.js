// Something warm, something sweet: a slice that gets eaten, a tea bag that has a bath, two mugs whose splash is a
// heart, a bowl that slurps, a mochi with its cheeks pulled.
import { add } from "./perform.js";
import { blush, cut, eyes, shadow, glad, heartPath, ink, mouth, shine, smile, squeezed, stroke } from "./pen.js";

// ---------- the cake: two bites, and the berry sees it all ----------
const SLICE = "M18 78L74 66C77 65.6 78 67 78 69V102.6H18Z";
const ICING = "M16.6 78C15.6 75.6 17 74 19.4 73.4L72 61.4C76.4 60.6 79.4 62.6 79.4 66.4V74C79.4 78 74 78 74 74.6C74 72 69 72.4 69 75.6C69 81.6 62 81.6 62 77C62 74 57 74.4 57 77.4C57 81 51 81 51 78.4C51 76 45 76.4 45 80C45 85.6 38 85.6 38 81.4C38 78.6 33 79 33 81.6C33 84.6 27 84.6 27 81.4C27 79 24.6 78.6 22.6 80.4C20 82.4 17.4 80.6 16.6 78Z";
const PLATE = "M12 104C12 102.6 13 102 14.4 102H81.6C83 102 84 102.6 84 104C82 109 74 111.4 64 111.4H32C22 111.4 14 109 12 104Z";
/** What is left of it, right of a bitten edge. */
const bitten = (id, edge, more) => `
  ${shadow(50.5, 33)}
  ${cut("plate", PLATE, "dusk", { by: [-3, -3] })}
  <clipPath id="tp-${id}"><path d="${edge}L96 112V40Z"/></clipPath>
  <g clip-path="url(#tp-${id})">
    ${cut("slice", SLICE, "gold", { by: [-5, 0], inside: `<path d="M10 88H84V94H10Z" fill="${ink("paper", 2)}"/><path d="M10 90.4H84V92H10Z" fill="${ink("red", 2)}"/><path d="M10 101H84" stroke="${ink("tea", 2)}" stroke-width="3"/>` })}
    ${cut("icing", ICING, "paper", { by: [-2.4, -2] })}
  </g>
  <clipPath id="tp-${id}-in"><path d="${SLICE}"/><path d="${ICING}"/></clipPath><g clip-path="url(#tp-${id}-in)">${stroke(edge, "gold", 4, 2.4)}</g>${more}`;
const CRUMB = (x, y, s, k = "gold", n = 2) => `<path d="M${x} ${y}l${2.4 * s} ${-1.4 * s}l${2.2 * s} ${1.8 * s}l${-1.4 * s} ${2.4 * s}l${-2.8 * s} ${-0.4 * s}Z" fill="${ink(k, n)}" stroke="${ink(k, 4)}" stroke-width="1" stroke-linejoin="round"/>`;

// ---------- the tea bag ----------
const BAG = "M37 50L42 43H52L57 50V72C57 73.6 56 74.6 54.4 74.6H39.6C38 74.6 37 73.6 37 72Z";

// ---------- the ramen ----------
const strands = (wave) => {
  const line = (x, k) => `M${x} 48C${x + wave * k} 57 ${x - wave * k} 66 ${x} 75S${x + wave * k * 0.6} 82 ${x} 86`;
  const all = [40, 44, 48, 52, 56].map((x, i) => line(x, i % 2 ? 1 : -0.8)).join("");
  return stroke(all, "gold", 4, 5.6) + stroke(all, "gold", 2, 3.2) + stroke([44, 52].map((x) => line(x + 0.8, 1)).join(""), "gold", 3, 0.9);
};

// ---------- the mochi ----------
const TOP = (d, face) => cut(`mochi${d.length}${d.charCodeAt(4)}`, d, "paper", { by: [-4, -2.6] }) + face;

add({
  // two bites out of nowhere; the berry gets a fright, hops back, holds still; then all of it is there again
  cake: {
    ms: 2200,
    peak: 700,
    buzz: [260, 700],
    again: ["squash", "glint", [66, 40]],
    play(s) {
      const E1 = "M34 60Q25 67 32 74Q22 80 30 88Q21 95 29 104";
      const E2 = "M50 56Q41 63 49 70Q39 77 48 85Q38 93 47 104";
      s.put("one", bitten("bite1", E1, CRUMB(18, 100, 0.9)), { over: "#0" });
      s.put("two", bitten("bite2", E2, CRUMB(18, 100, 0.9) + CRUMB(30, 99.4, 1.1) + CRUMB(24, 100.4, 0.6, "red")), { over: "#0" });
      s.off("#0", 260, 1560).flip(260, "one", 700, "two", 1560);
      // chomp, chomp: it's pulled a little towards whoever eats it
      s.move("it", [[0, {}], [170, { sx: 1.03, sy: 0.96 }], [260, { x: -3.5, r: -2.6 }, "out"], [440, {}], [600, { sx: 1.02, sy: 0.97 }], [700, { x: -4.5, r: -3.4 }, "out"], [900, {}], [1440, {}], [1560, { sx: 1.09, sy: 0.88 }, "out"], [1700, { sx: 0.96, sy: 1.06 }], [1860, { sx: 1.02, sy: 0.98 }], [2000, {}]]);
      const berry = [[180, {}], [260, { y: 1, sx: 1.12, sy: 0.86 }, "out"], [390, { y: -15, r: 10 }, "in"], [540, { x: 3 }], [620, { x: 3, sx: 1.12, sy: 0.86 }, "out"], [800, { x: 8, y: -20, r: 26 }, "in"], [980, { x: 9, y: -1.4, r: 6, sx: 1.1, sy: 0.88 }], ...[1080, 1130, 1180, 1230, 1280, 1330].map((t, i) => [t, { x: 9 + (i % 2 ? 1 : -1), y: -1.4, r: 6 }]), [1540, { x: 9, y: -1.4, r: 6 }, "out"], [1700, { x: 4, y: -13, r: -8 }, "in"], [1840, { sx: 1.1, sy: 0.88 }], [1980, {}]];
      s.move("x-berry", berry);
      // its face, only while this goes on
      s.put("oh", eyes(61.6, 55.4, 4, 1.9) + mouth(61.6, 60, 1.5, 2), { at: [61, 64] }).put("phew", glad(61.6, 55.4, 4, 2.2, 1.6) + smile(61.6, 59, 2, 1.5), { at: [61, 64] });
      s.move(["oh", "phew"], berry).flip(270, "oh", 1560, "phew", 2060);
      for (const [i, [x, y, dx, dy, t, k]] of [[24, 80, -15, 12, 260, "gold"], [22, 92, -19, 2, 270, "paper"], [40, 76, -18, -6, 700, "gold"], [38, 88, -22, 14, 710, "red"], [40, 96, -14, 10, 720, "gold"]].entries())
        s.put(`crumb${i}`, CRUMB(x, y, 1.2, k), { at: [x, y] }).on(`crumb${i}`, t, t + 420).move(`crumb${i}`, [[t, {}, "out"], [t + 150, { x: dx * 0.6, y: -9, r: 60 }, "in"], [t + 420, { x: dx, y: dy + 8, r: 150, s: 0.6 }]]);
      s.wisp("bing", `<path d="M76 34Q77 43 86 44Q77 45 76 54Q75 45 66 44Q75 43 76 34Z" fill="var(--it-spark)"/>`, { x: 76, y: 44, by: [2, -4], from: 1580, ms: 560, r: 50 });
    },
  },

  // the bag comes up for air, twice in again, and what rises is a heart
  tea: {
    ms: 2400,
    peak: 1180,
    buzz: [640, 1180],
    again: ["tip", () => `<path d="${heartPath(12, 12, 15)}" fill="none" stroke="var(--it-steam)" stroke-width="3"/>`, [47, 46]],
    play(s) {
      const bag = (face) => stroke("M47 44C46 34 49 26 47 6", "china", 4, 1.4) + cut("bag", BAG, "kraft", { by: [-2.6, -1.6], inside: `<path d="M30 62H64V80H30Z" fill="${ink("tea", 2)}" opacity=".55"/>` }) + stroke("M42 43L47 48L52 43", "kraft", 4, 1.3) + face;
      s.put("bag", bag(shut2(47, 58) + blush(47, 62.4, 6.6)), { under: "#3" }).put("bag2", bag(eyes(47, 57.6, 4, 1.7) + mouth(47, 62.6, 1.6, 2) + blush(47, 62.4, 7)), { under: "#3" });
      const dip = [[180, { y: 34 }, "out"], [520, { y: -3 }, "soft"], [600, { y: 0 }, "in"], [700, { y: 27 }, "out"], [980, { y: -2, r: 3 }, "soft"], [1080, { y: 0 }, "in"], [1210, { y: 40 }]];
      s.move(["bag", "bag2"], dip).flip(180, "bag", 420, "bag2", 660, "bag", 860, "bag2", 1210);
      // the tag is on the other end of the thread
      s.move("x-tag", [[0, {}], [180, { y: -3 }, "out"], [520, { y: 5, r: 7 }], [700, { y: -3, r: -8 }, "out"], [980, { y: 5, r: 7 }], [1210, { y: -4, r: -13 }], [1420, { r: 9 }], [1640, { r: -5 }], [1860, { r: 2 }], [2040, {}]]);
      s.move("it", [[0, {}], [180, { sy: 0.975 }], [480, { sy: 1.015 }], [700, { sy: 0.955, sx: 1.03 }, "out"], [860, { sy: 1.01 }], [1210, { sy: 0.93, sx: 1.05 }, "out"], [1380, { sy: 1.025, sx: 0.985 }], [1540, {}]]);
      const drop = (x, y, r) => `<path d="M${x} ${y - r * 1.9}C${x + r * 0.5} ${y - r * 0.8} ${x + r} ${y - r * 0.4} ${x + r} ${y + r * 0.2}A${r} ${r} 0 0 1 ${x - r} ${y + r * 0.2}C${x - r} ${y - r * 0.4} ${x - r * 0.5} ${y - r * 0.8} ${x} ${y - r * 1.9}Z" fill="${ink("tea", 2)}" stroke="${ink("tea", 4)}" stroke-width="1.3" stroke-linejoin="round"/>`;
      const crown = (a, b) => `<path d="M31 75C30 ${b} 27 ${a} 25 ${a + 2}C30 ${a - 3} 35 ${b - 3} 37 72C41 ${b + 3} 44 ${b} 47 ${a - 3}C50 ${b} 53 ${b + 3} 57 72C59 ${b - 3} 64 ${a - 3} 69 ${a + 2}C67 ${a} 64 ${b} 63 75Z" fill="${ink("tea", 2)}" stroke="${ink("tea", 4)}" stroke-width="1.6" stroke-linejoin="round"/>`;
      s.put("s1", crown(69, 72)).put("s2", crown(61, 68)).put("s3", drop(27, 60, 2.6) + drop(47, 52, 2.2) + drop(68, 58, 2.8));
      s.flip(700, "s1", 800, null, 1200, "s1", 1250, "s2", 1360, "s3", 1500).move("s3", [[1360, {}, "in"], [1500, { y: 9 }]]);
      // the steam holds its breath, then says it
      s.fade("x-steam", [[0, 0.8], [180, 0], [2100, 0], [2400, 0.8]]);
      s.put("love", `<path d="${heartPath(47, 48, 25)}" fill="none" stroke="var(--it-steam)" stroke-width="4.6" stroke-linejoin="round"/>`, { at: [47, 62] });
      s.fade("love", [[1360, 0], [1540, 1], [2040, 1], [2380, 0]]).move("love", [[1360, { y: 14, s: 0.2 }, "out"], [1660, { y: 0, s: 1.08 }], [1840, { s: 1 }], [2380, { y: -14, s: 1.12 }]]);
    },
  },

  // cheers: what jumps out of the two meets in the middle, and it's a heart
  mugs: {
    ms: 1900,
    peak: 640,
    buzz: [430],
    again: ["shiver", "heart", [49, 50]],
    play(s) {
      s.move("x-mug-a", [[0, {}], [270, { x: -5, r: -11 }, "in"], [430, { x: 1.4, r: 8 }, "out"], [600, { x: -1, r: -3 }], [1180, { r: -1 }], [1300, { r: 3 }, "out"], [1440, { r: -1.4 }], [1600, {}]]);
      s.move("x-mug-b", [[0, {}], [270, { x: 5, r: 11 }, "in"], [430, { x: -1.4, r: -8 }, "out"], [600, { x: 1, r: 3 }], [1180, { r: 1 }], [1300, { r: -3 }, "out"], [1440, { r: 1.4 }], [1600, {}]]);
      const tea = (d) => `<path d="${d}" fill="${ink("tea", 2)}" stroke="${ink("tea", 4)}" stroke-width="2" stroke-linejoin="round"/>`;
      s.put("a", tea("M29 79C31 70 36 64 43 63C40 67 41 72 42 79Z") + tea("M56 71C56 64 58 60 54 56C63 57 68 63 70 71Z"));
      s.put("b", tea("M31 78C29 62 36 48 47 47C49 47 48.6 51 46 52C41 55 41 68 42 78Z") + tea("M57 71C58 60 57 52 51 48C49 46 51 43.6 53 44C64 46 69 58 68 71Z"));
      const love = heartPath(49, 44, 30);
      s.put("c", cut("cocoa", love, "tea", { by: [-3, -3] }) + shine("M39.6 41C39.6 37.6 41.4 35.8 44 35.4", 2.8), { at: [49, 56] });
      s.put("d", [[36, 40, 3.4], [44, 33, 2.4], [54, 33, 2.8], [62, 41, 3.4], [49, 47, 3]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink("tea", 2)}" stroke="${ink("tea", 4)}" stroke-width="1.6"/>`).join(""), { at: [49, 60] });
      s.flip(430, "a", 510, "b", 600, "c", 1080, "d", 1290).move("c", [[600, { s: 0.7 }, "out"], [740, { s: 1.14, y: -3 }], [880, { s: 1, y: -4 }], [1080, { s: 1.04, y: -2 }]]).move("d", [[1080, {}, "in"], [1290, { y: 26, sx: 0.8 }]]);
      s.fade("x-steam", [[0, 0.8], [200, 0], [1500, 0], [1900, 0.8]]);
    },
  },

  // the sticks lift the noodles up and up, the bowl opens its mouth, and slurps them all back
  ramen: {
    ms: 2400,
    peak: 1130,
    buzz: [620, 1130],
    again: ["squash", () => `<circle cx="12" cy="12" r="4" fill="${ink("tea", 1)}" stroke="${ink("tea", 4)}" stroke-width="1.6"/>`, [48, 58]],
    play(s) {
      s.put("n1", strands(3.4), { over: "x-sticks", at: [48, 86] }).put("n2", strands(-3.4), { over: "x-sticks", at: [48, 86] });
      const pull = [[260, { sy: 0.06 }, "out"], [640, { y: -7, sy: 1.02 }], [820, { y: -4, sy: 0.96 }], [980, { y: -7, sy: 1.03 }, "in"], [1130, { y: 0, sy: 0.05 }]];
      s.move(["n1", "n2"], pull).flip(260, "n1", 420, "n2", 560, "n1", 680, "n2", 800, "n1", 920, "n2", 1130);
      s.move("x-sticks", [[0, {}], [220, { y: 5, r: 3 }, "out"], [640, { y: -38, r: -3 }], [820, { y: -34, r: 0 }], [980, { y: -38, r: -3 }], [1130, { y: -30, r: 4 }, "out"], [1290, { y: -35, r: -6 }], [1480, { y: -33 }], [1720, { y: 3 }, "out"], [1800, { y: -7 }, "in"], [1890, { y: 2 }, "out"], [1980, { y: -4 }, "in"], [2070, {}]]);
      const face = (e, m) => e + m + blush(48, 102.4, 14.5, "red", 1, 3);
      s.put("f1", face(eyes(48, 98.4, 9, 2.1, [0, -0.6]), mouth(48, 102.4, 2.6, 3))).put("f2", face(squeezed(48, 98.4, 9, 2), mouth(48, 102.4, 1.6, 1.7)));
      s.put("f3", face(glad(48, 98.4, 9), stroke("M43.6 101.6C45 104.4 47 104.4 48 102C49 104.4 51 104.4 52.4 101.6", "ink", 2, 1.7))).put("f4", face(glad(48, 98.4, 9), stroke("M44.6 102.6C46 104.2 47.4 103.6 48 102C48.6 103.6 50 104.2 51.4 102.6", "ink", 2, 1.7)));
      s.flip(420, "f1", 980, "f2", 1220, "f3", 1330, "f4", 1440, "f3", 1550, "f4", 1660, "f3", 2160);
      s.move("it", [[0, {}], [220, { sy: 0.97, sx: 1.015 }], [640, { sy: 1.02, sx: 0.99 }], [980, { sy: 1.03, sx: 0.98 }, "in"], [1130, { sy: 0.9, sx: 1.07 }, "out"], [1300, { sy: 1.03, sx: 0.98 }], [1430, {}], [1540, { sx: 1.015, sy: 0.985 }], [1650, {}]]);
      s.move("x-naruto", [[1080, {}, "out"], [1290, { y: -20, r: 200 }, "in"], [1500, { r: 360, sy: 0.9 }, "out"], [1600, { r: 360 }]]);
      for (const [i, [x, dx, up]] of [[30, -12, 17], [40, -5, 23], [68, 11, 18]].entries()) s.put(`p${i}`, `<circle cx="${x}" cy="76" r="${3 - i * 0.4}" fill="${ink("tea", 1)}" stroke="${ink("tea", 4)}" stroke-width="1.5"/>`, { at: [x, 76] }).on(`p${i}`, 1130, 1500).move(`p${i}`, [[1130, {}, "out"], [1290, { x: dx * 0.6, y: -up }, "in"], [1500, { x: dx, y: 2, s: 0.6 }]]);
      s.fade("x-steam", [[0, 0.8], [200, 0], [2000, 0], [2400, 0.8]]);
    },
  },

  // both cheeks are pulled, oh no; let go, and it springs up; the two under it watch
  mochi: {
    ms: 2100,
    peak: 840,
    buzz: [300, 840],
    again: ["hop", "heart", [48, 52]],
    play(s) {
      const cheeks = blush(48, 77, 11.6, "blush", 3, 3.4);
      s.put("p1", TOP("M22 73C24 69.6 30 68 34 64.6C38 61 58 61 62 64.6C66 68 72 69.6 74 73C74.6 76 72 77.6 68.4 78C64 79 62 84 56 84H40C34 84 32 79 27.6 78C24 77.6 21.4 76 22 73Z", eyes(48, 73, 6.4, 1.8) + mouth(48, 77.6, 1.4, 1.6) + cheeks), { at: [48, 84] });
      s.put("p2", TOP("M7 70C8 66.6 12 66.4 15 67.4C23 69.6 29 67.6 35 65.6C41 63.6 55 63.6 61 65.6C67 67.6 73 69.6 81 67.4C84 66.4 88 66.6 89 70C89.6 74 86 75.6 82 75.6C73 76 68 84 58 84H38C28 84 23 76 14 75.6C10 75.6 6.4 74 7 70Z", squeezed(48, 73, 7, 2.3) + stroke("M44.4 78.4Q46.2 76.6 48 78.4T51.6 78.4", "ink", 2, 1.7) + cheeks), { at: [48, 84] });
      s.put("p3", TOP("M36 72C35 58 40 47 48 47C56 47 61 58 60 72C61 80 60 84 54 84H42C36 84 35 80 36 72Z", eyes(48, 64, 4.6, 2) + mouth(48, 70.4, 2.2, 2.8) + blush(48, 69, 8, "blush", 2, 2.4)), { at: [48, 84] });
      s.put("p4", glad(48, 73.4, 6, 2.6, 1.7), { at: [48, 84] });
      s.off("x-mochi-c", 160, 940).off("x-eyes", 940, 1700);
      s.flip(160, "p1", 270, "p2", 840, "p3", 960, "p4", 1700);
      s.move("p1", [[160, { sx: 0.94 }], [270, { sx: 1.05, sy: 0.98 }]]).move("p2", [[270, { sx: 0.84 }, "out"], [400, { sx: 1.05, sy: 0.95 }], ...[480, 540, 600, 660, 720, 780].map((t, i) => [t, { sx: i % 2 ? 1.05 : 1.01, sy: 0.95, r: i % 2 ? 0.8 : -0.8 }]), [840, { sx: 1.08, sy: 0.93 }]]);
      s.move("p3", [[840, { sy: 0.8 }, "out"], [900, { y: -7, sy: 1.12, sx: 0.92 }], [960, { y: -12 }]]);
      const land = [[940, { y: -9, sx: 0.97, sy: 1.04 }, "out"], [1030, { y: -13 }, "in"], [1190, { sx: 1.14, sy: 0.82 }, "out"], [1340, { sx: 0.95, sy: 1.07 }], [1490, { sx: 1.03, sy: 0.97 }], [1620, {}]];
      s.move(["x-mochi-c", "p4"], land);
      // the green one and the pink one: looking up, squashed when it lands, glad
      const low = (x) => [[1160, {}], [1200, { sx: 1.1, sy: 0.82 }, "out"], [1360, { sx: 0.97, sy: 1.05 }], [1520, {}]].map(([t, p, e]) => [t + (x > 40 ? 20 : 0), p, e]);
      const [A, B] = [29, 67];
      for (const [n, x] of [["a", A], ["b", B]]) {
        const [side, y] = [x === A ? 1 : -1, 91];
        s.put(`${n}up`, eyes(x, y, 4.6, 1.7, [side * 0.8, -1]) + smile(x, y + 4, 1.6, 1.5), { over: `x-mochi-${n}`, at: [x, 102] }).put(`${n}glad`, glad(x, y, 4.6, 2.2, 1.6) + smile(x, y + 3.4, 2, 1.5), { over: `x-mochi-${n}`, at: [x, 102] });
        s.flip(220, `${n}up`, 1200, `${n}glad`, 1840).move([`x-mochi-${n}`, `${n}up`, `${n}glad`], low(x));
      }
      s.wisp("h", `<path d="${heartPath(48, 46, 13)}" fill="${ink("red", 2)}"/>`, { x: 48, y: 46, by: [3, -16], from: 1240, ms: 800, r: 8 });
    },
  },
});
function shut2(x, y) {
  return stroke(`M${x - 6.4} ${y - 0.6}Q${x - 4} ${y + 2} ${x - 1.6} ${y - 0.6}M${x + 1.6} ${y - 0.6}Q${x + 4} ${y + 2} ${x + 6.4} ${y - 0.6}`, "ink", 2, 1.6) + smile(x, y + 3.4, 1.6, 1.4);
}
