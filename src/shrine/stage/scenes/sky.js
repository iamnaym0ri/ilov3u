// Mostly sky: day, evening, night and further out.
import { bank, c, cloud, e, fir, g, gull, l, land, p, star, strewn } from "./draw.js";
import { back, bit, over } from "./parts.js";

/** A hot-air balloon, its basket's foot at 0,0: `a` and `b` its stripes, `s` its scale. */
const balloon = (s, a, a2, b, basket, rope) =>
  g(`scale(${s})`, l("M-7-9L-13-26M7-9L13-26M0-9V-24", rope, 1), p("M0-78C22-78 31-62 29-47C27-35 16-27 12-22H-12C-16-27-27-35-29-47C-31-62-22-78 0-78Z", a), p("M0-78C22-78 31-62 29-47C27-35 16-27 12-22H4C8-34 16-60 0-78Z", a2), p("M0-78C-13-70-15-44-7-22H7C15-44 13-70 0-78Z", b), p("M-12-22H12L10-18H-10Z", rope), p("M-7-9H7L6 0C6 1 5 1.6 4 1.6H-4C-5 1.6-6 1-6 0Z", basket));

/** A shooting star, its head at 100,0, its tail to the upper left. */
const comet = (ink) => g("translate(100 40) rotate(22)", p("M0-1.6L-84-.3L0 1.6Z", ink, 'opacity=".5"'), p("M2-1.1L-40-.2L2 1.1Z", ink), star(0, 0, 6.5, ink));
/** Two foxes from behind, side by side, their tails crossed: `s` their size, feet at 0,0. */
const foxes = (s, a, b, tip) =>
  g(
    `scale(${s})`,
    p("M-21 0C-23-10-20-17-15-20C-19-24-19-29-17-34L-12-29.6H-7L-2.4-34C-1-29-1-24-4.6-20C0-16 1-9 0 0Z", a),
    p("M21 0C23-9-1 0 21 0ZM1 0C0-10 2-17 7-20.4C3-24 3-30 5-35L10-30.4H15L19.6-35C21-30 21-25 17-20.6C22-17 23-9 22 0Z", b),
  );

