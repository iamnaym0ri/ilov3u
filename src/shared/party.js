// A small victory: little hearts, the logo's "<" and "3" and ribbons fly up from one place and come down again. One light canvas over
// everything, no taps taken, gone by itself. With little motion it's a soft glow that comes and goes.
//
//   import { party } from "src/shared/party.js";
//   party({ x, y });                  // from that place on the screen (css points), about 2 seconds
//   party({ x, y, size: "big" });     // more of it, and ribbons come down from above, about 4 seconds
//   party({ from: node });            // from the middle of something on the page
//
// Several at once share the canvas. It never starts while a section changes (glide.js): it waits until the new one stands.
import { still } from "./edit/motion.js";
import { gliding, onStands } from "./glide.js";

const HEART = "M10 17.400C4.3 13.3 1.5 10.1 1.5 6.7 1.5 3.9 3.5 2 6 2 7.7 2 9.2 2.9 10 4.5 10.8 2.9 12.3 2 14 2 16.5 2 18.5 3.9 18.5 6.7 18.5 10.1 15.7 13.3 10 17.400Z";
// (The logo's own two lines, brand/logo: never another drawing of them.)
const LT = "M406.9 352L230.9 512 406.9 672";
const THREE = "M592.19 356.080A100 100 0 1 1 644.19 507.110L638.63 517.780A118 118 0 1 1 572.9 689";
const INK = "#46152a";

const heart = (fill, shine) => (c) => {
  const path = new Path2D(HEART);
  c.lineWidth = 1.3;
  c.lineJoin = "round";
  c.fillStyle = fill;
  c.fill(path);
  c.globalAlpha = 0.5;
  c.strokeStyle = INK;
  c.stroke(path);
  c.globalAlpha = 1;
  c.lineWidth = 1.7;
  c.lineCap = "round";
  c.strokeStyle = shine;
  c.stroke(new Path2D("M4.3 7.200C4.2 5.8 5 4.9 6.2 4.7"));
};
const glyph = (d, mid, lines) => (c) => {
  c.translate(10, 10);
  c.scale(0.0275, 0.0275);
  c.rotate(-0.087);
  c.translate(-mid[0], -mid[1]);
  c.lineCap = c.lineJoin = "round";
  for (const [tone, width] of lines) {
    c.strokeStyle = tone;
    c.lineWidth = width;
    c.stroke(new Path2D(d));
  }
};
/** What flies, each in a 20 x 20 box. */
const DRAWN = [
  heart("#d6304f", "#ff9fb0"),
  heart("#f4a5b4", "#fff0f2"),
  heart("#fff6ee", "#ffffff"),
  glyph(LT, [319, 512], [["#8a64c4", 176], ["#b08ade", 148], ["#fff8fd", 104]]),
  glyph(THREE, [665, 530], [["#8f1c36", 148], ["#e3385f", 116]]),
  heart("#cbbcf0", "#f6f1ff"),
];
const GLYPHS = [3, 4];
const MIX = [0, 3, 1, 4, 0, 2, 5, 1]; // (in this order, so that few of them are a good mixture too)
/** Ribbons: [the side one sees, its back]. */
const RIBBONS = [["#d6304f", "#9c1c38"], ["#f7ca75", "#d39a3a"], ["#b79be6", "#8666bd"], ["#ffd3da", "#e895a6"], ["#8fc19a", "#5f936c"]];

const CELL = 24; // points each of them has on the sheet
let sheet = null;
let scale = 1;
function sheetOf() {
  const now = Math.min(2, globalThis.devicePixelRatio || 1);
  if (sheet && scale === now) return sheet;
  scale = now;
  sheet = document.createElement("canvas");
  sheet.width = CELL * 2 * scale * DRAWN.length; // (twice as fine as most are seen: the nearest ones are large)
  sheet.height = CELL * 2 * scale;
  const c = sheet.getContext("2d");
  DRAWN.forEach((draw, i) => {
    c.save();
    c.scale(2 * scale, 2 * scale);
    c.translate(CELL * i + 2, 2);
    draw(c);
    c.restore();
  });
  return sheet;
}

