// What the things on the pinboard do when they're pressed, and the record on the song card: one idea each, drawn in the
// page's own px on top of the card, and gone when it's over (perform.js, `performOn`).
import { still } from "../items/motion.js";
import { performOn } from "./perform.js";
import { at, blush, cut, daisy, disc, dot, eyes, fill, flat, g, gift, glad, glint, heart, heartPath, ink, mouth, oval, quaver, shine, shut, smile, stroke } from "./pen.js";

/** Where `el` is on `root`, in px, before anything was turned. */
function within(root, el) {
  const from = (one) => {
    let [x, y] = [0, 0];
    for (let node = one; node; node = node.offsetParent) [x, y] = [x + node.offsetLeft, y + node.offsetTop];
    return [x, y];
  };
  const [[x0, y0], [x, y]] = [from(root), from(el)];
  return { x: x - x0, y: y - y0, w: el.offsetWidth, h: el.offsetHeight };
}
const part = (d, k, w, upto, n = 2) => stroke(d, k, n, w, `pathLength="100" stroke-dasharray="${upto} 200"`);
const PENCIL = `${flat("M0 0L4 -9L26 -31L32 -25L10 -3Z", "gold", 2, 1.6)}${flat("M0 0L4 -9L10 -3Z", "wood", 1, 1.6)}${fill("M0 0L1.6 -3.6L3.8 -1.4Z", "ink", 2)}${flat("M23 -28L26 -31Q29 -34 32 -31Q35 -28 32 -25L29 -22Z", "red", 2, 1.6)}`;
/** The pencil that writes along a line (Drawing.jsx): its point is at 0, 0. */
export const pencil = () => `<svg viewBox="0 0 36 36" width="36" height="36" style="position:absolute;left:0;top:-36px;max-width:none;overflow:visible" aria-hidden="true">${g("translate(0 36)", PENCIL)}</svg>`;

// ---------- a photo on a pin: there's something on its back ----------
export function polaroid(root) {
  const [w, h] = [root.offsetWidth, root.offsetHeight];
  const [x, y, size] = [w / 2, h * 0.47, w * 0.46];
  const line = heartPath(x, y, size);
  const back = (more) => `<path d="M6 .75H${w - 6}Q${w - 0.75} .75 ${w - 0.75} 6V${h - 6}Q${w - 0.75} ${h - 0.75} ${w - 6} ${h - 0.75}H6Q.75 ${h - 0.75} .75 ${h - 6}V6Q.75 .75 6 .75Z" fill="var(--card)" stroke="var(--edge)" stroke-width="1.5"/><path d="M12 12H${w - 12}V${h - 34}H12Z" fill="var(--edge)" opacity=".4"/>${more}`;
  const pin = `<g transform="translate(${w / 2 - 8} -9)">${stroke("M8 12V21", "metal", 4, 1.4)}${flat(disc(8, 7, 5.6), "red", 2, 1.2)}<circle cx="6.2" cy="5.2" r="1.4" fill="var(--it-shine)"/></g>`;
  return performOn(root, {
    ms: 2500,
    peak: 1500,
    play(s) {
      const o = { box: [0, 0, w, h], z: 2 };
      s.put("b", back(""), o);
      [14, 34, 58, 80].forEach((upto, i) => s.put(`h${i}`, part(line, "red", 3.4, upto), o));
      s.put("h4", stroke(line, "red", 2, 3.4), o).put("full", heart(x, y, size) + shine(`M${x - size * 0.3} ${y - size * 0.1}Q${x - size * 0.3} ${y - size * 0.26} ${x - size * 0.16} ${y - size * 0.28}`, 3) + stroke(`M${x - 20} ${h - 18}Q${x - 6} ${h - 23} ${x + 4} ${h - 18}T${x + 22} ${h - 20}`, "red", 2, 2), { ...o, at: [x, y] }).put("pin", pin, o);
      s.on("b", 270, 2230).on("pin", 270, 2230).flip(560, "h0", 680, "h1", 800, "h2", 920, "h3", 1040, "h4", 1220, "full", 2230);
      s.move("full", [[1220, { s: 0.94 }, "out"], [1360, { s: 1.12 }], [1500, { s: 0.98 }], [1620, { s: 1.08 }], [1760, { s: 1 }]]);
      // it swings a little on its pin, turns over, and turns back
      s.move("it", [[0, {}], [110, { r: 2.4 }, "in"], [270, { sx: 0.03, r: 1 }, "out"], [450, { r: -2 }], [700, { r: 1.2 }], [1000, { r: -0.6 }], [1300, {}], [2060, {}, "in"], [2230, { sx: 0.03 }, "out"], [2360, { r: 1.6 }], [2500, {}]], { pivot: [w / 2, 0] });
    },
  });
}

// ---------- the reasons: the heart in front of them is glad of every one ----------
export function reason(root) {
  const bullet = root.querySelector(".shrine-pin__bullet");
  if (!bullet) return null;
  const b = within(root, bullet.parentElement);
  const [x, y] = [b.x + 7, b.y + b.h / 2];
  return performOn(root, {
    ms: 1300,
    peak: 420,
    buzz: [],
    again: [heart(12, 12, 10), [x, y - 14]],
    play(s) {
      const box = { box: [x - 20, y - 20, 40, 40], z: 3 };
      s.put("glad", gift("rb", 20, 20, 21) + glad(20, 18, 3.6, 1.8, 1.4) + smile(20, 20.6, 1.6, 1.3), { ...box, at: [20, 28] });
      s.on("glad", 160, 1180).move("glad", [[160, { s: 0.62 }, "out"], [300, { y: -13, sy: 1.1, r: -10 }, "in"], [440, { sy: 0.8, sx: 1.16 }, "out"], [580, { y: -7, r: 8 }, "in"], [710, { sy: 0.9, sx: 1.06 }, "out"], [850, { r: -7 }], [980, { r: 5 }], [1180, { s: 0.6 }]]);
      s.wisp("a", heart(20, 8, 8), { ...box, x: 20, y: 8, by: [-9, -14], from: 420, ms: 640, r: -20 }).wisp("c", heart(26, 10, 6), { ...box, x: 26, y: 10, by: [9, -13], from: 500, ms: 600, r: 20 });
    },
  });
}

