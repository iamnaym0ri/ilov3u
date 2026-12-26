// Outside, away from everyone: hills, woods, snow, sand.
import { c, cloud, dice, e, fir, g, gull, l, land, leaf, many, p, r, star, strewn } from "./draw.js";
import { back, bit, over } from "./parts.js";

/** A row of firs along a line: [x, foot, height]. */
const firs = (list, light, dark, trunk) => list.map(([x, y, h]) => g(`translate(${x} ${y})`, fir(h, light, dark, trunk)));
/** A daisy on its stem: foot at 0,0. */
const daisy = (h, petal, heart, stem, s = 1) => l(`M0 0Q${h * 0.1} ${-h * 0.5} 0 ${-h}`, stem, 1.6) + g(`translate(0 ${-h}) scale(${s})`, many(9, (i) => `<ellipse cx="0" cy="-5.2" rx="1.9" ry="4" fill="${petal}" transform="rotate(${i * 40})"/>`), c(0, 0, 2.6, heart));
const poppy = (h, a, b, stem) => l(`M0 0Q${-h * 0.12} ${-h * 0.5} 0 ${-h}`, stem, 1.5) + g(`translate(0 ${-h})`, p("M-8-3C-8-9-3-10 0-7C3-10 8-9 8-3C8 2 4 4 0 4C-4 4-8 2-8-3Z", a), p("M-4-1C-4-5 4-5 4-1C4 2 2 4 0 4C-2 4-4 2-4-1Z", b));
/** Blades of grass from 0,0. */
const blades = (seed, count, w, h, ink) => {
  const d = dice(seed);
  return many(count, () => {
    const [x, tall, lean] = [d(0, w), h * d(0.55, 1), d(-9, 9)];
    return p(`M${x - 1.8},0Q${x - 0.6 + lean * 0.3},${-tall * 0.6} ${x + lean},${-tall}Q${x + 1.6 + lean * 0.4},${-tall * 0.55} ${x + 1.8},0Z`, ink);
  });
};
/** An owl on its branch, feet at 0,0. */
const owl = (body, belly, eye, dark) => p("M-10-3C-13-12-12-22-9-27L-10.6-32L-5-29.4C-2-30.4 2-30.4 5-29.4L10.6-32L9-27C12-22 13-12 10-3C7 1-7 1-10-3Z", body) + p("M-6-3C-8-9-7-15-5-17H5C7-15 8-9 6-3C4-1-4-1-6-3Z", belly) + c(-4.2, -22.4, 4, eye) + c(4.2, -22.4, 4, eye) + p("M-1.4-20L0-16.6L1.4-20Z", dark);
const lids = (body) => c(-4.2, -22.4, 4.5, body) + c(4.2, -22.4, 4.5, body);