const between = (a, b) => a + Math.random() * (b - a);
const SIZES = {
  small: { many: 20, ribbons: 5, fast: [380, 860], wide: 1.7, lasts: [1500, 2100], big: [13, 20], above: 0 },
  big: { many: 46, ribbons: 14, fast: [480, 1120], wide: 2.5, lasts: [2300, 3300], big: [14, 27], above: 22 },
};
const MOST = 150; // pieces in the air, whoever throws them

let canvas = null;
let pen = null;
let bits = [];
let frame = 0;
let last = 0;
let seen = null; // where something was drawn last: only that is wiped

let tint = 0;
function piece(i, ribbon, more) {
  return { ribbon, kind: ribbon ? RIBBONS[tint++ % RIBBONS.length] : MIX[i % MIX.length], r: between(-0.5, 0.5), turn: between(-3, 3), flip: between(0, 6), flips: between(3, 8), sway: between(0, 6), age: 0, drag: between(1.9, 2.7), ...more };
}
function throwFrom(x, y, how) {
  const [w, h] = [innerWidth, innerHeight];
  // (Up, and a little towards the middle when it's near a side: most of it stays on the screen.)
  const lean = Math.max(-0.75, Math.min(0.75, (w / 2 - x) / (w / 2))) * 0.62;
  const room = Math.min(1, 0.62 + (y / h) * 0.5);
  const all = how.many + how.ribbons;
  for (let i = 0; i < all; i++) {
    const at = -Math.PI / 2 + lean + ((i + Math.random()) / all - 0.5) * how.wide;
    const fast = between(...how.fast) * room;
    const ribbon = i % Math.round(all / how.ribbons) === 1;
    bits.push(piece(i, ribbon, { x: x + Math.cos(at) * 10, y: y + Math.sin(at) * 10, vx: Math.cos(at) * fast, vy: Math.sin(at) * fast, size: between(...how.big), lasts: between(...how.lasts), late: between(0, 60) }));
  }
  for (let i = 0; i < how.above; i++) bits.push(piece(i, i % 2 === 0, { x: between(0.04, 0.96) * w, y: -24, vx: between(-20, 20), vy: between(60, 150), size: between(13, 21), lasts: between(2700, 3500), late: between(350, 1100), drag: 1.2 }));
  if (bits.length > MOST) bits = bits.slice(-MOST);
}

/** A ribbon falls in turns: one side, its back, one side. */
function ribbon(one, seenBy) {
  const long = one.size * 2.7;
  const wide = one.size * 0.23;
  const parts = 14;
  pen.globalAlpha = seenBy;
  let [px, py, pw] = [0, 0, 0];
  for (let i = 0; i <= parts; i++) {
    const t = i / parts;
    const a = one.flip + t * 6.2;
    const x = Math.sin(t * 7 + one.sway) * one.size * (0.16 + t * 0.3);
    const y = (t - 0.5) * long;
    const w = wide * Math.cos(a);
    if (i) {
      pen.fillStyle = pw + w > 0 ? one.kind[0] : one.kind[1];
      pen.beginPath();
      pen.moveTo(px - pw, py);
      pen.lineTo(px + pw, py);
      pen.lineTo(x + w, y + 0.5);
      pen.lineTo(x - w, y + 0.5);
      pen.fill();
    }
    [px, py, pw] = [x, y, w];
  }
}