// ---------- favourites: a pencil comes and underlines the one that was pressed ----------
export function favourite(root, li) {
  const words = li?.querySelector("span");
  if (!words) return null;
  const b = within(root, words);
  const w = Math.min(b.w, 150) + 6;
  const y = 16;
  const line = `M3 ${y}C${w * 0.2} ${y - 4} ${w * 0.4} ${y + 3} ${w * 0.62} ${y - 1}S${w - 4} ${y - 2} ${w} ${y - 3}`;
  return performOn(root, {
    ms: 2000,
    peak: 1000,
    play(s) {
      const o = { box: [b.x - 3, b.y + b.h - 17, w + 30, 34], z: 2 };
      [26, 52, 78].forEach((upto, i) => s.put(`l${i}`, part(line, "red", 2.6, upto), o));
      s.put("l3", stroke(line, "red", 2, 2.6), o).put("love", heart(w + 12, y - 6, 14), { ...o, at: [w + 12, y] });
      s.put("pen", g(`translate(3 ${y})`, PENCIL), { ...o, at: [3, y] });
      s.flip(330, "l0", 450, "l1", 570, "l2", 690, null).fade("l3", [[690, 0], [691, 1], [1640, 1], [1960, 0]]);
      s.move("pen", [[60, { x: -20, y: -24, r: -20 }, "out"], [250, { x: 0, y: 0 }], [450, { x: w * 0.34, y: -1, r: 7 }], [570, { x: w * 0.6, y: 0, r: -5 }], [700, { x: w - 3, y: -3, r: 5 }], [810, { x: w + 9, y: -11, r: -4 }], [900, { x: w + 4, y: -8, r: 4 }], [990, { x: w + 12, y: 1, r: 0 }], [1100, { x: w + 14, y: -4 }], [1400, { x: w + 34, y: -40, r: 24 }]]).fade("pen", [[60, 0], [180, 1], [1180, 1], [1400, 0]]);
      s.fade("love", [[880, 0], [900, 1], [1640, 1], [1960, 0]]).move("love", [[880, { s: 0.4 }, "out"], [1060, { s: 1.24, r: 8 }], [1200, { s: 1, r: 4 }], [1400, { s: 1.14, r: 6 }], [1540, { s: 1, r: 4 }]]);
    },
  });
}

// ---------- a rosette: it spins like a coin, and lands under a crown ----------
const CROWN = (id) => `${cut(id, "M3 21L1 6L9.4 12L16 1L22.6 12L31 6L29 21Q16 25 3 21Z", "gold", { by: [-2, -1.6], line: 1.7 })}${dot(1.6, 5.4, 2, "red")}${dot(16, 1.4, 2.2, "red")}${dot(30.4, 5.4, 2, "red")}${stroke("M5 18.4Q16 21.6 27 18.4", "gold", 4, 1.2)}`;
export function rosette(li, tone) {
  const [w, h] = [li.offsetWidth, li.offsetHeight];
  const round = li.dataset.shape === "round";
  const back = `<g transform="scale(${w / 100} ${h / 104})">${flat("M34 74L24 101L35.4 96.6L42.6 103L50 80ZM66 74L76 101L64.6 96.6L57.4 103L50 80Z", tone, 3, 1.8)}${flat(disc(50, 46, 44), tone, 2, 1.8)}${flat(disc(50, 46, 34.6), tone, 1, 1.6)}${heart(50, 47, 34, "red")}</g>`;
  return performOn(li, {
    ms: 2100,
    peak: 1160,
    buzz: [1160],
    play(s) {
      const x = round ? w / 2 : 22;
      if (round) s.put("back", back, { box: [0, 0, w, h], z: 2 }).on("back", 200, 330, 480, 620);
      s.move("it", round
        ? [[0, {}], [90, { sx: 1.05 }, "in"], [200, { sx: 0.04, y: -5 }, "out"], [262, { y: -7 }, "in"], [330, { sx: 0.04, y: -8 }, "out"], [404, { y: -8 }, "in"], [480, { sx: 0.04, y: -7 }, "out"], [550, { y: -6 }, "in"], [620, { sx: 0.04, y: -4 }, "out"], [740, { sx: 1.08, sy: 0.96 }], [860, {}], [1150, {}, "out"], [1230, { y: 2.5, sy: 0.95, sx: 1.04 }], [1360, { r: 5 }], [1500, { r: -4 }], [1640, { r: 2 }], [1800, {}]]
        : [[0, {}], [140, { r: -4 }], [280, { r: 4 }], [420, { r: -2 }], [560, {}], [1150, {}, "out"], [1230, { y: 2.5, sy: 0.94 }], [1380, {}]], { pivot: [w / 2, h * 0.45] });
      s.put("crown", CROWN("crown"), { box: [x - 16, round ? -15 : -18, 32, 24], at: [16, 20], z: 3 });
      s.fade("crown", [[860, 0], [940, 1], [1840, 1], [2060, 0]]).move("crown", [[860, { y: -34, r: -24 }, "in"], [1150, { y: 1, r: 5 }, "out"], [1270, { y: -5, r: -9 }, "in"], [1380, { y: 0, r: -6 }], [1840, { r: -6 }, "in"], [2060, { y: -14, r: 8 }]]);
      const o = { box: [x - 30, -24, 60, 40], z: 3 };
      s.wisp("g1", glint(8, 14, 6), { ...o, x: 8, y: 14, by: [-4, -5], from: 1180, ms: 520, r: 45 }).wisp("g2", glint(53, 12, 7), { ...o, x: 53, y: 12, by: [4, -5], from: 1260, ms: 520, r: -45 });
    },
  });
}

