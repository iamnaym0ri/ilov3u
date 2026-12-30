// petal catch's sounds and its spring garden, which fills the whole screen. (What falls, the basket and the boughs: sprites.jsx.)
import { paintedCanvas, shape } from "../_kit/sprites.js";

export const SOUNDS = {
  pop: [1.1, 0, 620, 0, 0.02, 0.13, 0, 1.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.03],
  star: [0.9, 0, 880, 0.01, 0.06, 0.35, 1, 1.4, 0, 0, 440, 0.07, 0, 0, 0, 0, 0.09, 0.6],
  heart: [0.9, 0, 523, 0.01, 0.08, 0.3, 1, 1, 0, 0, 262, 0.08, 0, 0, 0, 0, 0, 0.7],
  thorn: [1.3, 0.05, 150, 0, 0.04, 0.22, 1, 2, -5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0.6, 0.02],
  flurry: [0.35, 0, 400, 0.18, 0.2, 0.45, 4, 1, 0, 0, 0, 0, 0, 0.4, 0, 0, 0, 0.5, 0, 0, 1800],
  over: [0.9, 0, 392, 0.02, 0.18, 0.6, 1, 1, -1.2, 0, 0, 0, 0.18, 0, 0, 0, 0, 0.7],
};

const LOOK = {
  light: { glow: "#fffaf0", sun: "#ffeeb8", sunlit: "#fffdf0", farLit: "#ece6f9", midLit: "#e2f1da", nearLit: "#d0e8c4", grassLit: "#bfdeb3", sky: ["#dcebf6", "#eee9f7", "#fff0ea"], far: "#ddd3f0", mid: "#cfe4cb", near: "#bcd9b4", grass: "#a9cca1", tuft: "#8fb98a", tree: "#a9cda6", trunk: "#a47a5c", bloom: "#f7b9c8", bloomDeep: "#ec97ac", white: "#fffdfb", gold: "#f3c357", bough: "#a5785c", boughLine: "#6b4334", bloomLine: "#c65f7c", leaf: "#9cc79a", leafLine: "#4f8463" },
  dark: { glow: "#6a6690", sun: "#ecdcb6", sunlit: "#fff8e2", farLit: "#4b3f5c", midLit: "#41524c", nearLit: "#384a43", grassLit: "#2f3f38", sky: ["#25273b", "#30273a", "#3d2a33"], far: "#3b3149", mid: "#33413f", near: "#2c3b36", grass: "#24322d", tuft: "#3f5a4b", tree: "#294038", trunk: "#4a342c", bloom: "#b3677f", bloomDeep: "#8c4a62", white: "#d9c6cc", gold: "#c99a3f", bough: "#6b4b3f", boughLine: "#241612", bloomLine: "#54273a", leaf: "#48705c", leafLine: "#16261f" },
};
// A five-petalled blossom as one line.
const BLOSSOM = "M0-2C-4.5-5-4-10.5 0-11.5 4-10.5 4.5-5 0-2 2.4-6.8 7.8-7.6 10-4.2 10.4 0 5.3 2.4 0-2 5.4-1.3 8 3.5 6.4 7.2 2.6 9.3-1.6 5.6 0-2 .1 3.5-3.8 7.3-7.6 6.2-9.4 2.4-5.4-1.5 0-2-5 .8-9.6-1.4-9.9-5.4-7.6-8.8-2.2-7.2 0-2z";

