// Indoors: where two people spend an evening doing nothing much.
import { c, dice, e, g, l, land, leaf, many, p, r, twig } from "./draw.js";
import { back, bit, over } from "./parts.js";

/** Books standing on a shelf from x to x + wide, their feet at y. */
function books(seed, x, y, wide, tall, inks, gap = 1) {
  const d = dice(seed);
  let at = x;
  let art = "";
  while (at < x + wide - 5) {
    const w = Math.min(d(6, 13), x + wide - at);
    const h = tall * d(0.68, 1);
    const ink = inks[Math.floor(d(0, inks.length - 0.01))];
    art += r(at, y - h, w - gap, h, ink, 1) + (d() > 0.45 ? r(at, y - h * 0.82, w - gap, 2, "$band") : "") + (d() > 0.6 ? r(at, y - h * 0.24, w - gap, 1.6, "$band") : "");
    at += w;
  }
  return art;
}
const armchair = (a, a2, a3, leg) => r(12, 88, 5, 12, leg, 1) + r(73, 88, 5, 12, leg, 1) + p("M16 14C16 4 26 0 45 0C64 0 74 4 74 14V70H16Z", a) + p("M22 16C22 8 30 6 45 6C60 6 68 8 68 16V58H22Z", a2) + p("M18 56H72V76H18Z", a3) + p("M4 48C4 40 18 40 18 48V84C18 90 16 92 12 92H8C5 92 4 90 4 86Z", a) + p("M72 48C72 40 86 40 86 48V86C86 90 85 92 82 92H78C74 92 72 90 72 84Z", a) + r(8, 74, 74, 18, a, 5);