// ---------- what they say: the bubble is typing … and says it again ----------
export function says(root) {
  const lines = [...root.querySelectorAll("blockquote")];
  if (!lines.length) return null;
  const b = within(root, lines[0]);
  return performOn(root, {
    ms: 1500 + Math.min(4, lines.length) * 130,
    peak: 960,
    calm: 1130,
    play(s) {
      const o = { box: [b.x, b.y, 60, 24], z: 2 };
      const three = (up) => [10, 26, 42].map((x, i) => dot(x, i === up ? 7 : 14, i === up ? 4.6 : 3.8, "red", i === up ? 2 : 1)).join("");
      [0, 1, 2].forEach((i) => s.put(`d${i}`, three(i), o));
      s.flip(170, "d0", 300, "d1", 430, "d2", 560, "d0", 690, "d1", 800, "d2", 910);
      lines.forEach((line, i) => {
        const t = 920 + Math.min(4, i) * 130;
        s.off(line, 120, t);
        s.move(line, [[t, { s: 0.86, y: 4 }, "out"], [t + 150, { s: 1.045 }], [t + 290, { s: 0.99 }], [t + 400, {}]], { pivot: [0, line.offsetHeight] });
      });
      s.move("it", [[0, {}], [110, { s: 0.975 }], [260, { s: 1.012 }], [380, {}], [860, { s: 0.985 }, "out"], [1000, { s: 1.025 }], [1140, { s: 0.995 }], [1260, {}]], { pivot: [28, root.offsetHeight + 8] });
      s.wisp("love", heart(9, 9, 12), { box: [root.offsetWidth - 34, root.offsetHeight - 32, 18, 18], z: 2, x: 9, y: 9, by: [4, -20], from: 980, ms: 640, r: 14 });
      s.move("shrine-pin__tail", [[0, {}], [250, { r: 9 }], [420, { r: -7 }], [590, { r: 7 }], [760, { r: -5 }], [960, { sy: 1.35, r: 4 }], [1160, { r: -3 }], [1320, {}]], { pivot: [10, 0] });
    },
  });
}

// ---------- how to cheer them up: a cloud over the list, and it doesn't stay ----------
const CLOUD = (k, face) => cut(`sky${k}`, "M14 42C2 42 1 27 12 26C12 12 30 8 36 18C43 9 58 14 56 26C67 27 66 42 55 42Z", k, { by: [-2.6, -2.6] }) + face;
const SUN = (turn, face) => `${g(`rotate(${turn} 34 28)`, stroke(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `M${(34 + Math.cos(a) * 21).toFixed(1)} ${(28 + Math.sin(a) * 21).toFixed(1)}L${(34 + Math.cos(a) * 26).toFixed(1)} ${(28 + Math.sin(a) * 26).toFixed(1)}`; }).join(""), "gold", 4, 5.6) + stroke(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `M${(34 + Math.cos(a) * 21).toFixed(1)} ${(28 + Math.sin(a) * 21).toFixed(1)}L${(34 + Math.cos(a) * 26).toFixed(1)} ${(28 + Math.sin(a) * 26).toFixed(1)}`; }).join(""), "gold", 2, 2.6))}${cut("sun", disc(34, 28, 16), "gold", { by: [-2.6, -2.4] })}${face}`;
export function cheer(root) {
  return performOn(root, {
    ms: 2500,
    peak: 1420,
    play(s) {
      const o = { box: [root.offsetWidth - 62, -18, 68, 70], z: 3 };
      const sad = eyes(34, 28, 6, 1.9, [0, 0.6]) + stroke("M31 35.6Q34 32.6 37 35.6", "ink", 2, 1.7);
      s.put("sun1", SUN(0, glad(34, 26.6, 5.4, 2.6) + smile(34, 31, 3) + blush(34, 31.4, 10, "red", 1, 2.4)), { ...o, at: [34, 28] }).put("sun2", SUN(22, glad(34, 26.6, 5.4, 2.6) + smile(34, 31, 3) + blush(34, 31.4, 10, "red", 1, 2.4)), { ...o, at: [34, 28] });
      s.put("grey", CLOUD("dusk", sad), { ...o, at: [34, 42] }).put("white", CLOUD("china", glad(34, 27.6, 6, 2.4, 1.7) + smile(34, 32.4, 2.4) + blush(34, 32.4, 11.4, "blush", 2, 2.6)), { ...o, at: [34, 42] });
      const drops = (list) => list.map(([x, y]) => flat(`M${x} ${y}C${x + 2} ${y + 3.4} ${x + 2.6} ${y + 4.6} ${x + 2.2} ${y + 5.8}C${x + 1.2} ${y + 7.4} ${x - 1.2} ${y + 7.4} ${x - 2.2} ${y + 5.8}C${x - 2.6} ${y + 4.6} ${x - 2} ${y + 3.4} ${x} ${y}Z`, "dusk", 2, 1.1)).join("");
      s.put("r1", drops([[18, 46], [34, 55], [48, 47]]), o).put("r2", drops([[18, 56], [34, 46], [48, 58]]), o);
      [520, 620, 720, 820, 920].forEach((t, i) => s.on(i % 2 ? "r2" : "r1", t, t + 100));
      const hover = [[80, { x: 40, s: 0.5 }, "out"], [360, { s: 1.06 }], [480, { s: 1 }], [600, { sy: 0.94, sx: 1.04 }], [720, {}], [840, { sy: 0.94, sx: 1.04 }], [980, {}], [1100, { sy: 0.88, sx: 1.06 }, "out"], [1240, { sy: 1.05 }], [1400, { x: -2, y: 4 }], [2000, { x: -14, y: 9, s: 0.9 }], [2400, { x: -46, y: 10, s: 0.7 }]];
      s.move(["grey", "white"], hover).fade("grey", [[80, 0], [180, 1], [1080, 1], [1200, 0]]).fade("white", [[1080, 0], [1160, 1], [2100, 1], [2360, 0]]);
      const beam = [1180, 1340, 1500, 1660, 1820, 1980, 2140, 2300, 2480];
      beam.slice(0, -1).forEach((t, i) => s.on(i % 2 ? "sun2" : "sun1", t, beam[i + 1]));
      s.move(["sun1", "sun2"], [[1180, { y: 20, x: -8, s: 0.6 }, "out"], [1420, { y: -7, s: 1.08 }], [1560, { y: -4, s: 1 }], [2160, { y: -4 }, "in"], [2480, { y: -16, s: 0.3 }]]);
      s.move("it", [[0, {}], [140, { r: 0.8 }], [420, { r: -0.5 }], [700, {}]], { pivot: [root.offsetWidth / 2, 0] });
    },
  });
}
/** One of its lines is ticked: a small sun round the box (for a wish: a star out of it). */
export function ticked(box, wish) {
  const rays = (from, to) => stroke(Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4 + 0.39; return `M${(24 + Math.cos(a) * from).toFixed(1)} ${(24 + Math.sin(a) * from).toFixed(1)}L${(24 + Math.cos(a) * to).toFixed(1)} ${(24 + Math.sin(a) * to).toFixed(1)}`; }).join(""), "gold", 3, 2.2);
  return performOn(box, {
    ms: 720,
    buzz: [],
    play(s) {
      const o = { box: [-16.5, -16.5, 48, 48], z: 2 };
      if (wish) return void s.wisp("star", glint(30, 14, 8), { ...o, x: 30, y: 14, by: [9, -14], from: 80, ms: 620, r: 90 }).wisp("two", heart(17, 15, 8), { ...o, x: 17, y: 15, by: [-7, -14], from: 180, ms: 520, r: -14 });
      s.put("a", rays(13, 15.4), o).put("b", rays(14.6, 20), o).put("c", rays(18.6, 21.4), o).flip(110, "a", 190, "b", 340, "c", 430);
    },
  });
}

