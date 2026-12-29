// Somebody small: a bunny who plays peekaboo, a cat who can't leave the red thread alone, a bird that brings the other
// one a flower, a crane that was a square of paper.
import { add } from "./perform.js";
import { at, cut, daisy, disc, dot, fill, flat, g, gift, glad, heartPath, ink, oval, rod, stroke } from "./pen.js";

// ---------- the bunny's paws ----------
const mirror = (inside) => `<g transform="matrix(-1 0 0 1 96.8 0)">${inside}</g>`;
/** One paw, from its side of the scarf to x, y. */
const paw = (id, x, y) => rod(`M31 ${Math.max(91, y)}Q${x - 6} ${(91 + y) / 2 + 5} ${x} ${y}`, "yarn", 7.4) + cut(id, disc(x, y, 6.8, 6.6), "yarn", { by: [-1.6, -1.4], line: 0 }) + stroke(`M${x - 5.6} ${y + 3.6}A6.8 6.6 0 1 1 ${x + 6} ${y + 3}`, "yarn", 4, 1.8) + stroke(`M${x - 1.8} ${y - 5}V${y - 2}M${x + 1.8} ${y - 5}V${y - 2}`, "yarn", 4, 1.2);

// ---------- the cat's ----------
const CATPAW = (id, d, x, y, beans) => cut(id, d, "pumpkin", { by: [-2, -1.6] }) + (beans ? cut(`${id}t`, disc(x, y, 6.6, 6), "paper", { by: null, line: 1.8 }) + oval(x, y + 1.6, 2.7, 2.1, "blush", 3) + [[-3.4, -1.8], [0, -3.4], [3.4, -1.8]].map(([a, b]) => dot(x + a, y + b, 1.2, "blush", 3)).join("") : "");
const YARN = `${stroke("M34 -34C35 -10 33 20 34 46", "red", 2, 1.8)}${cut("yarn", disc(34, 55, 10), "red", { by: [-2.6, -2.2], line: 1.8, inside: stroke("M23 52C30 46 40 47 46 54M25 59C31 52 40 53 44 60M30 45C28 52 30 61 35 66M39 45C36 51 37 60 42 64", "red", 4, 1.2) })}`;

// ---------- a bird in the air, facing right, round its feet at 0, 0 ----------
const flyer = (id, k, up, more = "") => `
  ${cut(`${id}-t`, "M-13 -13L-28 -12L-27 -6L-12 -6Z", k, { by: null, base: 3 })}
  ${cut(`${id}-b`, "M-16 -13C-15 -23 -6 -31 5 -31C12.6 -31 17 -26 17 -19.6C16.6 -9 8 -3.4 -2 -4C-10 -4.4 -16 -7.6 -16 -13Z", k, { by: [-3, -2.4], inside: fill(disc(11, -8, 11, 9), k, 1) })}
  ${flat("M16 -23.4L22.4 -20.6L16.2 -18.2Z", "gold", 3, 1.4)}${dot(9.8, -22.6, 2.2, "ink")}<circle cx="9.1" cy="-23.4" r=".8" fill="var(--it-shine)"/>
  ${up ? cut(`${id}-w1`, "M4 -17C2 -28 -8 -39 -20 -41C-19 -31 -17 -19 -8 -13C-3 -11 3 -12 4 -17Z", k, { by: null, base: 3, line: 1.8 }) : cut(`${id}-w0`, "M4 -16C1 -6 -8 3 -19 5C-20 -4 -17 -13 -9 -17C-4 -20 3 -20 4 -16Z", k, { by: null, base: 3, line: 1.8 })}${more}`;
const POSY = (id, x, y) => stroke(`M${x} ${y}Q${x - 2} ${y + 6} ${x - 5} ${y + 9}`, "leaf", 4, 2.2) + g(`translate(${x} ${y}) scale(.62) translate(${-x} ${-y})`, daisy(id, x, y, { n: 6, r: 7, rx: 4.4, ry: 5.6, heart: 4.6 }));

