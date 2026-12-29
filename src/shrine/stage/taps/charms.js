// Small charms: a star that goes for a flight and comes back dizzy, a heart that is a little cupboard, two cherries who
// kiss, a moon that has to yawn, a key that tries its lock, a bow that comes undone and ties itself again.
import { add } from "./perform.js";
import { blush, cut, disc, dot, eyes, fill, gift, glad, glint, heartPath, ink, mouth, oval, shine, shut, smile, stroke } from "./pen.js";

const starPath = (x, y, r, inner = 0.5) =>
  `M${Array.from({ length: 10 }, (_, i) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const d = i % 2 ? r * inner : r;
    return `${(x + Math.cos(a) * d).toFixed(1)} ${(y + Math.sin(a) * d).toFixed(1)}`;
  }).join("L")}Z`;
const little = (x, y, r, k = "gold") => `<path d="${starPath(x, y, r, 0.52)}" fill="${ink(k, 2)}" stroke="${ink(k, 4)}" stroke-width="1.6" stroke-linejoin="round"/>`;

// ---------- the heart: two doors ----------
const HEART = heartPath(48, 82, 66);
const half = (id, side, back) => {
  const box = side < 0 ? "M0 40H48V120H0Z" : "M48 40H96V120H48Z";
  return `<clipPath id="tp-half${id}"><path d="${box}"/></clipPath><g clip-path="url(#tp-half${id})">
    <path d="${HEART}" fill="${ink("red", 4)}" stroke="${ink("red", 4)}" stroke-width="11" stroke-linejoin="round"/>
    <path d="${HEART}" fill="${ink("paper", 2)}" stroke="${ink("paper", 2)}" stroke-width="7" stroke-linejoin="round"/>
    ${back ? `<path d="${HEART}" fill="${ink("blush", 2)}"/>` : cut(`door${id}`, HEART, "red", { by: [-5, -3.4], line: 0 }) + (side < 0 ? shine("M24.6 71C24.6 65.6 27.6 62.6 32 62", 3.4) : "")}
  </g><path d="M48 68V112" stroke="${ink("red", 4)}" stroke-width="2" stroke-linecap="round"/>`;
};

// ---------- the bow, less and less of one ----------
const KNOT = "M41 74C41 71 43 69.6 48 69.6C53 69.6 55 71 55 74V85.6C55 88.6 53 90 48 90C43 90 41 88.6 41 85.6Z";
const band = (d, w = 10) => `<path d="${d}" fill="none" stroke="${ink("red", 4)}" stroke-width="${w + 4}" stroke-linecap="butt" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${ink("red", 3)}" stroke-width="${w}" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${ink("red", 2)}" stroke-width="${w - 3.4}" stroke-linejoin="round" transform="translate(-.8 -1.4)"/>`;

// ---------- the key in the lock, seen from its end ----------
const RING = `<g>${stroke("M60 89V76", "gold", 4, 8.4)}<path d="${disc(60, 66, 9)}" fill="none" stroke="${ink("gold", 4)}" stroke-width="9"/><path d="${disc(60, 66, 9)}" fill="none" stroke="${ink("gold", 2)}" stroke-width="5"/>${stroke("M60 89V76", "gold", 2, 4.6)}${shine("M52 63.6C52.8 61 54.4 59.4 56.6 58.6", 1.8)}</g>`;