export const wild = {
  // A windmill, two rabbits in the grass, a bee with an errand.
  meadow: {
    sky: [["#cfe6f1", "#1f2b4a", 0], ["#e6f0ec", "#34406a", 44], ["#f8f3dc", "#5c5a7e", 72], ["#f8f3dc", "#5c5a7e", 100]],
    low: ["#c6dcaa", "#1f3a33"],
    c: { a: ["#ffffff", "#565f8c"], a2: ["#dbe8ee", "#48517e"], h1: ["#dde9c6", "#3c5a5c"], h2: ["#d2e4b8", "#2f4c4a"], h3: ["#c6dcaa", "#1f3a33"], tower: ["#fff6e8", "#b9aec0"], tower2: ["#ead9c6", "#958aa6"], cap: ["#cf4a55", "#a53d50"], sail: ["#a86a4b", "#d9c6c0"], cloth: ["#fffdf7", "#e9dfe4"], stem: ["#8fb273", "#3d6550"], stem2: ["#a8c78a", "#2e5344"], white: ["#ffffff", "#dcd9ec"], yolk: ["#f3b93f", "#e0b050"], red: ["#dd4f55", "#b5455a"], red2: ["#b93845", "#8f344c"], blue: ["#7f9fd6", "#7088c0"], fur: ["#c79f80", "#6b5a68"], fur2: ["#e6c9ae", "#8a7684"], bee: ["#f2b63c", "#e5b04e"], dark: ["#5a3530", "#1a1626"], wing: ["#ffffff", "#c9cdea"] },
    draw: () => [
      bit("top", 284, 74, 160, 50, g("translate(0 44)", cloud(140, "$a", "$a2")), "cross 130s -58s", { v: { from: -440, to: 170 } }),
      bit("top", 6, 168, 110, 36, g("translate(0 32)", cloud(96, "$a", "$a2", true)), "cross 190s -34s", { v: { from: -120, to: 440 } }),
      back(420, land([[-10, 146], [90, 116], [200, 150], [310, 122], [400, 92], [450, 100]], 420, "$h1"), g("translate(420 96)", p("M-9 4L-6-40H6L9 4Z", "$tower"), p("M1 4V-40H6L9 4Z", "$tower2"), p("M-7.6-40C-7-47 7-47 7.6-40Z", "$cap"), r(-2.4, -10, 4.8, 9, "$sail", 2.2), r(-1.8, -28, 3.6, 5, "$sail", 1.4))),
      bit("bottom", 384, 326, 72, 72, g("translate(36 36)", many(4, (i) => `<g transform="rotate(${i * 90 + 24})">${l("M0 0V-33", "$sail", 1.8)}${p("M1-9H9V-32H1Z", "$cloth")}${l("M1-15H9M1-21H9M1-27H9", "$tower2", 0.8)}</g>`), c(0, 0, 2.8, "$cap")), "turn 28s", { o: "50% 50%" }),
      back(330, land([[-10, 116], [100, 92], [220, 122], [330, 90], [450, 116]], 330, "$h2"), g("translate(60 190)", daisy(16, "$white", "$yolk", "$stem", 0.6)), g("translate(300 196)", daisy(14, "$white", "$yolk", "$stem", 0.55)), g("translate(352 176)", poppy(15, "$red", "$red2", "$stem"))),
      bit("bottom", 4, 148, 34, 46, rabbit("$fur", "$fur2", "$dark"), "breathe 5s", { o: "50% 100%", v: { s: 1.03 } }),
      bit("bottom", 8, 171, 12, 24, g("translate(7 24)", ear("$fur", "$fur2")), "flick 9s", { o: "58% 100%", v: { a: "-16deg" } }),
      bit("bottom", 24, 146, 34, 46, g("translate(33 0) scale(-1 1)", rabbit("$fur2", "$white", "$dark")), "breathe 5s -1.6s", { o: "50% 100%", v: { s: 1.03 } }),
      back(170, land([[-10, 22], [90, 34], [200, 8], [320, 36], [450, 12]], 170, "$h3")),
      bit("bottom", 384, 96, 60, 74, g("translate(30 74)", blades(3, 9, 26, 40, "$stem2"), g("translate(-12 0)", daisy(46, "$white", "$yolk", "$stem", 1.15)), g("translate(8 0)", daisy(62, "$white", "$yolk", "$stem", 1.3)), g("translate(22 2)", poppy(38, "$red", "$red2", "$stem"))), "gust 14s -2s", { o: "50% 100%", v: { a: "4deg" } }),
      bit("bottom", -8, 90, 60, 60, g("translate(26 60)", blades(5, 9, 28, 40, "$stem2"), g("translate(-6 0)", poppy(44, "$red", "$red2", "$stem")), g("translate(10 2)", daisy(34, "$white", "$yolk", "$stem", 1))), "gust 14s -.9s", { o: "50% 100%", v: { a: "4deg" } }),
      bit("bottom", 404, 174, 22, 18, g("translate(11 10)", e(-2.6, -5, 3, 4.4, "$wing", 'opacity=".85"'), e(2.6, -5.6, 3, 4.6, "$wing", 'opacity=".85"'), e(0, 0, 6.6, 4.4, "$bee"), l("M-1.6-4V4M2-3.8V3.8", "$dark", 1.7), c(5.4, -0.6, 1, "$dark")), ["visit 22s", "bob 1.4s"], { v: { to: -92, toy: 44, by: "-3px", a: "5deg" } }),
    ],
  },
  // A cabin with a light on, and two owls who saw you come in.
  cabin: {
    night: true,
    sky: [["#1f3a3e", 0], ["#35594f", 42], ["#57705a", 66], ["#76825c", 78], ["#76825c", 100]],
    low: "#0f2022",
    air: { kind: "fireflies", ink: ["#ffd978", "#fff6cf"] },
    c: { t1: "#4d6f5c", t1b: "#456655", t2: "#2f5049", t2b: "#284540", t3: "#1c3533", t3b: "#172d2c", g3: "#152a2a", g4: "#0f2022", wall: "#5b3a34", wall2: "#4a2e2c", log: "#6d4840", roof: "#2a2230", snowy: "#3b3140", lamp: "#ffcf7d", lamp2: "#ffe9b4", bark: "#142626", smoke: "#cfd6c0", star: "#fff6da", owl: "#6b4d45", belly: "#c9a583", eye: "#ffe2a0", dark: "#1a1a20", owlb: "#8a7a86", bellyb: "#d9ccd2" },
    draw: () => [
      over(300, strewn(71, 22, 440, 230, "$star", 0.5, 1.1), l("M452 118C420 122 396 122 352 112", "$bark", 5), l("M394 121C386 128 378 130 368 131M416 121C410 114 404 111 398 110", "$bark", 2.4), g("translate(366 131) rotate(160)", leaf(13, 4, "$t2")), g("translate(396 110) rotate(200)", leaf(12, 4, "$t2"))),
      bit("top", 366, 82, 26, 36, g("translate(13 35)", owl("$owl", "$belly", "$eye", "$dark"), c(-3.6, -22, 1.9, "$dark"), c(4.8, -22, 1.9, "$dark")), "bob 7s", { o: "50% 100%", v: { by: "0px", a: "1.6deg" } }),
      bit("top", 366, 82, 26, 36, g("translate(13 35)", lids("$owl")), "blink2 7s", { rest: 0 }),
      bit("top", 398, 84, 26, 36, g("translate(13 35) scale(.94)", owl("$owlb", "$bellyb", "$eye", "$dark"), c(-4.8, -22, 1.9, "$dark"), c(3.6, -22, 1.9, "$dark")), "bob 7s -2s", { o: "50% 100%", v: { by: "0px", a: "-1.8deg" } }),
      bit("top", 398, 84, 26, 36, g("translate(13 35) scale(.94)", lids("$owlb")), "blink2 7s -5.6s", { rest: 0 }),
      back(520, ...firs([[20, 250, 120], [70, 262, 96], [118, 256, 130], [166, 268, 100], [214, 262, 122], [262, 270, 94], [312, 260, 126], [362, 266, 104], [412, 254, 134]], "$t1", "$t1b", "$t2b"), land([[-10, 256], [110, 244], [240, 258], [350, 246], [450, 254]], 520, "$t1b"),
        ...firs([[-2, 300, 150], [46, 312, 118], [92, 318, 134], [150, 322, 104], [330, 322, 112], [384, 310, 142], [436, 302, 160]], "$t2", "$t2b", "$t3b"), p("M-10 300C60 316 160 324 240 322C320 322 400 312 450 300V520H-10Z", "$t2b"),
        // the cabin
        g("translate(214 338)", p("M58-66V-84H70V-58Z", "$wall2"), p("M-46 0V-36H46V0Z", "$wall"), l("M-46-7.2H46M-46-14.4H46M-46-21.6H46M-46-28.8H46", "$wall2", 1.1), p("M46 0V-36L78-44V-8Z", "$wall2"), p("M-54-33L-38-72H56L46-33Z", "$roof"), p("M46-33L56-72L86-42L78-37Z", "$snowy"), r(-34, -27, 17, 15, "$lamp", 1), l("M-25.5-27V-12M-34-19.5H-17", "$wall2", 1.4), r(12, -27, 17, 15, "$lamp", 1), l("M20.5-27V-12M12-19.5H29", "$wall2", 1.4), r(-9, -26, 13, 26, "$log", 1), c(1.4, -12, 1, "$lamp2"))),
      ...[0, 1, 2].map((i) => bit("bottom", 270, 264, 18, 18, c(9, 9, 8, "$smoke", 'opacity=".5"'), `rise 9s ${-i * 3}s`, { v: { by: "16px", up: "-74px", full: 0.5 }, rest: i ? 0 : 0.4 })),
      bit("bottom", 180, 193, 18, 16, r(0, 0, 18, 16, "$lamp2", 1) + l("M9 0V16M0 8H18", "$wall2", 1.4), "flicker 7s"),
      back(320, ...firs([[-8, 190, 190], [28, 206, 130], [404, 208, 136], [448, 192, 200]], "$t3", "$t3b", "$g4"), land([[-10, 180], [90, 196], [220, 176], [340, 200], [450, 184]], 320, "$g3"), land([[-10, 246], [120, 230], [260, 252], [450, 228]], 320, "$g4")),
    ],
  },
  // A tent, a fire, two cups on a log. The embers go where the smoke goes.
  camp: {
    night: true,
    sky: [["#14233f", 0], ["#22405a", 46], ["#3f6a6b", 74], ["#4b7670", 100]],
    low: "#0d1a26",
    air: { kind: "embers", ink: ["#ff9a4a", "#ffc56b", "#ffe9b0"], x: [6, 40] },
    c: { star: "#ffffff", moon: "#ffedc4", m1: "#2f5663", m2: "#254653", t1: "#1b3643", t1b: "#162d39", t2: "#112431", t2b: "#0e1e2a", g: "#13262f", g2: "#0d1a26", tent: "#e9883f", tent2: "#c9642f", tent3: "#ffc977", dark: "#5a2a24", log: "#6a4334", log2: "#8a5b43", ring: "#c79a6e", f1: "#f2622f", f2: "#ff9b38", f3: "#ffe08a", glow: "#ff9b4a", stone: "#3b4a56", cup: "#e4e9ea", cup2: "#d3485e", steam: "#dfe8e6" },
    draw: () => [
      over(420, strewn(81, 58, 440, 400, "$star", 0.5, 1.3), g("translate(398 98)", p("M9-14A16 16 0 1 0 15 7 13.6 13.6 0 0 1 9-14Z", "$moon"))),
      bit("top", 40, 74, 110, 60, comet2("$star"), "pass 41s -33s", { v: { from: -90, fromy: -40, to: 260, toy: 96 }, rest: 0 }),
      bit("top", 60, 110, 10, 10, star(5, 5, 4.8, "$star"), "twinkle 6s"),
      bit("top", 356, 176, 9, 9, star(4.5, 4.5, 4.2, "$star"), "twinkle 7s -3s"),
      back(480, p("M-10 230L60 150L120 214L190 120L262 220L330 166L450 250V480H-10Z", "$m1"), p("M-10 280L90 214L170 270L280 226L370 282L450 240V480H-10Z", "$m2"), ...firs([[10, 320, 140], [52, 330, 104], [96, 326, 120], [300, 330, 100], [346, 326, 128], [392, 322, 112], [432, 316, 150]], "$t1", "$t1b", "$t2b"), p("M-10 316C100 332 330 334 450 314V480H-10Z", "$t1b")),
      back(320, land([[-10, 150], [110, 170], [230, 160], [350, 172], [450, 150]], 320, "$g"),
        // the tent
        g("translate(330 186)", p("M-62 0L-6-72L54 0Z", "$tent"), p("M-6-72L54 0L74-10L8-76Z", "$tent2"), p("M-22 0L-6-60L12 0Z", "$tent3"), p("M-22 0L-6-60L-10 0Z", "$dark", 'opacity=".5"'), l("M-6-72L-9-80M-62 0L-74 5M74-10L88-2", "$tent2", 1.5))),
      bit("bottom", 36, 86, 150, 90, e(75, 45, 74, 44, "$glow", 'opacity=".13"') + e(75, 50, 50, 28, "$glow", 'opacity=".16"'), "flicker 3.4s"),
      back(150, g("translate(110 38)", p("M-26 4L22-7L25-1L-23 10Z", "$log"), p("M26 4L-22-7L-25-1L23 10Z", "$log2"), c(25, 6.6, 3.2, "$ring"), c(-25, 6.6, 3.2, "$ring"))),
      bit("bottom", 90, 116, 40, 52, p("M20 52C6 52 2 42 6 32C9 25 13 23 13 12C20 16 22 21 23 26C25 24 26 21 25.6 18C33 25 37 33 35 41C33 48 28 52 20 52Z", "$f1"), "flame 1.7s", { o: "50% 100%" }),
      bit("bottom", 97, 116, 26, 34, p("M13 34C4 34 1.6 27 4 20C6 15 9 14 10 6C16 11 17 15 17.6 18C22 21 24 26 22 30C20 33 17 34 13 34Z", "$f2"), "flame 1.3s -.5s", { o: "50% 100%" }),
      bit("bottom", 104, 116, 13, 18, p("M6.5 18C1 18 0 13 2.4 9.6C4 7 5.4 6 6 1C10 5 13 9 12 13.6C11 17 9 18 6.5 18Z", "$f3"), "flame 1.1s -.2s", { o: "50% 100%" }),
      back(118, land([[-10, 26], [100, 8], [230, 22], [340, 6], [450, 20]], 118, "$g2"), g("translate(30 18)", p("M-34 0C-35-9-32-12-28-12H22C27-12 28-8 27 0Z", "$log"), e(24, -6, 3.6, 6, "$ring"), g("translate(-14 -12)", r(-5, -10, 10, 10, "$cup", 1.6), l("M5-8C9-8 9-3 5-3", "$cup", 1.6)), g("translate(4 -12)", r(-5, -10, 10, 10, "$cup2", 1.6), l("M-5-8C-9-8-9-3-5-3", "$cup2", 1.6)))),
      bit("bottom", 11, 122, 10, 12, l("M5 12C1 8 9 5 5 0", "$steam", 1.6, 'opacity=".7"'), "rise 5s", { v: { by: "3px", up: "-22px", full: 0.7 }, rest: 0.5 }),
      bit("bottom", 29, 122, 10, 12, l("M5 12C9 8 1 5 5 0", "$steam", 1.6, 'opacity=".7"'), "rise 5s -2.4s", { v: { by: "-3px", up: "-22px", full: 0.7 }, rest: 0.5 }),
    ],
  },
  // The first snow: two red birds on a branch, a village with its lamps lit.
  snow: {
    sky: [["#d3dfea", "#1b2745", 0], ["#e3eaf0", "#2b3a5e", 42], ["#f5efea", "#4c5276", 76], ["#f5efea", "#4c5276", 100]],
    low: ["#fbfdfe", "#3a4a70"],
    air: { kind: "snow", ink: ["$flake", "$flake2"] },
    c: { flake: ["#ffffff", "#f4f7ff"], flake2: ["#fafdff", "#c9d6ee"], bark: ["#8d7672", "#141b30"], top: ["#ffffff", "#93a5c9"], red: ["#d33f51", "#c8465a"], red2: ["#a92f43", "#96364c"], beak: ["#f0a33e", "#e0a04a"], dark: ["#4a2230", "#191426"], brown: ["#b98268", "#8d6a6a"], brown2: ["#96634f", "#6d5058"], h1: ["#e2eaf1", "#4e5f89"], h2: ["#eef3f7", "#4a5a82"], h3: ["#fbfdfe", "#3a4a70"], f1: ["#9db5b4", "#2f4663"], f2: ["#86a2a3", "#273a56"], cap: ["#ffffff", "#8b9dc4"], wall: ["#e9cdb8", "#39334f"], wall2: ["#d9b5a2", "#2f2a45"], lamp: ["#ffbe55", "#ffd283"], smoke: ["#ffffff", "#8d9abf"], trunk: ["#8d7672", "#1b2338"] },
    draw: () => [
      over(170, l("M452 104C420 116 384 122 332 118", "$bark", 5.4), l("M384 120C372 128 362 131 350 132M404 116C396 108 390 105 382 103", "$bark", 2.6), l("M449 100.6C420 112 386 118 340 115", "$top", 3), l("M382 124C372 129 364 130 354 130.4", "$top", 1.8)),
      bit("top", 346, 84, 38, 34, cardinal("$red", "$red2", "$beak", "$dark"), "hop 15s -4s", { v: { to: 6, up: 6 } }),
      bit("top", 388, 78, 38, 34, g("translate(38 0) scale(-1 1)", cardinal("$brown", "$brown2", "$beak", "$dark")), "bob 5s", { o: "50% 94%", v: { by: "0px", a: "2.4deg" } }),
      // the snow it shakes off
      bit("top", 361, 122, 8, 8, c(4, 4, 2.6, "$top"), "drop 15s -9.1s", { v: { by: "120px" }, rest: 0 }),
      back(480, land([[-10, 220], [100, 178], [220, 214], [330, 170], [450, 206]], 480, "$h1"), ...firs([[34, 232, 70], [60, 236, 52], [180, 236, 58], [330, 218, 62], [356, 222, 46], [404, 226, 76]], "$f1", "$f2", "$trunk"), ...[[34, 162], [404, 150], [180, 178], [330, 156]].map(([x, y]) => p(`M${x} ${y}L${x + 7} ${y + 16}Q${x + 2} ${y + 13} ${x} ${y + 17}Q${x - 3} ${y + 13} ${x - 7} ${y + 16}Z`, "$cap")),
        land([[-10, 262], [90, 238], [200, 266], [320, 236], [450, 262]], 480, "$h2"),
        ...[[96, 262, 1], [132, 268, 0.8], [272, 262, 0.92]].map(([x, y, s]) => g(`translate(${x} ${y}) scale(${s})`, p("M-15 2V-18L0-32L15-18V2Z", "$wall"), p("M15-18H24V2H15Z", "$wall2"), p("M-20-16L0-34L20-16L25-17L6-38L-3-38L-24-17Z", "$cap"), r(-9, -12, 6, 7, "$lamp", 0.8), r(3, -12, 6, 7, "$lamp", 0.8)))),
      ...[0, 1].map((i) => bit("bottom", 98, 248, 12, 12, c(6, 6, 5, "$smoke", 'opacity=".8"'), `rise 8s ${-i * 4}s`, { v: { by: "10px", up: "-46px", full: 0.75 }, rest: i ? 0 : 0.6 })),
      back(250, land([[-10, 60], [110, 82], [230, 58], [350, 86], [450, 62]], 250, "$h3"), g("translate(10 118)", fir(96, "$f1", "$f2", "$trunk"), p("M0-96L11-72Q3-76 0-70Q-4-76-11-72ZM-17-32Q-8-34 0-28Q9-34 17-32L20-26Q8-30 0-23Q-8-30-20-26Z", "$cap")), g("translate(430 122)", fir(120, "$f1", "$f2", "$trunk"), p("M0-120L14-90Q4-95 0-88Q-5-95-14-90ZM-22-40Q-10-43 0-35Q11-43 22-40L25-33Q10-38 0-29Q-10-38-25-33Z", "$cap")), land([[-10, 122], [120, 112], [250, 128], [450, 114]], 250, "$h3")),
    ],
  },
  // Two cactuses, arm in arm, and more stars than anywhere.
  desert: {
    night: true,
    sky: [["#1b1f45", 0], ["#3a2f68", 42], ["#774a72", 62], ["#b7676e", 74], ["#b7676e", 100]],
    low: "#2b1b3d",
    c: { star: "#ffffff", gold: "#ffe1a6", moon: "#ffe8c4", mesa: "#75466f", mesa2: "#653c68", d1: "#5c3763", d1b: "#6d416c", d2: "#472b55", d2b: "#543261", d3: "#2b1b3d", cac: "#2f3f55", cac2: "#3f556a", cacb: "#3b3a5e", cacb2: "#4f4d78", bloom: "#e8596c" },
    draw: () => [
      over(560, strewn(91, 110, 440, 540, "$star", 0.45, 1.25), strewn(92, 16, 440, 420, "$gold", 0.9, 1.7), c(396, 104, 15, "$moon"), c(391, 100, 2.4, "$gold"), c(400, 109, 3, "$gold")),
      bit("top", 30, 60, 110, 60, comet2("$star"), "pass 30s -24s", { v: { from: -90, fromy: -40, to: 300, toy: 110 }, rest: 0 }),
      bit("top", 62, 92, 16, 16, star(8, 8, 7.4, "$gold"), "twinkle 6s"),
      bit("top", 30, 142, 10, 10, star(5, 5, 4.8, "$star"), "twinkle 7s -3s"),
      bit("top", 356, 60, 10, 10, star(5, 5, 4.6, "$star"), "twinkle 5s -2s"),
      back(470, p("M-10 200V150L6 142H54L62 156L84 162V200ZM300 196V170L314 162H330L336 128H392L400 140L450 146V200Z", "$mesa"), p("M54 142L62 156L84 162V200H58ZM392 128L400 140L450 146V200H396Z", "$mesa2"), land([[-10, 196], [120, 184], [260, 206], [380, 188], [450, 196]], 470, "$d1"), p("M-10 214C90 190 150 214 260 226C190 230 90 226-10 240Z", "$d1b"),
        g("translate(92 262)", cactus("$cac", "$cac2", 1), c(0, -83, 3.6, "$bloom"), c(-3.6, -81, 2.4, "$bloom")), g("translate(134 268) scale(-1 1)", cactus("$cacb", "$cacb2", 0.82))),
      back(270, land([[-10, 70], [90, 52], [210, 82], [330, 46], [450, 72]], 270, "$d2"), p("M200 78C250 66 300 44 340 46C300 62 280 84 250 104C240 98 222 86 200 78Z", "$d2b"), land([[-10, 142], [130, 122], [280, 150], [450, 118]], 270, "$d3")),
      // A tortoise, in no hurry.
      bit("bottom", 214, 146, 34, 20, p("M5 14C5 6 11 2 17 2C23 2 28 6 28 14Z", "$d3") + p("M27 13C28 9 30 7 32.6 7.6C35 8.4 34.6 11.6 32 12L28 15Z", "$d3") + l("M9 13V18M24 13V18M5 13L1.6 15", "$d3", 3) + l("M11 9L15 5.4L20 5.6L23 9.4M15 5.4L16 11M20 5.6L19 11", "$d2b", 0.9), ["swell2 90s", "bob 1.9s"], { v: { far: 110, by: "-.8px", a: "1deg" } }),
    ],
  },
  // Mountains one behind the other, mist in the valleys, two birds over all of it.
  peaks: {
    sky: [["#f3e6d6", "#1f2a40", 0], ["#eee9e0", "#34455a", 40], ["#dfe7e6", "#56707a", 72], ["#dfe7e6", "#56707a", 100]],
    low: ["#dbe8e4", "#152732"],
    c: { sun: ["#fff8ea", "#ffe6bb"], ring: ["#fbeeda", "#3f5266"], m1: ["#cbd8da", "#48616f"], m1b: ["#bfcfd2", "#405866"], m2: ["#b7cbcd", "#38505f"], m2b: ["#aac1c4", "#304655"], m3: ["#b4cbc8", "#263c4a"], m3b: ["#a8c2bf", "#203441"], m4: ["#c6dad4", "#1b2f3b"], m5: ["#dbe8e4", "#152732"], snow: ["#fbf6ee", "#8fa6b2"], mist: ["#f1f2ec", "#5c7580"], bird: ["#6f8287", "#d6dfe0"], red: ["#d8475f", "#e2697c"], hut: ["#a2685a", "#2a2028"], lamp: ["#ffd083", "#ffcf7d"] },
    draw: () => [
      over(200, c(378, 96, 30, "$ring"), c(378, 96, 21, "$sun")),
      bit("top", 26, 78, 48, 26, g("translate(24 17)", gull(42, "$bird")), ["bob 6s", "swell2 52s"], { v: { by: "-7px", a: "4deg", far: 34 } }),
      bit("top", 76, 104, 34, 20, g("translate(17 13)", gull(29, "$bird")), ["bob 6s -1.6s", "swell2 52s -2.4s"], { v: { by: "-8px", a: "-5deg", far: 30 } }),
      back(700, peak([[-10, 250], [44, 190], [70, 206], [118, 122], [160, 176], [186, 160], [262, 262], [450, 300]], 700, "$m1", "$m1b"), p("M118 122L140 150L128 156L118 146L108 158L98 157Z", "$snow"),
        peak([[130, 330], [214, 250], [252, 268], [322, 158], [366, 214], [392, 196], [450, 250]], 700, "$m2", "$m2b"), p("M322 158L346 190L333 198L322 184L311 198L299 194Z", "$snow")),
      bit("bottom", -120, 300, 420, 70, mist(420, 60, "$mist"), "swell 34s", { v: { by: 90 } }),
      back(480, peak([[-10, 160], [60, 98], [96, 126], [150, 76], [236, 176], [320, 226], [450, 260]], 480, "$m2", "$m2b"), peak([[-10, 300], [120, 262], [250, 214], [318, 156], [372, 196], [410, 172], [450, 190]], 480, "$m3", "$m3b")),
      bit("bottom", 170, 196, 440, 70, mist(440, 58, "$mist"), "swell 28s -9s", { v: { by: -110 } }),
      back(300, land([[-10, 92], [100, 72], [220, 104], [330, 122], [450, 90]], 300, "$m4"), g("translate(58 80)", p("M-13 0V-12H13V0Z", "$hut"), p("M-17-11L0-24L17-11Z", "$red"), r(-3, -9, 6, 5.4, "$lamp", 0.6)), land([[-10, 176], [120, 194], [260, 164], [450, 188]], 300, "$m5")),
    ],
  },
  // A cherry branch: the wind asks for a few petals every now and then.
  petals: {
    sky: [["#fdf4ea", "#241a2c", 0], ["#fbeee6", "#33233a", 50], ["#f6e6df", "#4a3148", 100]],
    low: ["#e9dfd2", "#2b1f33"],
    air: { kind: "petals", ink: ["$p1", "$p2", "$p3"] },
    c: { bark: ["#7b5148", "#140c14"], bark2: ["#94685c", "#251722"], p1: ["#f8cdd0", "#d99bab"], p2: ["#ee9fab", "#b56a82"], p3: ["#fde6e2", "#ecc6cc"], heart: ["#c9405a", "#8f3450"], bud: ["#dd6a7d", "#a34e6a"], sun: ["#fce3d2", "#3e2a42"], h1: ["#eee3d8", "#3f2d44"], h2: ["#e6dccd", "#35263b"], h3: ["#e9dfd2", "#2b1f33"], bridge: ["#cf5f5c", "#8a3f52"], water: ["#dfe6e2", "#4a3f5e"], glint: ["#f7faf6", "#6a5d80"], roof: ["#a68e88", "#1f1626"] },
    draw: () => [
      over(700, c(340, 330, 120, "$sun")),
      bit("top", -46, 6, 210, 130, blossom(), "gust 13s", { o: "0% 10%", v: { a: "2.6deg" } }),
      bit("top", 338, 84, 140, 80, g("translate(140 0) scale(-1 1)", sprig()), "gust 13s -12.2s", { o: "100% 20%", v: { a: "-3.4deg" } }),
      back(460, land([[-10, 150], [90, 118], [190, 152], [300, 124], [450, 158]], 460, "$h1"), g("translate(76 150)", p("M-34 0C-20-3-16-10-14-14H14C16-10 20-3 34 0Z", "$roof"), p("M-24-14C-14-17-10-22-8-26H8C10-22 14-17 24-14Z", "$roof"), p("M-16-26C-8-29-4-34 0-44C4-34 8-29 16-26Z", "$roof")), land([[-10, 210], [120, 196], [280, 214], [450, 192]], 460, "$h2"), p("M-10 250C120 236 320 236 450 252V330H-10Z", "$water"),
        g("translate(0 26)", l("M150 262C196 222 252 222 298 262", "$bridge", 5), l("M150 250C196 208 252 208 298 250M170 238V246M196 224V234M224 219V229M252 224V234M278 238V246", "$bridge", 2))),
      bit("bottom", 40, 188, 90, 10, r(0, 2, 60, 2, "$glint", 1) + r(26, 7, 50, 2, "$glint", 1), "twinkle 7s"),
      bit("bottom", 320, 172, 90, 10, r(0, 2, 50, 2, "$glint", 1) + r(18, 7, 60, 2, "$glint", 1), "twinkle 9s -4s"),
      back(170, land([[-10, 30], [100, 14], [230, 34], [340, 12], [450, 28]], 170, "$h3")),
    ],
  },
};