export const sky = {
  // Morning over the clouds: two balloons, clouds at two speeds.
  clouds: {
    sky: [["#b9d9ee", "#212a50", 0], ["#d7e9f3", "#343a68", 40], ["#fbf0e4", "#5a4a72", 74], ["#fdeee2", "#5a4a72", 100]],
    low: ["#fff9f1", "#2f3259"],
    c: { a: ["#ffffff", "#6b6d9f"], a2: ["#dfeaf2", "#565a8c"], b: ["#eef4f7", "#4d5285"], b2: ["#cfe0ec", "#424778"], s0: ["#dce8ee", "#54568a"], s1: ["#e9eef0", "#4a4c7e"], s2: ["#f5f3ef", "#3b3e6c"], s3: ["#fff9f1", "#2f3259"], red: ["#d8475f", "#c94a62"], red2: ["#b93550", "#a5394f"], cream: ["#fff3e0", "#f2dcc4"], lav: ["#b79fdd", "#9d86c9"], lav2: ["#9b80c9", "#826cb2"], gold: ["#f4c25f", "#dba94e"], rope: ["#7a4a45", "#2a2038"], wood: ["#b9764a", "#8e5a3e"], gull: ["#6d8fae", "#aab0da"] },
    draw: () => [
      bit("top", 250, 250, 190, 60, g("translate(0 56)", cloud(180, "$b", "$b2", true)), "cross 190s -92s", { v: { from: -470, to: 220 } }),
      bit("top", 8, 176, 120, 50, g("translate(0 46)", cloud(112, "$b", "$b2")), "cross 170s -30s", { v: { from: -140, to: 450 } }),
      bit("top", 24, 64, 60, 88, g("translate(28 82)", balloon(1, "$red", "$red2", "$cream", "$wood", "$rope")), ["bob 9s", "swell2 70s"], { o: "46% 60%", v: { by: "-9px", a: "1.4deg", far: 16 } }),
      bit("top", 392, 118, 40, 60, g("translate(18 56)", balloon(0.62, "$lav", "$lav2", "$gold", "$wood", "$rope")), ["bob 9s -2.6s", "swell2 70s -6s"], { o: "46% 60%", v: { by: "-7px", a: "-1.6deg", far: -14 } }),
      back(360, bank(-20, 480, 96, 360, "$s0", 5, 74, 0.52)),
      bit("bottom", 286, 262, 230, 80, g("translate(0 76)", cloud(210, "$a", "$a2")), "cross 96s -52s", { v: { from: -540, to: 180 } }),
      bit("bottom", -70, 0, 580, 268, bank(0, 580, 74, 268, "$s1", 11, 66, 0.5), "swell 26s", { v: { by: 38 } }),
      bit("bottom", -90, 0, 620, 206, bank(0, 620, 66, 206, "$s2", 12, 58, 0.5), "swell 20s -6s", { v: { by: 44 } }),
      bit("bottom", -70, 0, 580, 132, bank(0, 580, 54, 132, "$s3", 13, 48, 0.5), "swell 15s -3s", { v: { by: -36 } }),
    ],
  },
  // The sun going down between the hills, two trees that have grown towards each other.
  sunset: {
    sky: [["#f9d3c4", "#2b2546", 0], ["#fbc9b0", "#54345a", 34], ["#fcd9ac", "#7f4559", 60], ["#ffe9bf", "#a85d5a", 74], ["#ffe9bf", "#a85d5a", 100]],
    low: ["#e7a28f", "#2a1a30"],
    c: { halo: ["#ffe0a8", "#8f4d5c"], halo2: ["#fff0c8", "#a85f5c"], sun: ["#fffaf0", "#f2b27a"], band: ["#fde3d3", "#7a4a68"], band2: ["#f6b9a4", "#6a3f60"], h1: ["#f3b99c", "#8a4a5a"], h2: ["#eeaf98", "#653a52"], h3: ["#eaa792", "#452a42"], h4: ["#e7a28f", "#2a1a30"], tree: ["#b96f6b", "#241527"], bird: ["#a65a62", "#f3c9a8"] },
    draw: ({ dark }) => [
      bit("top", 286, 96, 170, 20, g("translate(0 16)", cloud(150, "$band", "$band2", true)), "cross 160s -60s", { v: { from: -460, to: 180 } }),
      bit("top", 14, 178, 200, 20, g("translate(0 18)", cloud(176, "$band", "$band2", true)), "cross 230s -84s", { v: { from: -230, to: 430 } }),
      bit("top", 48, 88, 34, 18, g("translate(17 11)", gull(28, "$bird")), ["bob 4.6s", "swell2 44s"], { v: { by: "-6px", a: "4deg", far: 30 } }),
      bit("top", 80, 72, 28, 16, g("translate(14 10)", gull(20, "$bird")), ["bob 4.6s -1.4s", "swell2 44s -2s"], { v: { by: "-7px", a: "-5deg", far: 28 } }),
      bit("bottom", 80, 226, 280, 280, c(140, 140, 138, "$halo", 'opacity=".5"'), "breathe 8s", { v: { s: 1.05 } }),
      bit("bottom", 118, 264, 204, 204, c(102, 102, 100, "$halo2", 'opacity=".8"'), "breathe 8s -.9s", { v: { s: 1.04 } }),
      back(480, c(220, dark ? 126 : 114, dark ? 46 : 66, "$sun"),
        land([[-10, 150], [60, 118], [130, 152], [200, 176], [270, 160], [350, 120], [450, 146]], 480, "$h1"),
        land([[-10, 196], [90, 214], [190, 238], [290, 214], [380, 176], [450, 190]], 480, "$h2"),
        g("translate(394 176)", l("M0 2C-1-10 2-16 1-30M1-16C-4-21-8-22-11-28M1-20C5-25 7-26 9-30", "$tree", 2.2), e(-9, -34, 11, 9, "$tree"), e(6, -40, 13, 11, "$tree"), e(0, -30, 11, 8, "$tree")),
        g("translate(414 180) scale(-1 1)", l("M0 2C-1-9 2-14 1-26M1-14C-4-18-7-20-9-24", "$tree", 2), e(-6, -30, 10, 8, "$tree"), e(5, -33, 10, 9, "$tree")),
        land([[-10, 292], [70, 262], [170, 282], [280, 306], [370, 280], [450, 296]], 480, "$h3"),
        land([[-10, 376], [110, 396], [220, 368], [330, 384], [450, 356]], 480, "$h4")),
    ],
  },
  // A clear night. The stars at the top left are a secret: they spell something.
  stars: {
    night: true,
    sky: [["#161a3e", 0], ["#262758", 44], ["#4a3a72", 76], ["#5c4379", 100]],
    low: "#151633",
    c: { star: "#ffffff", gold: "#ffe3a0", line: "#8c8cc4", milk: "#3c3c78", milk2: "#4b4688", h1: "#332f5f", h2: "#24254c", h3: "#151633", fox: "#111129", fox2: "#17183a" },
    draw: () => [
      over(700, p("M470-90C380 60 330 150 250 250C180 340 60 420-20 520V400C70 320 130 270 190 180C250 90 300 10 350-90Z", "$milk", 'opacity=".5"'), p("M450-90C370 60 320 160 240 260C170 350 60 430-20 500V460C70 380 160 300 220 210C280 120 330 30 390-90Z", "$milk2", 'opacity=".42"'), strewn(31, 74, 440, 660, "$star", 0.5, 1.3), strewn(32, 14, 440, 600, "$gold", 0.9, 1.7),
        l("M52 68L30 83L52 98M68 70L78 64L88 70L86 79L77 82L88 86L90 95L80 101L68 97", "$line", 1, 'opacity=".8"')),
      ...[[52, 68, 2], [30, 83, 2.8], [52, 98, 2], [68, 70, 1.8], [88, 70, 2], [77, 82, 2.4], [90, 95, 2], [68, 97, 1.8]].map(([x, y, s], i) => bit("top", x - 6, y - 6, 12, 12, star(6, 6, s * 2.3, i % 3 ? "$star" : "$gold"), `twinkle 8s ${-8 + i * 0.32}s`)),
      bit("top", 60, 60, 110, 60, comet("$star"), "pass 34s -28s", { v: { from: -60, fromy: -40, to: 330, toy: 118 }, rest: 0 }),
      bit("top", 372, 92, 26, 26, star(13, 13, 12, "$gold"), "twinkle 6s -2s", { o: "50% 50%" }),
      back(330, land([[-10, 130], [80, 104], [180, 140], [280, 116], [370, 90], [450, 112]], 330, "$h1"), land([[-10, 190], [100, 206], [210, 170], [320, 196], [450, 176]], 330, "$h2")),
      bit("bottom", 196, 146, 52, 40, g("translate(25 37)", foxes(1, "$fox", "$fox", "$fox")), "breathe 7s", { o: "50% 100%", v: { s: 1.02 } }),
      bit("bottom", 188, 144, 30, 18, p("M30 13C22 17 11 18 5 13C1 9 3 3 8 3C8 8 14 11 30 8Z", "$fox"), "flick 13s", { o: "100% 60%", v: { a: "9deg" } }),
      back(150, land([[-10, 40], [120, 22], [220, 6], [330, 30], [450, 14]], 150, "$h3")),
    ],
  },
  // The big moon, with its rabbit, over a sea of cloud; two cranes on their way.
  moon: {
    night: true,
    sky: [["#222b56", 0], ["#3a4176", 46], ["#66588c", 82], ["#66588c", 100]],
    low: "#2f2e5e",
    c: { ring: "#c9c4e6", moon: "#fff1cf", sea: "#f3dba9", star: "#ffffff", crane: "#e9e4f6", cranedark: "#4a4680", s1: "#5d5a92", s2: "#4d4c83", s3: "#3e3d70", s4: "#2f2e5e" },
    draw: () => [
      over(420, strewn(41, 34, 440, 360, "$star", 0.5, 1.2)),
      bit("top", 312, 22, 156, 156, c(78, 78, 77, "$ring", 'opacity=".07"') + c(78, 78, 57, "$ring", 'opacity=".1"'), "breathe 9s", { v: { s: 1.06 } }),
      over(200, c(390, 100, 37, "$moon"), g("translate(390 100) scale(1.02)", p("M-4 22C-14 21-17 12-13 5C-16 2-16-3-13-6C-15-13-19-20-15-23C-11-24-9-16-7-9C-5-16-2-22 1-20C4-17-1-10-3-6C1-3 1 2-1 5C8 6 13 12 10 18C8 22 2 23-4 22Z", "$sea"), c(17, -12, 4, "$sea"), c(20, 6, 2.6, "$sea"))),
      bit("top", 30, 82, 66, 34, crane("$crane", "$cranedark", 1), ["bob 4s", "swell2 60s"], { v: { by: "-5px", a: "2deg", far: 40 } }),
      bit("top", 8, 114, 54, 28, crane("$crane", "$cranedark", 0.78), ["bob 4s -1.3s", "swell2 60s -3s"], { v: { by: "-6px", a: "-2deg", far: 38 } }),
      bit("top", 108, 178, 9, 9, star(4.5, 4.5, 4.4, "$star"), "twinkle 6s"),
      bit("bottom", -90, 0, 620, 330, land([[0, 70], [70, 34], [160, 72], [250, 30], [340, 66], [430, 28], [530, 70], [620, 40]], 330, "$s1"), "swell 30s", { v: { by: 46 } }),
      bit("bottom", -70, 0, 600, 262, land([[0, 50], [90, 76], [180, 36], [280, 74], [370, 32], [470, 70], [600, 40]], 262, "$s2"), "swell 23s -8s", { v: { by: -42 } }),
      bit("bottom", -80, 0, 620, 184, land([[0, 58], [80, 26], [180, 60], [280, 22], [390, 56], [500, 24], [620, 54]], 184, "$s3"), "swell 17s -4s", { v: { by: 40 } }),
      bit("bottom", -60, 0, 580, 110, land([[0, 30], [100, 52], [200, 20], [310, 48], [420, 18], [580, 44]], 110, "$s4"), "swell 13s", { v: { by: -34 } }),
    ],
  },
  // Curtains of light over the snow; by day the last pale ones of the morning.
  aurora: {
    sky: [["#dfe3f7", "#101b38", 0], ["#eceaf7", "#182c4c", 46], ["#f6efee", "#28415c", 78], ["#f3f4f3", "#28415c", 100]],
    low: ["#f7f9fa", "#1b2f47"],
    air: { kind: "snow", ink: ["$flake", "$flake"], near: false, size: 0.8 },
    c: { g1: ["#bfe8d4", "#2f8a78"], g2: ["#d6f1e2", "#49a894"], v1: ["#d5c8f0", "#5a4fa2"], v2: ["#e8dff8", "#8073c6"], p1: ["#f7d3d6", "#b0567f"], star: ["#c3c0df", "#ffffff"], m1: ["#cfd9e8", "#1a2f4a"], m2: ["#ffffff", "#6f8cae"], h1: ["#e6edf3", "#20384f"], h2: ["#f7f9fa", "#1b2f47"], f1: ["#a9c2c6", "#1c3a48"], f2: ["#93b0b6", "#132a38"], trunk: ["#9a8f94", "#0e1c28"], flake: ["#ffffff", "#dfe9f5"] },
    draw: ({ dark }) => [
      over(460, strewn(51, 34, 440, 400, "$star", 0.5, 1.2)),
      bit("top", -60, 4, 560, 250, curtain(560, [[0, 96], [120, 40], [250, 92], [390, 30], [560, 84]], 116, "$g1", "$g2", dark ? 0.5 : 0.75), ["swell 19s", "flicker 23s"], { v: { by: 40 } }),
      bit("top", -80, 92, 600, 260, curtain(600, [[0, 40], [130, 96], [290, 46], [430, 104], [600, 50]], 120, "$v1", "$v2", dark ? 0.52 : 0.7), ["swell 25s -9s", "flicker 29s -7s"], { v: { by: -46 } }),
      bit("top", -60, 236, 560, 220, curtain(560, [[0, 70], [140, 30], [290, 84], [420, 40], [560, 90]], 90, "$p1", "$p1", dark ? 0.42 : 0.6), ["swell 21s -4s", "flicker 19s -11s"], { v: { by: 36 } }),
      back(400, p("M-10 240L50 150L84 186L142 96L206 188L252 146L330 232L450 170V400H-10Z", "$m1"), p("M142 96L172 139L156 148L146 136L134 152L118 134ZM50 150L68 169L56 178L46 170L34 174ZM252 146L276 172L262 180L250 172L236 162ZM450 170L418 187L430 194L450 188Z", "$m2"),
        land([[-10, 262], [90, 232], [200, 262], [320, 238], [450, 256]], 400, "$h1")),
      back(330, ...[[14, 168, 66], [34, 176, 46], [428, 162, 74], [408, 174, 48]].map(([x, y, h]) => g(`translate(${x} ${y})`, fir(h, "$f1", "$f2", "$trunk"))), land([[-10, 178], [120, 160], [240, 190], [350, 166], [450, 176]], 330, "$h2")),
    ],
  },
  // Two planets that keep each other company; a small rocket now and then.
  orbit: {
    night: true,
    sky: [["#1a1738", 0], ["#282253", 50], ["#3d2c66", 100]],
    low: "#2f2558",
    c: { star: "#ffffff", gold: "#ffdf9a", orbit: "#5b4f92", a: "#a5565f", a2: "#ae6062", a3: "#87455a", spot: "#934a5a", b: "#a998e0", b2: "#c6b8f2", b3: "#8674c4", ring: "#f0d9b4", moon: "#f3e7cf", moon2: "#d8c7b6", hull: "#fff3e6", red: "#dc4a62", flame: "#ffb45c", glass: "#7fb3d6", dust: "#2b2358", dust2: "#3a2d68" },
    draw: () => [
      over(820, strewn(61, 70, 440, 820, "$star", 0.5, 1.2), strewn(62, 12, 440, 760, "$gold", 0.8, 1.5), l("M-40 860C-40 470 160 180 480 120", "$orbit", 1, 'stroke-dasharray="1 7"'), l("M-60 700C20 400 250 150 470 60", "$orbit", 1, 'stroke-dasharray="1 9" opacity=".7"')),
      bit("top", 356, 76, 76, 62, p("M10 40C4 45 2 49 4 51C9 56 34 45 52 33C70 21 78 10 74 6C71 3 64 5 56 9L58 12C64 9 68 9 69 10.6C71 13.6 62 22 47 31.6C31 42 14 48 10 46C8.6 45 9.6 43 12 41Z", "$ring") + c(38, 30, 21, "$b") + p("M17.4 26C28 30 46 26 57.6 23L59 31C46 34 30 37 17.6 34.4Z", "$b2") + p("M52 14.6A21 21 0 0 1 26 47C40 46 52 34 52 14.6Z", "$b3") + p("M14 48.6C24 47 38 40.6 50 32.8C60 26.2 67.6 19 69.4 14.4L73 13C68 23 52 34 44 39C31 47 14 53 6 51.8Z", "$ring"), "bob 11s", { v: { by: "-6px", a: "2.6deg" } }),
      bit("top", 62, 66, 14, 14, star(7, 7, 6.6, "$gold"), "twinkle 6s"),
      bit("top", 24, 128, 9, 9, star(4.5, 4.5, 4.4, "$star"), "twinkle 7s -3s"),
      bit("top", 402, 214, 10, 10, star(5, 5, 4.8, "$star"), "twinkle 8s -5s"),
      bit("top", 40, 40, 58, 40, g("translate(28 20) rotate(14)", p("M-24-3L-38 0L-24 3Z", "$flame"), p("M-22-7H2C12-6 20-3 24 0C20 3 12 6 2 7H-22Z", "$hull"), p("M12-4.6C17-3.4 21-1.6 24 0C21 1.6 17 3.4 12 4.6Z", "$red"), p("M-22-7L-29-12L-12-7ZM-22 7L-29 12L-12 7Z", "$red"), c(3, 0, 3, "$glass")), "pass 52s -40s", { v: { from: -110, fromy: 20, to: 430, toy: 150 }, rest: 0 }),
      back(330, p("M-20 120C100 60 330 70 460 150V330H-20Z", "$dust"), p("M-20 210C120 150 300 160 460 230V330H-20Z", "$dust2")),
      bit("bottom", -104, 96, 236, 236, c(118, 118, 116, "$a") + p("M8 84C60 104 160 92 228 78A116 116 0 0 1 233 104C160 122 60 128 2 112A116 116 0 0 1 8 84Z", "$a2") + p("M10 164C70 174 150 170 222 170A116 116 0 0 1 212 186C150 190 70 190 22 184Z", "$a2") + e(160, 58, 22, 8, "$spot") + e(196, 140, 13, 5, "$spot") + p("M196 34A116 116 0 0 1 76 226C170 220 222 130 196 34Z", "$a3", 'opacity=".55"'), "bob 14s -3s", { v: { by: "-5px", a: "-2deg" } }),
      // Its moon goes round it, slowly.
      bit("bottom", -156, 44, 340, 340, c(312, 82, 11, "$moon") + p("M318 73A11 11 0 0 1 306 91A11 11 0 0 0 318 73Z", "$moon2") + c(308, 79, 2, "$moon2"), "turn 90s", { o: "50% 50%" }),
    ],
  },
};