add({
  // it takes off, turns head over heels round its own place, and lands quite dizzy
  star: {
    ms: 2300,
    peak: 520,
    buzz: [180, 960],
    again: ["shiver", "glint", [74, 52]],
    play(s) {
      
      s.put("dizzy", [40, 56].map((x) => stroke(`M${x} 80c.2-1 1.4-1 1.5 .1c.1 1.6-2.6 1.9-3 0c-.4-2.6 3-3.8 4.4-1.6c1 1.7 .4 3.6-.8 4.4`, "ink", 2, 1.5)).join("") + stroke("M44 86.4Q46 84.4 48 86.2T52 86", "ink", 2, 1.8), { at: [48, 78] });
      s.put("wow", eyes(48, 80, 8, 2.8) + mouth(48, 87, 2.4, 2.8), { at: [48, 78] });
      s.put("patch", oval(48, 85.8, 5.4, 2.8, "gold", 2), { at: [48, 78], under: "dizzy" });
      const fly = [[0, {}], [180, { y: 6, sx: 1.12, sy: 0.82, r: -6 }, "out"], [330, { x: -14, y: -22, r: -80, s: 0.94, sx: 0.88, sy: 1.02 }], [470, { x: -8, y: -47, r: -200, s: 0.7 }], [610, { x: 14, y: -52, r: -330, s: 0.62 }], [760, { x: 26, y: -30, r: -470, s: 0.74 }, "in"], [960, { x: 0, y: 5, r: -720, sx: 1.16, sy: 0.8 }, "out"], [1110, { y: -5, r: -720, sx: 0.95, sy: 1.06 }], [1240, { r: -713 }], [1420, { r: -727 }], [1600, { r: -714 }], [1780, { r: -725 }], [1930, { r: -720 }], [1960, { r: -715 }], [2030, { r: -725 }], [2100, { r: -717 }], [2200, { r: -720 }]];
      s.move(["x-star", "wow", "dizzy", "patch"], fly);
      s.off("x-eyes", 190, 1950).flip(190, "wow", 960, "dizzy", 1950).on("patch", 190, 1950).air(200, 960);
      // what it leaves behind on its way
      for (const [i, [x, y, t, r]] of [[38, 58, 380, 4.4], [34, 36, 500, 3.6], [50, 22, 620, 3.2], [68, 30, 740, 3.8], [68, 52, 860, 4.6]].entries()) s.put(`t${i}`, little(x, y, r), { at: [x, y], under: "x-star" }).fade(`t${i}`, [[t - 30, 0], [t, 1], [t + 280, 1], [t + 520, 0]]).move(`t${i}`, [[t, { s: 1.2 }], [t + 520, { y: 5, s: 0.4, r: 50 }]]);
      // three of them go round its head
      const round = (phase) => Array.from({ length: 13 }, (_, i) => [1000 + i * 75, { x: Math.cos((i / 6 + phase) * Math.PI) * 27, y: Math.sin((i / 6 + phase) * Math.PI) * 6.4, s: 1 + Math.sin((i / 6 + phase) * Math.PI) * 0.25 }, "line"]);
      for (const i of [0, 1, 2]) s.put(`o${i}`, little(48, 44, 4.6, ["gold", "lilac", "gold"][i]), { at: [48, 44] }).move(`o${i}`, round((i * 2) / 3)).fade(`o${i}`, [[960, 0], [1080, 1], [1780, 1], [1930, 0]]);
    },
  },

  // it beats, its two doors open, and in it lives another one
  heart: {
    ms: 2100,
    peak: 900,
    buzz: [440, 900],
    again: ["beat", "heart", [78, 52]],
    play(s) {
      s.move("it", [[0, {}], [130, { s: 1.07 }, "in"], [250, { s: 0.985 }], [370, { s: 1.05 }, "in"], [470, {}], [1640, {}], [1740, { s: 0.94 }, "out"], [1860, { s: 1.06 }], [1990, {}]], { pivot: [48, 84] });
      s.put("room", `<path d="${HEART}" fill="${ink("red", 4)}" stroke="${ink("red", 4)}" stroke-width="11" stroke-linejoin="round"/><path d="${HEART}" fill="${ink("paper", 2)}" stroke="${ink("paper", 2)}" stroke-width="7" stroke-linejoin="round"/>${fill(HEART, "red", 4)}`);
      s.put("small", gift("in", 48, 84, 32, "lilac") + eyes(48, 82, 4.6, 1.7) + smile(48, 85.4, 2, 1.6) + blush(48, 85, 8, "red", 1, 2), { at: [48, 90] }).put("glad", gift("in2", 48, 84, 32, "lilac") + glad(48, 82, 4.6, 2.2, 1.7) + smile(48, 85, 2.4, 1.6) + blush(48, 85, 8, "red", 1, 2), { at: [48, 90] });
      const doors = [["l", -1, 14], ["r", 1, 82]];
      for (const [n, side, x] of doors) s.put(`${n}front`, half(`${n}f`, side), { at: [x, 82] }).put(`${n}back`, half(`${n}b`, side, true), { at: [x, 82] });
      const open = [[400, {}, "in"], [600, { sx: 0.14 }, "line"], [620, { sx: -0.08 }, "out"], [820, { sx: -0.44 }], [900, { sx: -0.38 }], [1420, { sx: -0.4 }, "in"], [1540, { sx: -0.08 }, "line"], [1560, { sx: 0.14 }, "out"], [1680, {}]];
      s.move(["lfront", "lback", "rfront", "rback"], open);
      s.on("room", 400, 1690).off("x-beat", 400, 1690);
      for (const [n] of doors) s.flip(400, `${n}front`, 610, `${n}back`, 1550, `${n}front`, 1690);
      s.move(["small", "glad"], [[560, { s: 0.3, y: 6 }, "out"], [800, { s: 1.16 }], [930, { s: 0.98 }], [1040, { s: 1.12 }], [1150, { s: 1 }], [1250, { s: 1.12 }], [1370, { s: 1 }], [1540, { s: 0.7, y: 4 }]]);
      s.flip(560, "small", 940, "glad", 1580);
      s.wisp("w1", glint(20, 54, 7), { x: 20, y: 54, by: [-4, -6], from: 760, ms: 620, r: 40 }).wisp("w2", glint(76, 50, 8), { x: 76, y: 50, by: [4, -6], from: 860, ms: 620, r: -40 });
    },
  },

  // they swing apart, look at each other, and there it is
  cherry: {
    ms: 2200,
    peak: 760,
    buzz: [700],
    again: ["sway", "heart", [48, 66]],
    play(s) {
      const A = [[0, {}], [330, { r: 13 }, "in"], [560, { r: 1 }, "soft"], [700, { r: -6 }, "out"], [800, { r: -4.6 }], [1000, { r: -6 }], [1180, { r: -4.6 }], [1400, { r: 5 }], [1620, { r: -2 }], [1820, { r: 1 }], [2000, {}]];
      const B = A.map(([t, p, e]) => [t, { r: -(p.r ?? 0) }, e]);
      const face = (x, y, look, what) => ({ see: eyes(x, y, 5, 2.4, [look, 0]) + smile(x, y + 5, 2, 1.7), kiss: shut(x, y, 5, 2.6) + stroke(`M${x + look * 3} ${y + 4}q${look * 2.4} .8 0 2q${look * 2.2} .8 0 2`, "red", 4, 1.7), shy: glad(x, y, 5, 2.6) + smile(x, y + 4.4, 2.6, 1.7) })[what] + blush(x, y + 4.4, 9, "red", 1, 3);
      for (const [n, x, y, o, look, frames] of [["a", 31, 94, [50, 46], 1, A], ["b", 65, 93, [52, 46], -1, B]]) {
        for (const what of ["see", "kiss", "shy"]) s.put(n + what, face(x, y, look, what), { at: o, over: `x-cherry-${n}` });
        s.move([`x-cherry-${n}`, `${n}see`, `${n}kiss`, `${n}shy`], frames).flip(150, `${n}see`, 600, `${n}kiss`, 1240, `${n}shy`, 2000);
      }
      s.move("x-leaf", [[0, {}], [330, { r: -7 }], [700, { r: 8 }, "out"], [900, { r: -4 }], [1120, { r: 2 }], [1300, {}]]);
      s.put("love", gift("ch", 48, 64, 22), { at: [48, 72] }).fade("love", [[720, 0], [780, 1], [1420, 1], [1780, 0]]).move("love", [[720, { y: 10, s: 0.2 }, "out"], [900, { y: 0, s: 1.14 }], [1040, { s: 1 }], [1420, { y: -5, r: 4 }], [1780, { y: -17, s: 0.8, r: -5 }]]);
    },
  },

  // one eye opens, then the biggest yawn there is, and back under the cap
  moon: {
    ms: 2500,
    peak: 1000,
    buzz: [880],
    again: ["tip", () => `<path d="M7 7H17L7 17H17" fill="none" stroke="var(--it-quiet)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`, [20, 44]],
    play(s) {
      const skin = oval(30.4, 85.4, 6.6, 3.6, "gold", 2);
      const lids = (d) => stroke(d, "ink", 2, 2);
      s.put("peek", dot(22, 72, 2.8, "ink") + `<circle cx="21" cy="71" r=".9" fill="var(--it-shine)"/>` + lids("M31.4 72.2C32.8 74.4 35.4 74.4 36.8 72.6"), { at: [50, 111], over: "x-moon" });
      s.put("both", eyes(27.8, 72.2, 6, 2.8, [0.8, -0.8]), { at: [50, 111], over: "x-moon" });
      const tight = lids("M18.4 73.6Q21.6 69.8 25.2 73M31 73Q34 69.8 37.2 73.6");
      s.put("y1", skin + tight + mouth(29.6, 85.6, 2.6, 2.8), { at: [50, 111], over: "x-moon" });
      s.put("y2", skin + tight + mouth(29, 86, 5, 6.4), { at: [50, 111], over: "x-moon" });
      s.put("y3", skin + lids("M18.6 71.4C20 74 23.4 74.2 25 72M31.4 72.2C32.8 74.4 35.4 74.4 36.8 72.6") + stroke("M26 85.6Q28 84 30 85.6T34 85", "ink", 2, 1.8), { at: [50, 111], over: "x-moon" });
      s.off("x-shut", 160, 1500).flip(160, "peek", 440, "both", 660, "y1", 780, "y2", 1330, "y1", 1430, null, 1500, "y3", 1640, null, 1700, "y3", 1840);
      // (the eyes themselves: shut again from 1500 on, so what lies over them only moves the mouth)
      s.move(["x-moon", "peek", "both", "y1", "y2", "y3"], [[0, {}], [160, { r: -2 }], [440, { r: 3 }], [660, { sy: 0.97, sx: 1.02 }], [900, { r: -7, sy: 1.05, sx: 0.98 }], [1300, { r: -8, sy: 1.055, sx: 0.98 }], [1480, { r: 2, sy: 0.98 }], [1760, { r: -1.4 }], [2100, { r: 1 }], [2400, {}]]);
      s.move("x-bob", [[0, {}], [160, { r: -10 }], [440, { r: 14 }], [660, { x: 1, y: 2, r: 6 }], [900, { x: -10, y: -7, r: -30 }], [1300, { x: -11, y: -8, r: -18 }], [1480, { x: 2, y: 1, r: 26 }], [1760, { r: -15 }], [2040, { r: 8 }], [2300, { r: -2 }], [2450, {}]]);
      s.put("tear", `<path d="M12.4 71C10 74.4 9.4 76 10.4 77.6C11.6 79.2 14 78.4 14.4 76.4C14.6 75 13.6 73.4 12.4 71Z" fill="${ink("dusk", 2)}" stroke="${ink("dusk", 4)}" stroke-width="1.2"/>`, { at: [12, 74] }).on("tear", 1040, 1500).move("tear", [[1040, { s: 0.3 }, "out"], [1160, { s: 1.1 }, "in"], [1500, { x: -3, y: 16 }]]);
      const zed = (x, y, w) => `<path d="M${x - w} ${y - w}H${x + w}L${x - w} ${y + w}H${x + w}" fill="none" stroke="var(--it-quiet)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
      s.wisp("z1", zed(10, 60, 3.4), { x: 10, y: 60, by: [-3, -13], from: 1620, ms: 800, r: 8 }).wisp("z2", zed(6, 46, 4.6), { x: 6, y: 46, by: [3, -14], from: 1800, ms: 700, r: -8 });
    },
  },

  // it goes over to its lock, fits, turns, and there's something in it
  key: {
    ms: 2400,
    peak: 1080,
    buzz: [560, 900],
    again: ["shiver", "heart", [60, 50]],
    play(s) {
      s.move("x-key", [[0, {}], [150, { y: 2, r: -5 }, "out"], [360, { x: 6, y: -30, r: 14 }], [560, { x: 34, y: -26, r: 6, sx: 0.8, sy: 0.7 }], [1960, { x: 32, y: -26, r: 6, sx: 0.8, sy: 0.7 }, "out"], [2160, { x: 6, y: -22, r: 12 }, "in"], [2320, { y: 0, r: -2 }], [2380, {}]]);
      s.off("x-key", 560, 1960).put("in", RING, { at: [60, 89] }).on("in", 560, 1960);
      s.move("in", [[560, { s: 1.12, y: -4 }, "in"], [660, { s: 1 }], [760, { r: -12 }, "go"], [900, { r: 92 }, "out"], [980, { r: 86 }], [1600, { r: 88 }, "go"], [1760, { r: -6 }], [1840, { r: 0 }], [1960, { s: 1.08, y: -4 }]]);
      s.move("x-shackle", [[900, {}, "out"], [1000, { y: -10 }], [1100, { y: -9, r: 28 }], [1240, { y: -9, r: 22 }], [1440, { y: -9, r: 24 }, "in"], [1580, { y: -9 }, "in"], [1660, { y: 1 }, "out"], [1720, {}]]);
      s.move("#2", [[0, {}], [640, {}], [660, { x: 1 }], [720, {}], [900, { sy: 0.97 }, "out"], [1010, { sy: 1.03, y: -1 }], [1120, {}], [1650, {}], [1690, { y: 1.5 }], [1780, {}]]);
      s.put("love", gift("kl", 48, 54, 21), { at: [48, 66], under: "#2" });
      s.fade("love", [[1000, 0], [1040, 1], [1640, 1], [1980, 0]]).move("love", [[1000, { y: 24, s: 0.3 }, "out"], [1220, { y: -4, s: 1.12 }], [1340, { y: 0, s: 1 }], [1640, { y: -5, r: -5 }], [1980, { y: -22, s: 0.8, r: 6 }]]);
    },
  },

  // somebody pulls an end: it comes undone, floats, thinks better of it, and ties itself again
  bow: {
    ms: 2200,
    peak: 760,
    buzz: [200, 1540],
    again: ["sway", "glint", [74, 58]],
    play(s) {
      const parts = ["x-tail-a", "x-tail-b", "x-loop-a", "x-loop-b", "#5"];
      // two loops, but smaller; one loop and a long end; a ribbon, and the wave that goes along it
      s.put("u1", cut("ul1", "M46 78C40 68 24 62 20 68C17 76 20 90 27 91C34 92 42 87 46 82Z", "red") + cut("ul2", "M50 78C56 68 72 62 76 68C79 76 76 90 69 91C62 92 54 87 50 82Z", "red") + band("M44 86C42 98 34 106 20 108") + band("M52 86C54 98 62 106 76 108") + cut("uk1", KNOT, "red", { by: [-3, -2] }));
      s.put("u2", band("M50 80C66 76 82 82 92 98") + band("M47 80C36 92 26 104 6 102") + cut("ul3", "M46 78C42 66 32 60 27 65C23 72 27 84 34 85C40 85 44 83 47 82Z", "red") + cut("uk2", "M42 76C42 73 44 72 48 72C52 72 54 73 54 76V84C54 87 52 88 48 88C44 88 42 87 42 84Z", "red", { by: [-3, -2] }));
      s.put("u3", band("M2 82C18 62 30 64 46 78S76 98 94 76"), { at: [48, 80] }).put("u4", band("M2 74C16 88 30 92 46 78S78 58 94 84"), { at: [48, 80] }).put("u5", band("M4 78C20 74 32 82 48 80S78 74 93 80"), { at: [48, 80] });
      s.off(parts, 260, 1540).flip(260, "u1", 360, "u2", 460, "u3", 580, "u5", 660, "u4", 780, "u5", 860, "u3", 980, "u5", 1060, "u4", 1180, "u5", 1270, "u2", 1400, "u1", 1540);
      s.move(["u3", "u4", "u5"], [[460, { y: 0 }, "out"], [760, { y: -17, r: -5 }], [1000, { y: -20, r: 5 }], [1270, { y: -4 }]]);
      s.move("x-loop-a", [[0, {}], [140, { sx: 1.04, r: -2 }], [260, { sx: 0.72, sy: 0.84 }], [1540, { s: 0.7 }, "out"], [1680, { s: 1.16, r: -4 }], [1820, { s: 0.96, r: 2 }], [1960, {}]]);
      s.move("x-loop-b", [[0, {}], [140, { sx: 1.04, r: 2 }], [260, { sx: 0.72, sy: 0.84 }], [1540, { s: 0.7 }, "out"], [1680, { s: 1.16, r: 4 }], [1820, { s: 0.96, r: -2 }], [1960, {}]]);
      s.move("x-tail-a", [[0, {}], [140, { r: 4 }], [260, { r: 14, y: 3 }], [1540, { r: 16 }, "out"], [1700, { r: -7 }], [1880, { r: 4 }], [2040, {}]]).move("x-tail-b", [[0, {}], [140, { r: -4 }], [260, { r: -14, y: 3 }], [1540, { r: -16 }, "out"], [1700, { r: 7 }], [1880, { r: -4 }], [2040, {}]]);
      s.move("#5", [[1540, { s: 0.7 }, "out"], [1660, { s: 1.2 }], [1800, {}]]).air(420, 1540);
      s.wisp("w", glint(76, 56, 8), { x: 76, y: 56, by: [3, -5], from: 1620, ms: 520, r: 50 });
    },
  },
});