// ---------- the wishlist: a star falls, and it falls for this one ----------
export function wish(root, li) {
  const box = (li ?? root.querySelector("li:not([data-done])") ?? root.querySelector("li"))?.querySelector(".shrine-pin__box");
  const b = box ? within(root, box) : { x: 20, y: 40, w: 18, h: 18 };
  const [w, x, y] = [root.offsetWidth, b.x + b.w / 2, b.y + b.h / 2];
  const [dx, dy] = [w + 8 - x, -26 - y]; // where it comes from
  const star = "M20 8L23.2 15.6L31.4 16.2L25.2 21.6L27.2 29.6L20 25.2L12.8 29.6L14.8 21.6L8.6 16.2L16.8 15.6Z";
  return performOn(root, {
    ms: 2100,
    peak: 720,
    play(s) {
      const o = { box: [x - 20, y - 20, 40, 40], at: [20, 20], z: 3 };
      const turn = (Math.atan2(dy, dx) * 180) / Math.PI;
      s.put("tail1", g(`rotate(${turn} 20 20)`, stroke("M34 14H62M36 20H78M34 26H58", "gold", 2, 2.2)), o).put("tail2", g(`rotate(${turn} 20 20)`, stroke("M34 15H50M36 21H64M34 27H70", "gold", 2, 2.2)), o);
      s.put("star", cut("wstar", star, "gold", { by: [-1.8, -1.6], line: 1.7 }) + eyes(20, 18.6, 3, 1.3) + smile(20, 21, 1.3, 1.2), o).put("wink", cut("wstar2", star, "gold", { by: [-1.8, -1.6], line: 1.7 }) + glad(20, 18.6, 3.2, 1.5, 1.3) + smile(20, 21, 1.6, 1.2), o);
      const fall = [[60, { x: dx, y: dy, s: 0.6 }, "in"], [700, {}, "out"]];
      s.move(["tail1", "tail2"], fall).flip(60, "tail1", 160, "tail2", 260, "tail1", 360, "tail2", 460, "tail1", 560, "tail2", 660);
      s.move(["star", "wink"], [[60, { x: dx, y: dy, r: 300, s: 0.6 }, "in"], [700, { sx: 1.2, sy: 0.76 }, "out"], [860, { y: -13, r: -12, sy: 1.08 }, "in"], [1010, { sx: 1.1, sy: 0.88 }, "out"], [1150, { r: 6 }], [1300, { r: -6 }], [1460, { r: 0 }], [1700, {}, "in"], [2060, { s: 0.2, r: 90 }]]);
      s.flip(60, "star", 1150, "wink", 1460, "star", 2060);
      s.wisp("a", glint(6, 8, 6), { ...o, x: 6, y: 8, by: [-6, -8], from: 720, ms: 560, r: 45 }).wisp("c", glint(36, 6, 5), { ...o, x: 36, y: 6, by: [8, -8], from: 780, ms: 520, r: -45 });
    },
  });
}

// ---------- a ticket of our firsts: the conductor's here ----------
const PUNCH = (open) => `${g(`rotate(${open ? 13 : 0} 30 14)`, flat("M30 8L58 2Q64 1 64 5Q64 8 59 9L34 17L10 16Q5 15 6 11Q7 8 12 8Z", "metal", 2, 1.8))}${g(`rotate(${open ? -13 : 0} 30 14)`, flat("M30 20L58 26Q64 27 64 23Q64 20 59 19L34 11L12 13Q6 15 7 18Q8 21 13 21Z", "metal", 3, 1.8))}${flat(disc(31, 14, 3.6), "gold", 2, 1.5)}`;
export function first(ticket) {
  const [w, h] = [ticket.offsetWidth, ticket.offsetHeight];
  return performOn(ticket, {
    ms: 1900,
    peak: 560,
    play(s) {
      const [x, y] = [w - 25, 17]; // beside its number: never on the words
      const o = { box: [x - 10, y - 14, 66, 28], at: [10, 14], z: 3 };
      s.put("open", PUNCH(true), o).put("shut", PUNCH(false), o);
      s.move(["open", "shut"], [[40, { x: 52, y: -8, r: 14 }, "out"], [360, { x: 4 }], [440, { x: 5 }, "in"], [560, { x: 0 }], [700, { x: 1 }, "in"], [980, { x: 60, y: -10, r: 16 }]]);
      s.flip(40, "open", 550, "shut", 690, "open", 980);
      // what is left of it, and what fell out
      s.put("hole", `<path d="${heartPath(14, 14, 17)}" fill="var(--card)" stroke="var(--mat-butter-edge)" stroke-width="1.5" stroke-linejoin="round"/>`, { box: [x - 14, y - 14, 28, 28], at: [14, 14], z: 2 }).fade("hole", [[555, 0], [560, 1], [1560, 1], [1880, 0]]).move("hole", [[560, { s: 0.7 }, "out"], [680, { s: 1.12 }], [800, { s: 1 }]]);
      s.put("bit", gift("bit", 14, 14, 15), { box: [x - 14, y - 14, 28, 28], at: [14, 14], z: 3 }).fade("bit", [[555, 0], [560, 1], [1200, 1], [1460, 0]]).move("bit", [[560, {}, "out"], [740, { x: -13, y: -20, r: -50 }], [960, { x: -20, y: -4, r: 30 }], [1200, { x: -12, y: 16, r: -30 }], [1460, { x: -20, y: 34, r: 20 }]]);
      s.move("it", [[0, {}], [440, {}], [550, { y: 1.5, r: 0.8 }, "out"], [660, { y: -1, r: -1.2 }], [800, { r: 0.6 }], [920, {}]], { pivot: [w / 2, h / 2] });
    },
  });
}

