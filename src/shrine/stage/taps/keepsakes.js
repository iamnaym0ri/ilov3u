// Things that remember something: a letter that goes for a flight, a tape that spills a heart, a gramophone with a tune
// in its throat, a photo that remembers two, a train that goes once round its ticket, a book with a flower pressed in
// it, a boat with somebody under it, a globe with a storm.
import { add } from "./perform.js";
import { blush, cut, daisy, disc, dot, eyes, fill, flat, g, gift, glad, glint, heart, heartPath, ink, mouth, oval, quaver, rod, shine, smile, stroke } from "./pen.js";

// ---------- the note ----------
const PLANE = `${flat("M22 46L74 40L40 53Z", "paper", 2, 1.8)}${flat("M40 53L74 40L46 62Z", "paper", 3, 1.8)}${flat("M22 46L74 40L36 50Z", "paper", 1, 1.8)}${heart(41, 49.4, 5)}`;

// ---------- the mixtape's tape ----------
const tape = (d) => stroke(d, "ink", 4, 6) + stroke(d, "tea", 2, 3) + stroke(d, "tea", 1, 0.9);

// ---------- the gramophone: a tune, longer and longer ----------
const tune = (wave, long, notes) => {
  const line = (o) => `M${43 + o * 0.5} ${27 + o}C${33 + o * 0.4} ${20 + o - wave} ${28 + o * 0.4} ${9 + o + wave} ${20 + o * 0.6} ${3 + o}${long > 1 ? `S${14 + o * 0.6} ${-16 + o - wave} ${26 + o * 0.4} ${-20 + o + wave * 0.4}` : ""}${long > 2 ? `S${50} ${-10 + o + wave} ${66} ${-20 + o - wave * 0.6}` : ""}`;
  return [0, 5, 10].map((o) => stroke(line(o), "red", 2, 1.5)).join("") + notes.map(([x, y, k]) => quaver(x, y, k)).join("");
};

// ---------- the photo: two of them, from behind ----------
const TWO = (lean) => `
  <g transform="rotate(${lean} 17 40)">${fill("M11 42C10.6 35 12 31 14.4 29.6C13 24 13 18 14.8 17.6C16.6 17.6 16.8 23 16.8 27.4C17.6 23 18.6 17.8 20.2 18.2C21.8 18.8 21 25 19.4 29.8C22 31.4 23 36 22.6 42Z", "ink", 2)}</g>
  <g transform="rotate(${-lean} 29 40)">${fill("M23.6 42C23.4 36 24.4 32.4 25.8 30.4L25.4 24.4L28.4 26.8H31L34 24.4L33.6 30.6C35.2 33 36 37 35.6 42ZM35 41C39 42 41 39 39.4 36C39 34.8 40.4 34 41.4 35.2C43.4 38.6 41 43.4 35 43Z", "ink", 2)}</g>`;

// ---------- the train that is printed on the ticket ----------
const SEAT = "translate(5 11) rotate(-7 48 88)";
const TRAIN = (more = "") => `<path d="M17 88V80C17 77.6 18.4 76.6 20.6 76.6H45C50 76.6 53 81 53.4 85.6C53.6 87.4 53 88 51.6 88Z" fill="${ink("red", 2)}" stroke="${ink("red", 4)}" stroke-width="1.8" stroke-linejoin="round"/><path d="M21 80H27V84H21ZM30 80H36V84H30ZM39 80H45.4C47 81 47.8 82.4 48.2 84H39Z" fill="${ink("paper", 2)}"/>${dot(24, 89.4, 2.6, "ink")}${dot(45, 89.4, 2.6, "ink")}${dot(34.5, 89.4, 2.6, "ink")}${more}`;
const puff = (x, y, s) => `<path d="M${x - 5 * s} ${y + 2.6 * s}C${x - 8 * s} ${y} ${x - 5 * s} ${y - 4 * s} ${x - 2.6 * s} ${y - 2.6 * s}C${x - 1.4 * s} ${y - 6.4 * s} ${x + 4 * s} ${y - 5.4 * s} ${x + 3.6 * s} ${y - 2 * s}C${x + 7 * s} ${y - 2 * s} ${x + 7 * s} ${y + 2.8 * s} ${x + 3.6 * s} ${y + 2.6 * s}Z" fill="${ink("china", 2)}" stroke="${ink("china", 4)}" stroke-width="1.4" stroke-linejoin="round"/>`;