function step(time) {
  frame = 0;
  const dt = Math.min(0.034, Math.max(0.001, (time - last) / 1000));
  last = time;
  if (seen) pen.clearRect(...seen);
  let [l, t, r, b] = [1e4, 1e4, -1e4, -1e4];
  const art = sheetOf();
  const floor = innerHeight + 40;
  bits = bits.filter((one) => {
    if (one.late > 0) return (one.late -= dt * 1000) || true;
    one.age += dt * 1000;
    const slow = Math.exp(-one.drag * dt);
    one.vx *= slow;
    one.vy = one.vy * slow + 560 * dt;
    one.sway += dt * 3.2;
    one.x += (one.vx + Math.cos(one.sway) * 26) * dt;
    one.y += one.vy * dt;
    one.r += one.turn * dt;
    one.flip += one.flips * dt;
    if (one.age >= one.lasts || one.y > floor) return false;
    const fade = Math.min(1, (one.lasts - one.age) / 480);
    const grown = Math.min(1, one.age / 130);
    pen.setTransform(scale, 0, 0, scale, one.x * scale, one.y * scale);
    pen.rotate(one.r);
    if (one.ribbon) {
      pen.scale(grown, grown);
      ribbon(one, fade);
    } else {
      // (It turns over as paper does, but never so far that one only sees its edge.)
      const turned = 0.66 + 0.34 * Math.cos(one.flip);
      pen.scale(grown * turned, grown);
      pen.globalAlpha = fade;
      const s = (one.size * (GLYPHS.includes(one.kind) ? 1.3 : 1) * CELL) / 20;
      pen.drawImage(art, one.kind * CELL * 2 * scale, 0, CELL * 2 * scale, CELL * 2 * scale, -s / 2, -s / 2, s, s);
    }
    const far = one.size * 1.5;
    l = Math.min(l, one.x - far);
    t = Math.min(t, one.y - far);
    r = Math.max(r, one.x + far);
    b = Math.max(b, one.y + far);
    return true;
  });
  pen.setTransform(scale, 0, 0, scale, 0, 0);
  seen = r > l ? [l, t, r - l, b - t] : null;
  if (bits.length) frame = requestAnimationFrame(step);
  else over();
}
function over() {
  cancelAnimationFrame(frame);
  frame = 0;
  bits = [];
  seen = null;
  document.removeEventListener("visibilitychange", hidden);
  canvas?.remove();
  canvas = pen = null;
}
const hidden = () => document.hidden && over(); // (the lock may lie over it when the app comes back)

const OVER_ALL = "position:fixed;pointer-events:none;z-index:2147483200;"; // (over sheets and games, under the opening)
function glow(x, y, size) {
  const wide = size === "big" ? 420 : 240;
  const node = document.createElement("div");
  node.setAttribute("aria-hidden", "true");
  node.style.cssText = `${OVER_ALL}left:${x - wide / 2}px;top:${y - wide / 2}px;width:${wide}px;height:${wide}px;opacity:0;background:radial-gradient(closest-side,#ffd58acc,#f4a5b488 46%,#f4a5b400)`;
  document.body.append(node);
  const gone = () => node.remove();
  const motion = node.animate?.([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: size === "big" ? 2400 : 1500, easing: "ease-in-out" });
  if (motion) motion.onfinish = motion.oncancel = gone;
  else gone();
}

/** `x`, `y`: where it comes from (without: a little over the middle); `from`: a node instead; `size`: "small" | "big". */
export function party({ x, y, from, size = "small" } = {}) {
  if (typeof document === "undefined" || document.hidden) return;
  if (gliding()) {
    const gone = onStands(() => (gone(), party({ x, y, from, size })));
    return;
  }
  const box = from?.getBoundingClientRect?.();
  const px = box?.width ? box.left + box.width / 2 : (x ?? innerWidth / 2);
  const py = box?.width ? box.top + box.height / 2 : (y ?? innerHeight * 0.42);
  if (still()) return void glow(px, py, size);
  sheetOf();
  if (!canvas) {
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "party";
    canvas.width = innerWidth * scale;
    canvas.height = innerHeight * scale;
    canvas.style.cssText = `${OVER_ALL}left:0;top:0;width:${innerWidth}px;height:${innerHeight}px`;
    pen = canvas.getContext("2d");
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    // (Over a real dialog too: whatever lies on the body is under that.)
    ([...document.querySelectorAll("dialog[open]")].at(-1) ?? document.body).append(canvas);
    document.addEventListener("visibilitychange", hidden);
  }
  throwFrom(px, py, SIZES[size] ?? SIZES.small);
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(step);
  }
}