/** A curtain of light: a wavy band with folds, `tall` high, fading in three flat steps. */
function curtain(w, points, tall, body, fold, full) {
  const line = (dy, squeeze = 1) => points.map(([x, y]) => [x, y * squeeze + dy]);
  const wave = (list, first) => list.reduce((d, [x, y], i) => (i ? `${d}S${(x + list[i - 1][0]) / 2 + (x - list[i - 1][0]) * 0.22},${y} ${x},${y}` : `${first}${x},${y}`), "");
  const band = (from, to, ink, o) => p(`${wave(line(from), "M")}${wave(line(to).reverse(), "L")}Z`, ink, `opacity="${(o * full).toFixed(2)}"`);
  return band(0, tall, body, 0.3) + band(tall * 0.34, tall, body, 0.42) + band(tall * 0.66, tall, fold, 0.7) + band(tall * 0.92, tall, fold, 1);
}
/** A crane in flight to the right on a 66 x 34 sheet. */
function crane(ink, dark, s) {
  return g(`scale(${s})`, p("M4 22L22 18.6C28 17 34 17.4 40 18.4C46 19 51 15 55 12.6L66 11L56.6 14.6C52 19 47 23.4 40 24C33 24.6 27 22.8 22 21.4Z", ink), p("M30 19C24 12 20 6 9 1C20 2 34 6 42 19Z", ink), p("M9 1C14 4 17 7 20 10.6L14 7.6Z", dark), p("M34 19C38 12 44 7 54 4C48 9 45 14 42 20Z", ink, 'opacity=".72"'), l("M4 22L-2 24M5 23L0 26", ink, 0.9));
}