// ---------- the calendar looks ahead: its pages run on to the day itself ----------
export function calendar(root, page, days) {
  const b = within(root, page);
  const far = Math.abs(days);
  const pages = [...new Set([Math.round(far * 0.62), Math.round(far * 0.3), Math.min(3, far - 1), 1])].filter((n) => n > 0 && n < far);
  const number = page.querySelector(".pin-cal__days");
  const base = number ? within(page, number).y + number.offsetHeight / 2 + 21 : b.h / 2 + 18;
  const sheet = (inside) => `<path d="M1 0H${b.w - 1}V${b.h - 10}Q${b.w - 1} ${b.h - 1} ${b.w - 10} ${b.h - 1}H10Q1 ${b.h - 1} 1 ${b.h - 10}Z" fill="var(--card)" stroke="var(--edge)" stroke-width="1.5"/>${inside}`;
  const say = (n) => `<text x="${b.w / 2}" y="${base}" text-anchor="middle" fill="var(${days < 0 ? "--cal-past" : "--cal-red"})" style="font:700 ${String(n).length > 3 ? 54 : 72}px var(--font-hand)">${n}</text>`;
  const [x, y] = [b.w / 2, b.h / 2 - 4];
  return performOn(root, {
    ms: 2400,
    peak: 1080,
    buzz: [1080],
    play(s) {
      // (they lie under the page of today; with Reduce Motion that one stays, and they come up over it)
      const o = { box: [b.x, b.y, b.w, b.h], at: [b.w / 2, 0], z: still() ? 2 : 0 };
      s.put("day", sheet(`<path d="M8 6Q${b.w / 2} 26 ${b.w - 8} 6" fill="none" stroke="${ink("red", 4)}" stroke-width="1.4"/>${["red", "gold", "dusk", "lilac", "leaf"].map((k, i) => { const px = 26 + (i * (b.w - 52)) / 4; const py = 6 + 10 * (1 - ((px - b.w / 2) / (b.w / 2)) ** 2); return flat(`M${px - 8} ${py}H${px + 8}L${px} ${py + 14}Z`, k, 2, 1.4); }).join("")}`), o);
      s.put("h", gift("cal1", x - 15, y + 10, 40) + gift("cal2", x + 19, y + 16, 30, "lilac"), { ...o, at: [x, y + 26] });
      [...pages].reverse().forEach((n) => s.put(`n${n}`, sheet(say(n)), o));
      // one after the other they go up over the rings, quicker and quicker, today first
      const up = 260;
      s.off(page, 120 + up, 1880).move(page, [[0, {}], [120, {}, "in"], [120 + up, { sy: 0.03, k: -5 }], [1880, { sy: 0.03, k: -5 }, "in"], [2100, { sy: 1.02 }, "out"], [2190, { sy: 0.95, k: -1 }], [2300, {}]], { pivot: [b.w / 2, 0] });
      let t = 300;
      pages.forEach((n, i) => {
        const ms = 220 - i * 30;
        s.on(`n${n}`, 0, t + ms).move(`n${n}`, [[t, {}, "in"], [t + ms, { sy: 0.03, k: -5 }]]);
        t += ms * 0.72;
      });
      s.on("day", 0, 2400).on("h", 0, 2400).move("h", [[t, { s: 0.5 }, "out"], [t + 200, { s: 1.12 }], [t + 330, { s: 0.98 }], [t + 460, { s: 1.07 }], [t + 600, { s: 1 }]]);
    },
  });
}