add({
  // where's bunny? … there! and there's something in its paws
  bunny: {
    ms: 2400,
    peak: 1560,
    buzz: [1500],
    again: ["hop", "heart", [74, 48]],
    play(s) {
      s.put("mid", paw("p1", 34, 84) + mirror(paw("p1", 34, 84))).put("hide", paw("p2", 39.6, 71) + mirror(paw("p2", 39.6, 71)));
      s.put("peek", paw("p2", 39.6, 71) + mirror(paw("p3", 36, 80))).put("give", gift("bun", 48.4, 90, 27) + paw("p4", 35.4, 92) + mirror(paw("p4", 35.4, 92)), { at: [48, 96] });
      s.put("glad", glad(48.4, 70, 8.6, 3, 2.1), { at: [48, 70] }).put("look", dot(58, 70, 2.5, "ink") + `<circle cx="57.1" cy="69" r=".9" fill="var(--it-shine)"/>`, { under: "hide" });
      s.flip(150, "mid", 230, "hide", 880, "peek", 1240, "hide", 1400, "mid", 1470, "give", 2140, "mid", 2230, null);
      s.off("x-eyes", 230, 2230).flip(880, "look", 1240, null, 1470, "glad", 2230);
      // the ears come down over it, one goes up to listen, and both fly up
      s.move("x-ear-a", [[0, {}], [120, { r: 5 }, "in"], [270, { r: -72, sy: 0.9 }, "out"], [380, { r: -62 }], [900, { r: -64 }], [1240, { r: -58 }], [1420, { r: -72, sy: 0.92 }, "out"], [1580, { r: 10, sy: 1.1 }], [1740, { r: -7 }], [1900, { r: 4 }], [2060, {}]]);
      s.move("x-ear-b", [[0, {}], [120, { r: -5 }, "in"], [270, { r: 70, sy: 0.9 }, "out"], [380, { r: 60 }], [840, { r: 62 }, "out"], [980, { r: 2 }], [1060, { r: 12 }], [1140, { r: 0 }], [1240, { r: 8 }, "in"], [1400, { r: 70, sy: 0.92 }, "out"], [1580, { r: -10, sy: 1.1 }], [1740, { r: 7 }], [1900, { r: -4 }], [2060, {}]]);
      s.move("it", [[0, {}], [130, { y: -1, sy: 1.02 }], [270, { sy: 0.95, sx: 1.02 }], ...[480, 540, 600, 660, 720].map((t, i) => [t, { x: i % 2 ? 0.7 : -0.7, sy: 0.955, sx: 1.02 }]), [900, { sy: 0.97, r: 2 }], [1240, { sy: 0.96 }], [1410, { sy: 0.9, sx: 1.05 }, "out"], [1580, { y: -9, sy: 1.05, sx: 0.97 }, "in"], [1720, { sy: 0.94, sx: 1.04 }, "out"], [1860, { sy: 1.015 }], [1980, {}]]);
      s.move("give", [[1470, { s: 0.5, y: 4 }, "out"], [1620, { s: 1.1, y: -1 }], [1760, { s: 1 }], [1900, { s: 1.06 }], [2040, { s: 1 }], [2140, { s: 0.9, y: 2 }]]);
      s.wisp("w1", `<path d="${heartPath(74, 78, 9)}" fill="${ink("red", 2)}"/>`, { x: 74, y: 78, by: [7, -20], from: 1600, ms: 760, r: 12 }).wisp("w2", `<path d="${heartPath(23, 80, 7)}" fill="${ink("red", 2)}"/>`, { x: 23, y: 80, by: [-6, -18], from: 1700, ms: 700, r: -12 });
    },
  },

  // a ball of red thread comes down in front of its nose; it can't help itself, twice
  cat: {
    ms: 2500,
    peak: 940,
    buzz: [900, 1480],
    again: ["squash", "heart", [28, 62]],
    play(s) {
      s.put("yarn", YARN, { at: [34, -34], under: "x-body" });
      s.on("yarn", 40, 2150).move("yarn", [[40, { y: -64 }, "out"], [360, { y: 6 }], [470, { y: -1 }], [580, { y: 1, r: 1.6 }], [720, { r: -1.6 }], [900, { r: 0 }, "out"], [1090, { r: -23, y: -2 }], [1330, { r: 7 }], [1480, { r: 1 }, "out"], [1650, { r: -27, y: -4 }], [1860, { r: 4, y: -4 }, "in"], [2150, { r: 0, y: -84 }]]);
      const see = (x, y) => [18.6, 32.6].map((cx) => dot(cx + x, 93.4 + y, 3.3, "ink") + `<circle cx="${cx + x - 1.1}" cy="${92 + y}" r="1.1" fill="var(--it-shine)"/>`).join("");
      s.put("up", see(1, -1.4), { over: "x-open" }).put("right", see(2, -0.8), { over: "x-open" }).put("glad", glad(25.6, 93.6, 7, 3, 2.1), { over: "x-open" });
      s.off("x-shut", 230, 2240).flip(230, "up", 1010, "right", 1300, "up", 1570, "right", 1880, "up", 2060, "glad", 2240);
      // the paw: ready, up with all its toes, down
      s.put("p1", CATPAW("cp1", "M37 108C36 100 38 94 43 91C48 89 53 93 52 99C51 104 48 108 44 109.6Z", 45, 95)).put("p2", CATPAW("cp2", "M41 108C38 94 36 84 37 74C38 68 49 67 50.4 74C51 86 51 98 51 107Z", 43.6, 72, true)).put("p3", CATPAW("cp3", "M41 108C41 97 45 88 52 82C57 79 64 83 62 89C58 95 53 101 50 108Z", 57, 85, true));
      s.flip(620, "p1", 830, "p2", 960, "p3", 1090, "p1", 1390, "p2", 1540, "p3", 1690, "p1", 1840);
      s.move("x-ear-a", [[0, {}], [160, { r: -10 }], [300, { r: 6 }], [430, {}], [830, { r: 8 }], [1000, { r: -6 }], [1390, { r: 8 }], [1560, { r: -6 }], [1760, {}]]).move("x-ear-b", [[0, {}], [200, { r: 10 }], [340, { r: -4 }], [470, {}], [830, { r: -8 }], [1000, { r: 6 }], [1390, { r: -8 }], [1560, { r: 6 }], [1760, {}]]);
      s.move("x-tail", [[0, {}], [420, { r: -7 }], [620, { r: 4 }], [780, { r: -9 }], [940, { r: 4 }], [1140, { r: -8 }], [1340, { r: 5 }], [1540, { r: -9 }], [1800, { r: 2 }], [2050, { r: -3 }], [2300, {}]]);
      s.move("x-body", [[0, {}], [620, { sy: 1.02 }], [780, { sy: 0.97, sx: 1.01 }], [900, { sy: 1.045 }], [1090, {}], [1300, { sy: 0.97, sx: 1.01 }], [1460, { sy: 1.05 }], [1680, {}], [2060, { sy: 1.02 }], [2300, {}]]);
      s.wisp("h", `<path d="${heartPath(8, 70, 10)}" fill="${ink("red", 2)}"/>`, { x: 8, y: 70, by: [-4, -17], from: 1760, ms: 720, r: -8 });
    },
  },

  // the lilac one is off, and is back with a flower for the red one's head
  birds: {
    ms: 2500,
    peak: 1480,
    buzz: [180, 1480],
    again: ["sway", "heart", [49, 56]],
    play(s) {
      s.put("up", at(32, 98.4, flyer("fb", "lilac", true)), { at: [32, 82], under: "#3" }).put("dn", at(32, 98.4, flyer("fb", "lilac", false)), { at: [32, 82], under: "#3" });
      s.put("upf", at(32, 98.4, flyer("fb", "lilac", true)) + POSY("bf", 57, 78), { at: [32, 82], under: "#3" }).put("dnf", at(32, 98.4, flyer("fb", "lilac", false)) + POSY("bf", 57, 78), { at: [32, 82], under: "#3" });
      s.move("x-bird-a", [[0, {}], [150, { r: 9, sy: 0.88 }, "out"], [1330, { r: 0 }], [1470, { r: 14 }], [1640, { r: 13 }], [1800, { r: 3 }], [2000, { r: 5 }], [2380, {}]]).off("x-bird-a", 180, 1300);
      const way = [[180, { y: -2, r: -14 }, "out"], [420, { x: -14, y: -36, r: -26, s: 0.95 }], [650, { x: -34, y: -58, r: -14, s: 0.7 }], [760, { x: -36, y: -62, r: 0, s: 0.6 }], [900, { x: -30, y: -50, r: 6, s: 0.74 }], [1110, { x: -12, y: -22, r: 4, s: 0.94 }], [1300, { y: -1, r: -8 }]];
      s.move(["up", "dn", "upf", "dnf"], way);
      const beat = [180, 250, 330, 410, 490, 570, 650, 730, 800, 870, 940, 1010, 1080, 1150, 1220, 1300];
      beat.slice(0, -1).forEach((t, i) => s.on((i % 2 ? "dn" : "up") + (i > 7 ? "f" : ""), t, beat[i + 1]));
      // the other one looks after it, bows its head, is crowned, and doesn't know what to do with itself
      const red = [[0, {}], [240, { r: 4 }], [420, { r: 10 }], [900, { r: 8 }], [1180, { r: 4 }], [1360, { r: -4 }], [1480, { r: -9, sy: 0.96 }], [1660, { r: -7 }, "out"], [1800, { y: -7, r: 2 }, "in"], [1920, { sy: 0.92, sx: 1.05 }, "out"], [2040, { y: -4, r: 0 }, "in"], [2140, { sy: 0.95 }], [2260, {}]];
      s.move("x-bird-b", red);
      const crown = g("translate(59 65) scale(.72) translate(-59 -65)", daisy("crown", 59, 65, { n: 6, r: 7, rx: 4.4, ry: 5.6, heart: 4.6 }));
      s.put("held", POSY("bg", 57, 78), { at: [34, 97] }).on("held", 1300, 1470).move("held", [[1300, { x: -1, y: -2 }], [1470, { x: 2, y: -5, r: 5 }]]);
      s.put("crown", crown, { at: [63, 97] }).fade("crown", [[1470, 1], [2260, 1], [2480, 0]]).move("crown", red.filter(([t]) => t >= 1480));
      s.wisp("h1", `<path d="${heartPath(48, 60, 13)}" fill="${ink("red", 2)}"/>`, { x: 48, y: 60, by: [-2, -19], from: 1560, ms: 860, r: -8 });
    },
  },

  // it unfolds to the square it was, folds itself up again, and flies once round its place
  crane: {
    ms: 2500,
    peak: 520,
    buzz: [360, 2240],
    again: ["hop", "glint", [72, 40]],
    play(s) {
      const parts = ["x-wing-b", "#2", "x-wing-a"];
      const line = (d) => stroke(d, "dusk", 3, 1.4);
      const reds = (list) => list.map(([x, y, r]) => dot(x, y, r, "red")).join("");
      s.put("k1", flat("M48 26L70 62L49 111L28 62Z", "dusk", 2, 2) + flat("M48 26L28 62L49 111Z", "dusk", 1, 0) + flat("M28 62L10 52L38 44Z", "dusk", 3, 2) + flat("M70 62L88 50L59 44Z", "dusk", 3, 2) + line("M48 28V108M30 62H68") + reds([[42, 78, 2.4], [40, 66, 2.2], [43, 54, 2]]), { at: [48, 70] });
      s.put("k2", flat("M48 26L93 69L48 111L3 69Z", "dusk", 1, 2) + `<path d="M48 26L93 69L48 111Z" fill="${ink("dusk", 2)}" opacity=".45"/>` + line("M48 28V109M5 69H91M26 48L70 90M70 48L26 90M48 69L38 38M48 69L58 38M48 69L38 100M48 69L58 100") + reds([[30, 66, 3], [48, 48, 3], [66, 72, 3], [48, 91, 3], [34, 80, 2.2], [62, 58, 2.2]]) + stroke("M48 26L93 69L48 111L3 69Z", "dusk", 4, 2), { at: [48, 70] });
      s.put("k3", flat("M48 40L72 66L49 111L24 66Z", "dusk", 2, 2) + flat("M48 40L36 30L42 88L49 111Z", "dusk", 1, 2) + flat("M52 44L74 34L64 82Z", "dusk", 3, 2) + line("M48 42L49 108") + reds([[42, 74, 2.2], [41, 62, 2]]), { at: [48, 80] });
      s.off(parts, 150, 1120).flip(150, "k3", 250, "k1", 350, "k2", 860, "k1", 950, "k3", 1120);
      s.move("k2", [[350, { s: 0.8 }, "out"], [480, { s: 1.07 }], [600, { s: 1 }], [720, { r: 5 }], [860, { r: 0, s: 0.92 }]]).move("k1", [[250, { sx: 0.9 }], [350, { sx: 1.06 }], [860, { sx: 1.02 }], [950, { sx: 0.9 }]]);
      // four beats of its wings, once round
      const flap = [1120, 1210, 1310, 1410, 1510, 1610, 1710, 1810, 1910, 2010, 2110, 2210, 2290];
      s.move("x-wing-a", flap.map((t, i) => [t, i % 2 ? { r: -9, sy: 0.55, sx: 0.96 } : { sy: 1.03 }]).concat([[2400, {}]])).move("x-wing-b", flap.map((t, i) => [t, i % 2 ? { r: 10, sy: 0.6 } : { sy: 1.03 }]).concat([[2400, {}]]));
      s.move("it", [[0, {}], [140, { sy: 0.94, sx: 1.03 }, "out"], [260, {}], [1100, { sy: 0.92, sx: 1.05 }, "out"], [1320, { x: -13, y: -14, r: -8 }], [1530, { x: -8, y: -31, r: 4, s: 0.86 }], [1740, { x: 13, y: -32, r: 9, s: 0.82 }], [1980, { x: 17, y: -14, r: 3, s: 0.95 }], [2240, { y: 0, sy: 0.93, sx: 1.05 }, "out"], [2360, { sy: 1.02 }], [2450, {}]]).air(1120, 2240);
    },
  },
});
