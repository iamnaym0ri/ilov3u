// By the water, on it and under it.
import { bank, c, cloud, dice, e, g, gull, l, land, leaf, many, p, r, strewn, swell } from "./draw.js";
import { back, bit, over } from "./parts.js";

/** A small sailing boat, its waterline at 0,0, looking right. */
const boat = (hull, trim, sail, sail2, lamp) =>
  l("M0-4V-47", trim, 1.8) + p("M2.6-45C15-36 21-24 21.6-10H2.6Z", sail) + p("M-2.4-40C-9-31-13-21-13.6-10H-2.4Z", sail2) + p("M-24-8H25L18.6 3.4C17.8 4.8 16.8 5 15.4 5H-13.4C-15.2 5-16.4 4.4-17.4 3Z", hull) + p("M-24-8H25L23.6-5H-22.4Z", trim) + (lamp ? c(23, -13, 2.4, lamp) + l("M23-10V-8", trim, 1.2) : "");

export const water = {
  // The harbour when the lights come on: two boats side by side, a lighthouse that looks round slowly.
  harbour: {
    night: true,
    sky: [["#20335a", 0], ["#3d5384", 36], ["#735a85", 57], ["#bd7c7c", 66], ["#bd7c7c", 100]],
    low: "#132440",
    c: { star: "#ffffff", moon: "#ffe9c6", cloud: "#55639a", cloud2: "#8d749c", hill: "#4a4b7c", hill2: "#363e6c", tower: "#f3e3d6", towershade: "#c9a9a6", red: "#cf4458", lamp: "#ffe6a4", beam: "#ffe6a4", sea1: "#5a6594", sea2: "#3f5486", sea3: "#2c4270", sea4: "#1e325a", sea5: "#132440", glint: "#d9a08f", hull: "#a53a52", hullb: "#6f6a9c", trim: "#0f1c34", sail: "#b3929f", sail2: "#957d96", sailb: "#8f86bd", sailb2: "#776fa8", gull: "#c9c5e4" },
    draw: () => [
      over(420, strewn(11, 30, 440, 250, "$star", 0.5, 1.1), g("translate(380 104)", c(0, 0, 17, "$moon"))),
      bit("top", 300, 140, 170, 20, p("M4 20C4 12 16 11 26 11C32 2 52 2 60 9C76 5 92 9 98 13C124 11 150 13 152 20Z", "$cloud"), "cross 150s -70s", { v: { from: -520, to: 180 } }),
      bit("top", 20, 196, 210, 18, p("M2 18C4 11 24 10 40 10C52 3 80 3 92 9C120 6 160 9 196 18Z", "$cloud2"), "cross 210s -96s", { v: { from: -260, to: 430 } }),
      bit("top", 92, 172, 5, 5, c(2.5, 2.5, 1.7, "$star"), "twinkle 6s"),
      bit("top", 44, 84, 40, 20, g("translate(20 12)", gull(30, "$gull")), ["bob 5s", "swell2 38s"], { v: { by: "-7px", a: "4deg", far: 26 } }),
      bit("top", 82, 104, 30, 16, g("translate(15 10)", gull(21, "$gull")), ["bob 5s -1.2s", "swell2 38s -1.6s"], { v: { by: "-8px", a: "-5deg", far: 24 } }),
      back(420, land([[-10, 86], [60, 70], [120, 82], [190, 92], [250, 100]], 140, "$hill"), land([[250, 98], [310, 84], [360, 54], [400, 46], [450, 50]], 140, "$hill2"),
        // the lighthouse on its head of land
        g("translate(425 47)", p("M-9 0L-6-60H6L9 0Z", "$tower"), p("M1 0V-60H6L9 0Z", "$towershade"), p("M-8.1-18L-7.2-36H7.2L8.1-18Z", "$red"), r(-8.5, -64, 17, 4.4, "$trim", 1), r(-5, -75, 10, 11, "$lamp"), l("M-5-75V-64M5-75V-64M0-75V-64", "$trim", 1.2), p("M-7.4-75L0-84L7.4-75Z", "$red")),
        r(-2, 96, 444, 330, "$sea1"), many(9, (i) => r(40 + ((i * 53) % 150), 102 + i * 3.4, 46 - i * 3, 1.5, "$glint", 0.7, 'opacity=".7"'))),
      bit("bottom", -35, 420, 460, 46, p("M460 23L0 2V44Z", "$beam", 'opacity=".34"'), "beam 16s", { o: "100% 50%", rest: 0.9 }),
      bit("bottom", 425, 428, 120, 30, p("M0 15L120 4V26Z", "$beam", 'opacity=".34"'), "beam 16s -8s", { o: "0% 50%", rest: 0 }),
      bit("bottom", -40, 0, 520, 300, swell(0, 520, 6, 74, 6, 300, "$sea2"), "swell 14s", { v: { by: 26 } }),
      bit("bottom", 70, 252, 60, 56, g("translate(28 50) scale(.8)", boat("$hull", "$trim", "$sail", "$sail2", "$lamp")), ["bob 6s -1s", "swell2 48s"], { o: "48% 90%", v: { by: "-3px", a: "2deg", far: 34 } }),
      bit("bottom", 124, 246, 60, 56, g("translate(28 50) scale(.8)", boat("$hullb", "$trim", "$sailb", "$sailb2", "$lamp")), ["bob 6s -3.4s", "swell2 48s -.8s"], { o: "48% 90%", v: { by: "-3px", a: "-2.4deg", far: 34 } }),
      bit("bottom", -60, 0, 560, 246, swell(0, 560, 7, 96, 7, 246, "$sea3"), "swell 11s -4s", { v: { by: -30 } }),
      bit("bottom", -40, 0, 540, 178, swell(0, 540, 8, 120, 8, 178, "$sea4"), "swell 9s -2s", { v: { by: 34 } }),
      bit("bottom", -60, 0, 560, 106, swell(0, 560, 8, 148, 9, 106, "$sea5"), "swell 7.5s", { v: { by: -30 } }),
    ],
  },
  // Paper boats on paper water, a paper sun that turns.
  waves: {
    sky: [["#fdf3e4", "#1c2944", 0], ["#fbeadb", "#2c3c5c", 50], ["#f8e3d6", "#4a5878", 100]],
    low: ["#93c0c5", "#10263a"],
    c: { sun: ["#f6c566", "#f3dfae"], ray: ["#f9d890", "#8d8a86"], a: ["#ffffff", "#5a6a90"], a2: ["#f0ddd0", "#495a80"], w1: ["#d3e6e3", "#3d5a78"], w2: ["#bcdad9", "#2f4c69"], w3: ["#a6cdcf", "#223d58"], w4: ["#93c0c5", "#10263a"], foam: ["#f4fbf9", "#5d7c98"], red: ["#e2566a", "#c44c60"], red2: ["#c13a50", "#9c3a50"], cream: ["#fff7ea", "#e8d9cc"], cream2: ["#ecd9c6", "#bda9a6"], lav: ["#c3aee6", "#9a86c6"], lav2: ["#a48cd0", "#7e6bae"], gull: ["#8fa9b0", "#b9c6da"] },
    draw: ({ dark }) => [
      // by day a paper sun that turns, by night a paper moon
      dark ? over(200, c(388, 98, 24, "$ray", 'opacity=".3"'), p("M397 80A19 19 0 1 0 405 106 16.4 16.4 0 0 1 397 80Z", "$sun")) : [bit("top", 340, 50, 96, 96, many(12, (i) => `<g transform="rotate(${i * 30} 48 48)">${p("M44.6 26L48 9L51.4 26Z", "$ray")}</g>`), "turn 120s", { o: "50% 50%" }), over(200, c(388, 98, 20, "$sun"))],
      bit("top", 14, 70, 110, 44, g("translate(0 38)", cloud(92, "$a", "$a2")), "cross 170s -52s", { v: { from: -120, to: 440 } }),
      bit("top", 40, 128, 34, 18, g("translate(17 11)", gull(26, "$gull")), ["bob 5s", "swell2 50s"], { v: { by: "-6px", a: "4deg", far: 26 } }),
      bit("bottom", -60, 0, 560, 318, crest(560, 80, 9, 318, "$w1", "$foam"), "swell 17s", { v: { by: 34 } }),
      bit("bottom", 44, 268, 66, 52, g("translate(33 40)", paperBoat("$red", "$red2", "$cream", "$cream2")), ["bob 6s", "swell2 52s"], { o: "50% 76%", v: { by: "-4px", a: "4deg", far: 40 } }),
      bit("bottom", 112, 262, 60, 48, g("translate(30 37) scale(.86)", paperBoat("$lav", "$lav2", "$cream", "$cream2")), ["bob 6s -.9s", "swell2 52s -1.4s"], { o: "50% 76%", v: { by: "-4px", a: "-4.5deg", far: 38 } }),
      bit("bottom", -80, 0, 600, 252, crest(600, 100, 10, 252, "$w2", "$foam"), "swell 13s -4s", { v: { by: -40 } }),
      bit("bottom", -60, 0, 560, 176, crest(560, 124, 11, 176, "$w3", "$foam"), "swell 10.5s -2s", { v: { by: 36 } }),
      bit("bottom", -80, 0, 600, 100, crest(600, 150, 12, 100, "$w4", "$foam"), "swell 8.5s", { v: { by: -34 } }),
    ],
  },
  // Under the sea: a turtle and her little one, and far behind them something very large and kind.
  reef: {
    night: true,
    sky: [["#1e6b7e", 0], ["#1b5d74", 38], ["#143f58", 74], ["#0e2b40", 100]],
    low: "#0b2234",
    air: { kind: "bubbles", ink: ["#bfe6ea", "#ffffff"], near: false },
    c: { ray: "#9fdbe0", whale: "#1a4d66", belly: "#226078", shell: "#3f8a74", shell2: "#5fae8d", skin: "#8cc9a6", skin2: "#6fb08f", eye: "#0f2a3a", kelp: "#1d5b5c", kelp2: "#2c7a6c", kelp3: "#123f4c", sand: "#10324a", sand2: "#0b2234", coral: "#c9566a", coral2: "#a8445e", or: "#e08a52", or2: "#f4c07c", fish: "#f0a94e", fish2: "#fff0d6", fishb: "#b79fe0", dot: "#2b7f8d" },
    draw: () => [
      bit("top", -20, -100, 300, 1200, p("M70 0H170L10 1200H-190Z", "$ray", 'opacity=".09"') + p("M110 0H140L-60 1200H-130Z", "$ray", 'opacity=".08"'), "flicker 11s", {}),
      bit("top", 180, -100, 300, 1200, p("M90 0H190L90 1200H-120Z", "$ray", 'opacity=".08"') + p("M210 0H250L290 1200H170Z", "$ray", 'opacity=".07"'), "flicker 14s -5s", {}),
      bit("bottom", 90, 410, 240, 90, whale("$whale", "$belly"), ["cross 210s -118s", "bob 13s"], { v: { from: -420, to: 330, by: "-9px", a: ".8deg" } }),
      bit("top", 352, 68, 74, 56, turtle("$shell", "$shell2", "$skin", "$skin2", "$eye"), ["bob 6s", "swell2 48s"], { v: { by: "-7px", a: "3deg", far: -16 } }),
      bit("top", 382, 128, 40, 32, g("scale(.5)", turtle("$shell2", "$shell", "$skin", "$skin2", "$eye")), ["bob 4.4s -1.2s", "swell2 48s -2s"], { v: { by: "-6px", a: "-4deg", far: -18 } }),
      bit("top", 14, 88, 40, 26, fish("$fish", "$fish2", "$eye"), ["bob 3.4s", "swell2 37s"], { v: { by: "-3px", a: "3deg", far: 44 } }),
      bit("top", 4, 116, 32, 21, g("scale(.8)", fish("$fishb", "$fish2", "$eye")), ["bob 3.4s -1s", "swell2 37s -1.2s"], { v: { by: "-3px", a: "-3deg", far: 42 } }),
      back(300, land([[-10, 120], [110, 92], [230, 130], [340, 96], [450, 124]], 300, "$sand"), ...[[70, 128, 1], [96, 138, 0.7], [352, 126, 0.9]].map(([x, y, s], i) => g(`translate(${x} ${y}) scale(${s})`, l("M0 0V-30M0-10L-14-26M0-16L13-32M-14-26V-38M13-32V-46M0-30L-5-46M0-30L7-44", i === 1 ? "$or" : "$coral", 6))), g("translate(300 142)", p("M-20 0C-22-20-10-32 0-32C10-32 22-20 20 0Z", "$coral2"), l("M-10-2C-12-14-6-24 0-24M4-2C4-12 6-18 10-22", "$coral", 2.4))),
      bit("bottom", -14, 70, 54, 430, kelp(430, 1, "$kelp", "$kelp2"), "sway 11s", { o: "40% 100%", v: { a: "2.2deg" } }),
      bit("bottom", 12, 60, 40, 270, kelp(270, 2, "$kelp2", "$kelp"), "sway 8s -3s", { o: "40% 100%", v: { a: "3deg" } }),
      bit("bottom", 404, 66, 54, 390, g("translate(54 0) scale(-1 1)", kelp(390, 3, "$kelp", "$kelp2")), "sway 10s -5s", { o: "60% 100%", v: { a: "2.4deg" } }),
      back(160, land([[-10, 60], [130, 84], [260, 56], [360, 78], [450, 50]], 160, "$sand2"), g("translate(396 70)", star5(11, "$or", "$or2")), e(60, 84, 9, 4, "$sand"), e(82, 92, 5, 2.4, "$sand")),
    ],
  },
  // Bath time: two ducks, too much foam, two toothbrushes in one cup.
  bubbles: {
    sky: [["#eaf4f1", "#1d2c38", 0], ["#dfeeec", "#233744", 60], ["#d3e7e7", "#2a414e", 100]],
    low: ["#ffffff", "#3a5060"],
    air: { kind: "bubbles", ink: ["$rim", "$shine"] },
    c: { rim: ["#86b7c0", "#93b9cf"], shine: ["#ffffff", "#ffffff"], line: ["#cfe3e1", "#2c4351"], tint: ["#d9ebe8", "#263c49"], tint2: ["#f3efe3", "#314650"], shelf: ["#c99a6f", "#6b5350"], shelf2: ["#ad7f58", "#574244"], cup: ["#fff8ec", "#c7c0c9"], cup2: ["#e8d8c6", "#a29aa9"], red: ["#d8475f", "#c04a60"], lav: ["#a98fd8", "#8d78bd"], white: ["#ffffff", "#e4e8ee"], leaf: ["#7fae86", "#48705c"], leaf2: ["#659873", "#38594b"], water: ["#b8dde0", "#3b6272"], water2: ["#a6d2d6", "#33586a"], foam: ["#ffffff", "#4f6779"], foam2: ["#eef6f6", "#435b6d"], foam3: ["#ffffff", "#3a5060"], duck: ["#f8c944", "#d9a93f"], duck2: ["#eab02f", "#b98a34"], bill: ["#ee8339", "#cc6f3a"], eye: ["#4a2230", "#1a1420"], tie: ["#d8475f", "#c04a60"] },
    draw: () => [
      over(960, ...[[1, 2], [5, 1], [8, 4], [2, 6], [7, 9], [4, 12], [9, 13], [0, 14], [6, 16]].map(([i, j], k) => r(i * 44, -88 + j * 44, 44, 44, k % 3 ? "$tint" : "$tint2")), l(many(9, (i) => `M${(i + 1) * 44} -90V960`) + many(24, (i) => `M0 ${-88 + i * 44}H440`), "$line", 1.6),
        r(344, 128, 110, 7, "$shelf", 2), r(344, 133, 110, 3, "$shelf2", 1),
        g("translate(372 128)", g("translate(1 -18) rotate(-17)", r(-1.8, -38, 3.6, 40, "$red", 1.8), r(-5.4, -38, 5, 11, "$white", 1)), g("translate(5 -18) rotate(15)", r(-1.8, -40, 3.6, 42, "$lav", 1.8), r(0.6, -40, 5, 11, "$white", 1)), p("M-10-27H16L13.6 0H-7.6Z", "$cup"), p("M8-27H16L13.6 0H7Z", "$cup2"), l("M-9.4-19H15", "$red", 1.6)),
        g("translate(420 128)", p("M-9-16H9L7 0H-7Z", "$red"), g("translate(0 -15) rotate(-104)", leaf(24, 7, "$leaf")), g("translate(0 -15) rotate(-62)", leaf(22, 7, "$leaf2")), g("translate(0 -15) rotate(-140)", leaf(20, 6, "$leaf2")))),
      back(260, bank(-20, 470, 66, 260, "$foam2", 21, 40, 0.5), r(-10, 100, 470, 170, "$water")),
      bit("bottom", 30, 142, 66, 54, g("translate(4 0)", duck("$duck", "$duck2", "$bill", "$eye", "$tie")), ["bob 5s", "swell2 40s"], { o: "50% 90%", v: { by: "-4px", a: "3.5deg", far: 22 } }),
      bit("bottom", 344, 138, 66, 54, g("translate(60 0) scale(-1 1)", duck("$duck", "$duck2", "$bill", "$eye", "$lav")), ["bob 5s -1.7s", "swell2 40s -2s"], { o: "50% 90%", v: { by: "-4px", a: "-3.5deg", far: -24 } }),
      bit("bottom", -60, 0, 560, 158, swell(0, 560, 8, 70, 5, 158, "$water2"), "swell 9s", { v: { by: 24 } }),
      bit("bottom", -60, 0, 570, 132, bank(0, 570, 34, 132, "$foam", 23, 34, 0.52), "swell 15s -4s", { v: { by: -20 } }),
      back(96, bank(-20, 470, 26, 96, "$foam3", 25, 30, 0.5)),
      bit("bottom", 118, 176, 20, 20, c(10, 10, 9, "$rim", 'fill-opacity=".14"') + `<circle cx="10" cy="10" r="9" fill="none" stroke="$rim" stroke-width="1.2"/>` + l("M5 9A5.6 5.6 0 0 1 9 5", "$shine", 1.7), "rise 12s", { v: { by: "14px", up: "-150px", full: 1 }, rest: 0.8 }),
    ],
  },
};