export const rooms = {
  // The library after closing: a lamp left on, a book that can't decide.
  library: {
    night: true,
    sky: [["#24352f", 0], ["#2b3f37", 50], ["#2f443b", 100]],
    low: "#241a1c",
    air: { kind: "dust", ink: ["#e9c98c", "#b9a77c"] },
    c: { panel: "#2f463d", panel2: "#263a32", wood: "#4a3029", wood2: "#5f3f34", wood3: "#33211e", deep: "#1c1615", b1: "#8c3a40", b2: "#3f5f73", b3: "#b0803e", b4: "#54704f", b5: "#6d5684", b6: "#c9b48c", b7: "#7a4a35", band: "#e0b765", red: "#8c3540", red2: "#a34550", red3: "#772b37", blue: "#3f5878", blue2: "#4f6b8e", blue3: "#334a68", leg: "#1c1412", rug: "#5b3338", rug2: "#74454a", floor: "#33231f", floor2: "#241a1c", brass: "#d9a750", shade: "#f1c879", shade2: "#dca954", glow: "#ffd98a", cup: "#efe3d2" },
    draw: () => {
      const inks = ["$b1", "$b2", "$b3", "$b4", "$b5", "$b6", "$b7", "$b2", "$b1"];
      const tower = (x, seed) => r(x, -100, 58, 1100, "$deep") + many(12, (i) => books(seed + i, x + 5, -22 + i * 88, 48, 66, inks) + r(x, -22 + i * 88, 58, 7, "$wood2") + r(x, -15 + i * 88, 58, 3, "$wood3")) + r(x === -4 ? 50 : x, -100, 6, 1100, "$wood") + r(x === -4 ? 56 : x - 3, -100, 3, 1100, "$wood3");
      return [
        over(960, ...[0, 1, 2].map((i) => r(76 + i * 100, 20, 88, 260, "none", 4, 'stroke="$panel" stroke-width="3"') + r(76 + i * 100, 300, 88, 420, "none", 4, 'stroke="$panel" stroke-width="3"')), tower(-4, 40), tower(386, 60)),
        // the book that slides out a little, and goes back
        bit("top", 29, 90, 11, 64, r(0, 0, 11, 64, "$b3", 1) + r(0, 9, 11, 2.4, "$b6") + r(0, 48, 11, 2, "$b6") + r(3.4, 20, 4.2, 14, "$b6", 1), "hop 15s -2s", { v: { to: 0, up: 9 } }),
        bit("top", 392, 107, 40, 47, g("translate(20 47)", g("rotate(13)", r(-10, -44, 10, 44, "$b2", 1), r(-10, -36, 10, 2, "$band")), g("translate(10 0) rotate(13)", r(-10, -44, 9, 44, "$b1", 1), r(-10, -36, 9, 2, "$band"))), "breathe 9s", { o: "50% 100%", v: { s: 1 } }),
        back(330, r(-10, 208, 460, 130, "$floor"), r(-10, 203, 460, 8, "$wood3"), e(220, 262, 190, 34, "$rug"), e(220, 262, 172, 27, "none", 'stroke="$rug2" stroke-width="2.5"'),
          g("translate(70 142)", armchair("$red", "$red2", "$red3", "$leg")), g("translate(282 142)", armchair("$blue", "$blue2", "$blue3", "$leg")),
          r(212, 206, 4, 40, "$leg"), p("M196 246H232L226 250H202Z", "$leg"), e(214, 206, 24, 5, "$wood2"), p("M204 194H218V201C218 204 216 206 214 206H208C206 206 204 204 204 201Z", "$cup"), l("M218 196C223 196 223 203 218 203", "$cup", 1.6),
          r(256, 60, 3, 184, "$brass"), p("M242 246H274L268 241H248Z", "$brass")),
        bit("bottom", 186, 196, 144, 110, e(72, 48, 71, 54, "$glow", 'opacity=".07"') + e(72, 44, 48, 36, "$glow", 'opacity=".1"'), "flicker 9s"),
        bit("bottom", 236, 262, 44, 32, p("M12 0H31L43 31H0Z", "$shade") + p("M25 0H31L43 31H32Z", "$shade2"), "bob 7s", { o: "50% 0%", v: { by: "0px", a: ".6deg" } }),
        bit("bottom", 204, 142, 12, 18, l("M6 18C1 13 11 8 6 1", "$cup", 1.6, 'opacity=".7"'), "rise 6s", { v: { by: "3px", up: "-24px", full: 0.6 }, rest: 0.5 }),
        back(74, land([[-10, 14], [220, 8], [450, 14]], 74, "$floor2")),
      ];
    },
  },
  // Sunday, the kettle on. Two pans, always the same hooks.
  kitchen: {
    sky: [["#fdf3e2", "#2c2428", 0], ["#fbecd6", "#302629", 56], ["#f8e5ca", "#33282a", 100]],
    low: ["#ecd3b2", "#3b2b2a"],
    c: { tile: ["#dfe6d3", "#36413a"], tile2: ["#d0dbc2", "#3f4c43"], grout: ["#f3f1e3", "#2c3530"], rail: ["#b98457", "#6b4c42"], hook: ["#8a5a45", "#1c1416"], red: ["#d8475f", "#b0465a"], red2: ["#b93550", "#8e3548"], lav: ["#b79fdd", "#8876ae"], lav2: ["#9b80c9", "#6e5d93"], white: ["#fffaf0", "#cbbdb8"], copper: ["#d98a56", "#9a6348"], copper2: ["#bd6f40", "#7c4c3a"], inside: ["#f3c19a", "#6a4438"], face: ["#fffaf0", "#d6c9c0"], ink: ["#5b3230", "#2a1a1c"], counter: ["#c99767", "#6b4c40"], counter2: ["#b07f52", "#553a34"], cab: ["#ecd3b2", "#3b2b2a"], cab2: ["#dfc19b", "#483534"], knob: ["#b98457", "#8a6552"], kettle: ["#7fa596", "#4e6f64"], kettle2: ["#67907f", "#3f5c53"], steam: ["#ffffff", "#8d8488"], bread: ["#dba066", "#8f6646"], bread2: ["#c4854b", "#74503a"], leaf: ["#83ab78", "#4b6b50"], leaf2: ["#6b9665", "#3d5a45"], pot: ["#cf6e52", "#8a4c40"], lemon: ["#f3c94f", "#b8963f"] },
    draw: () => [
      // the rail with the pans, the clock
      over(200, r(-10, 72, 136, 5, "$rail", 2), l("M34 76V82M78 76V82M112 76V82", "$hook", 2), c(394, 104, 30, "$red"), c(394, 104, 25, "$face"), many(12, (i) => `<path d="M394 82V${i % 3 ? 84 : 86.6}" stroke="$ink" stroke-width="1.7" stroke-linecap="round" transform="rotate(${i * 30} 394 104)"/>`), l("M394 104L384 98M394 104L400 89", "$ink", 2.6)),
      bit("top", 393, 82, 2, 26, r(0.4, 0, 1.2, 26, "$red", 0.6), "tick 60s", { o: "50% 84.6%" }),
      over(200, c(394, 104, 2.6, "$ink")),
      bit("top", 13, 80, 42, 60, hangPan("$copper", "$copper2", "$inside", 24, 16), "gust 13s -2s", { o: "48% 2%", v: { a: "7deg" } }),
      bit("top", 57, 80, 42, 60, hangPan("$red", "$red2", "$white", 18, 13), "gust 13s -1.2s", { o: "48% 2%", v: { a: "7deg" } }),
      back(420, r(-10, 176, 460, 100, "$tile"), ...many2(6, 23, (j, i) => ((i + j) % 2 ? "" : p(`M${i * 20 - 10} ${176 + j * 20 + 10}L${i * 20} ${176 + j * 20}L${i * 20 + 10} ${176 + j * 20 + 10}L${i * 20} ${176 + j * 20 + 20}Z`, "$tile2"))), r(-10, 172, 460, 5, "$rail"),
        r(-10, 276, 460, 12, "$counter"), r(-10, 288, 460, 4, "$counter2"), r(-10, 292, 460, 140, "$cab"), ...[0, 1, 2, 3].map((i) => r(12 + i * 108, 306, 92, 130, "none", 4, 'stroke="$cab2" stroke-width="3"') + c(i % 2 ? 24 + i * 108 : 92 + i * 108, 330, 3.4, "$knob")),
        // herbs, a loaf, two lemons
        g("translate(412 276)", p("M-14-20H14L11 0H-11Z", "$pot"), r(-16, -24, 32, 6, "$pot", 2), g("translate(-4 -22) rotate(-104)", twig(40, 4, 15, 5, "$leaf", 0.05)), g("translate(3 -22) rotate(-70)", twig(36, 4, 14, 5, "$leaf2", 0.05)), g("translate(-6 -22) rotate(-134)", twig(28, 3, 13, 4.6, "$leaf2", 0.05))),
        g("translate(316 276)", p("M-34 0C-40-22-20-28 0-28C20-28 40-22 34 0Z", "$bread"), l("M-16-24C-18-17-16-11-12-7M0-26C-2-18 0-12 4-8M16-24C14-17 16-11 20-7", "$bread2", 2.4)), e(262, 268, 10, 8, "$lemon"), e(246, 270, 9, 7, "$lemon")),
      bit("bottom", 20, 144, 84, 74, kettle("$kettle", "$kettle2", "$ink", "$white"), "jolt 7s", { o: "50% 100%" }),
      ...[0, 1, 2].map((i) => bit("bottom", 98, 184, 16, 16, c(8, 8, 7, "$steam", 'opacity=".8"'), `rise 5.4s ${-i * 1.8}s`, { v: { by: "14px", up: "-58px", full: 0.7 }, rest: [0.7, 0, 0][i] })),
    ],
  },
  // Rain on the window, the town gone soft behind it.
  rain: {
    night: true,
    sky: [["#22314a", 0], ["#2f4560", 46], ["#49596f", 100]],
    low: "#2b1f28",
    air: { kind: "rain", ink: ["#a9c2d9"] },
    c: { g1: "#e8b66c", g2: "#d9707a", g3: "#8fb7d6", g4: "#b79ad0", t1: "#2a3a55", t2: "#21304a", frame: "#4a343c", frame2: "#5e444c", frame3: "#33232b", drop: "#cfe0ee", sill: "#5e444c", sill2: "#74565c", wall: "#2b1f28", cup: "#fff0de", cup2: "#e2cbb9", red: "#d3485e", red2: "#ab3549", steam: "#e6e2ea", leaf: "#5f8a72", leaf2: "#4a7360", pot: "#b5624f", book: "#7d6fae", page: "#f3e7d6" },
    draw: () => {
      const drop = (x, y, len, time, from) => bit("top", x, y, 7, 11, p("M3.5 0C5 3.4 7 5.4 7 7.6A3.5 3.5 0 0 1 0 7.6C0 5.4 2 3.4 3.5 0Z", "$drop", 'opacity=".72"') + c(2.4, 7.6, 1, "$cup") + r(2.9, -46, 1.2, 44, "$drop", 0.6, 'opacity=".2"'), `slide ${time}s ${from}s`, { v: { by: len } });
      return [
        over(960, p("M-10 480H40V430H84V470H120V400H170V455H214V420H262V476H310V410H352V446H398V424H450V960H-10Z", "$t1"), p("M-10 560H60V520H110V556H188V500H236V548H300V516H360V560H450V960H-10Z", "$t2"),
          ...[[44, 120, 15, "$g3"], [92, 340, 20, "$g1"], [150, 470, 15, "$g2"], [200, 520, 22, "$g1"], [262, 490, 14, "$g4"], [330, 452, 18, "$g1"], [386, 500, 23, "$g2"], [30, 500, 17, "$g4"], [120, 580, 17, "$g3"], [290, 590, 20, "$g1"], [404, 380, 13, "$g3"]].slice(1).map(([x, y, s, ink]) => c(x, y, s, ink, 'opacity=".26"') + c(x, y, s * 0.72, ink, 'opacity=".24"')),
          many(60, (i) => { const d = dice(i + 500); return e(d(14, 426), d(-10, 640), d(0.8, 2.1), d(1, 2.6), "$drop", 'opacity=".34"'); })),
        bit("bottom", 70, 380, 50, 50, c(25, 25, 24, "$g1", 'opacity=".3"') + c(25, 25, 16, "$g1", 'opacity=".34"'), "dim 17s -3s"),
        bit("bottom", 318, 420, 40, 40, c(20, 20, 19, "$g3", 'opacity=".3"') + c(20, 20, 13, "$g3", 'opacity=".34"'), "dim 23s"),
        drop(48, 70, 210, 13, -2), drop(388, 40, 260, 17, -9), drop(20, 220, 300, 21, -13), drop(414, 250, 240, 15, -5), drop(104, 26, 150, 19, -16),
        // the frame: thin at the sides, a cross-bar behind the portrait
        over(960, r(-10, -100, 20, 1070, "$frame"), r(10, -100, 3, 1070, "$frame3"), r(430, -100, 20, 1070, "$frame"), r(427, -100, 3, 1070, "$frame3"), r(10, 356, 420, 13, "$frame"), r(10, 369, 420, 3, "$frame3"), r(10, 356, 420, 2.4, "$frame2")),
        back(196, r(-10, 0, 460, 12, "$sill2"), r(-10, 12, 460, 12, "$sill"), r(-10, 24, 460, 5, "$frame3"), r(-10, 29, 460, 180, "$wall")),
        back(280, g("translate(410 84)", p("M-15-24H15L11 0H-11Z", "$pot"), r(-17, -28, 34, 7, "$pot", 2), ...[-100, -66, -132, -84, -40, -150].map((a, i) => g(`translate(0 -26) rotate(${a})`, l("M0 0H20", "$leaf2", 1.6), g("translate(16 0)", leaf(24 - i * 1.4, 9, i % 2 ? "$leaf" : "$leaf2"))))), g("translate(330 84)", r(-34, -9, 68, 9, "$book", 1.5), r(-31, -7.4, 65, 5.8, "$page"), r(-30, -16, 60, 7, "$red2", 1.5), r(-27, -14.6, 57, 4.2, "$page"))),
        back(280, g("translate(20 36)", mugOf("$cup", "$cup2", "$red")), g("translate(62 36)", mugOf("$red", "$red2", "$cup"))),
        bit("bottom", 34, 244, 12, 22, l("M6 22C0 15 12 9 6 1", "$steam", 1.9, 'opacity=".7"'), "rise 6s", { v: { by: "4px", up: "-30px", full: 0.62 }, rest: 0.55 }),
        bit("bottom", 76, 244, 12, 22, l("M6 22C12 15 0 9 6 1", "$steam", 1.9, 'opacity=".7"'), "rise 6s -2.8s", { v: { by: "-4px", up: "-30px", full: 0.62 }, rest: 0.55 }),
      ];
    },
  },
  // Three in the afternoon. The cat has the best place, as agreed.
  nap: {
    sky: [["#f6ecd9", "#2a2530", 0], ["#f4e7d2", "#2e2832", 60], ["#f1e2cb", "#312a34", 100]],
    low: ["#a9c3b4", "#24332f"],
    air: { kind: "dust", ink: ["$dust", "$dust"] },
    c: { dust: ["#e8bb74", "#cdb48c"], sun: ["#fff8e6", "#3b3440"], frame: ["#fffdf6", "#4a414c"], frame2: ["#e6d5bc", "#393240"], out: ["#cfe5ec", "#27375a"], out2: ["#dcebd9", "#32456a"], tree: ["#a9c9a0", "#2a4648"], tree2: ["#93b98f", "#223a3f"], shelf: ["#c58d5e", "#6a4c48"], shelf2: ["#a87247", "#553b3b"], cat: ["#eaa35c", "#b07748"], cat2: ["#d58842", "#8f5c39"], cat3: ["#fff1dc", "#cbb09a"], nose: ["#b5564f", "#7c3b3c"], line: ["#7a4530", "#3a2220"], leaf: ["#86ae7c", "#4a6a50"], leaf2: ["#6f9a69", "#3c5945"], pot: ["#d8745a", "#8e4f44"], sofa: ["#a9c3b4", "#24332f"], sofa2: ["#b9d0c2", "#2c3e39"], sofa3: ["#95b3a3", "#1c2926"], red: ["#d8475f", "#a5405a"], red2: ["#b93550", "#85324a"], lav: ["#b79fdd", "#7d6ca3"], lav2: ["#9b80c9", "#675789"], knit: ["#f6d9a8", "#6e5b42"], knit2: ["#e7c284", "#574733"] },
    draw: () => [
      // the window and what it lets in
      over(960, p("M60 300L-60 760H250L330 300Z", "$sun", 'opacity=".55"'), r(58, 232, 300, 330, "$frame2", 6), r(54, 228, 300, 330, "$frame", 6), r(66, 240, 276, 306, "$out"), p("M66 420C120 380 180 430 240 400C290 380 320 400 342 392V546H66Z", "$out2"), p("M66 470C100 430 150 470 190 452C240 428 300 470 342 440V546H66Z", "$tree"), p("M66 510C120 480 180 520 250 494C290 480 320 500 342 490V546H66Z", "$tree2"), r(200, 240, 8, 306, "$frame"), r(66, 386, 276, 8, "$frame"), r(46, 556, 316, 10, "$frame", 2), r(46, 566, 316, 4, "$frame2")),
      // the cat's shelf
      over(220, r(338, 128, 112, 8, "$shelf", 2), r(338, 134, 112, 3, "$shelf2", 1), p("M346 137V148L358 137ZM432 137V148L420 137Z", "$shelf2")),
      bit("top", 424, 122, 14, 74, p("M4 0C10 20 1 36 4 54C5 62 11 65 13 61C14.4 57 9 57 9.4 51C10 36 16 20 13 0Z", "$cat") + p("M4.6 45C5 40 6 36 7 32L12 34C10.8 38 10 42 9.6 46ZM4 55C5 62 11 65 13 61C13.6 59 12.6 58 11.4 57Z", "$cat2"), "flick 8s", { o: "56% 0%", v: { a: "-11deg" } }),
      bit("top", 338, 78, 98, 52, cat(), "breathe 4.6s", { o: "50% 100%", v: { s: "1.008 1.045" } }),
      bit("top", 343, 92, 40, 36, catHead(), "bob 4.6s -.5s", { o: "60% 90%", v: { by: "-1.2px", a: ".6deg" } }),
      bit("top", 366, 85, 12, 15, p("M1 15C0 8 3 3 8 0C11 5 12 10 11 15Z", "$cat") + p("M4 13C4 9 5.4 6 7.6 4C9 7 9.4 10 9 13Z", "$cat2"), "flick 11s -3s", { o: "50% 100%", v: { a: "13deg" } }),
      over(300, l("M44-90V52", "$line", 1.4)),
      bit("top", 6, 50, 78, 120, g("translate(38 6)", l("M0-6L-15 24M0-6L15 24", "$line", 1.2), ...[[-13, 34, 118], [12, 34, 60], [-4, 38, 96], [6, 38, 82], [-15, 30, 150], [15, 30, 28]].map(([x, y, a], i) => g(`translate(${x} ${y}) rotate(${a})`, twig(50 - i * 4, 4, 13, 5, i % 2 ? "$leaf" : "$leaf2", -0.14))), p("M-18 22H18C18 36 10 44 0 44C-10 44-18 36-18 22Z", "$pot")), "gust 15s", { o: "49% 0%", v: { a: "3deg" } }),
      // the sofa, a cushion each, one blanket
      back(230, p("M-10 230V60C-10 34 10 26 34 26H406C430 26 450 34 450 60V230Z", "$sofa"), p("M-10 230V60C-10 34 10 26 34 26H406C430 26 450 34 450 60V68C450 44 430 38 406 38H34C10 38-10 44-10 68Z", "$sofa2"), l("M220 40V130", "$sofa3", 2.4), p("M-10 134H450V230H-10Z", "$sofa2"), p("M-10 134H450V140H-10Z", "$sofa3"), l("M220 140V230", "$sofa3", 2.4),
        g("translate(48 96) rotate(-9)", p("M-32-30C-10-26 10-26 32-30C28-10 28 10 32 30C10 26-10 26-32 30C-28 10-28-10-32-30Z", "$red"), p("M32-30C28-10 28 10 32 30C10 26-10 26-32 30C0 22 20 4 32-30Z", "$red2")), g("translate(392 98) rotate(8)", p("M-32-30C-10-26 10-26 32-30C28-10 28 10 32 30C10 26-10 26-32 30C-28 10-28-10-32-30Z", "$lav"), p("M32-30C28-10 28 10 32 30C10 26-10 26-32 30C0 22 20 4 32-30Z", "$lav2")),
        p("M150 24H286C290 24 292 27 292 31L298 120H140L146 31C146 27 147 24 150 24Z", "$knit"), l(many(7, (i) => `M${158 + i * 21} 26L${150 + i * 23} 118`), "$knit2", 2), l(many(15, (i) => `M${142 + i * 11} 120V128`), "$knit2", 1.6)),
    ],
  },
};