// ---------- the book, open ----------
const COVER = "M22 42.6H72C73.6 42.6 74.4 43.4 74.4 45V102C74.4 103.6 73.6 104.4 72 104.4H22C18 104.4 15 106 15 107.4V49C15 45 18 42.6 22 42.6Z";
const LEAF = "M18 45.6H72V103H18Z";
const scribble = (y, w = 40) => stroke(`M24 ${y}C27 ${y - 2.4} 29 ${y + 2} 32 ${y}S37 ${y + 2} 40 ${y}S46 ${y + 2} ${24 + w * 0.6} ${y}S${24 + w * 0.8} ${y + 1.6} ${24 + w} ${y}`, "paper", 4, 1.4, 'opacity=".7"');

// ---------- the whale ----------
const WHALE = (face) => `<g transform="translate(0 -5)">${cut("whale", "M12 116C8 96 24 82 46 82C68 82 80 92 84 104C86 100 86 94 82 90C88 88 92 91 92.4 95C95 91 99 91 101 94C101 100 95 101 92.6 101C92 108 90 112 86 116Z", "dusk", { by: [-3, -3], inside: `<path d="M8 118C18 106 44 106 60 118Z" fill="${ink("dusk", 1)}"/>` })}${stroke("M42.6 83.6Q46 86 49.4 83.6", "dusk", 4, 1.8)}${face}</g>`;
const spout = (h, w, curl) => `<path d="M43 80C44 ${80 - h * 0.4} ${45 - w} ${84 - h * 0.7} ${43 - w * 2} ${84 - h}C${36 - w * 3} ${80 - h - curl} ${26 - w * 2} ${88 - h} ${27 - w * 2} ${94 - h}M49 84C48 ${84 - h * 0.4} ${47 + w} ${84 - h * 0.7} ${49 + w * 2} ${84 - h}C${56 + w * 3} ${80 - h - curl} ${66 + w * 2} ${88 - h} ${65 + w * 2} ${94 - h}M46 84V${86 - h}" fill="none" stroke="${ink("dusk", 4)}" stroke-width="6.4" stroke-linecap="round"/><path d="M43 80C44 ${80 - h * 0.4} ${45 - w} ${84 - h * 0.7} ${43 - w * 2} ${84 - h}C${36 - w * 3} ${80 - h - curl} ${26 - w * 2} ${88 - h} ${27 - w * 2} ${94 - h}M49 84C48 ${84 - h * 0.4} ${47 + w} ${84 - h * 0.7} ${49 + w * 2} ${84 - h}C${56 + w * 3} ${80 - h - curl} ${66 + w * 2} ${88 - h} ${65 + w * 2} ${94 - h}M46 84V${86 - h}" fill="none" stroke="${ink("ice", 2)}" stroke-width="3.4" stroke-linecap="round"/>`;

// ---------- the storm in the globe ----------
const BALL = disc(48, 66, 32);
const storm = (seed, n = 22) => `<clipPath id="tp-storm${seed}"><path d="${BALL}"/></clipPath><g clip-path="url(#tp-storm${seed})">${Array.from({ length: n }, (_, i) => `<circle cx="${17 + ((i * 37 + seed * 17) % 62)}" cy="${36 + ((i * 23 + seed * 31) % 60)}" r="${1.4 + ((i * 7 + seed) % 4) * 0.5}" fill="var(--it-shine)"/>`).join("")}</g>`;
const SNOWMAN = (arm, eye) => `<g>${stroke(arm, "wood", 4, 1.8)}${flat(disc(27, 88, 6.6, 6), "ice", 1, 1.6)}${flat(disc(27, 78.4, 5, 4.8), "ice", 1, 1.6)}${stroke("M23 82.4Q27 85 31 82.4", "red", 2, 2.8)}${stroke("M29.6 83.4L31.4 87.6", "red", 2, 2.4)}${eye}${fill("M27 79L31.4 80L27 80.8Z", "pumpkin", 2)}</g>`;

