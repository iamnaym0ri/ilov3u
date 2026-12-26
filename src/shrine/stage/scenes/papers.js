// Walls and papers: the quiet ones, light from a window and the desk's own things.
import { bird, c, dice, e, g, l, land, leaf, many, p, r, twig } from "./draw.js";
import { back, bit, over } from "./parts.js";

/** Light through a tall window, fallen slantwise on a wall: panes, two abreast. */
const panes = (x, y, wide, tall, rows, fill, gap = 13) => g(`matrix(1 .2 -.3 1 ${x} ${y})`, many(rows, (i) => many(2, (k) => r(k * (wide + gap), i * (tall + gap), wide, tall, fill, 3))));

export const papers = {
  // blush, everyone's first: morning light on a warm wall, a branch's shadow, two birds on it.
  lilac: {
    sky: [["#fff6ec", "#2f1c21", 0], ["#ffeee5", "#27161b", 46], ["#ffe2da", "#1f1116", 100]],
    c: { pane: ["#fffcf5", "#3b2631"], far: ["#fbe3d8", "#271419"], near: ["#f5cfc4", "#1c0e13"], bird: ["#eebaae", "#150a0e"] },
    air: { kind: "dust", ink: ["$bird", "$near"] },
    draw: () => [
      over(960, panes(262, -96, 124, 150, 6, "$pane")),
      bit("top", -34, 96, 170, 60, g("translate(0 20) rotate(20)", twig(168, 6, 46, 11, "$far")), "sway 9s -2s", { o: "0% 34%", v: { a: "1.6deg" } }),
      bit("top", -30, 30, 150, 50, g("translate(0 10) rotate(38)", twig(136, 6, 34, 8, "$near")), "sway 6s -1s", { o: "0% 20%", v: { a: "2.4deg" } }),
      // The branch the two of them sit on.
      bit("top", 300, 88, 150, 46, g("translate(150 6) rotate(171)", twig(142, 3, 26, 7, "$near", -0.05)), "sway 12s", { o: "100% 10%", v: { a: ".5deg" } }),
      bit("top", 356, 68, 32, 24, g("translate(16 23)", bird(19, "$bird")), "hop 14s -3s", { v: { to: -13, up: 7 } }),
      bit("top", 392, 64, 32, 24, g("translate(16 23) scale(-1 1)", bird(21, "$bird")), "bob 6s -1s", { o: "50% 100%", v: { by: "0px", a: "2.5deg" } }),
      bit("bottom", 318, 96, 180, 70, g("translate(180 60) rotate(204)", twig(190, 7, 50, 12, "$far")), "sway 9s -5s", { o: "100% 86%", v: { a: "1.4deg" } }),
      bit("bottom", 340, 60, 150, 60, g("translate(130 56) rotate(222)", twig(140, 6, 36, 9, "$near")), "sway 6s -3s", { o: "88% 94%", v: { a: "2.2deg" } }),
    ],
  },
  // A desk from above: a letter begun, two stamps, a paper plane that got away.
  cream: {
    sky: [["#f8ecd6", "#2c2320", 0], ["#f5e6cc", "#2a201e", 60], ["#f2e0c2", "#271d1c", 100]],
    low: ["#f2e0c2", "#271d1c"],
    c: { sheet: ["#fffaf0", "#3a2f2c"], sheet2: ["#fdf4e4", "#342a28"], edge: ["#ead5b4", "#1c1413"], line: ["#ecdcc4", "#4a3d39"], env: ["#f3d9b0", "#6b5141"], env2: ["#e9c896", "#5b4437"], env3: ["#fae8c9", "#7d6150"], wax: ["#cf3a50", "#b23c51"], wax2: ["#a92a40", "#8c2c40"], wax3: ["#e8697a", "#cf6474"], pen: ["#3f4a78", "#5c69a0"], pen2: ["#2f385f", "#475285"], gold: ["#dca648", "#c39443"], ink: ["#3f4a78", "#8c98cc"], stamp: ["#fffdf7", "#d9cdc4"], blue: ["#7fa3c9", "#58769a"], sun: ["#f2b84b", "#d29b41"], night: ["#4d4f86", "#4a4c80"], moon: ["#ffeac0", "#e8d3a8"], pencil: ["#e9a441", "#b98238"], pencil2: ["#cf8a2c", "#986a2c"], wood: ["#f1d3ac", "#b99b80"], lead: ["#5b3a34", "#1c1413"], era: ["#e07b85", "#a85a66"], clip: ["#b9a8a0", "#8f8088"], plane: ["#ffffff", "#ded4d0"], plane2: ["#b9c8d8", "#a8a1ad"], bug: ["#d8404f", "#b63f50"] },
    draw: () => [
      over(1000, g("rotate(2.4 220 400)", r(44, 40, 372, 960, "$edge", 3), r(42, 37, 372, 960, "$sheet2", 3)), g("rotate(-1.6 220 400)", r(28, 28, 380, 980, "$edge", 3), r(26, 25, 380, 980, "$sheet", 3), l(many(25, (i) => `M48 ${76 + i * 36}H386`), "$line", 1.2)),
        // the envelope, sealed
        g("translate(26 98) rotate(-14)", r(-46, -26, 94, 58, "$edge", 3), r(-47, -29, 94, 58, "$env", 3), p("M-47 27L-6-2H8L47 27C46 29 45 29 44 29H-44C-45 29-46 29-47 27Z", "$env2"), p("M-47-27C-46-29-45-29-44-29H44C45-29 46-29 47-27L6 6C2 9-2 9-6 6Z", "$env3"), p("M-9 3C-12-4-4-10 1-8C8-9 12-2 9 4C9 10 2 13-2 11C-8 12-11 8-9 3Z", "$wax"), p("M9 4C9 10 2 13-2 11C-8 12-11 8-9 3C-5 9 4 9 9 4Z", "$wax2"), p("M0 6C-5 2-4-3-1.4-3C-.4-3 0-2 0-1.4C0-2 .4-3 1.4-3C4-3 5 2 0 6Z", "$wax3")),
        // the pen, its cap beside it
        g("translate(398 100) rotate(-58)", r(-46, -5.4, 58, 11, "$pen", 5), r(-46, 0, 58, 5.4, "$pen2", 2.7), r(8, -5.8, 4, 11.6, "$gold"), p("M12-4.6H28C31-4 32-2 32 0C32 2 31 4 28 4.6H12Z", "$pen2"), p("M31-3.2L48 0L31 3.2Z", "$gold"), l("M36 0H46", "$pen2", 0.8), r(-34, -7.4, 24, 2.4, "$gold", 1.2))),
      // the two stamps, day and night
      back(230, g("translate(30 64) rotate(-8)", stamp("$blue"), c(0, 1, 8, "$sun"), many(8, (i) => `<path d="M0-13V-10.4" stroke="$sun" stroke-width="2" stroke-linecap="round" transform="translate(0 1) rotate(${i * 45})"/>`)), g("translate(46 118) rotate(6)", stamp("$night"), p("M4-9A10 10 0 1 0 9 5 8.4 8.4 0 0 1 4-9Z", "$moon")),
        g("translate(412 92) rotate(104)", r(-70, -6, 100, 12, "$pencil"), r(-70, 0, 100, 6, "$pencil2"), p("M30-6L48 0L30 6Z", "$wood"), p("M42-2L48 0L42 2Z", "$lead"), r(-80, -6, 10, 12, "$clip"), p("M-80-6H-86C-90-6-90 6-86 6H-80Z", "$era")), l("M376 190V166C376 158 388 158 388 166V194C388 206 370 206 370 194V170", "$clip", 2.4)),
      bit("top", 6, 146, 54, 34, g("translate(27 17) rotate(-10)", l("M-32 9C-54 20-84 18-96 4C-106-8-94-20-86-12C-76-2-96 14-124 8", "$ink", 1.3, 'stroke-dasharray="4 5" opacity=".6"'), p("M26-4L-22-14L-8 2Z", "$plane", 'stroke="$plane2" stroke-width=".8" stroke-linejoin="round"'), p("M26-4L-8 2L-12 13Z", "$plane2"), p("M26-4L-3 4L9 12Z", "$plane", 'stroke="$plane2" stroke-width=".8" stroke-linejoin="round"')), "glide 38s -30s", { v: { from: -90, to: 520 }, rest: 1 }),
      bit("bottom", 58, 176, 16, 14, g("translate(8 7) rotate(24)", ladybird("$bug", "$lead", "$plane")), "visit 27s", { v: { to: 46, toy: 36 } }),
    ],
  },
  // Milk running down a mint wall, and a slow sea of it below.
  mint: {
    sky: [["#d6efe0", "#1d322b", 0], ["#c9e8d6", "#20382f", 54], ["#bde0cb", "#243f35", 100]],
    low: ["#ffffff", "#54786a"],
    c: { milk: ["#fffefa", "#4d7062"], milk2: ["#e6f3ea", "#3e5d51"], milk3: ["#ffffff", "#54786a"], shade: ["#aad5bc", "#182a24"], leaf: ["#5fae85", "#3f7a5f"], leaf2: ["#479670", "#316650"], vein: ["#a9dcc0", "#5f9c80"], spot: ["#c4e4d0", "#27443a"] },
    draw: () => [
      over(200, p(DRIPS(4), "$shade"), p(DRIPS(0), "$milk"), l("M33 70V92M388 56V80M93 22V34", "$milk2", 4)),
      bit("top", 389, 88, 14, 20, p("M7 0C9 7 14 10 14 14A7 6.4 0 0 1 0 14C0 10 5 7 7 0Z", "$milk"), "drop 12s -2s", { o: "50% 0%", v: { by: "420px" }, rest: 0 }),
      bit("top", 35.5, 100, 13, 18, p("M6.5 0C8 6 13 9 13 12.6A6.5 6 0 0 1 0 12.6C0 9 5 6 6.5 0Z", "$milk"), "drop 17s -9s", { o: "50% 0%", v: { by: "460px" }, rest: 0 }),
      bit("top", 14, 128, 46, 34, mintLeaf("$leaf", "$leaf2", "$vein"), "sway 8s", { o: "10% 90%", v: { a: "4deg" } }),
      bit("bottom", -60, 0, 560, 262, land([[0, 40], [90, 16], [190, 44], [290, 18], [390, 42], [480, 14], [560, 38]], 262, "$milk2"), "swell 21s", { v: { by: 34 } }),
      bit("bottom", 30, 200, 52, 36, g("rotate(8 26 18)", mintLeaf("$leaf", "$leaf2", "$vein")), ["bob 6s", "swell2 46s"], { o: "50% 90%", v: { by: "-3px", a: "4deg", far: 34 } }),
      bit("bottom", 330, 196, 46, 32, g("scale(-.88 .88) translate(-46 0)", mintLeaf("$leaf2", "$leaf", "$vein")), ["bob 6s -2s", "swell2 46s -2s"], { o: "50% 90%", v: { by: "-3px", a: "-4deg", far: -30 } }),
      bit("bottom", -80, 0, 600, 206, land([[0, 20], [100, 42], [210, 14], [320, 40], [430, 16], [600, 38]], 206, "$milk"), "swell 16s -5s", { v: { by: -36 } }),
      bit("bottom", -60, 0, 560, 120, land([[0, 36], [120, 14], [240, 38], [370, 12], [560, 34]], 120, "$milk2"), "swell 12s", { v: { by: 28 } }),
      bit("bottom", -60, 0, 560, 74, land([[0, 16], [130, 32], [270, 10], [400, 30], [560, 14]], 74, "$milk3"), "swell 10s -3s", { v: { by: -24 } }),
    ],
  },
  // Something fizzy with two straws in it.
  peach: {
    sky: [["#ffe9d2", "#3b2222", 0], ["#ffdcbd", "#4a2a26", 44], ["#ffc9a4", "#5d342b", 100]],
    low: ["#ffc39c", "#5b322a"],
    air: { kind: "bubbles", ink: ["$bub", "$bub"], near: false, size: 0.9 },
    c: { bub: ["#ffffff", "#ffd7b0"], fizz: ["#fff3e2", "#8a4f3c"], glass: ["#fff6ea", "#6b3f35"], red: ["#d9465c", "#b04358"], red2: ["#bf3449", "#8b3247"], white: ["#fffdf7", "#e0cfc6"], lav: ["#a98fd8", "#8674b0"], lav2: ["#8f74c4", "#6d5b94"], rind: ["#f0883f", "#c06a35"], pith: ["#fff1da", "#e8c9a4"], pulp: ["#f9ab57", "#d9853f"], pulp2: ["#f39a44", "#c57434"], ice: ["#ffffff", "#c98f78"], ice2: ["#ffe6cf", "#8c5445"], deep: ["#ffc39c", "#5b322a"], deep2: ["#ffb98d", "#673a2f"] },
    draw: () => [
      over(960, many(70, (i) => { const d = dice(i + 900); return c(d(6, 434), d(40, 900), d(1, 2.6), "$fizz", 'opacity=".7"'); }), l("M-10 62C40 72 90 58 140 66S240 74 300 64S400 58 450 68", "$glass", 3), p("M-10 62C40 72 90 58 140 66S240 74 300 64S400 58 450 68V-100H-10Z", "$glass", 'opacity=".55"')),
      bit("top", 384, -90, 80, 340, straw("$red", "$red2", "$white", 330), "gust 14s", { o: "60% 45%", v: { a: "1.4deg" } }),
      bit("top", 414, -90, 80, 300, g("translate(30 0) rotate(9)", straw("$lav", "$lav2", "$white", 300)), "gust 14s -.7s", { o: "50% 45%", v: { a: "-1.8deg" } }),
      bit("top", 14, 42, 74, 74, slice(), ["bob 7s"], { o: "50% 50%", v: { by: "-5px", a: "7deg" } }),
      bit("bottom", 300, 160, 78, 78, g("rotate(12 39 39)", iceCube()), "bob 8s -2s", { v: { by: "-6px", a: "3deg" } }),
      bit("bottom", 18, 176, 66, 66, g("rotate(-16 33 33) scale(.84)", iceCube()), "bob 8s -5s", { v: { by: "-6px", a: "-4deg" } }),
      bit("bottom", 350, 60, 110, 110, g("scale(1.44)", slice()), "bob 9s -3s", { v: { by: "-5px", a: "-5deg" } }),
      back(120, land([[-10, 30], [110, 14], [230, 34], [350, 12], [450, 28]], 120, "$deep2"), land([[-10, 66], [120, 52], [260, 72], [450, 54]], 120, "$deep")),
      ...[[60, 13], [128, 17], [392, 15]].map(([x, t], i) => bit("bottom", x, 90, 9, 9, c(4.5, 4.5, 3.8, "$bub", 'opacity=".8"'), `rise ${t}s ${-i * 4}s`, { v: { by: "8px", up: "-520px", full: 0.9 }, rest: 0.6 })),
    ],
  },
  // Dots in rows, all but two: they would rather roll about together.
  dots: {
    sky: [["#dcebf5", "#1c283c", 0], ["#d3e5f2", "#1f2d44", 60], ["#c9deee", "#22324c", 100]],
    low: ["#c9deee", "#22324c"],
    c: { a: ["#f4f9fc", "#2f4261"], b: ["#bdd6e9", "#17212f"], c1: ["#f6e2c4", "#4f4a4e"], red: ["#dc4d62", "#cf5a6e"], red2: ["#ee8390", "#e48b98"], lav: ["#a78ddb", "#9c86cc"], lav2: ["#cdbbf0", "#c2b0e6"] },
    draw: () => {
      const spots = [];
      for (let j = 0; j < 23; j += 1) for (let i = 0; i < 8; i += 1) spots.push([i * 60 + (j % 2 ? 40 : 10), j * 46 - 78, j]);
      const away = ["70 14", "340 106", "40 60"];
      return [
        over(980, ...spots.filter(([x, y]) => !away.includes(`${x} ${y}`)).map(([x, y, j], i) => c(x + 1.6, y + 2.2, 11 + (j % 3), "$b", 'opacity=".55"') + c(x, y, 11 + (j % 3), i % 11 === 4 ? "$c1" : "$a"))),
        ...[[100, 106], [400, 60], [10, 152], [430, 198], [10, 290], [400, 428], [40, 612], [400, 704]].map(([x, y], i) => bit("top", x - 14, y - 14, 28, 28, c(14, 14, 12, "$a"), `breathe 7s ${(-i * 0.7).toFixed(1)}s`, { v: { s: 1.28 } })),
        bit("top", 24, 74, 32, 32, c(17, 18.4, 14, "$b") + c(16, 16, 14, "$red") + c(11.4, 11, 4, "$red2"), "roll 26s", { v: { to: 62, toy: 44 } }),
        bit("top", 58, 88, 28, 28, c(15, 16.2, 12, "$b") + c(14, 14, 12, "$lav") + c(10, 10, 3.4, "$lav2"), "roll 26s -.7s", { v: { to: 62, toy: 44 } }),
      ];
    },
  },
  // A picnic under a tree: the cloth, moving shade, a ladybird on her way to the cherries.
  gingham: {
    sky: [["#fffaf0", "#2b1b20", 0], ["#fff6e8", "#291a1f", 60], ["#ffeedd", "#27181d", 100]],
    low: ["#f9e4d6", "#35202a"],
    c: { check: ["#d95f50", "#a14a5a"], weave: ["#ffffff", "#ffffff"], fold: ["#c98f86", "#000000"], shade: ["#a9685f", "#0c0508"], cherry: ["#cf3148", "#b2384e"], cherry2: ["#a8233a", "#8b2b41"], shine: ["#f7a3ab", "#e08d99"], stem: ["#6f8f52", "#5d7a50"], leaf: ["#86ab62", "#5b7d55"], leaf2: ["#6f9650", "#4a6947"], bug: ["#cf3148", "#c04a5c"], dark: ["#4a2230", "#140a0e"], white: ["#ffffff", "#e9dde0"], crust: ["#d99a5c", "#94694a"], crust2: ["#bd7c43", "#77523c"], jam: ["#b8304a", "#8f3048"], plate: ["#ffffff", "#cbbfc4"], plate2: ["#e8e2df", "#a4979f"] },
    draw: ({ dark }) => {
      const k = dark ? 0.17 : 0.18;
      return [
        over(1010, ...Array.from({ length: 11 }, (_, i) => r(i * 44 - 10, -100, 22, 1110, "$check", 0, `opacity="${k}"`)), ...Array.from({ length: 26 }, (_, i) => r(-10, i * 44 - 100, 460, 22, "$check", 0, `opacity="${k}"`)), l(many(3, (i) => `M${120 + i * 130}-100C${108 + i * 130} 200 ${134 + i * 130} 520 ${118 + i * 130} 1010`), "$fold", 5, 'opacity=".07"')),
        bit("top", -70, -60, 330, 330, dapple(3, "$shade", dark ? 0.3 : 0.1), "sway 11s", { o: "0% 0%", v: { a: "2deg" } }),
        bit("bottom", 200, -20, 330, 330, g("rotate(180 165 165)", dapple(4, "$shade", dark ? 0.3 : 0.1)), "sway 13s -5s", { o: "100% 100%", v: { a: "2deg" } }),
        over(200, g("translate(38 84)", l("M0 18C2 2 12-12 30-20M28 22C30 6 32-8 30-20", "$stem", 2), g("translate(30 -20) rotate(-18)", leaf(30, 8, "$leaf"), p("M0 0Q12.6 8 30 0Z", "$leaf2")), c(0, 26, 12, "$cherry"), p("M8 17A12 12 0 0 1-8 35C2 36 10 28 8 17Z", "$cherry2"), l("M-6 23A7 7 0 0 1-2 19", "$shine", 2.4), c(27, 30, 12, "$cherry"), p("M35 21A12 12 0 0 1 19 39C29 40 37 32 35 21Z", "$cherry2"), l("M21 27A7 7 0 0 1 25 23", "$shine", 2.4))),
        bit("top", 402, 150, 24, 20, g("translate(12 10) rotate(-64)", ladybird("$bug", "$dark", "$white")), "visit 24s -2s", { v: { to: -44, toy: -64 } }),
        back(280, g("translate(28 176)", c(1, 3, 44, "$fold", 'opacity=".25"'), c(0, 0, 44, "$plate"), c(0, 0, 32, "$plate2"), c(0, 0, 30, "$plate"), g("rotate(-20)", p("M-20 14L0-24L20 14C10 20-10 20-20 14Z", "$crust"), p("M-13 9L0-15L13 9C6 13-6 13-13 9Z", "$jam"), l("M-10 0L6 10M-4-8L11 4M10 0L-6 10M4-8L-11 4", "$crust2", 2.2)))),
      ];
    },
  },
  // A mobile of paper hearts on red thread. Two of them always turn the same way.
  hearts: {
    sky: [["#fdf6ea", "#2a1a20", 0], ["#fbeee0", "#2b1b22", 56], ["#f8e4d6", "#2e1d25", 100]],
    low: ["#f3d6c8", "#241419"],
    c: { thread: ["#cf3a50", "#a83c50"], red: ["#d8475f", "#c04a60"], red2: ["#b93550", "#96364c"], lav: ["#b79fdd", "#8d7ab6"], lav2: ["#9b80c9", "#715f98"], gold: ["#f0bb55", "#c9983f"], gold2: ["#dc9f36", "#a87b30"], cream: ["#fffdf6", "#6b5058"], cream2: ["#ecd9c4", "#543d45"], sage: ["#a3c4a5", "#5f8268"], sage2: ["#86ad8a", "#4a6954"], p1: ["#f9e4d6", "#33212a"], p2: ["#f6ddce", "#2c1b23"], p3: ["#f3d6c8", "#241419"], rim: ["#fffaf2", "#4a343c"] },
    draw: () => {
      const hang = (x, y, s, a, b, time, from) => bit("top", x - 20 * s, y, 40 * s, 40 * s, l(`M${20 * s} ${-y - 90}V${9 * s}`, "$thread", 1.1) + g(`scale(${s})`, folded(a, b)), `sway ${time}s ${from}s`, { o: `50% ${-(y + 60)}px`, v: { a: "1.1deg" } });
      return [
        hang(22, 118, 0.8, "$gold", "$gold2", 11, -3), hang(58, 72, 1.16, "$red", "$red2", 9, 0), hang(98, 98, 0.62, "$sage", "$sage2", 8, -5), hang(420, 128, 0.84, "$red", "$red2", 10, -6), hang(384, 76, 1.12, "$lav", "$lav2", 9, -0.2), hang(342, 60, 0.6, "$cream", "$cream2", 8, -2),
        back(330, land([[-10, 90], [90, 60], [200, 96], [320, 64], [450, 92]], 330, "$rim"), land([[-10, 94], [90, 64], [200, 100], [320, 68], [450, 96]], 330, "$p1"), land([[-10, 158], [110, 184], [230, 150], [350, 180], [450, 160]], 330, "$rim"), land([[-10, 162], [110, 188], [230, 154], [350, 184], [450, 164]], 330, "$p2"), land([[-10, 252], [120, 232], [260, 258], [450, 236]], 330, "$rim"), land([[-10, 256], [120, 236], [260, 262], [450, 240]], 330, "$p3")),
        bit("bottom", 6, 196, 40, 40, g("rotate(-14 20 20) scale(.8)", folded("$cream", "$cream2")), "breathe 8s", { o: "50% 100%", v: { s: 1.05 } }),
        bit("bottom", 396, 180, 40, 40, g("rotate(16 20 20) scale(.8)", folded("$lav", "$lav2")), "breathe 8s -2s", { o: "50% 100%", v: { s: 1.05 } }),
      ];
    },
  },
  // The morning of a party, or the end of it: two balloons tied to each other.
  confetti: {
    sky: [["#fff7e8", "#28202a", 0], ["#fff0dc", "#2b222d", 56], ["#ffe8cf", "#2f2530", 100]],
    low: ["#f3d3ab", "#3a2c33"],
    air: { kind: "paper", ink: ["$red", "$gold", "$lav", "$sage"] },
    c: { red: ["#dc4d62", "#c45167"], red2: ["#b93550", "#96364c"], gold: ["#f3b944", "#cf9a42"], gold2: ["#dc9f36", "#a87b30"], lav: ["#a78ddb", "#8f7cba"], lav2: ["#8d70c6", "#6f5d98"], sage: ["#7db59a", "#5a8a75"], blue: ["#7fa9cf", "#5b7ea0"], cord: ["#b98a6a", "#6a5054"], shine: ["#ffffff", "#e6dbe2"], floor: ["#f7dcb8", "#372a31"], floor2: ["#f3d3ab", "#3a2c33"], knot: ["#cf3a50", "#c45167"] },
    draw: () => {
      const flags = ["$red", "$gold", "$lav", "$sage", "$blue"];
      const d = dice(77);
      return [
        over(200, l("M-10 26C60 86 130 78 176 58S300 44 340 66S420 84 450 40", "$cord", 1.8), ...[[8, 42, 24], [40, 62, 14], [74, 72, 4], [108, 74, -6], [330, 62, 10], [364, 76, 8], [398, 78, -8], [430, 60, -30]].map(([x, y, a], i) => g(`translate(${x} ${y}) rotate(${a})`, p("M-12-1H12L0 24Z", flags[i % 5]), r(-12.4, -2.4, 24.8, 3, flags[(i + 1) % 5])))),
        ...[[24, 104, "$gold", -1], [408, 116, "$sage", -4]].map(([x, y, ink, from]) => bit("top", x - 10, y, 20, 76, l(many(5, (i) => `${i ? "" : "M10 0"}C${i % 2 ? 0 : 20} ${i * 15 + 4} ${i % 2 ? 0 : 20} ${i * 15 + 11} 10 ${i * 15 + 15}`), ink, 3.4), `gust 12s ${from}s`, { o: "50% 0%", v: { a: "8deg" } })),
        bit("bottom", 344, 178, 84, 176, l("M46 58C52 100 40 130 48 174M36 78C30 112 44 140 48 174", "$cord", 1.3) + g("translate(28 40)", p("M0-34C18-34 26-20 24-6C22 10 10 22 0 28C-10 22-22 10-24-6C-26-20-18-34 0-34Z", "$lav"), p("M10-31C24-24 26-8 18 6C12 18 4 25 0 28C14 10 18-12 10-31Z", "$lav2"), p("M-4 27H4L6 33H-6Z", "$lav2"), l("M-15-14C-15-20-11-25-7-27", "$shine", 3.4)) + g("translate(56 28)", p("M0-28C16-28 24-15 22-2C20 12 9 22 0 28C-9 22-20 12-22-2C-24-15-16-28 0-28Z", "$red"), p("M9-25C22-18 24-4 16 8C10 18 4 24 0 28C13 12 16-8 9-25Z", "$red2"), p("M-4 27H4L6 33H-6Z", "$red2"), l("M-14-9C-14-15-10-20-6-22", "$shine", 3.2)), "sway 9s", { o: "57% 100%", v: { a: "2.4deg" } }),
        bit("bottom", 14, 170, 54, 140, l("M27 62C22 90 32 110 27 138", "$cord", 1.3) + g("translate(27 32)", p("M0-30C17-30 25-16 23-3C21 12 10 22 0 28C-10 22-21 12-23-3C-25-16-17-30 0-30Z", "$gold"), p("M9-27C23-20 25-5 17 8C11 18 4 24 0 28C13 12 17-9 9-27Z", "$gold2"), p("M-4 27H4L6 33H-6Z", "$gold2"), l("M-14-11C-14-17-10-22-6-24", "$shine", 3.2)), "sway 10s -4s", { o: "50% 100%", v: { a: "2.6deg" } }),
        back(250, land([[-10, 82], [120, 70], [260, 90], [450, 72]], 250, "$floor"), land([[-10, 150], [140, 162], [290, 144], [450, 158]], 250, "$floor2"), ...Array.from({ length: 46 }, (_, i) => { const [x, y, a] = [d(4, 436), 92 + d(0, 1) ** 1.4 * 140, d(0, 180)]; return g(`translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${a.toFixed(0)})`, i % 3 ? r(-4, -2, 8, 4, flags[i % 5], 0.8, 'opacity=".62"') : c(0, 0, 2.6, flags[i % 5], 'opacity=".62"')); }), p("M392 74L396 68L400 74L404 79H388Z", "$knot"), p("M41 82L45 88H37Z", "$gold2")),
      ];
    },
  },
};