const comet2 = (ink) => g("translate(100 40) rotate(22)", p("M0-1.5L-76-.3L0 1.5Z", ink, 'opacity=".5"'), p("M2-1L-36-.2L2 1Z", ink), star(0, 0, 6, ink));
function rabbit(fur, belly, dark) {
  return p("M6 46C3 36 6 27 13 25C10 22 9 16 13 13C19 10 26 13 27 19C28 23 26 25 24 26C31 29 33 38 30 46Z", fur) + p("M14 46C12 38 15 32 20 32C25 32 27 39 25 46Z", belly) + p("M17 14C14 8 14 2 17 0C20 2 21 8 20 13Z", fur) + c(21, 18.6, 1.1, dark) + p("M26.6 20.6L28 21.8L26 22.4Z", dark);
}
function ear(fur, inner) {
  return p("M-3 0C-6-8-5-17-1-22C3-17 4-8 3 0Z", fur) + p("M-1.4-3C-3-9-2.6-14-.8-17.6C1-14 1.6-9 1.2-3Z", inner);
}
function cardinal(red, deep, beak, dark) {
  return p("M2 32L8 21C9 12 14 7 21 5.4L24 0L27 6C31 8 32.6 11 32 14L38 15.6L32 18C32 26 26 30.6 18 30.6C13 30.6 10 29 8 26.4Z", red) + p("M9 23C14 16 21 17 24 20C21 27 14 28 8 26.4Z", deep) + p("M28 11C31 10.6 32.4 12 32 14C32 16.6 31 18 29 18C27.4 16 27 13 28 11Z", dark) + p("M31.6 13.4L38 15.6L31.8 17.6Z", beak) + c(27.4, 11.4, 1.1, dark) + l("M17 30.6V34M21 30.2V34", dark, 1.1);
}
function cactus(ink, light, s) {
  return g(`scale(${s})`, p("M-10 0V-70C-10-84 10-84 10-70V0Z", ink), p("M10-30H20C22-30 23-31 23-33V-50C23-58 34-58 34-50V-30C34-22 29-17 21-17H10Z", ink), p("M-10-22H-16C-18-22-19-23-19-25V-40C-19-47-29-47-29-40V-22C-29-14-24-10-17-10H-10Z", ink), l("M-4.4-4V-72M1.2-4V-76M6-34V-70M28.4-28V-51", light, 1.3));
}
function peak(points, floor, light, dark) {
  const line = points.map(([x, y]) => `${x},${y}`).join("L");
  // The shaded side: from every top down to the valley on its right, its inner edge broken like rock.
  const sides = points.map(([x, y], i) => {
    const [before, next] = [points[i - 1], points[i + 1]];
    if (!before || !next || before[1] <= y || next[1] <= y) return "";
    const [w, h] = [next[0] - x, next[1] - y];
    return p(`M${x} ${y}L${next[0]} ${next[1]}L${x + w * 0.62} ${y + h * 1.5}L${x + w * 0.44} ${y + h * 1.12}L${x + w * 0.2} ${y + h * 1.24}L${x + w * 0.16} ${y + h * 0.72}L${x - w * 0.06} ${y + h * 0.5}Z`, dark);
  });
  return p(`M${line}V${floor}H${points[0][0]}Z`, light) + sides.join("");
}
function mist(w, h, ink) {
  return p(`M0 ${h * 0.62}C${w * 0.1} ${h * 0.3} ${w * 0.2} ${h * 0.44} ${w * 0.3} ${h * 0.34}C${w * 0.42} ${h * 0.12} ${w * 0.56} ${h * 0.16} ${w * 0.66} ${h * 0.4}C${w * 0.8} ${h * 0.34} ${w * 0.92} ${h * 0.44} ${w} ${h * 0.66}C${w * 0.8} ${h * 0.92} ${w * 0.2} ${h * 0.94} 0 ${h * 0.62}Z`, ink, 'opacity=".66"');
}
const flower = (x, y, s, turn = 0) => g(`translate(${x} ${y}) rotate(${turn}) scale(${s})`, many(5, (i) => `<path d="M0-1C-6-4-7-11-3-14L0-12L3-14C7-11 6-4 0-1Z" fill="${i % 2 ? "$p1" : "$p3"}" transform="rotate(${i * 72})"/>`), many(5, (i) => `<path d="M0 0V-5.4" stroke="$heart" stroke-width=".9" stroke-linecap="round" transform="rotate(${i * 72 + 36})"/>`), c(0, 0, 1.9, "$heart"));
const bud = (x, y, turn) => g(`translate(${x} ${y}) rotate(${turn})`, l("M0 0V6", "$bark2", 1.2), p("M0 14C-4 12-4.6 7 0 4.6C4.6 7 4 12 0 14Z", "$bud"));
function blossom() {
  return [l("M0 14C40 26 80 34 118 58C140 72 152 78 172 82", "$bark", 5), l("M58 30C78 26 92 16 112 14M96 45C98 62 92 78 96 96M130 66C144 60 152 52 166 50", "$bark", 2.6), l("M4 12C40 22 78 31 112 52", "$bark2", 1.4), flower(64, 28, 1.05, 10), flower(112, 14, 0.9, 40), flower(96, 58, 1.15, -12), flower(128, 66, 1, 24), flower(166, 50, 0.82, 0), flower(24, 20, 0.9, 30), flower(94, 94, 0.95, 16), flower(38, 34, 0.7, -20), bud(172, 82, -40), bud(148, 74, 10), bud(82, 40, 14), bud(146, 58, 190)].join("");
}
function sprig() {
  return [l("M0 8C34 14 62 22 96 40", "$bark", 3.6), l("M44 17C56 12 64 8 76 8M66 25C68 36 64 46 66 56", "$bark", 2), flower(46, 18, 0.95, 8), flower(76, 8, 0.8, 34), flower(66, 52, 0.95, -8), flower(94, 38, 0.86, 20), flower(18, 11, 0.74, 0), bud(82, 32, 10), bud(56, 22, 0)].join("");
}