add({
  // the letter folds itself into a plane, flies a loop, and dives home; the seal goes back on
  note: {
    ms: 2500,
    peak: 1180,
    buzz: [780, 2150],
    again: ["shiver", "heart", [47, 40]],
    play(s) {
      s.put("open", cut("fopen", "M12 64H82C80 60 56 39.4 50 36.6C48 35.6 46 35.6 44 36.6C38 39.4 14 60 12 64Z", "paper", { by: [0, 2.6], base: 3 }), { at: [47, 64], under: "x-letter" });
      s.move("x-seal", [[0, {}], [100, { sx: 1.1, sy: 0.9 }], [230, { y: -9, s: 1.1, r: 14 }], [2060, { y: -16, s: 1.5, r: -10 }, "in"], [2150, { s: 0.94 }, "out"], [2260, { s: 1.06 }], [2360, {}]]).fade("x-seal", [[150, 1], [240, 0], [2040, 0], [2080, 1]]);
      s.move("x-flap", [[180, {}, "in"], [290, { sy: 0.04 }], [1930, { sy: 0.04 }, "out"], [2050, {}]]).off("x-flap", 285, 1935);
      s.on("open", 285, 1935).move("open", [[285, { sy: 0.04 }, "out"], [400, { sy: 1.08 }], [480, { sy: 1 }], [1830, { sy: 1 }, "in"], [1935, { sy: 0.04 }]]);
      s.move("x-letter", [[260, {}, "out"], [500, { y: -31 }], [560, { y: -29 }], [1700, { y: 10 }, "out"], [1840, { y: -3 }], [1940, {}]]).off("x-letter", 570, 1700);
      s.put("f1", flat("M22 32L74 30V62H22Z", "paper", 2, 1.8) + flat("M22 32L74 30L48 46Z", "paper", 3, 1.6)).put("f2", flat("M22 44L58 34L74 41L58 52Z", "paper", 1, 1.8) + flat("M22 44L74 41L58 52Z", "paper", 3, 1.6));
      s.put("plane", PLANE, { at: [48, 48], under: "#2" });
      s.flip(570, "f1", 670, "f2", 770, "plane", 1720);
      s.move("plane", [[770, { r: 4 }], [930, { x: 20, y: -9, r: -28 }], [1070, { x: 30, y: -26, r: -88 }], [1200, { x: 17, y: -42, r: -160 }], [1340, { x: -5, y: -42, r: -212, s: 0.94 }], [1480, { x: -13, y: -24, r: -258, s: 0.88 }, "in"], [1720, { x: -1, y: 34, r: -276, s: 0.72 }]]);
      const trail = (d) => stroke(d, "red", 2, 1.7, 'stroke-dasharray=".1 5.4"');
      s.put("t1", trail("M56 46C70 44 78 34 78 22"), { under: "plane" }).put("t2", trail("M78 22C77 10 66 4 56 5"), { under: "plane" }).put("t3", trail("M56 5C44 6 35 12 35 26"), { under: "plane" });
      s.fade("t1", [[940, 0], [1060, 1], [1300, 1], [1540, 0]]).fade("t2", [[1070, 0], [1190, 1], [1440, 1], [1680, 0]]).fade("t3", [[1220, 0], [1400, 1], [1600, 1], [1820, 0]]);
      s.move("it", [[0, {}], [100, { sy: 0.97 }], [260, { sy: 1.02 }], [420, {}], [1690, {}], [1760, { sy: 0.93, sx: 1.03 }, "out"], [1900, { sy: 1.02 }], [2080, {}], [2150, { sy: 0.95, sx: 1.02 }, "out"], [2290, {}]]);
    },
  },

  // play: the reels go round, the tape comes out and is a heart; then all of it is wound back in
  mixtape: {
    ms: 2300,
    peak: 900,
    buzz: [160, 900],
    again: ["shiver", () => quaver(9, 14, "red"), [74, 48]],
    play(s) {
      s.move("x-reel", [[0, {}], [160, { r: -14 }, "in"], [900, { r: 330 }, "out"], [1380, { r: 390 }, "in"], [1480, { r: 360 }, "in"], [2040, { r: -720 }, "out"], [2240, { r: -716 }], [2300, { r: -720 }]]);
      s.put("t1", tape("M40 62C38 50 44 44 48 48C52 52 46 58 44 62"), { under: "#0" }).put("t2", tape("M38 62C22 44 34 24 46 34C56 42 48 54 46 62"), { under: "#0" });
      s.put("t3", tape("M36 64C40 54 62 46 66 34C69 22 56 16 48 28C40 16 24 22 28 36C32 48 56 54 60 64"), { under: "#0", at: [48, 60] });
      s.put("t4", tape("M36 64C40 55 66 46 71 31C74 16 56 10 48 23C40 10 20 16 24 32C29 47 56 55 60 64"), { under: "#0", at: [48, 60] });
      s.flip(330, "t1", 490, "t2", 660, "t3", 800, "t4", 1700, "t3", 1800, "t2", 1890, "t1", 1980);
      s.move("t4", [[800, { sx: 0.92, sy: 0.96 }, "out"], [930, { s: 1.06 }], [1080, { r: 4 }], [1260, { r: -4 }], [1440, { r: 3 }], [1580, {}, "in"], [1700, { sy: 0.9 }]]);
      s.put("face", oval(48, 104.6, 3.6, 2.8, "red", 4) + blush(48, 104.4, 10, "red", 1, 2.6)).put("face2", smile(48, 103, 3.4) + blush(48, 104.4, 10, "red", 1, 2.6));
      s.flip(240, "face2", 700, "face", 820, "face2", 940, "face", 1180, "face2", 1300, "face", 1460, "face2", 2160);
      s.move("it", [[0, {}], [110, { sy: 0.95, sx: 1.02 }], [240, { y: -3 }], [360, {}], [660, { r: -2.4 }], [900, { r: 2.4 }], [1140, { r: -2.4 }], [1380, { r: 1.6 }], [1500, {}], ...[1580, 1650, 1720, 1790, 1860, 1930].map((t, i) => [t, { x: i % 2 ? 0.9 : -0.9 }]), [2010, { sy: 0.94, sx: 1.03 }, "out"], [2150, {}]]);
      s.wisp("n1", quaver(76, 44, "red"), { x: 78, y: 44, by: [6, -20], from: 920, ms: 800, r: 14 }).wisp("n2", quaver(14, 46, "lilac"), { x: 16, y: 46, by: [-6, -18], from: 1080, ms: 760, r: -12 });
    },
  },

  // the horn swallows, holds it, and out it comes: a whole line of music
  record: {
    ms: 2400,
    peak: 760,
    buzz: [700],
    again: ["shiver", () => quaver(9, 14, "red"), [26, 26]],
    play(s) {
      s.move("x-horn", [[0, {}], [200, { r: 5, sx: 0.9, sy: 0.92 }], [420, { r: 9, sx: 1.12, sy: 0.84 }], [560, { r: 10, sx: 1.16, sy: 0.82 }, "in"], [700, { r: -7, sx: 0.94, sy: 1.12 }, "out"], [860, { r: -4, s: 1.03 }], [1050, { r: -7, s: 1.06 }], [1240, { r: -3, s: 1.02 }], [1430, { r: -7, s: 1.05 }], [1640, { r: 4 }], [1840, { r: -2 }], [2020, {}]]);
      s.move("#2", [[0, {}], [420, { sy: 0.97 }], [560, { sy: 1.06, sx: 0.98 }, "in"], [700, { sy: 0.92, sx: 1.03 }, "out"], [860, {}], [1050, { sy: 0.97 }], [1240, {}], [1430, { sy: 0.97 }], [1620, {}]]);
      s.put("w1", tune(3, 1, [[24, 4, "gold"]])).put("w2", tune(-3, 2, [[27, 6, "gold"], [18, -10, "lilac"]]));
      const notes = [[27, 6, "gold"], [16, -10, "lilac"], [38, -18, "red"], [62, -22, "gold"]];
      s.put("w3", tune(4, 3, notes), { at: [43, 30] }).put("w4", tune(-3, 3, notes.map(([x, y, k], i) => [x, y + (i % 2 ? 4 : -3), k])), { at: [43, 30] });
      s.flip(700, "w1", 790, "w2", 890, "w3", 1040, "w4", 1190, "w3", 1340, "w4", 1490, null);
      s.put("love", heart(66, -18, 13) + quaver(36, -16, "gold") + quaver(14, -8, "lilac"), { at: [43, 10] }).fade("love", [[1490, 1], [1800, 1], [2200, 0]]).move("love", [[1490, {}, "out"], [2200, { x: 3, y: -16, r: 7 }]]);
      s.fade("x-gleam", [[0, 1], [500, 0], [640, 1], [780, 0], [920, 1], [1060, 0], [1200, 1], [1340, 0], [1480, 1]]);
    },
  },

  // the shutter clicks, and for a moment it's another evening: two of them, very close
  snapshot: {
    ms: 2500,
    peak: 1500,
    buzz: [260, 1440],
    again: ["sway", "heart", [66, 44]],
    play(s) {
      const into = { into: ".it-window", view: "0 0 46 47.4" };
      const bg = `<path d="M0 0H46V48H0Z" fill="${ink("lilac", 3)}"/><path d="M0 14H46V48H0Z" fill="${ink("blush", 2)}"/><path d="M0 24H46V48H0Z" fill="${ink("gold", 2)}"/><circle cx="23" cy="27" r="13" fill="${ink("red", 2)}"/><path d="M0 34H46V48H0Z" fill="${ink("lilac", 4)}"/><path d="M14 37H32M18 40.4H28" stroke="${ink("gold", 1)}" stroke-width="1.2" stroke-linecap="round"/><path d="M0 42C12 40 34 40 46 42V48H0Z" fill="${ink("ink", 4)}"/>`;
      s.put("eve", bg, into).put("p1", TWO(-3), { ...into, at: [23, 42] }).put("p2", TWO(4), { ...into, at: [23, 42] }).put("p3", TWO(11), { ...into, at: [23, 42] });
      s.put("hh", heart(23, 11, 11), { ...into, at: [23, 13] }).put("blank", `<path d="M-2 -2H48V50H-2Z" fill="${ink("china", 1)}"/>`, into);
      s.fade("blank", [[250, 0], [270, 1], [520, 1], [1000, 0], [2080, 0], [2150, 1], [2200, 1], [2420, 0]]).on("eve", 270, 2160);
      s.flip(270, "p1", 1180, "p2", 1300, "p3", 2160);
      s.fade("hh", [[1380, 0], [1420, 1], [2160, 1], [2170, 0]]).move("hh", [[1380, { s: 0.2, y: 6 }, "out"], [1540, { s: 1.24 }], [1660, { s: 1 }], [1840, { s: 1.14 }], [1960, { s: 1 }], [2160, { y: -2 }]]);
      s.move("it", [[0, {}], [140, { sy: 0.95, sx: 1.03 }], [260, { y: -5, r: -3 }, "out"], [420, { y: 0, r: 2.6 }], ...[520, 600, 680, 760, 840, 920].map((t, i) => [t, { r: i % 2 ? 2.4 : -2.4 }]), [1040, {}], [2080, {}], [2160, { s: 0.97 }], [2300, {}]]);
      s.put("click", `<g stroke="var(--it-spark)" stroke-width="3" stroke-linecap="round">${[-150, -120, -90, -60, -30].map((a) => { const [c, d] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; return `<path d="M${(48 + c * 36).toFixed(1)} ${(64 + d * 36).toFixed(1)}L${(48 + c * 45).toFixed(1)} ${(64 + d * 45).toFixed(1)}"/>`; }).join("")}</g>`, { at: [48, 64] }).fade("click", [[250, 0], [270, 1], [380, 1], [500, 0]]).move("click", [[260, { s: 0.8 }, "out"], [500, { s: 1.14 }]]);
    },
  },

  // the little train printed on it goes once round behind the tickets, and is back on time
  ticket: {
    ms: 2500,
    peak: 700,
    buzz: [420, 2120],
    again: ["tip", () => puff(12, 12, 1.2), [70, 60]],
    play(s) {
      s.put("empty", g(SEAT, `<path d="M15.4 75.4H55.4V92.4H15.4Z" fill="${ink("gold", 2)}"/>${stroke("M16 91.6H54", "gold", 3, 1.6, 'stroke-dasharray="3 2.6"')}`), { over: "x-ticket-a" });
      s.put("train", g(SEAT, TRAIN()), { at: [40, 96] });
      s.put("back", g("translate(80 0) scale(-1 1)", TRAIN()), { at: [45, 89], under: "x-ticket-b" });
      s.move("train", [[150, {}], [330, { x: -5, r: 1 }, "in"], [640, { x: 26, y: -3 }, "line"], [820, { x: 47, y: -8, r: -10, s: 0.94 }], [900, { x: 53, y: -16, r: -40, s: 0.86 }], [1700, { x: -58, y: 2, s: 0.86 }], [1780, { x: -56, y: 8, r: 12, s: 0.92 }, "out"], [2120, { x: 3, y: -0.4 }], [2260, {}]]);
      s.on("train", 150, 900, 1720, 2480).on("empty", 150, 2480);
      s.move("back", [[900, { x: 42, y: -46, r: 34, s: 0.8 }], [1000, { x: 34, y: -53, r: 12, s: 0.78 }, "line"], [1240, { x: 8, y: -52, r: -3, s: 0.76 }, "line"], [1500, { x: -26, y: -40, r: -20, s: 0.78 }], [1720, { x: -46, y: -8, r: -64, s: 0.82 }]]).on("back", 900, 1720);
      s.wisp("s1", puff(66, 84, 1), { x: 66, y: 84, by: [-7, -13], from: 620, ms: 620 }).wisp("s2", puff(82, 48, 1.1), { x: 82, y: 48, by: [6, -12], from: 940, ms: 640 }).wisp("s3", puff(50, 26, 1), { x: 50, y: 26, by: [7, -11], from: 1200, ms: 640 }).wisp("s4", puff(20, 34, 1.1), { x: 20, y: 34, by: [5, -12], from: 1440, ms: 640 });
      s.wisp("love", heart(66, 70, 13), { x: 66, y: 70, by: [3, -15], from: 2080, ms: 420, r: 8 });
      s.move("x-ticket-a", [[0, {}], [330, { r: -1.4 }], [640, { r: 1.6 }], [900, { r: 0 }], [1980, { r: -1.6 }], [2120, { r: 1.2 }], [2300, {}]]).move("empty", [[0, {}], [330, { r: -1.4 }], [640, { r: 1.6 }], [900, { r: 0 }], [1980, { r: -1.6 }], [2120, { r: 1.2 }], [2300, {}]], { pivot: [48, 111] });
      s.move("x-ticket-b", [[900, {}], [1080, { r: 3 }], [1300, { r: -2 }], [1500, { r: 1 }], [1700, {}]]);
    },
  },

  // it opens where it always opens: at the flower somebody pressed in it
  book: {
    ms: 2500,
    peak: 1180,
    buzz: [420, 2240],
    again: ["squash", "heart", [48, 34]],
    play(s) {
      s.put("page", flat(LEAF, "paper", 2, 1.6) + [56, 64, 72, 80, 88].map((y) => scribble(y)).join(""), { over: "#0" }).on("page", 300, 2210);
      s.put("spot", flat(LEAF, "paper", 1, 1.6) + stroke("M46 92C47 82 44 76 46 68", "leaf", 3, 1.3, 'opacity=".5"') + oval(46, 66, 9, 8, "lilac", 1, 'opacity=".8"') + scribble(97, 34), { over: "page" }).on("spot", 940, 2050);
      for (const i of [1, 2, 3]) s.put(`l${i}`, flat(LEAF, "paper", i % 2 ? 2 : 1, 1.6) + (i < 3 ? [56, 64, 72, 80, 88].map((y) => scribble(y, 32)).join("") : ""), { at: [17, 74] });
      [1, 2, 3].forEach((i) => s.on(`l${i}`, 400 + i * 110, 640 + i * 110).move(`l${i}`, [[400 + i * 110, {}, "in"], [530 + i * 110, { sx: 0.1, k: -5, y: -3 }, "out"], [640 + i * 110, { sx: -0.36 }]]));
      s.put("inside", flat(COVER, "dusk", 3, 2) + flat("M20 47H71V101H20Z", "blush", 2, 0), { at: [16, 76], under: "#0" });
      s.move("x-cover", [[0, {}], [120, { sx: 0.99, r: -1 }, "in"], [300, { sx: 0.1, k: -5 }], [2210, { sx: 0.1, k: -5 }, "out"], [2300, { sx: 1.02 }], [2380, {}]]).off("x-cover", 300, 2210);
      s.on("inside", 300, 2210).move("inside", [[300, { sx: -0.06 }, "out"], [450, { sx: -0.46 }], [560, { sx: -0.4 }], [2080, { sx: -0.42 }, "in"], [2210, { sx: -0.06 }]]);
      const bloom = daisy("press", 46, 64, { n: 8, r: 9, rx: 4.6, ry: 7, k: "lilac", heart: 5.2 });
      s.put("flat", stroke("M46 92C47 82 44 76 46 66", "leaf", 4, 4.4) + stroke("M46 92C47 82 44 76 46 66", "leaf", 2, 1.8) + flat("M46.4 84C50 78 56 77 60 78.4C58 83.4 53 86 46.4 84Z", "leaf", 2, 1.4) + bloom, { at: [46, 92] }).on("flat", 960, 2050);
      s.move("flat", [[960, { s: 0.96, sy: 0.9 }], [1060, { sy: 0.9 }, "out"], [1220, { y: -26, sy: 1.12, r: -6 }], [1380, { y: -23, s: 1.06, r: 7 }], [1560, { y: -25, s: 1.06, r: -5 }], [1740, { y: -23, s: 1.04, r: 4 }], [1860, { y: -24 }, "in"], [2010, { y: 0, sy: 0.92 }]]);
      s.wisp("p1", heart(66, 30, 10), { x: 66, y: 30, by: [6, -14], from: 1240, ms: 760, r: 10 }).wisp("p2", glint(28, 32, 7), { x: 28, y: 32, by: [-4, -8], from: 1340, ms: 620, r: 40 });
      s.wisp("dust", puff(82, 98, 0.9), { x: 82, y: 98, by: [10, -5], from: 2220, ms: 280 });
      s.move("it", [[0, {}], [120, { sy: 0.97 }], [300, { y: -2 }], [440, {}], [2210, {}], [2280, { sy: 0.94, sx: 1.03 }, "out"], [2420, {}]]);
    },
  },

  // there's somebody under it: up it goes on a fountain, and down again
  boat: {
    ms: 2500,
    peak: 900,
    buzz: [760, 2020],
    again: ["sway", "heart", [70, 40]],
    play(s) {
      s.put("whale", WHALE(dot(24, 99, 2.8, "ink") + `<circle cx="23" cy="98" r="1" fill="var(--it-shine)"/>` + stroke("M14 106Q20 110.4 27 107", "dusk", 4, 1.8) + oval(31, 103.4, 3.4, 2, "blush", 3)), { at: [48, 111], under: "x-boat" });
      s.put("whale2", WHALE(stroke("M20.6 100Q24 96 27.4 100", "ink", 2, 2.1) + stroke("M14 105.4Q20 111 27 106.4", "dusk", 4, 1.8) + oval(31, 103.4, 3.4, 2, "blush", 3)), { at: [48, 111], under: "x-boat" });
      const clip = [[330, { sy: 0.2 }, "out"], [600, { sy: 1.05 }], [710, { sy: 0.95, sx: 1.02 }], [800, { sy: 1.05 }], [1000, { sy: 0.98 }], [1200, { sy: 1.02 }], [1400, { sy: 0.98 }], [1600, { sy: 1.02 }], [1760, { sy: 0.97 }, "in"], [2060, { sy: 0.2 }]];
      s.move(["whale", "whale2"], clip).flip(330, "whale", 780, "whale2", 1700, "whale", 2060);
      s.put("s1", spout(16, 0, 2), { under: "whale" }).put("s2", spout(34, 1, 3), { under: "x-boat" }).put("s3", spout(36, 2.4, 5), { under: "x-boat" });
      s.flip(700, "s1", 780, "s2", 900, "s3", 1020, "s2", 1140, "s3", 1260, "s2", 1380, "s3", 1500, "s2", 1600, "s1", 1700);
      s.move("x-boat", [[0, {}], [160, { r: -3 }], [330, { r: 4 }], [600, { y: -20, r: -4 }], [710, { y: -17, r: 2 }, "in"], [900, { y: -63, r: 5, s: 0.86 }], [1060, { y: -57, r: -6, s: 0.86 }], [1220, { y: -62, r: 5, s: 0.86 }], [1380, { y: -57, r: -5, s: 0.86 }], [1540, { y: -60, r: 3, s: 0.86 }, "in"], [1760, { y: -20, r: -4, s: 0.95 }], [2020, { y: 3, r: 5, sy: 0.95 }, "out"], [2180, { r: -3 }], [2340, { r: 1.6 }], [2470, {}]]);
      s.move("x-flag", [[600, {}], [740, { sx: 0.8, k: 10 }], [900, { sx: 1.1, k: -16 }], [1060, { k: 12 }], [1220, { k: -12 }], [1380, { k: 12 }], [1540, { k: -10 }], [1760, { k: 14, sx: 0.9 }], [2020, { k: -8 }], [2200, {}]]);
      // the hull is in front of the sea only when it's up there; the sea hides whoever is under it
      s.move("x-wave", [[0, {}], [240, { x: -3 }], [480, { x: 2, y: -2 }], [760, { x: -2 }], [1100, { x: 3 }], [1500, { x: -3 }], [1900, { x: 2 }], [2040, { y: -3, sy: 1.02 }], [2200, {}]]);
      s.wisp("h", heart(76, 30, 11), { x: 76, y: 30, by: [6, -16], from: 1000, ms: 820, r: 12 });
    },
  },

  // all the way over: a storm, and when it has cleared there's somebody standing beside the house
  globe: {
    ms: 2500,
    peak: 1620,
    buzz: [640, 1640],
    again: ["shiver", () => `<g fill="${ink("ice", 1)}" stroke="${ink("ice", 4)}" stroke-width="1.6"><circle cx="8" cy="12" r="3"/><circle cx="16" cy="8" r="2.2"/><circle cx="16" cy="16" r="2.6"/></g>`, [48, 32]],
    play(s) {
      s.move("it", [[0, {}], [140, { sy: 0.96, r: 0 }], [260, { y: -6, r: 12 }, "in"], [560, { y: -10, r: -184 }, "out"], [660, { y: -7, r: -172 }], [760, { y: -10, r: -188 }], [860, { y: -8, r: -176 }, "in"], [1160, { y: -5, r: -366 }, "out"], [1280, { y: 0, r: -354 }], [1400, { r: -363 }], [1520, { r: -360 }]], { pivot: [48, 72] }).air(180, 1260);
      const into = { under: "#1", at: [48, 66] };
      for (const i of [1, 2, 3, 4]) s.put(`s${i}`, storm(i, i < 4 ? 26 : 16), into);
      s.flip(240, "s1", 340, "s2", 440, "s3", 540, "s1", 640, "s2", 740, "s3", 840, "s1", 940, "s2", 1040, "s3", 1140, "s1", 1240, "s2", 1340, "s3", 1440, "s4", 1560, null, 2220, "s4", 2310, "s2", 2390, "s4", 2470);
      s.move(["s1", "s2", "s3"], [[240, {}, "line"], [1440, { r: 420 }], [2220, { r: 420 }, "line"], [2470, { r: 480 }]]);
      const e = dot(25.4, 77.2, 1, "ink") + dot(29, 77.2, 1, "ink");
      s.put("m1", SNOWMAN("M21 86L16.6 83M32.6 86L36.4 83.6", e), { ...into, at: [27, 94] }).put("m2", SNOWMAN("M21 86L16.6 83M32.6 86L37 79", e), { ...into, at: [27, 94] }).put("m3", SNOWMAN("M21 86L16.6 83M32.6 86L34.6 78", stroke("M24.4 77.6Q25.4 76 26.4 77.6M28.4 77.6Q29.4 76 30.4 77.6", "ink", 2, 1.1)), { ...into, at: [27, 94] });
      s.flip(1200, "m1", 1620, "m2", 1740, "m3", 1860, "m2", 1980, "m3", 2100, "m1", 2330);
      s.move(["m1", "m2", "m3"], [[1500, {}], [1600, { sy: 0.86, sx: 1.08 }, "out"], [1700, { y: -5, sy: 1.06 }, "in"], [1800, { sy: 0.93 }], [1900, {}]]);
      s.put("light", `<circle cx="48" cy="77" r="15" fill="url(#it-firefly)"/>`, into).fade("light", [[1500, 0], [1640, 1], [2200, 1], [2380, 0]]);
      s.put("sm", heart(56, 52, 7), { ...into, at: [56, 54] }).fade("sm", [[1640, 0], [1720, 1], [2040, 1], [2220, 0]]).move("sm", [[1640, { y: 6, s: 0.3 }, "out"], [1840, { y: 0, s: 1.1 }], [2220, { y: -7, x: -2, s: 0.9 }]]);
    },
  },
});
