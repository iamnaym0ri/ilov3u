// boop the cats: what the engine paints with. The cats are in cats.js, their boxes in boxes.js; here are the small things that fly, the
// wall and the shelves, and the sounds.
import { BACK, FRONT, boxBack, boxFront, boxLook } from "./boxes.js";
import { FACE, PAWS, catFace, paws } from "./cats.js";
import { dice, round } from "../_kit/ink.js";
import { paintedCanvas, shape } from "../_kit/sprites.js";

export { FACE, boxLook };

const face = (...look) => [catFace(...look), FACE.w, FACE.h];
const HEART = "M14 24.600C5 18 2.600 12 4.400 8 6.200 4 11.400 3.600 14 7.600c2.600-4 7.800-3.600 9.600.4 1.800 4-.6 10-9.600 16.600z";

export const SPRITES = {
  "chonk.wow": face("chonk", "wow", "o", { blush: 0.8 }),
  "sleepy.open": face("sleepy", "closed", "smile", { blush: 0.45 }),
  "sleepy.grumpy": face("sleepy", "grumpy", "grumpy", { blush: 0.35 }),
  // as it looks out, booped, hit on the nose, and the blink in between
  ...Object.fromEntries(["calico", "grey", "black", "chonk"].flatMap((coat) => [
    [`${coat}.open`, face(coat, "open", "smile")],
    [`${coat}.happy`, face(coat, "happy", "open", { blush: 0.9 })],
    [`${coat}.squeeze`, face(coat, "squeeze", "o", { blush: 0.95 })],
    [`${coat}.blink`, face(coat, "closed", "smile")],
  ])),
  ...Object.fromEntries(["calico", "grey", "black", "chonk", "sleepy"].map((coat) => [`${coat}.paws`, [paws(coat), PAWS.w, PAWS.h]])),
  // A box is taller than it ever shows: the shelf's edge covers its foot.
  ...Object.fromEntries([0, 1, 2].map((card) => [`boxBack${card}`, [boxBack(card), BACK.w, BACK.h]])),
  ...Object.fromEntries(Array.from({ length: 9 }, (_, i) => [`boxFront${i}`, [boxFront(i), FRONT.w, FRONT.h]])),
  heart: [
    `<defs>${round("h", [[0, "#ff9aac"], [0.4, "#e93a5d"], [1, "#a01238"]], [0.32, 0.24, 0.85])}</defs><path d="${HEART}" fill="url(#h)" stroke="#7d0f2e" stroke-width="1.300" stroke-linejoin="round"/>
     <path d="M7 11.500q.3-3.200 3.300-3.700" fill="none" stroke="#fff" stroke-width="1.900" stroke-linecap="round" stroke-opacity=".95"/><path d="M16 20.500q4.600-3.800 5.600-7.600" fill="none" stroke="#ff9db0" stroke-width="1.200" stroke-linecap="round" stroke-opacity=".7"/>`,
    28, 28,
  ],
  sparkle: [`<defs>${round("s", [[0, "#ffffff"], [0.5, "#fff1b8"], [1, "#f5c64f"]], [0.45, 0.4, 0.6])}</defs><path d="M10 1Q10.800 9.200 19 10Q10.800 10.800 10 19Q9.200 10.800 1 10Q9.200 9.200 10 1z" fill="url(#s)" stroke="#c98a24" stroke-width=".9" stroke-linejoin="round"/>`, 20, 20],
  puff: [`<defs>${round("p", [[0, "#ffffff"], [0.6, "#fff4e6"], [1, "#e3c6a4"]])}</defs><path d="M3 11C1 8 3 4 7 4c1-3 6-3 8 0 4 0 5 4 3 7-2 4-13 4-15 0z" fill="url(#p)" stroke="#b98f66" stroke-width=".9"/><path d="M6 10.500q1.500 1.500 3.500.6M11.500 6.500q2 .2 2.500 1.800" fill="none" stroke="#cfae88" stroke-width=".8" stroke-linecap="round"/>`, 20, 16],
};

export const SOUNDS = {
  boop: [0.9, 0, 520, 0, 0.03, 0.12, 0, 1.5, 8, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.02],
  nudge: [0.8, 0, 260, 0, 0.04, 0.14, 1, 1.2, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.02],
  pop: [0.25, 0, 900, 0, 0.01, 0.05, 0, 1, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0.5],
  grumble: [0.9, 0.05, 180, 0.02, 0.12, 0.2, 1, 1.4, -2, 0, 0, 0, 0, 0.1, 6, 0, 0, 0.7],
  over: [0.8, 0, 523, 0.01, 0.1, 0.4, 1, 1, 0, 0, 262, 0.12, 0, 0, 0, 0, 0.12, 0.6],
};