/** Milk over the edge: [x, how far down], long at the sides, short where the name is; round ends, round arches. */
const DRIPS = (dy) => {
  const list = [[-14, 66], [42, 108], [100, 50], [160, 28], [220, 18], [280, 26], [338, 44], [396, 96], [454, 62]];
  const wide = 16;
  let d = `M-40-100V${66 + dy}H${-14 - wide}`;
  list.forEach(([x, y], i) => {
    const next = list[i + 1];
    d += `V${y + dy - wide}A${wide} ${wide} 0 0 0 ${x + wide} ${y + dy - wide}`;
    if (!next) return;
    const gap = (next[0] - x) / 2 - wide;
    const top = Math.min(y, next[1]) + dy - wide - 9;
    d += `V${top}A${gap} ${gap} 0 0 1 ${next[0] - wide} ${top}`;
  });
  return `${d}V-100Z`;
};
const mintLeaf = (a, b, vein) => g("translate(3 26) rotate(-28)", p("M0 0C4-14 20-18 44-2C22 14 6 12 0 0Z", a), p("M0 0C14-1 30-2 44-2C22 14 6 12 0 0Z", b), l("M0 0C14-1 28-2 40-2M12-1L17-8M22-1.6L27-8M12-1L17 5M22-1.6L27 4", vein, 1.1));
const straw = (a, b, white, len) => g("translate(44 0) rotate(11)", r(-7, -20, 14, len, white, 2), many(Math.ceil(len / 26), (i) => p(`M-7 ${i * 26 - 12}L7 ${i * 26 - 24}V${i * 26 - 12}L-7 ${i * 26}Z`, a)), r(4, -20, 3, len, b, 1, 'opacity=".35"'));
const slice = () => c(37, 37, 36, "$rind") + c(37, 37, 32, "$pith") + many(8, (i) => `<path d="M37 34.5L28.6 13.4C33.6 8.6 40.4 8.6 45.4 13.4Z" fill="${i % 2 ? "$pulp" : "$pulp2"}" stroke="${i % 2 ? "$pulp" : "$pulp2"}" stroke-width="2" stroke-linejoin="round" transform="rotate(${i * 45} 37 37)"/>`);
const iceCube = () => r(6, 6, 66, 66, "$ice", 13, 'opacity=".42"') + p("M19 6H59C66 6 72 12 72 19V59C72 66 66 72 59 72C64 50 60 26 19 6Z", "$ice2", 'opacity=".5"') + l("M15 30V22C15 18 18 15 22 15H30", "$ice", 3.4, 'opacity=".95"');
const stamp = (ink) => p(`M-20-24${many(7, () => "q2.86 4 5.72 0")}${many(8, () => "q-4 3 0 6")}${many(7, () => "q-2.86-4-5.72 0")}${many(8, () => "q4-3 0-6")}Z`, "$edge", 'transform="translate(1.4 2)" opacity=".7"') + p(`M-20-24${many(7, () => "q2.86 4 5.72 0")}${many(8, () => "q-4 3 0 6")}${many(7, () => "q-2.86-4-5.72 0")}${many(8, () => "q4-3 0-6")}Z`, "$stamp") + r(-14, -17, 28, 34, ink, 1.5);
const ladybird = (red, dark, white) => l("M-4-5L-6-8M0-6V-9M4-5L6-8M-4 5L-6 8M0 6V9M4 5L6 8", dark, 1.2) + c(6, 0, 4, dark) + c(8, -1.8, 0.8, white) + c(8, 1.8, 0.8, white) + e(-0.6, 0, 7.4, 6.4, red) + l("M-8 0H6", dark, 1) + c(-3, -3, 1.4, dark) + c(-3, 3, 1.4, dark) + c(2, -3.4, 1.2, dark) + c(2, 3.4, 1.2, dark);
function dapple(seed, ink, o) {
  const d = dice(seed);
  return `<g fill="${ink}" opacity="${o}">${many(64, () => { const [t, x] = [d(0, Math.PI / 2), d(20, 300) * d(0.5, 1)]; return `<path d="M0 0Q16-10 36 0Q16 10 0 0Z" transform="translate(${(Math.cos(t) * x).toFixed(0)} ${(Math.sin(t) * x).toFixed(0)}) rotate(${d(0, 360).toFixed(0)}) scale(${d(0.8, 1.35).toFixed(2)})"/>`; })}</g>`;
}
function folded(a, b) {
  return p("M20 36C-2 20 0 4 11 4C16 4 19 7 20 11Z", a) + p("M20 36C42 20 40 4 29 4C24 4 21 7 20 11Z", b);
}