/** The sky, the hills and the garden, painted once per screen size. */
export function paintMeadow(ctx, width, height, { top, bottom, dark }) {
  const c = LOOK[dark ? "dark" : "light"];
  const sky = ctx.createLinearGradient(0, -top, 0, height);
  c.sky.forEach((colour, i) => sky.addColorStop(i * 0.42, colour));
  ctx.fillStyle = sky;
  ctx.fillRect(0, -top, width, top + height + bottom);
  const floor = height + bottom;
  const ground = height - Math.min(140, Math.max(98, height * 0.17)); // where the basket is
  const w = width / 414;

  // The light comes from above left: a low sun behind the boughs and the air round it.
  const sun = [width * 0.2, Math.min(210, height * 0.27)];
  const air = ctx.createRadialGradient(...sun, 40, ...sun, 210);
  [[0, "cc"], [0.35, "70"], [0.7, "22"], [1, "00"]].forEach(([o, a]) => air.addColorStop(o, c.glow + a));
  ctx.fillStyle = air;
  ctx.fillRect(sun[0] - 210, sun[1] - 210, 420, 420);
  const disc = ctx.createRadialGradient(sun[0] - 14, sun[1] - 16, 6, ...sun, 54);
  disc.addColorStop(0, c.sunlit);
  disc.addColorStop(1, c.sun);
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(sun[0], sun[1], 54, 0, Math.PI * 2);
  ctx.fill();
  // A hill: lighter along its back, where the sun lies on it.
  const hill = (from, to, low, high) => {
    const g = ctx.createLinearGradient(0, from, 0, to);
    g.addColorStop(0, high);
    g.addColorStop(1, low);
    return g;
  };
  const at = (x, y, sx, sy, draw) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    draw();
    ctx.restore();
  };
  at(0, ground - 128, w, 1, () => {
    shape(ctx, `M0 62C46 22 94 20 140 48 178 14 236 6 284 38 326 16 376 18 414 44V${floor}H0z`, hill(0, 120, c.far, c.farLit));
    shape(ctx, `M0 104C60 66 118 74 168 98 224 62 292 62 340 94 366 82 392 80 414 88V${floor}H0z`, hill(66, 170, c.mid, c.midLit));
  });
  // two trees in bloom, one each side
  const crown = "M-6 0C-18 2-34-6-33-20-46-26-45-46-31-50-32-66-12-76 0-67 13-76 32-66 31-50 45-46 46-26 33-20 34-6 18 2 6 0z";
  const lit = "M-31-50C-32-66-12-76 0-67 13-76 32-66 31-50 20-40 6-46-4-40-14-36-26-40-31-50z";
  const cloudOf = new Path2D(crown), PETALS = [[0.0, -2.05], [1.95, -0.63], [1.2, 1.66], [-1.2, 1.66], [-1.95, -0.63]];
  // (Each on a small canvas of its own: with all these little shapes on the large one, Chrome gave back an empty picture.)
  const tree = (first) => paintedCanvas(100, 106, (pen) => {
    pen.translate(50, 80);
    let n = first;
    const any = () => ((n = (n * 16807) % 2147483647) / 2147483647);
    shape(pen, "M-6 23C-3 10-3 0-9-14L-4-10-1-22 2-10 9-16C3 0 3 10 7 23 3 21-2 21-6 23Z", c.trunk);
    shape(pen, "M-3.500 20C-1.500 8-1.500 0-4-8M1 18C1.500 8 1.500 2 3-6", null, c.boughLine, 0.7);
    shape(pen, crown, c.bloomDeep);
    shape(pen, lit, c.bloom);
    // blossom upon blossom: deep below, light where the sun is
    pen.save();
    pen.clip(cloudOf);
    for (let i = 0; i < 96; i++) {
      const px = -46 + any() * 92, py = -76 + any() * 78, light = -px * 0.35 - (py + 38) + (any() - 0.5) * 46;
      pen.save();
      pen.translate(px, py);
      pen.rotate(any() * 6);
      const k = 0.8 + any() * 0.55;
      pen.scale(k, k);
      pen.globalAlpha = 0.75;
      pen.fillStyle = light > 22 ? c.white : light > -6 ? c.bloom : c.bloomLine;
      if (light <= -6) pen.globalAlpha = 0.3;
      else if (light > 22) pen.globalAlpha = 0.6;
      pen.beginPath();
      for (const [bx, by] of PETALS) (pen.moveTo(bx + 1.75, by), pen.arc(bx, by, 1.75, 0, Math.PI * 2));
      pen.fill();
      if (light > -6) {
        pen.fillStyle = light > 22 ? c.bloom : c.bloomDeep;
        pen.fillRect(-0.7, -0.7, 1.4, 1.4);
      }
      pen.restore();
    }
    pen.restore();
  });
  for (const [x, y, s, first] of [[0.09, ground - 26, 0.92, 5], [0.93, ground - 34, 0.72, 23]]) ctx.drawImage(tree(first), width * x - 50 * s, y - 80 * s, 100 * s, 106 * s);
  shape(ctx, `M0 ${ground + 6}C${width * 0.24} ${ground - 20} ${width * 0.5} ${ground - 14} ${width * 0.68} ${ground + 2}S${width * 0.92} ${ground + 8} ${width} ${ground - 4}V${floor}H0z`, hill(ground - 18, ground + 80, c.near, c.nearLit));
  shape(ctx, `M0 ${ground + 62}C${width * 0.3} ${ground + 44} ${width * 0.66} ${ground + 74} ${width} ${ground + 52}V${floor}H0z`, hill(ground + 46, floor, c.grass, c.grassLit));
  // tufts and a few flowers, each one drawn
  let seed = 11;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const flowers = Math.round(width / 26);
  for (let i = 0; i < flowers; i++) {
    const x = ((i + 0.15 + rand() * 0.7) / flowers) * width;
    const y = ground + 22 + rand() * (floor - ground - 34);
    const s = 0.7 + ((y - ground) / 200) * 0.7;
    at(x, y, s, s, () => {
      shape(ctx, "M-7 0C-7-5-9-8-11-10M-2 0C-2-7-1-11-2-14M4 0C4-5 6-9 9-10", null, c.tuft, 2.6);
      if (i % 3 !== 0) at(-2, -17, 0.62, 0.62, () => {
        shape(ctx, BLOSSOM, i % 3 === 1 ? c.white : c.bloom);
        shape(ctx, "M-2.5-2C-2.5-5.2 2.5-5.2 2.5-2S-2.5 1.2-2.5-2z", c.gold);
      });
    });
  }
}

/** One bough in bloom; it hangs from the corner at (8, 26) and reaches 124 px in. Two of them are where the petals come from. */
export const BOUGH = { w: 136, h: 84, x: 8, y: 26 };