const many2 = (rows, across, one) => Array.from({ length: rows }, (_, j) => Array.from({ length: across }, (_, i) => one(j, i)).join(""));
/** A pan on its hook: hung by the hole in its handle. */
function hangPan(a, a2, inside, long, round) {
  const y = long + round + 2;
  return l("M21 0V6", "$hook", 2) + r(18.4, 3, 5.2, long, "$hook", 2.6) + c(21, 7, 1.3, "$inside") + p(`M17 ${long - 2}H25L26 ${long + 6}H16Z`, a2) + c(21, y, round, a) + p(`M${21 + round * 0.6} ${y - round * 0.8}A${round} ${round} 0 0 1 ${21 - round * 0.6} ${y + round * 0.8}C${21 + round * 0.5} ${y + round * 0.7} ${21 + round} ${y - round * 0.1} ${21 + round * 0.6} ${y - round * 0.8}Z`, a2) + c(21, y, round * 0.72, inside, 'opacity=".32"') + l(`M${21 - round * 0.74} ${y - 1}A${round * 0.76} ${round * 0.76} 0 0 1 ${21 - round * 0.2} ${y - round * 0.72}`, "$white", 1.8, 'opacity=".75"');
}
function kettle(a, a2, ink, shine) {
  return l("M22 22C22 2 62 2 62 22", ink, 5) + p("M64 44L82 30L84 35L70 62Z", a2) + p("M12 66C6 40 22 24 42 24C62 24 78 40 72 66C70 71 66 74 60 74H24C18 74 14 71 12 66Z", a) + p("M56 27C74 34 76 52 72 66C70 71 66 74 60 74H48C62 66 66 46 56 27Z", a2) + p("M30 25C32 19 52 19 54 25Z", ink) + c(42, 17, 4, ink) + l("M22 50C22 42 26 36 32 33", shine, 3.4, 'opacity=".7"');
}
function mugOf(a, b, band) {
  return p("M0 14H34V42C34 46 31 48 27 48H7C3 48 0 46 0 42Z", a) + p("M25 14H34V42C34 46 31 48 27 48H20C26 42 27 28 25 14Z", b) + l("M34 21C43 21 43 37 34 37", b, 3.6) + p("M12 26C12 23 16 22 17 25C18 22 22 23 22 26C22 30 17 33 17 33C17 33 12 30 12 26Z", band);
}
function cat() {
  return p("M8 50C2 40 10 22 30 14C50 4 78 6 90 22C98 34 98 46 94 50Z", "$cat") + p("M54 8L58 22L62 8ZM70 10L70 24L77 14ZM84 18L80 30L90 26Z", "$cat2") + p("M62 50C62 38 74 32 84 36C92 40 94 46 94 50Z", "$cat2") + p("M40 50C42 45 54 44 60 46C64 47 65 49 65 50Z", "$cat3");
}
function catHead() {
  return p("M4 14C3 8 4 3 7 1C12 3 14 6 15 9Z", "$cat") + p("M6 12C5.4 8 6 5 7.4 4C10 5.6 11 7.4 11.6 9.4Z", "$cat2") + p("M1 22C1 12 10 7 20 7C31 7 39 13 39 23C39 32 30 36 20 36C9 36 1 32 1 22Z", "$cat") + p("M14 8L17 15L20 8ZM22 8L24 14L28 9Z", "$cat2") + p("M10 28C10 24 14 23 18 25C22 23 27 24 27 29C27 33 22 35 18 35C14 35 10 32 10 28Z", "$cat3") + l("M6 22C8 24.6 11 24.6 13 22M24 22C26 24.6 29 24.6 31 22", "$line", 1.6) + p("M16 26H20.4L18.2 28.6Z", "$nose") + l("M18.2 28.6V30.4M18.2 30.4C17 32 15.4 32 14.6 31M18.2 30.4C19.4 32 21 32 21.8 31", "$line", 1.1);
}