/** Paper water: a cut edge with a lighter rim. */
const crest = (w, wide, tall, h, ink, rim) => swell(0, w, tall + 2, wide, tall, h, rim) + g("translate(0 4)", swell(0, w, tall + 2, wide, tall, h, ink));
function paperBoat(a, a2, sail, sail2) {
  return p("M0-34L-15-3H0Z", sail) + p("M0-34L15-3H0Z", sail2) + p("M-30-6L-17 12H0V-1Z", a) + p("M30-6L17 12H0V-1Z", a2) + p("M-30-6L0-1L30-6L15-3H-15Z", a2);
}
function whale(ink, belly) {
  return p("M8 44C20 14 70 4 118 12C156 18 184 32 206 40C214 30 222 26 236 24C232 34 226 42 218 48C224 54 226 62 224 70C214 66 208 60 204 54C176 72 130 84 84 82C40 80 4 68 8 44Z", ink) + p("M10 54C40 62 84 62 120 58C104 76 60 80 36 74C20 70 11 63 10 54Z", belly) + p("M92 62C96 74 88 86 74 90C74 78 80 68 92 62Z", ink) + c(40, 44, 2, belly);
}
function turtle(shell, shell2, skin, skin2, eye) {
  return p("M14 30C4 40-2 46 0 52C10 52 20 46 28 38Z", skin2) + p("M52 14C60 4 70 0 74 4C72 14 64 22 56 26Z", skin2) + p("M6 22C2 18 2 12 6 8C12 6 18 10 20 16Z", skin) + p("M44 42C50 50 58 54 64 52C64 46 60 40 52 36Z", skin2) + c(8.6, 13, 1.2, eye) + p("M14 28C12 14 26 4 42 8C58 12 64 26 58 36C50 46 30 48 20 40C16 36 15 32 14 28Z", shell) + p("M30 14L42 16L46 26L37 34L26 29L24 20Z", shell2) + p("M46 14C52 17 56 22 57 28L50 26L45 16ZM22 33L33 37L31 42C26 42 22 38 20 35ZM41 36L50 29L55 33C52 39 47 42 40 42Z", shell2) + p("M20 34C24 44 32 52 42 54C42 46 36 38 28 33Z", skin);
}
function fish(a, b, eye) {
  return p("M9 13L0 5C-1 10-1 16 0 21Z", a) + p("M8 13C12 4 26 2 37 13C26 24 12 22 8 13Z", a) + p("M18 5.4C16 10 16 16 18 20.6L22.6 21C20.6 16 20.6 10 22.6 5Z", b) + p("M20 4.6C21 1 25 0 28 1L30 6.4Z", a) + c(31, 11.4, 1.3, eye);
}
function kelp(h, seed, a, b) {
  const d = dice(seed);
  const sway = (y) => 24 + Math.sin(y / 46 + seed) * 7;
  return l(`M${sway(h)} ${h}${many(Math.floor(h / 30), (i) => `L${sway(h - i * 30).toFixed(1)} ${h - i * 30}`)}`, a, 3) + many(Math.floor(h / 24), (i) => g(`translate(${sway(h - i * 24 - 8).toFixed(1)} ${h - i * 24 - 8}) rotate(${i % 2 ? -52 + d(-8, 8) : -128 + d(-8, 8)})`, leaf(27 - i * 0.5, 7, i % 3 ? a : b)));
}
const star5 = (s, a, b) => p(`M${many(5, (i) => `${i ? "L" : ""}${(Math.sin((i * 72 * Math.PI) / 180) * s).toFixed(1)} ${(-Math.cos((i * 72 * Math.PI) / 180) * s).toFixed(1)}L${(Math.sin(((i * 72 + 36) * Math.PI) / 180) * s * 0.48).toFixed(1)} ${(-Math.cos(((i * 72 + 36) * Math.PI) / 180) * s * 0.48).toFixed(1)}`)}Z`, a, `stroke="${a}" stroke-width="3" stroke-linejoin="round"`) + c(0, 0, 2, b);
function duck(a, b, bill, eye, tie) {
  return p("M6 34C2 26 4 20 8 20C12 25 18 26 24 25C22 21 21 18 21 14C21 6 27 1 34 1C42 1 47 7 47 14C47 19 45 22 42 25C50 28 55 33 54 40C52 50 42 54 30 54C16 54 8 46 6 34Z", a) + p("M14 34C20 30 30 30 36 34C34 43 24 46 18 42C15 40 14 37 14 34Z", b) + p("M45 11L56 13.6C56 17 51 19 45.6 18Z", bill) + c(38, 11, 1.9, eye) + p("M24 25C30 28 37 28 42 25L43.4 28C37 31.6 29 31.6 22.6 28Z", tie);
}