// ---------- a coupon: scissors come along the dots, and it leans away. not yet! ----------
const SCISSORS = (open) => `${g(`rotate(${open} 20 20)`, flat("M20 20L23 44Q21 47 19.4 43L17 21Z", "metal", 2, 1.5) + `<path d="${disc(15, 9, 5.4, 6)}" fill="none" stroke="${ink("red", 4)}" stroke-width="5.4"/><path d="${disc(15, 9, 5.4, 6)}" fill="none" stroke="${ink("red", 2)}" stroke-width="2.8"/>`)}${g(`rotate(${-open} 20 20)`, flat("M20 20L17 44Q19 47 20.6 43L23 21Z", "metal", 1, 1.5) + `<path d="${disc(25, 9, 5.4, 6)}" fill="none" stroke="${ink("red", 4)}" stroke-width="5.4"/><path d="${disc(25, 9, 5.4, 6)}" fill="none" stroke="${ink("red", 2)}" stroke-width="2.8"/>`)}${dot(20, 21, 1.6, "gold")}`;
export function coupon(li) {
  const leaf = li.querySelector(".pin-coupon__leaf");
  const h = li.offsetHeight;
  return performOn(li, {
    ms: 1700,
    peak: 620,
    buzz: [440, 700],
    play(s) {
      const o = { box: [-15, -44, 40, 48], at: [20, 20], z: 3 };
      s.put("o", SCISSORS(17), o).put("m", SCISSORS(8), o).put("c", SCISSORS(1), o);
      const y = [10, h * 0.24 + 14, h * 0.5 + 16];
      s.move(["o", "m", "c"], [[40, { y: -16, r: -16, s: 0.8 }, "out"], [280, { y: y[0], r: 0 }], [440, { y: y[1] }], [560, { y: y[1] + 1 }], [700, { y: y[2] }], [860, { y: y[2] }], [960, { y: y[2] - 2, r: 7 }], [1050, { r: -7, y: y[2] - 3 }], [1140, { r: 6, y: y[2] - 4 }, "in"], [1440, { y: -20, r: -18, s: 0.8 }]]);
      s.flip(40, "o", 380, "m", 430, "c", 510, "m", 550, "o", 640, "m", 690, "c", 780, "m", 830, "o", 1440);
      if (leaf) s.move(leaf, [[300, {}], [440, { x: 1, r: 0.8 }], [560, { x: 0 }], [700, { x: 5, r: 2 }, "out"], [840, { x: 9, r: 3.4 }], [940, { x: 8, r: 2.4 }], [1020, { x: 9.5, r: 3.4 }], [1100, { x: 8, r: 2.4 }], [1240, { x: 4, r: 1 }], [1420, { x: -1, r: -0.6 }], [1560, {}]], { pivot: [0, h] });
    },
  });
}
/** A used one: it's stamped once more, as proof. */
export function stamped(li) {
  const stamp = li.querySelector(".pin-coupon__stamp");
  if (!stamp) return null;
  const b = within(li, stamp);
  const tool = flat("M12 20Q11 13 14.6 11Q10.6 1 20 1Q29.4 1 25.4 11Q29 13 28 20Z", "wood", 2, 1.7) + flat("M5 20H35Q37 20 37 22V27H3V22Q3 20 5 20Z", "red", 2, 1.7);
  return performOn(li, {
    ms: 1100,
    peak: 380,
    play(s) {
      s.put("tool", tool, { box: [b.x + b.w / 2 - 20, b.y + b.h - 34, 40, 28], at: [20, 27], z: 3 }).fade("tool", [[30, 0], [130, 1], [760, 1], [980, 0]]).move("tool", [[30, { y: -34, r: -14 }, "out"], [220, { y: -22, r: -8 }, "in"], [380, { y: 0, r: -6, sy: 0.94 }], [500, { y: 0, r: -6 }, "out"], [760, { y: -24, r: 4 }], [980, { y: -38, r: 10 }]]);
      const rays = stroke([-150, -115, -65, -30].map((a) => { const [c, d] = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)]; return `M${(30 + c * 27).toFixed(1)} ${(24 + d * 17).toFixed(1)}L${(30 + c * 35).toFixed(1)} ${(24 + d * 24).toFixed(1)}`; }).join(""), "gold", 3, 2.2);
      s.put("pow", rays, { box: [b.x + b.w / 2 - 30, b.y + b.h / 2 - 24, 60, 48], z: 2 }).on("pow", 380, 520);
      s.move("pin-coupon__leaf", [[0, { x: 6, y: 1, r: 1.4 }], [380, { x: 6, y: 1, r: 1.4 }, "out"], [450, { x: 6, y: 4, r: 0.6 }], [640, { x: 6, y: 1, r: 1.4 }], [1100, { x: 6, y: 1, r: 1.4 }]], { pivot: [0, li.offsetHeight] });
    },
  });
}

// ---------- the map: when they are there, one kiss, and the heart of the place beats ----------
export function arrive(root, place, [left, right]) {
  return performOn(root, {
    ms: 1300,
    peak: 330,
    play(s) {
      const lean = (x, r) => [[0, {}], [170, { x: -x * 0.5, r: -r * 0.4 }], [330, { x, r }, "out"], [430, { x: x * 0.8, r: r * 0.8 }], [540, { x, r }], [760, { x, r }], [960, {}]];
      s.move(".pin-map__pawn[data-who=b]", lean(1.2, 13), { add: true, pivot: [6, 15] }).move(".pin-map__pawn[data-who=a]", lean(-1.2, -13), { add: true, pivot: [6, 15] });
      const o = { box: [place.x - 20, place.y - 20, 40, 40], z: 2 };
      s.put("ring", stroke(heartPath(20, 20, 23), "red", 2, 2), { ...o, at: [20, 20] }).fade("ring", [[330, 0], [350, 0.9], [900, 0]]).move("ring", [[330, { s: 0.9 }, "out"], [900, { s: 1.6 }]]);
      const [x, y] = [(left.x + right.x) / 2 + 6 - place.x + 20, left.y - place.y + 18];
      s.wisp("a", heart(x, y, 7), { ...o, z: 3, x, y, by: [-13, -10], from: 340, ms: 760, r: -16 }).wisp("c", heart(x, y, 6, "lilac", 3), { ...o, z: 3, x, y, by: [13, -8], from: 420, ms: 720, r: 16 });
    },
  });
}