const LOOK = {
  light: { wall: ["#d9ede1", "#ecf3e8", "#fdf4e6"], stripe: "rgb(255 255 255 / 0.4)", thin: "rgb(126 176 148 / 0.28)", print: "rgb(110 165 135 / 0.24)", wood: ["#fdeace", "#f0cda0", "#dda974", "#b98150", "#94603a"], shade: "84 44 38", line: "#74492f", dim: 0 },
  dark: { wall: ["#243330", "#2c3432", "#382c30"], stripe: "rgb(255 255 255 / 0.028)", thin: "rgb(150 200 175 / 0.07)", print: "rgb(150 200 175 / 0.1)", wood: ["#a37a60", "#85604a", "#6d4c3a", "#4f3629", "#3a271d"], shade: "8 3 8", line: "#22140e", dim: 1 },
};
export const PLANK = 18;
export const POST = 7;

const down = (ctx, from, to, colours, across = false) => {
  const g = across ? ctx.createLinearGradient(from, 0, to, 0) : ctx.createLinearGradient(0, from, 0, to);
  colours.forEach((c, i) => (Array.isArray(c) ? g.addColorStop(c[0], c[1]) : g.addColorStop(i / (colours.length - 1), c)));
  return g;
};
/** Lines of grain in a board from (x, y), `wide` × `high`. */
function grain(ctx, x, y, wide, high, count, tones, r, upright = false) {
  for (let i = 0; i < count; i++) {
    const a = r(), b = r(), long = (0.12 + r() * 0.4) * (upright ? high : wide), bend = (r() - 0.5) * 2.4;
    ctx.globalAlpha = 0.2 + r() * 0.35;
    shape(ctx, upright ? `M${x + a * wide} ${y + b * (high - long)}q${bend} ${long / 2} 0 ${long}` : `M${x + a * (wide - long)} ${y + b * high}q${long / 2} ${bend} ${long} 0`, null, tones[Math.floor(r() * tones.length)], 0.5 + r() * 0.7);
  }
  ctx.globalAlpha = 1;
}

/** The papered wall behind the shelves, with the soft shade of each box on it, and the two uprights that carry them. `shelves`: the y of each plank. */
export function paintWall(shelves, boxes) {
  return (ctx, width, height, { top, bottom, dark }) => {
    const c = LOOK[dark ? "dark" : "light"], shade = (o) => `rgb(${c.shade} / ${o})`, all = top + height + bottom, r = dice(17);
    ctx.fillStyle = down(ctx, -top, height + bottom, c.wall);
    ctx.fillRect(0, -top, width, all);
    const wide = width / 9;
    ctx.fillStyle = c.stripe;
    for (let i = 0; i < 9; i += 2) ctx.fillRect(i * wide, -top, wide, all);
    for (let i = 0; i <= 9; i++) shape(ctx, `M${i * wide + (i % 2 ? 2 : -2)} ${-top}V${height + bottom}`, null, c.thin, 0.8);
    // a small fish and a sprig, printed on every other stripe (not behind the words at the top)
    for (let i = 1; i < 9; i += 2) for (let y = 22 + (i % 4 === 1 ? 0 : 27), k = i; y < height; y += 54, k++) {
      ctx.save();
      ctx.translate((i + 0.5) * wide, y);
      if (k % 2) shape(ctx, "M-7 0C-4-4.600 2-4.600 5.500-.6L8.500-3.200V3.200L5.500.6C2 4.600-4 4.600-7 0ZM-4.200-.8h.1", null, c.print, 1.1);
      else shape(ctx, "M0 7V-6M0 3Q-5 2-5.500-2Q-1-2 0 3M0 0Q5-1 5.500-5Q1-5 0 0", null, c.print, 1.1);
      ctx.restore();
    }
    shelves.forEach((y, row) => {
      const from = row ? shelves[row - 1] + PLANK : 0;
      // under the plank above, and where the boxes stand close together at the back
      if (row) {
        ctx.fillStyle = down(ctx, from, from + 30, [shade(dark ? 0.5 : 0.26), shade(dark ? 0.16 : 0.08), shade(0)]);
        ctx.fillRect(0, from, width, 30);
      }
      ctx.fillStyle = down(ctx, y - 70, y, [shade(0), shade(dark ? 0.3 : 0.12)]);
      ctx.fillRect(0, y - 70, width, 70);
    });
    // each box's shade, down to the right of it: the light comes from above left
    for (const box of boxes) {
      const half = 56 * box.scale;
      for (const [far, o] of [[15, 0.05], [11, 0.06], [7.5, 0.07], [4.5, 0.08]]) shape(ctx, `M${box.x + half - 4} ${box.rim + 4}L${box.x + half + far} ${box.rim + 8 + far}V${box.foot}H${box.x + half - 4}Z`, shade(dark ? o * 2.2 : o));
    }
    // the floor under it all: a skirting and boards
    const last = shelves[shelves.length - 1] + PLANK, floor = last + 15, W = c.wood;
    ctx.fillStyle = down(ctx, last, floor, [W[3], W[2]]);
    ctx.fillRect(0, last, width, floor - last);
    ctx.fillStyle = down(ctx, last, last + 12, [shade(0.45), shade(0)]);
    ctx.fillRect(0, last, width, 12);
    ctx.fillStyle = down(ctx, floor, height + bottom, [W[2], W[1], W[1]]);
    ctx.fillRect(0, floor, width, height + bottom - floor);
    grain(ctx, 0, floor + 3, width, height + bottom - floor, 34, [W[3], W[0], W[3]], r);
    shape(ctx, `M0 ${floor}H${width}`, null, c.line, 1.1);
    for (const [y, o] of [[floor + 13, 0.5], [floor + 31, 0.5]]) {
      ctx.globalAlpha = o;
      shape(ctx, `M0 ${y}H${width}M${width * (y % 2 ? 0.3 : 0.64)} ${y}v18`, null, W[3], 1);
      shape(ctx, `M0 ${y + 1.1}H${width}`, null, W[0], 0.8);
    }
    ctx.globalAlpha = 1;
    // the uprights, round at the edges, with a turned knob on top and a brass screw at every plank
    for (const x of [0, width - POST]) {
      ctx.fillStyle = shade(dark ? 0.3 : 0.12);
      ctx.fillRect(x ? x - 2 : POST, 0, x ? 2 : 5, last + 24);
      ctx.fillStyle = down(ctx, x, x + POST, [W[1], W[0], W[1], W[2], W[3]], true);
      ctx.fillRect(x, 0, POST, last + 24);
      grain(ctx, x + 1, 4, POST - 2, last, 26, [W[3], W[4]], r, true);
      shape(ctx, `M${x} 0V${last + 24}H${x + POST}V0`, null, c.line, 1);
      const m = x + POST / 2;
      shape(ctx, `M${m - 5} .5C${m - 5} -2 ${m - 2.600} -2.500 ${m - 2.600} -3.500C${m - 6.500} -5.500 ${m - 5.500} -12.500 ${m} -12.500S${m + 6.500} -5.500 ${m + 2.600} -3.500C${m + 2.600} -2.500 ${m + 5} -2 ${m + 5} .5Z`, down(ctx, m - 6, m + 6, [W[0], W[1], W[3]], true), c.line, 1);
      shape(ctx, `M${m - 2.600} -9.200q.8-1.300 2-1.500`, null, dark ? "#d8b294" : "#ffffff", 1.2);
    }
  };
}

