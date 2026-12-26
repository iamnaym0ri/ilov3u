// Among people: streets, trains, tents, a counter that is open late.
import { c, dice, e, fir, g, l, land, many, p, r, strewn } from "./draw.js";
import { back, bit, over } from "./parts.js";

/** A grid of windows; `lit` decides which are, by the dice. */
function windows(seed, x, y, across, down, wide, tall, gx, gy, on, off, lit = 0.3) {
  const d = dice(seed);
  return many(down, (j) => many(across, (i) => (d() < lit ? r(x + i * gx, y + j * gy, wide, tall, on, 0.8) : off ? r(x + i * gx, y + j * gy, wide, tall, off, 0.8) : "")));
}
const box = (x, top, w, floor, fill) => r(x, top, w, floor - top, fill);

export const town = {
  // The two tall houses at the sides: a window lights in one, and a moment later one answers in the other.
  city: {
    night: true,
    sky: [["#1f2650", 0], ["#363a70", 40], ["#5f4f86", 68], ["#8a5f8a", 100]],
    low: "#141833",
    c: { far: "#474680", mid: "#2f3264", midlit: "#a98a86", near: "#1d2149", edge: "#141833", rim: "#2a2f5f", dark: "#232855", lamp: "#ffd58a", glass: "#ffe9b8", moon: "#fff0cd", star: "#ffffff", red: "#f2596b", cloud: "#2b3163" },
    draw: () => [
      over(420, strewn(7, 40, 440, 330, "$star", 0.5, 1.2), g("translate(56 74)", p("M10-15A17 17 0 1 0 17 6 14.4 14.4 0 0 1 10-15Z", "$moon"))),
      bit("top", 334, 58, 6, 6, c(3, 3, 1.8, "$star"), "twinkle 5s"),
      bit("top", 118, 132, 6, 6, c(3, 3, 1.6, "$star"), "twinkle 7s -3s"),
      bit("top", 404, 168, 6, 6, c(3, 3, 2, "$star"), "twinkle 6s -4s"),
      bit("top", -20, 106, 480, 20, r(0, 9, 5, 2, "$star", 1) + c(6, 10, 1.7, "$red"), "pass 46s -6s", { v: { from: 0, to: 470, toy: -46 }, rest: 0 }),
      back(400,
        // far
        box(60, 150, 40, 400, "$far"), box(96, 176, 34, 400, "$far"), box(150, 134, 30, 400, "$far"), l("M165 134V108", "$far", 2), box(196, 168, 46, 400, "$far"), box(250, 146, 28, 400, "$far"), box(292, 182, 40, 400, "$far"), box(336, 140, 44, 400, "$far"),
        // middle
        box(36, 196, 58, 400, "$mid"), box(100, 226, 44, 400, "$mid"), p("M150 400V214L174 196L198 214V400Z", "$mid"), box(204, 240, 52, 400, "$mid"), box(262, 210, 40, 400, "$mid"), box(308, 232, 46, 400, "$mid"), box(360, 200, 60, 400, "$mid"),
        windows(3, 44, 206, 5, 9, 4, 6, 10, 14, "$midlit", null, 0.36), windows(4, 108, 238, 3, 8, 4, 6, 12, 14, "$midlit", null, 0.34), windows(5, 161, 226, 3, 9, 4, 6, 12, 14, "$midlit", null, 0.3), windows(6, 270, 222, 3, 9, 4, 6, 11, 14, "$midlit", null, 0.36), windows(8, 316, 244, 4, 7, 4, 6, 10, 14, "$midlit", null, 0.3), windows(9, 368, 212, 5, 9, 4, 6, 10, 14, "$midlit", null, 0.32),
        // near roofs, a water tank, a line of washing
        box(66, 292, 92, 400, "$near"), box(158, 312, 104, 400, "$near"), box(262, 286, 86, 400, "$near"), box(348, 306, 40, 400, "$near"),
        r(62, 288, 100, 6, "$rim"), r(258, 282, 94, 6, "$rim"), r(156, 308, 104, 5, "$rim"),
        g("translate(286 282)", l("M4 0L6-18M22 0L20-18M5-9H21", "$near", 2.2), r(1, -40, 24, 23, "$near", 2), p("M-2-39L13-50L28-39Z", "$near")),
        windows(12, 78, 306, 6, 7, 6, 8, 13, 17, "$lamp", "$dark", 0.12), windows(13, 170, 326, 7, 5, 6, 8, 13, 17, "$lamp", "$dark", 0.1), windows(14, 272, 300, 5, 7, 6, 8, 14, 17, "$lamp", "$dark", 0.12)),
      back(560,
        // the two tall houses, one at each side
        box(-4, 96, 46, 560, "$edge"), r(-4, 90, 51, 7, "$rim"), box(-4, 330, 58, 560, "$edge"), r(-4, 325, 63, 6, "$rim"), l("M20 90V56M12 66H28", "$edge", 2.4),
        box(396, 58, 50, 560, "$edge"), r(391, 52, 54, 7, "$rim"), box(384, 350, 60, 560, "$edge"), r(379, 345, 64, 6, "$rim"),
        windows(21, 5, 112, 2, 8, 11, 14, 17, 26, "$lamp", "$dark", 0.1), windows(22, 5, 344, 3, 7, 11, 14, 17, 27, "$lamp", "$dark", 0.14),
        windows(23, 404, 74, 2, 9, 11, 14, 17, 27, "$lamp", "$dark", 0.1), windows(24, 391, 364, 3, 7, 11, 14, 17, 27, "$lamp", "$dark", 0.16)),
      bit("bottom", 17, 504, 6, 6, c(3, 3, 2.6, "$red"), "blink 4s"),
      // a cat in the one, a plant in the other
      bit("bottom", 5, 382, 11, 14, r(0, 0, 11, 14, "$glass", 0.8) + p("M2.6 14C2.2 10.4 3.2 8.6 4.6 8L4.2 5L5.9 6.4H7.2L8.7 5L8.3 8.4C9.3 10.2 9.4 12.4 9.2 14Z", "$edge"), "lit 21s -2s"),
      bit("bottom", 421, 391, 11, 14, r(0, 0, 11, 14, "$glass", 0.8) + p("M3.4 14V10.4H7.8V14ZM5.6 10.4C2 8.6 2.4 5.6 2.6 4.4C4.4 5 5.4 6.6 5.7 8C6 5.6 7.4 4 9.2 3.6C9.4 6.4 8.4 9 6 10.4Z", "$edge"), "lit 21s"),
      bit("bottom", 22, 135, 11, 14, r(0, 0, 11, 14, "$glass", 0.8), "lit 26s -12s"),
      bit("bottom", 425, 128, 11, 14, r(0, 0, 11, 14, "$glass", 0.8), "lit 26s -10s"),
      bit("bottom", 104, 68, 6, 8, r(0, 0, 6, 8, "$glass", 0.8), "lit 17s -7s"),
      bit("bottom", 300, 75, 6, 8, r(0, 0, 6, 8, "$glass", 0.8), "lit 19s -3s"),
    ],
  },
  // The night train, from your seat: hills go by slowly, poles quickly, two cups on the table.
  train: {
    night: true,
    sky: [["#1a2547", 0], ["#2f3f70", 44], ["#5d5a8a", 72], ["#7d6a94", 100]],
    low: "#2a1a26",
    c: { star: "#ffffff", moon: "#ffefcd", h1: "#41497c", h2: "#323a69", h3: "#242b54", h4: "#1a2044", lamp: "#ffcf7d", wood: "#3c2632", wood2: "#543645", wood3: "#2a1a26", trim: "#b98a5c", curtain: "#8f2f45", curtain2: "#74263b", curtain3: "#a83d52", table: "#5d3d3c", table2: "#74504a", cup: "#fff2e2", cup2: "#e2cdbf", red: "#d3485e", tea: "#b86f3c", steam: "#efe3e6", pole: "#141937" },
    draw: () => {
      const hills = (seed, h, low, high, ink, more = "") => {
        const d = dice(seed);
        const half = Array.from({ length: 5 }, (_, i) => [i * 110, d(low, high)]);
        return land([...half, ...half.map(([x, y]) => [x + 550, y]), [1100, half[0][1]]], h, ink) + more;
      };
      const twice = (art) => art + g("translate(550 0)", art);
      return [
        over(420, strewn(101, 34, 440, 340, "$star", 0.5, 1.2), c(372, 106, 20, "$moon")),
        bit("bottom", 0, 0, 1100, 500, hills(4, 500, 40, 100, "$h1"), "cross 150s", { v: { from: 0, to: -550 } }),
        bit("bottom", 0, 0, 1100, 400, hills(9, 400, 20, 70, "$h2", twice([[70, 62], [84, 66], [300, 58], [420, 52], [436, 55]].map(([x, y]) => r(x, y, 4, 4, "$lamp", 0.6)).join(""))), "cross 84s", { v: { from: 0, to: -550 } }),
        bit("bottom", 0, 0, 1100, 346, hills(6, 346, 46, 76, "$h3", twice([[30, 70, 44], [58, 72, 34], [190, 74, 52], [222, 70, 38], [350, 70, 46], [470, 72, 40], [498, 70, 56]].map(([x, y, h]) => g(`translate(${x} ${y})`, fir(h, "$h3", "$h3", "$h3"))).join(""))), "cross 46s", { v: { from: 0, to: -550 } }),
        bit("bottom", 440, 180, 60, 420, r(27, 0, 5, 420, "$pole") + r(8, 26, 44, 5, "$pole", 1) + r(14, 48, 32, 4, "$pole", 1) + l("M12 26V18M29 26V18M47 26V18", "$pole", 3), "pass 23s -4s", { v: { from: 0, to: -520 }, rest: 0 }),
        // the window's frame and the curtains, tied back
        over(960, p("M-10-100H450V970H-10ZM14 -6V640C14 652 22 660 34 660H406C418 660 426 652 426 640V-6C426-18 418-26 406-26H34C22-26 14-18 14-6Z", "$wood", 'fill-rule="evenodd"'), l("M14-6V640C14 652 22 660 34 660H406C418 660 426 652 426 640V-6C426-18 418-26 406-26H34C22-26 14-18 14-6Z", "$trim", 2)),
        over(700, p("M-10-90H64C60 20 50 90 14 150L-10 156Z", "$curtain"), p("M12-90H34C32 20 24 90 4 150L-6 152Z", "$curtain2"), p("M46-90H56C52 20 42 90 16 146L10 149Z", "$curtain3"), p("M-10 150C4 146 12 146 17 144L19 154C12 158 0 160-10 160Z", "$trim"), p("M-10 158C0 158 8 157 13 155C26 260 24 460 18 700H-10Z", "$curtain"), p("M-4 158L6 157C15 260 13 460 8 700H-2Z", "$curtain2")),
        over(700, g("translate(440 0) scale(-1 1)", p("M-10-90H64C60 20 50 90 14 150L-10 156Z", "$curtain"), p("M12-90H34C32 20 24 90 4 150L-6 152Z", "$curtain2"), p("M46-90H56C52 20 42 90 16 146L10 149Z", "$curtain3"), p("M-10 150C4 146 12 146 17 144L19 154C12 158 0 160-10 160Z", "$trim"), p("M-10 158C0 158 8 157 13 155C26 260 24 460 18 700H-10Z", "$curtain"), p("M-4 158L6 157C15 260 13 460 8 700H-2Z", "$curtain2"))),
        back(262, r(-10, 0, 460, 270, "$wood"), r(-10, 0, 460, 3, "$trim"), r(-10, 116, 460, 160, "$wood3"), p("M-10 98H450V116H-10Z", "$table"), r(-10, 98, 460, 4, "$table2")),
        bit("bottom", 8, 162, 74, 46, mug("$cup", "$cup2", "$red", 22) + g("translate(38 6)", mug("$red", "$curtain2", "$cup", 22)), "jolt 9s", {}),
        bit("bottom", 14, 204, 12, 20, l("M6 20C1 14 11 9 6 1", "$steam", 1.8, 'opacity=".7"'), "rise 6s", { v: { by: "3px", up: "-26px", full: 0.6 }, rest: 0.5 }),
        bit("bottom", 52, 198, 12, 20, l("M6 20C11 14 1 9 6 1", "$steam", 1.8, 'opacity=".7"'), "rise 6s -3s", { v: { by: "-3px", up: "-26px", full: 0.6 }, rest: 0.5 }),
      ];
    },
  },
  // Open late: two lamps, two stools, one shake with two straws.
  diner: {
    night: true,
    sky: [["#17353c", 0], ["#1c4148", 60], ["#1f4a50", 100]],
    low: "#7c2233",
    c: { line: "#234c54", tile: "#1f464d", tile2: "#26555b", night: "#16203f", night2: "#24315c", win: "#80756c", win2: "#5d544f", b1: "#1f2a50", lamp: "#c33a50", lamp2: "#9c2c42", lampin: "#ffe3a8", cone: "#ffdf9a", cord: "#0e2429", neon: "#ff7f93", neon2: "#7fe0d8", off: "#2a5058", chrome: "#dfe6e4", chrome2: "#9fb0b2", red: "#a82f43", red2: "#8f2739", red3: "#7c2233", cream: "#fff3e2", cream2: "#e9d3c0", shake: "#f0a7a4", glass: "#cfe6e6", cherry: "#d8304c", straw: "#fff3e2", pie: "#d99452", pie2: "#b06a3a", head: "#fff0bf", tail: "#ff6a70" },
    draw: () => [
      over(980, l(many(10, (i) => `M${i * 44 + 22} 214V700`) + many(12, (i) => `M0 ${214 + i * 44}H440`), "$line", 1.4)),
      // the window on the street
      over(720, r(34, 262, 372, 280, "$win2", 26), r(34, 258, 372, 280, "$win", 26), r(44, 268, 352, 260, "$night", 18), p("M44 460H78V420H112V470H150V400H190V446H236V412H280V466H322V428H360V474H396V510C396 520 388 528 378 528H62C52 528 44 520 44 510Z", "$night2"), windowsAt("$lampin")),
      bit("top", 330, 494, 60, 16, r(4, 4, 44, 9, "$b1", 4) + r(14, 0, 24, 8, "$b1", 4) + c(47, 8, 2.6, "$head") + p("M48 8L60 5V12Z", "$head", 'opacity=".5"') + r(3, 6, 3, 3, "$tail", 1), "pass 31s -9s", { v: { from: -268, to: 6 }, rest: 0 }),
      over(1000, l("M52-90V66M388-90V66", "$cord", 2.4), ...[52, 388].map((x) => p(`M${x - 20} 92H${x + 20}L${x + 130} 1000H${x - 130}Z`, "$cone", 'opacity=".07"') + p(`M${x - 12} 92H${x + 12}L${x + 74} 1000H${x - 74}Z`, "$cone", 'opacity=".07"'))),
      ...[52, 388].map((x, i) => bit("top", x - 50, 60, 100, 130, e(50, 33, 11, 5, "$lampin") + p("M20 33C22 14 34 6 46 5V0H54V5C66 6 78 14 80 33Z", "$lamp") + p("M56 5C68 7 78 15 80 33H62C64 20 62 10 56 5Z", "$lamp2"), `sway 8s ${-i * 3}s`, { o: "50% -60%", v: { a: "1deg" } })),
      // the sign: a cup, and now and then its heart
      bit("top", 162, 322, 116, 74, l("M30 30H74V46C74 56 66 62 56 62H48C38 62 30 56 30 46ZM74 34C86 34 86 50 73 50M24 68H82", "$neon2", 3), "dim 19s", {}),
      bit("top", 162, 322, 116, 74, l("M52 24C40 15 42 5 48 5C51 5 52 8 52 9C52 8 53 5 56 5C62 5 64 15 52 24Z", "$neon", 3), "dim 19s -1.4s", {}),
      // the counter
      back(240, r(-10, 52, 460, 8, "$chrome", 0), r(-10, 60, 460, 4, "$chrome2"), r(-10, 64, 460, 180, "$red"), l(many(23, (i) => `M${i * 20 + 6} 64V240`), "$red2", 3), r(-10, 150, 460, 4, "$chrome2"), r(-10, 154, 460, 90, "$red3")),
      back(300, g("translate(40 112)", p("M-13-52H13L8 0H-8Z", "$glass", 'opacity=".45"'), p("M-11.6-46H11.6L7.4-4H-7.4Z", "$shake"), p("M-14-50C-16-60-6-64-2-62C2-68 14-64 14-50Z", "$cream"), c(0, -67, 4.4, "$cherry"), l("M1-71C2-75 4-77 7-78", "$cherry", 1.2), l("M-5-58L-14-86", "$lamp", 3), l("M6-58L14-88", "$straw", 3), r(-10, -2, 20, 4, "$chrome", 2), e(0, 0, 14, 3, "$chrome")),
        g("translate(396 112)", e(0, -2, 26, 4, "$chrome"), r(-3, -16, 6, 14, "$chrome2"), e(0, -17, 24, 4, "$chrome"), p("M-19-19L-14-31H17L19-19Z", "$pie2"), p("M-18-28C-14-36 14-36 20-28L18-26H-16Z", "$pie"), l("M-6-30L-3-33M4-31L7-33M12-29L15-31", "$pie2", 1.4))),
    ],
  },
  // A festival evening: lanterns over the street, two on their way up.
  lanterns: {
    night: true,
    sky: [["#251c42", 0], ["#4a2a55", 44], ["#8b4459", 76], ["#b9604f", 100]],
    low: "#1c1430",
    air: { kind: "lamps", ink: ["#ffb35c", "#ffe2a0", "#e8723f"] },
    c: { star: "#ffffff", cord: "#160f28", red: "#d8433f", red2: "#b2322f", or: "#f09a3e", or2: "#d27c2a", cream: "#ffe9bd", cream2: "#eccb92", rib: "#8a2526", ribo: "#b5661f", ribc: "#d1a56a", cap: "#3a1f2e", gold: "#ffd27a", glow: "#ffb35c", r1: "#4a2747", r2: "#331d3c", r3: "#1c1430", lit: "#ffcf7d", tass: "#ffd27a" },
    draw: () => {
      const lantern = (x, y, s, kind, time, from) => {
        const [a, b, rib] = { red: ["$red", "$red2", "$rib"], or: ["$or", "$or2", "$ribo"], cream: ["$cream", "$cream2", "$ribc"] }[kind];
        return bit("top", x - 28 * s, y, 56 * s, 84 * s, g(`scale(${s})`, c(28, 34, 28, "$glow", 'opacity=".13"'), l("M28-4V8", "$cord", 1.6), r(20, 7, 16, 5, "$cap", 1.6), e(28, 34, 21, 23, a), p("M28 11C46 11 49 24 49 34C49 44 46 57 28 57C40 50 42 18 28 11Z", b), l("M28 11C14 16 14 52 28 57M28 11C42 16 42 52 28 57M28 11V57", rib, 0.9), r(20, 56, 16, 4.6, "$cap", 1.6), l("M28 61V70M25 70V78M28 70V80M31 70V78", "$tass", 1.3)), `gust ${time}s ${from}s`, { o: "50% -4%", v: { a: "5deg" } });
      };
      return [
        over(420, strewn(111, 26, 440, 330, "$star", 0.5, 1.1), l("M-10 40C40 84 90 92 150 78M290 66C340 96 390 96 450 50", "$cord", 1.6)),
        lantern(28, 70, 0.92, "red", 12, -1), lantern(82, 85, 0.72, "or", 12, -0.4), lantern(406, 72, 0.96, "cream", 14, -3), lantern(354, 88, 0.7, "red", 14, -2.4),
        back(420, ...roofs()),
        bit("bottom", 86, 268, 10, 12, r(0, 0, 10, 12, "$lit", 1), "lit 23s -4s"),
        bit("bottom", 330, 256, 10, 12, r(0, 0, 10, 12, "$lit", 1), "lit 23s -2.4s"),
        back(158, r(-10, 44, 460, 120, "$r3"), p("M-10 44C40 34 90 40 130 46C200 34 280 36 330 46C380 36 420 38 450 44V60H-10Z", "$r3")),
      ];
    },
  },
  // The sweet shop: a striped awning, jars in a row, a sign that swings.
  candy: {
    sky: [["#fff6e6", "#2b2230", 0], ["#fdeedb", "#2f2635", 60], ["#fbe6d3", "#342a3a", 100]],
    low: ["#cfe3d6", "#253a39"],
    c: { red: ["#d9465c", "#a5394f"], red2: ["#bf3449", "#862f43"], white: ["#fffdf7", "#d9cbc6"], white2: ["#efe0cf", "#b3a4a6"], shade: ["#f0d9c2", "#221a28"], wall: ["#cfe3d6", "#253a39"], wall2: ["#bdd6c8", "#2e4745"], wood: ["#c58d5e", "#6a4c48"], wood2: ["#a87247", "#553b3b"], iron: ["#5b3a3e", "#120d16"], glass: ["#ffffff", "#8a9ab0"], lid: ["#d9465c", "#a5394f"], lid2: ["#8f74c4", "#6c5a9a"], lid3: ["#e0a03a", "#b07f38"], a: ["#e86a5e", "#b8584f"], b: ["#f3c04c", "#c99a44"], cc: ["#7fb89c", "#5a8a76"], d: ["#a98fd8", "#806cb0"], shine: ["#ffffff", "#c8d0e0"], sign: ["#fff3dc", "#4a3a46"], stick: ["#ead2b8", "#cfc3c0"] },
    draw: () => [
      over(960, l(many(10, (i) => `M${i * 48 + 4} 14V900`), "$shade", 1.2, 'opacity=".7"')),
      // the awning, up behind the clock
      over(60, r(-10, -100, 460, 104, "$white"), ...Array.from({ length: 6 }, (_, i) => r(i * 80 - 18, -100, 40, 104, "$red")), ...Array.from({ length: 12 }, (_, i) => p(`M${i * 40 - 18} 2H${i * 40 + 22}V8C${i * 40 + 22} 24 ${i * 40 - 18} 24 ${i * 40 - 18} 8Z`, i % 2 ? "$white2" : "$red2")), r(-10, 0, 460, 3, "$shade", 0, 'opacity=".5"')),
      over(120, l("M336 78H450M348 78V84M424 78V84", "$iron", 3), c(336, 78, 3, "$iron")),
      bit("top", 338, 82, 96, 52, l("M10 0V10M86 0V10", "$iron", 1.8) + r(0, 9, 96, 34, "$sign", 17, 'stroke="$red" stroke-width="2.4"') + g("translate(48 26)", p("M-14 0L-27-9C-29-3-29 3-27 9Z", "$red"), p("M14 0L27-9C29-3 29 3 27 9Z", "$red"), c(0, 0, 13, "$red"), p("M-9-9C-3-6 1 0 0 13C-4 13-8 11-10 8C-8 2-9-4-12-5C-11-7-10-8-9-9ZM3-12.6C9 -6 11 2 8 10C10 8 13 4 13 0C13-6 9-11 3-12.6Z", "$white")), "gust 12s -1s", { o: "50% 0%", v: { a: "4deg" } }),
      over(200, r(-10, 134, 78, 6, "$wood", 2), r(-10, 139, 78, 3, "$wood2", 1)),
      bit("top", 0, 60, 40, 90, lolly("$red", "$white", "$stick"), "gust 15s -4s", { o: "50% 100%", v: { a: "-5deg" } }),
      bit("top", 26, 72, 34, 76, g("scale(.8)", lolly("$d", "$white", "$stick")), "gust 15s -3.3s", { o: "50% 100%", v: { a: "-6deg" } }),
      over(200, p("M6 106H54L50 134H10Z", "$sign"), p("M42 106H54L50 134H40Z", "$white2"), r(4, 103, 52, 5, "$red", 2)),
      back(280, ...jarShelf(), r(-10, 150, 460, 190, "$wall"), l(many(12, (i) => `M${i * 40 + 2} 162V280`), "$wall2", 2), r(-10, 150, 460, 5, "$wall2")),
      // a sweet jumps
      bit("bottom", 192, 140, 14, 14, c(7, 7, 6, "$b") + l("M4 6C5 4 7 3.4 8 3.6", "$shine", 1.3), "hop 13s", { v: { to: 0, up: 22 } }),
    ],
  },
};