// ---------- the scratch card: a coin shows how; opened, its heart beats ----------
export function scratch(root, covered) {
  const node = root.querySelector(".pin-scratch__heart");
  const b = within(root, node);
  const coin = (sx) => g(`translate(20 20) scale(${sx} 1)`, `${flat(disc(2.4, 1.6, 15), "gold", 3, 1.8)}${flat(disc(0, 0, 15), "gold", 2, 1.8)}<path d="${disc(0, 0, 11)}" fill="none" stroke="${ink("gold", 3)}" stroke-width="1.6"/>${heart(0, 0.6, 12, "gold", 4)}`);
  if (!covered)
    return performOn(root, {
      ms: 1500,
      peak: 360,
      buzz: [140, 460],
      play(s) {
        s.move(node, [[0, {}], [140, { s: 1.08 }, "in"], [270, { s: 0.98 }], [380, { s: 0.98 }], [470, { s: 1.11 }, "in"], [620, { s: 0.98 }], [760, { s: 1.02 }], [900, {}]], { pivot: [b.w / 2, b.h / 2] });
        const o = { box: [b.x, b.y, b.w, b.h], z: 2 };
        s.put("ring1", stroke(heartPath(b.w / 2, b.h * 0.48, b.w * 1.02), "red", 1, 3), { ...o, at: [b.w / 2, b.h / 2] }).fade("ring1", [[130, 0], [150, 0.9], [620, 0]]).move("ring1", [[130, { s: 0.86 }, "out"], [620, { s: 1.02 }]]);
        s.put("ring2", stroke(heartPath(b.w / 2, b.h * 0.48, b.w * 1.02), "red", 2, 3), { ...o, at: [b.w / 2, b.h / 2] }).fade("ring2", [[460, 0], [480, 0.9], [1000, 0]]).move("ring2", [[460, { s: 0.88 }, "out"], [1000, { s: 1.06 }]]);
        s.wisp("a", heart(b.w * 0.16, b.h * 0.2, 11), { ...o, x: b.w * 0.16, y: b.h * 0.2, by: [-8, -22], from: 480, ms: 860, r: -14 }).wisp("c", heart(b.w * 0.84, b.h * 0.16, 9, "lilac", 3), { ...o, x: b.w * 0.84, y: b.h * 0.16, by: [8, -22], from: 560, ms: 820, r: 14 });
      },
    });
  return performOn(root, {
    ms: 2100,
    peak: 700,
    buzz: [560, 1000],
    play(s) {
      const o = { box: [b.x + b.w * 0.24 - 20, b.y + b.h * 0.34 - 20, 40, 40], at: [20, 20], z: 3 };
      s.put("c1", coin(1), o).put("c2", coin(0.5), o);
      const [w, h] = [b.w * 0.5, b.h * 0.16];
      s.move(["c1", "c2"], [[40, { x: -30, y: -46, r: -90 }, "out"], [360, { x: 0, y: 0 }], [440, { x: -3, y: 1 }, "in"], [620, { x: w, y: h * 0.2, r: 30 }], [800, { x: w * 0.08, y: h, r: -16 }], [980, { x: w * 0.9, y: h * 1.2, r: 26 }], [1160, { x: w * 0.25, y: h * 2, r: -12 }], [1300, { x: w * 0.3, y: h * 1.9, r: 0 }, "in"], [1620, { x: w + 40, y: -50, r: 200 }]]);
      s.flip(40, "c1", 140, "c2", 220, "c1", 1400, "c2", 1500, "c1", 1620);
      // where it went, the silver shines
      const sheet = { box: [b.x, b.y, b.w, b.h], z: 2 };
      const go = (d) => `<path d="${d}" fill="none" stroke="var(--it-shine)" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity=".72"/>`;
      const [X, Y] = [b.w * 0.24, b.h * 0.34];
      s.put("w1", go(`M${X} ${Y}L${X + w} ${Y + h * 0.2}`), sheet).put("w2", go(`M${X} ${Y}L${X + w} ${Y + h * 0.2}L${X + w * 0.08} ${Y + h}`), sheet).put("w3", go(`M${X} ${Y}L${X + w} ${Y + h * 0.2}L${X + w * 0.08} ${Y + h}L${X + w * 0.9} ${Y + h * 1.2}L${X + w * 0.25} ${Y + h * 2}`), sheet);
      s.flip(600, "w1", 780, "w2", 1080, null).fade("w3", [[1078, 0], [1080, 1], [1500, 1], [2000, 0]]);
      s.move(node, [[440, {}], [620, { r: 1.6 }], [800, { r: -1.6 }], [980, { r: 1.4 }], [1160, { r: -1 }], [1320, {}]], { pivot: [b.w / 2, b.h / 2] });
    },
  });
}

// ---------- the photo booth: three flashes, and somebody has drawn on them ----------
const BURST = (big) => `<path d="${Array.from({ length: 16 }, (_, i) => { const a = (i * Math.PI) / 8; const r = i % 2 ? (big ? 9 : 5) : big ? 25 : 14; return `${i ? "L" : "M"}${(26 + Math.cos(a) * r).toFixed(1)} ${(26 + Math.sin(a) * r).toFixed(1)}`; }).join("")}Z" fill="var(--i-gold-1)" stroke="var(--it-shine)" stroke-width="2.4" stroke-linejoin="round"/>`;
export function booth(root) {
  const shots = [...root.querySelectorAll(".pin-strip__shot")];
  const doodles = [
    (w, h) => heart(w - 20, 18, 21) + heart(w - 36, 30, 12, "red", 1) + `<path d="${heartPath(w - 20, 18, 21)}" fill="none" stroke="var(--it-shine)" stroke-width="2"/>`,
    (w) => g(`translate(${w / 2 - 22} 3) scale(1.36)`, CROWN("booth")),
    (w, h) => stroke("M24 17Q36 13 46 19M23 23Q32 21 40 26", "paper", 1, 2.6) + glint(15, 19, 11) + glint(30, 34, 5) + g(`translate(${w - 40} ${h - 34}) scale(.9)`, daisy("bd", 18, 16, { n: 6, r: 8, rx: 5, ry: 6.4, k: "blush", heart: 5 })),
    (w, h) => stroke(`M10 ${h - 12}Q${w * 0.3} ${h - 26} ${w * 0.5} ${h - 12}T${w - 10} ${h - 14}`, "paper", 1, 3.2) + heart(w / 2, h - 28, 15),
  ];
  return performOn(root, {
    ms: 900 + shots.length * 260 + 900,
    peak: 420,
    calm: 1500,
    buzz: [420, 420 + (shots.length - 1) * 260],
    play(s) {
      const end = s.ms;
      shots.forEach((shot, i) => {
        const b = within(root, shot);
        const t = 380 + i * 260;
        const o = { box: [b.x + b.w / 2 - 26, b.y + b.h / 2 - 26, 52, 52], at: [26, 26], z: 2 };
        s.put(`s${i}`, BURST(false), o).put(`b${i}`, BURST(true), o).flip(t - 60, `s${i}`, t, `b${i}`, t + 110);
        s.fade(shot.querySelector(".pin-strip__flash"), [[t - 20, 0], [t + 40, 0.96], [t + 130, 0.6], [t + 420, 0]]);
        s.put(`d${i}`, doodles[i % 4](b.w, b.h), { box: [b.x, b.y, b.w, b.h], at: [b.w / 2, b.h / 2], z: 2 }).fade(`d${i}`, [[t + 150, 0], [t + 170, 1], [end - 340, 1], [end - 20, 0]]).move(`d${i}`, [[t + 150, { s: 0.8 }, "out"], [t + 300, { s: 1.08 }], [t + 420, { s: 1 }], [t + 640, { r: 1.6 }], [t + 860, { r: -1.2 }], [t + 1000, {}]]);
      });
      // the lamp on the clip counts: one, two, three
      s.put("lamp", `<circle cx="10" cy="10" r="9" fill="${ink("red", 1)}" opacity=".5"/>${flat(disc(10, 10, 4), "red", 2, 1.4)}`, { box: [root.offsetWidth - 26, -2, 20, 20], at: [10, 10], z: 3 }).on("lamp", 0, 80, 140, 220, 280, 380);
      s.move("it", [[0, {}], [380, { r: 1.6 }], [640, { r: -1.3 }], [900, { r: 0.9 }], [1160, { r: -0.5 }], [1400, {}]], { pivot: [root.offsetWidth / 2, 0] });
    },
  });
}