/** One plank of the shelf, the whole width: a strip of its top, where the boxes stand, and its rounded front. `boxes`: those of one row. */
export function paintPlank(ctx, width, height, dark, boxes = []) {
  const c = LOOK[dark ? "dark" : "light"], W = c.wood, r = dice(29), lip = 5;
  ctx.fillStyle = down(ctx, 0, lip, [W[2], W[1]]);
  ctx.fillRect(0, 0, width, lip);
  for (const box of boxes) {
    const half = 56 * box.scale, g = ctx.createLinearGradient(box.x - half - 4, 0, box.x + half + 12, 0);
    [[0, 0], [0.05, 0.4], [0.88, 0.45], [1, 0]].forEach(([at, o]) => g.addColorStop(at, `rgb(${c.shade} / ${o})`));
    ctx.fillStyle = g;
    ctx.fillRect(box.x - half - 4, 0, half * 2 + 16, lip - 0.6);
  }
  ctx.fillStyle = down(ctx, lip, height, [[0, W[0]], [0.16, W[1]], [0.62, W[1]], [0.86, W[2]], [1, W[3]]]);
  ctx.fillRect(0, lip, width, height - lip);
  grain(ctx, 0, lip + 2.5, width, height - lip - 4, 44, [W[2], W[3], W[0]], r);
  for (const at of [0.27, 0.81]) for (const k of [1, 2]) {
    ctx.globalAlpha = 0.5;
    shape(ctx, `M${width * at - k * 4} 11.500a${k * 4} ${k * 1.5} 0 1 0 ${k * 8} 0a${k * 4} ${k * 1.5} 0 1 0 ${-k * 8} 0z`, null, W[3], 0.7);
  }
  ctx.globalAlpha = 1;
  shape(ctx, `M0 ${lip}H${width}`, null, dark ? "#c39a7e" : "#fff8ea", 1);
  shape(ctx, `M0 .5H${width}M0 ${height - 0.5}H${width}`, null, c.line, 1);
  for (const x of [POST / 2, width - POST / 2]) {
    shape(ctx, `M${x - 2.4} 11.500a2.400 2.400 0 1 0 4.800 0a2.400 2.400 0 1 0 -4.800 0z`, dark ? "#b98a3c" : "#f0c25a", "#7f5212", 0.7);
    shape(ctx, `M${x - 1.3} 10.200L${x + 1.3} 12.800`, null, "#7f5212", 0.7);
  }
}

/** The same sprite by lamplight: what stands in the dark room is a little darker itself. */
export const byNight = (sprite, o = 0.2) => paintedCanvas(sprite.w, sprite.h, (ctx, w, h) => {
  ctx.drawImage(sprite, 0, 0, w, h);
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = `rgb(34 14 40 / ${o})`;
  ctx.fillRect(0, 0, w, h);
});