function mug(a, b, band, w) {
  return p(`M4 14H${w + 8}V38C${w + 8} 43 ${w + 4} 46 ${w} 46H12C8 46 4 43 4 38Z`, a) + p(`M${w} 14H${w + 8}V38C${w + 8} 43 ${w + 4} 46 ${w} 46H${w - 2}C${w + 1} 42 ${w + 1} 30 ${w} 14Z`, b) + l(`M4 21C-4 21-4 36 5 35`, a, 3) + r(4, 24, w + 4, 4, band);
}
const windowsAt = (ink) => [[84, 432], [94, 444], [160, 414], [172, 430], [160, 446], [246, 426], [258, 442], [334, 444], [344, 456]].map(([x, y]) => r(x, y, 4, 6, ink, 0.6, 'opacity=".7"')).join("");
/** Tiled roofs with turned-up eaves, two rows of them. */
function roofs() {
  const roof = (x, y, w, h, ink, body) => p(`M${x - w / 2 - 12} ${y - 3}C${x - w / 2 + 6} ${y - 4} ${x - w / 4} ${y - h * 0.6} ${x - w / 5} ${y - h}H${x + w / 5}C${x + w / 4} ${y - h * 0.6} ${x + w / 2 - 6} ${y - 4} ${x + w / 2 + 12} ${y - 3}L${x + w / 2 + 6} ${y + 3}H${x - w / 2 - 6}Z`, ink) + r(x - w / 2 + 6, y, w - 12, 300, body);
  const lights = (list) => list.map(([x, y]) => r(x, y, 10, 12, "$lit", 1, 'opacity=".8"')).join("");
  return [roof(74, 118, 110, 30, "$r1", "$r1"), roof(220, 132, 120, 28, "$r1", "$r1"), roof(366, 120, 116, 32, "$r1", "$r1"), roof(74, 84, 62, 26, "$r1", "$r1"), roof(16, 214, 120, 34, "$r2", "$r2"), roof(150, 226, 112, 30, "$r2", "$r2"), roof(292, 222, 120, 32, "$r2", "$r2"), roof(424, 208, 120, 36, "$r2", "$r2"), lights([[128, 248], [186, 250], [262, 246], [318, 262], [398, 236], [30, 240]]), roof(70, 306, 170, 34, "$r3", "$r3"), roof(250, 316, 160, 30, "$r3", "$r3"), roof(420, 304, 150, 34, "$r3", "$r3")];
}
function lolly(a, b, stick) {
  return r(18.6, 34, 3, 56, stick, 1.5) + c(20, 20, 19, a) + p("M20 20C20 12 28 6 36 10A19 19 0 0 1 39 20C32 14 24 14 20 20ZM20 20C28 20 34 28 30 36A19 19 0 0 1 20 39C26 32 26 24 20 20ZM20 20C20 28 12 34 4 30A19 19 0 0 1 1 20C8 26 16 26 20 20ZM20 20C12 20 6 12 10 4A19 19 0 0 1 20 1C14 8 14 16 20 20Z", b);
}
/** Jars on a shelf along the counter's back. */
function jarShelf() {
  const d = dice(8);
  const jar = (x, w, h, inks, lid) => {
    const sweets = many(Math.round((w * h) / 95), () => c(x + d(8, w - 8), 140 - d(6, h * 0.62), 5, inks[Math.floor(d(0, inks.length - 0.01))]));
    return r(x, 140 - h, w, h, "$glass", 8, 'opacity=".55"') + sweets + r(x + 5, 146 - h, 4, h - 18, "$shine", 2, 'opacity=".8"') + r(x + w * 0.12, 132 - h, w * 0.76, 10, lid, 3);
  };
  return [jar(8, 46, 58, ["$a", "$b"], "$lid"), jar(62, 40, 44, ["$cc", "$b"], "$lid2"), jar(110, 48, 64, ["$d", "$a"], "$lid3"), jar(228, 44, 50, ["$b", "$cc"], "$lid"), jar(282, 50, 62, ["$a", "$d"], "$lid2"), jar(388, 46, 56, ["$cc", "$a"], "$lid3"), r(-10, 140, 460, 7, "$wood"), r(-10, 146, 460, 4, "$wood2")];
}