// ---------- an old paper note: a ladybird walks over it ----------
const LADY = (step, open) => `${stroke(step ? "M9 17L5 21M15 18V22.6M21 17L25 21" : "M10 17L8 22M15 18L17 22.6M20 17L22 22", "ink", 2, 1.6)}${open ? flat("M12 6C5 -4 -4 -2 0 5C2 9 8 10 12 9ZM18 6C25 -5 33 -2 29 5C27 9 21 10 18 9Z", "red", 2, 1.5) : ""}${cut("lady", "M4 17C4 8 9 4 15 4C21 4 26 8 26 17Z", open ? "ink" : "red", { by: [-1.8, -1.2], line: 1.7, inside: open ? "" : stroke("M15 3V18", "ink", 2, 1.4) + dot(10, 9, 1.7, "ink") + dot(20, 9, 1.7, "ink") + dot(8.4, 14, 1.5, "ink") + dot(21.6, 14, 1.5, "ink") })}${fill("M24 17C24 11 32 11 32 17Z", "ink", 2)}${stroke("M29 12.6Q30 9 33 9", "ink", 2, 1.2)}<circle cx="29" cy="14.6" r="1" fill="var(--it-shine)"/>`;
export function ladybird(root) {
  const w = root.offsetWidth;
  return performOn(root, {
    ms: 2400,
    peak: 1500,
    play(s) {
      const o = { box: [0, -20, 34, 24], at: [16, 20], z: 3 };
      s.put("a", LADY(false), o).put("b", LADY(true), o).put("f1", LADY(false, true), o).put("love", heart(8, 8, 13), { box: [w * 0.62 + 16, -36, 16, 16], at: [8, 8], z: 3 });
      const far = w * 0.62;
      s.move(["a", "b", "f1"], [[0, { x: -8, y: 4, s: 0.5 }, "out"], [200, { x: 8 }, "line"], [1240, { x: far }], [1500, { x: far, sy: 0.9 }, "out"], [1660, { x: far, sy: 1.05 }], [1800, { x: far + 4, y: -8, r: -14 }, "in"], [2360, { x: w + 6, y: -76, r: -30, s: 0.8 }]]);
      for (let t = 0; t < 1240; t += 90) s.on((t / 90) % 2 ? "b" : "a", t, Math.min(1240, t + 90));
      s.on("a", 1240, 1700).on("f1", 1700, 2300);
      s.fade("love", [[1380, 0], [1420, 1], [1900, 1], [2240, 0]]).move("love", [[1380, { y: 8, s: 0.3 }, "out"], [1560, { s: 1.16 }], [1700, { s: 1 }], [2240, { y: -14 }]]);
    },
  });
}

// ---------- the record: scratched back and forth, wicky-wicky ----------
export function wicky(record) {
  return performOn(record, {
    ms: 1500,
    peak: 300,
    calm: 1000,
    buzz: [180, 420],
    play(s) {
      const spin = [[0, {}], [130, { r: -46 }, "in"], [260, { r: 30 }], [390, { r: -54 }, "in"], [520, { r: 36 }], [650, { r: -40 }], [900, { r: 400 }, "out"], [1400, { r: 360 }]];
      s.move("shrine-song__label", spin, { add: true });
      s.move("shrine-song__disc", [[0, {}], [130, { x: -2.4, r: -3 }], [260, { x: 2.4, r: 3 }], [390, { x: -2.4, r: -3 }], [520, { x: 2.4, r: 3 }], [650, { x: -1.4 }], [780, { s: 1.03 }], [920, {}]], { pivot: [36, 36] });
      const marks = (n) => stroke(n ? "M4 26Q-1 36 4 46M-2 22Q-9 36 -2 50" : "M68 26Q73 36 68 46M74 22Q81 36 74 50", "red", 2, 2.4);
      const o = { box: [0, 0, 72, 72], z: 2 };
      s.put("l", marks(1), o).put("r", marks(0), o).on("l", 70, 200, 330, 460, 590, 700).on("r", 200, 330, 460, 590);
      s.wisp("n1", quaver(20, 10, "red"), { ...o, x: 22, y: 10, by: [-10, -26], from: 640, ms: 780, r: -16 }).wisp("n2", quaver(38, 4, "gold"), { ...o, x: 40, y: 4, by: [3, -28], from: 740, ms: 740, r: 12 }).wisp("n3", heart(58, 12, 11), { ...o, x: 58, y: 12, by: [12, -24], from: 700, ms: 780, r: 16 });
    },
  });
}
/** The needle goes down: the first notes hop out. */
export function sings(record) {
  return performOn(record, {
    ms: 1500,
    peak: 520,
    calm: 980,
    buzz: [],
    play(s) {
      const o = { box: [0, 0, 72, 72], z: 2 };
      s.move("shrine-song__disc", [[0, {}], [160, { sy: 0.93, sx: 1.04 }, "out"], [380, { s: 1.06 }], [560, { s: 0.985 }], [720, {}]], { pivot: [36, 60] });
      s.put("ring", stroke(disc(36, 36, 37), "red", 1, 2.4), { ...o, at: [36, 36] }).fade("ring", [[330, 0], [360, 0.9], [900, 0]]).move("ring", [[330, { s: 0.96 }, "out"], [900, { s: 1.24 }]]);
      [["n1", quaver(12, 14, "lilac"), 14, 14, [-9, -28], 420, -14], ["n2", quaver(32, 4, "red"), 34, 4, [2, -30], 560, 8], ["n3", quaver(52, 12, "gold"), 54, 12, [11, -28], 700, 18]].forEach(([n, d, x, y, by, from, r]) => s.wisp(n, d, { ...o, x, y, by, from, ms: 780, r }));
    },
  });
}
