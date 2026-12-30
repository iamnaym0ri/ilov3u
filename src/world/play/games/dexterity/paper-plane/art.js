// paper plane's pictures. The letter and whatever it meets are in mail.js, the houses in town.js; here are the skies with the far town in
// them, the poles, and the sounds.
import { dice, mix } from "../_kit/ink.js";
import { shape } from "../_kit/sprites.js";

export { PAPERS, SPRITES } from "./mail.js";
export { LOW_WIDE, townSprites } from "./town.js";

// ---------- the sky, one for each letter ----------
export const SKIES = {
  light: [
    { sky: ["#fff8e4", "#ffe9b0", "#ffcf86"], far: "#f6c98d", near: "#eab078", window: "#fff0c4", trail: "#ffffff", sun: "#fff6d6" },
    { sky: ["#f1fafb", "#cdebee", "#fdf0d6"], far: "#a9d3d6", near: "#8dc0c6", window: "#f4fbf4", trail: "#ffffff", sun: "#fffdf0" },
    { sky: ["#fff3ee", "#ffd9cd", "#ffb8a8"], far: "#f2aca4", near: "#e0908f", window: "#ffe9d8", trail: "#ffffff", sun: "#fff3de" },
    { sky: ["#f6f0fc", "#ddcff4", "#ffd3c4"], far: "#c3b1e1", near: "#a994d1", window: "#fff0d0", trail: "#ffffff", sun: "#fff4e0" },
  ],
  dark: [
    { sky: ["#241c3f", "#4a3767", "#a45f63"], far: "#4a3560", near: "#38284d", window: "#ffc766", trail: "#ffe9d8", sun: null },
    { sky: ["#101f33", "#1f4157", "#56798a"], far: "#23465a", near: "#183445", window: "#ffd587", trail: "#e4f4ff", sun: "#f4efd8" },
    { sky: ["#2c1730", "#5e2f52", "#b9605a"], far: "#5c3052", near: "#44223f", window: "#ffc766", trail: "#ffe4de", sun: null },
    { sky: ["#11122b", "#252553", "#4f4a8c"], far: "#2d2b60", near: "#1f1e48", window: "#ffd587", trail: "#e8e6ff", sun: "#f4efd8" },
  ],
};
const see = (hex, o) => `${hex}${Math.round(o * 255).toString(16).padStart(2, "0")}`;
const glow = (ctx, x, y, r, stops) => {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};
/** The evening itself: its colours, thin clouds drawn out by the wind, a sun (or a moon with its seas) and the light round it. */
export function paintSky(ctx, width, height, { top, bottom, dark }, look) {
  const sky = ctx.createLinearGradient(0, -top, 0, height), r = dice(23), x = width * 0.76, y = height * 0.2;
  look.sky.forEach((colour, i) => sky.addColorStop(Math.min(1, i * 0.5), colour));
  ctx.fillStyle = sky;
  ctx.fillRect(0, -top, width, top + height + bottom);
  if (dark) {
    for (let i = 0; i < 90; i++) {
      const sx = r() * width, sy = -top + r() * (top + height * 0.55), big = r();
      ctx.globalAlpha = 0.2 + r() * 0.6;
      ctx.fillStyle = r() < 0.2 ? "#ffdca6" : "#fff6e4";
      ctx.beginPath();
      if (big > 0.93) (ctx.moveTo(sx, sy - 3.4), ctx.quadraticCurveTo(sx + 0.3, sy - 0.3, sx + 3.4, sy), ctx.quadraticCurveTo(sx + 0.3, sy + 0.3, sx, sy + 3.4), ctx.quadraticCurveTo(sx - 0.3, sy + 0.3, sx - 3.4, sy), ctx.quadraticCurveTo(sx - 0.3, sy - 0.3, sx, sy - 3.4));
      else ctx.arc(sx, sy, 0.35 + big * 0.75, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (look.sun) glow(ctx, x, y, height * (dark ? 0.3 : 0.46), dark ? [[0, see(look.sun, 0.34)], [0.3, see(look.sun, 0.12)], [1, see(look.sun, 0)]] : [[0, see(look.sun, 0.95)], [0.22, see(look.sun, 0.55)], [1, see(look.sun, 0)]]);
  // thin clouds, in long soft strokes with a lit upper edge
  for (let i = 0; i < 9; i++) {
    const cy = height * (0.02 + i * 0.052 + r() * 0.02), cx = r() * width, long = width * (0.3 + r() * 0.5), tall = 2 + r() * 5;
    ctx.globalAlpha = (dark ? 0.1 : 0.34) * (0.6 + r() * 0.5);
    for (const [dx, dy, k] of [[0, 0, 1], [long * 0.16, tall * 1.1, 0.62], [-long * 0.12, -tall * 0.8, 0.45]]) shape(ctx, `M${cx + dx - (long * k) / 2} ${cy + dy}Q${cx + dx - long * k * 0.1} ${cy + dy - tall * 1.4 * k} ${cx + dx + (long * k) / 2} ${cy + dy - tall * 0.3}Q${cx + dx} ${cy + dy + tall * 0.7 * k} ${cx + dx - (long * k) / 2} ${cy + dy}z`, dark ? mix(look.sky[2], "#ffffff", 0.3) : mix(look.sky[0], "#ffffff", 0.6));
  }
  ctx.globalAlpha = 1;
  if (!look.sun) return;
  const disc = ctx.createRadialGradient(x - 8, y - 9, 2, x, y, 28);
  disc.addColorStop(0, "#ffffff");
  disc.addColorStop(1, look.sun);
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.arc(x, y, 28, 0, 7);
  ctx.fill();
  if (!dark) return;
  for (const [dx, dy, a] of [[-9, -8, 6], [8, 4, 8], [-7, 12, 4], [11, -13, 3], [-17, 4, 3]]) {
    ctx.fillStyle = "#d3c7a2";
    ctx.globalAlpha = 0.6;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, a, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 0.8;
    ctx.strokeStyle = "#fffdf0";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, a, 0.3, 2.2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}
export const FAR_WIDE = 680;
/**
 * A row of the town far away, over and over: gables, a church, a dome, chimneys, a few lights. The evening lies on their left sides, the
 * haze of the streets rises from below. No outline: nothing to bump into.
 */
export function paintFar(ctx, width, height, look, colour, seed, big, dark) {
  const r = dice(seed), lit = mix(colour, dark ? look.sky[2] : "#fffaf0", dark ? 0.22 : 0.34), low = mix(colour, dark ? "#05030f" : "#8a3f56", dark ? 0.24 : 0.16), lines = mix(colour, dark ? "#05030f" : "#7a3450", dark ? 0.36 : 0.26), lights = [];
  const face = (d, tone) => shape(ctx, d, tone), stroke = (d, tone, w, o = 1) => { ctx.globalAlpha = o; shape(ctx, d, null, tone, w); ctx.globalAlpha = 1; };
  let x = 0, k = 0;
  while (x < width) {
    const w = Math.min(width - x, (34 + r() * 34) * big), wide = width - x - w < 24 * big ? width - x : w, y = height * (0.34 + r() * 0.34), m = x + wide / 2, right = x + wide, kind = k++ % 5, b = big, side = wide * 0.62;
    // the wall: lit on the left, its other side in the shade
    const wall = ctx.createLinearGradient(x, 0, right, 0);
    wall.addColorStop(0, lit);
    wall.addColorStop(0.3, colour);
    wall.addColorStop(0.62, colour);
    wall.addColorStop(0.63, low);
    wall.addColorStop(1, low);
    ctx.fillStyle = wall;
    ctx.fillRect(x, y, wide + 0.6, height);
    if (kind === 0) {
      // a gable with steps, and a round window in it
      const s = wide / 8, steps = [0, 1, 2, 3].map((i) => `V${y - (i + 1) * 6 * b}H${x + (i + 1) * s}`).join("");
      face(`M${x} ${y + 1}${steps}H${m}V${y + 1}z`, colour);
      face(`M${right} ${y + 1}${[0, 1, 2, 3].map((i) => `V${y - (i + 1) * 6 * b}H${right - (i + 1) * s}`).join("")}H${m}V${y + 1}z`, low);
      stroke(`M${x} ${y}${steps}`, lit, 1.4 * b);
      lights.push([m - 2.4 * b, y - 9 * b, 4.8 * b, 5 * b]);
    } else if (kind === 1) {
      // a flat roof with its cornice, chimneys and a tank on legs
      face(`M${x - 2 * b} ${y - 3 * b}H${right + 2 * b}V${y + 2 * b}H${x - 2 * b}z`, lit);
      face(`M${x + side} ${y - 3 * b}H${right + 2 * b}V${y + 2 * b}H${x + side}z`, colour);
      for (const at of [0.16, 0.3]) (face(`M${x + wide * at} ${y - 13 * b}h${5 * b}v${11 * b}h${-5 * b}z`, colour), stroke(`M${x + wide * at - b} ${y - 13 * b}h${7 * b}`, lit, 2 * b));
      const tank = x + wide * 0.6;
      stroke(`M${tank + 2 * b} ${y - 3 * b}v${-8 * b}M${tank + 12 * b} ${y - 3 * b}v${-8 * b}`, low, 1.4 * b);
      face(`M${tank} ${y - 10 * b}v${-11 * b}l${7 * b} ${-6 * b}l${7 * b} ${6 * b}v${11 * b}z`, colour);
      face(`M${tank + 8 * b} ${y - 10 * b}v${-16 * b}l${6 * b} ${5 * b}v${11 * b}z`, low);
    } else if (kind === 2) {
      // a church tower: belfry, spire, a cock on its top
      const t = 9 * b;
      face(`M${m - t} ${y + 1}V${y - 27 * b}H${m}V${y + 1}z`, colour);
      face(`M${m} ${y + 1}V${y - 27 * b}H${m + t}V${y + 1}z`, low);
      face(`M${m - t - 2 * b} ${y - 26 * b}L${m} ${y - 58 * b}V${y - 26 * b}z`, lit);
      face(`M${m} ${y - 58 * b}L${m + t + 2 * b} ${y - 26 * b}H${m}z`, low);
      stroke(`M${m} ${y - 57 * b}v${-9 * b}m${-3 * b} ${3 * b}h${6 * b}`, low, 1.2 * b);
      face(`M${m - 4 * b} ${y - 6 * b}v${-8 * b}a${4 * b} ${4 * b} 0 0 1 ${8 * b} 0v${8 * b}z`, lines);
      stroke(`M${m - t} ${y - 24 * b}h${t * 2}`, lines, b, 0.7);
    } else if (kind === 3) {
      // a dome with its ribs and a lantern on it
      const q = wide * 0.42;
      face(`M${m - q - 2 * b} ${y - 3 * b}h${(q + 2 * b) * 2}v${5 * b}h${-(q + 2 * b) * 2}z`, lit);
      const dome = ctx.createLinearGradient(m - q, 0, m + q, 0);
      dome.addColorStop(0, colour);
      dome.addColorStop(0.28, lit);
      dome.addColorStop(0.6, colour);
      dome.addColorStop(1, low);
      ctx.fillStyle = dome;
      ctx.beginPath();
      ctx.ellipse(m, y - 3 * b, q, q * 1.06, 0, Math.PI, 0);
      ctx.fill();
      for (const at of [-0.72, -0.4, 0, 0.4, 0.72]) stroke(`M${m + q * at} ${y - 3 * b - Math.sqrt(1 - at * at) * q * 0.04}Q${m + q * at} ${y - q * 0.8} ${m} ${y - 3 * b - q * 1.04}`, lines, 0.9 * b, 0.6);
      face(`M${m - 3.4 * b} ${y - q * 1.04 - b}v${-8 * b}h${6.8 * b}v${8 * b}z`, colour);
      face(`M${m - 4.6 * b} ${y - q * 1.04 - 8 * b}L${m} ${y - q * 1.04 - 16 * b}L${m + 4.6 * b} ${y - q * 1.04 - 8 * b}z`, lit);
      stroke(`M${m} ${y - q * 1.04 - 15 * b}v${-6 * b}`, low, 1.2 * b);
    } else {
      // a mansard with dormers
      face(`M${x} ${y + 0.5}L${x + 7 * b} ${y - 14 * b}H${x + side}L${x + side} ${y + 0.5}z`, colour);
      face(`M${x + side} ${y + 0.5}V${y - 14 * b}H${right - 7 * b}L${right} ${y + 0.5}z`, low);
      stroke(`M${x + 7 * b} ${y - 14 * b}H${right - 7 * b}`, lit, 1.6 * b);
      for (const at of [0.3, 0.62]) (face(`M${x + wide * at - 4 * b} ${y}v${-8 * b}l${4 * b} ${-4 * b}l${4 * b} ${4 * b}v${8 * b}z`, lit), lights.push([x + wide * at - 1.8 * b, y - 7 * b, 3.6 * b, 5 * b]));
    }
    stroke(`M${x} ${y + 1.2 * b}H${right}`, lines, 1.1 * b, 0.5);
    for (let wy = y + 11 * b, row = 0; wy < height - 30; wy += 19 * b, row++) {
      if (row % 3 === 2) stroke(`M${x} ${wy - 6 * b}H${right}`, lines, 0.8 * b, 0.35);
      for (let wx = x + 7 * b; wx < right - 9 * b; wx += 11.5 * b) {
        if (r() < 0.3) lights.push([wx, wy, 4.4 * b, 7.4 * b]);
        else if (r() < 0.75) face(`M${wx} ${wy}h${4.4 * b}v${7.4 * b}h${-4.4 * b}z`, see(lines, 0.4));
      }
    }
    x += wide;
  }
  for (const [lx, ly, lw, lh] of lights) {
    ctx.globalAlpha = dark ? 0.9 : 0.75;
    ctx.fillStyle = look.window;
    ctx.fillRect(lx, ly, lw, lh);
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = lines;
    ctx.fillRect(lx + lw / 2 - 0.35 * big, ly, 0.7 * big, lh);
    ctx.fillRect(lx, ly + lh * 0.4, lw, 0.7 * big);
  }
  // the haze
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-atop";
  const haze = ctx.createLinearGradient(0, height * 0.3, 0, height), mist = dark ? mix(look.sky[2], colour, 0.45) : mix(look.sky[2], "#fff6ea", 0.45);
  haze.addColorStop(0, see(mist, 0));
  haze.addColorStop(1, see(mist, dark ? 0.5 : 0.8));
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "source-over";
}
/** A pole that carries the wire: wood, a cross-arm with its porcelain knobs, irons to climb by. `y`: where the wire is fastened. */
export const POLE = 44;
export function paintPole(ctx, height, y, look, dark) {
  const m = POLE / 2, wood = mix(look.near, dark ? "#1a0f22" : "#8a4a3a", dark ? 0.2 : 0.22), lit = mix(wood, dark ? look.sky[2] : "#fff4dc", 0.4), low = mix(wood, dark ? "#05030f" : "#5a2438", 0.35);
  const g = ctx.createLinearGradient(m - 3.5, 0, m + 3.5, 0);
  g.addColorStop(0, lit);
  g.addColorStop(0.45, wood);
  g.addColorStop(1, low);
  shape(ctx, `M${m - 10} ${y - 1}L${m} ${y + 11}L${m + 10} ${y - 1}`, null, low, 1.4);
  ctx.fillStyle = g;
  ctx.fillRect(m - 3.2, y - 10, 6.4, height);
  shape(ctx, `M${m - 4.2} ${y - 9}L${m} ${y - 13}L${m + 4.2} ${y - 9}z`, low);
  shape(ctx, `M${m - 17} ${y - 3}h34v4.4h-34z`, wood);
  shape(ctx, `M${m - 17} ${y - 2.6}h34`, null, lit, 1);
  shape(ctx, `M${m - 17} ${y + 1.4}h34`, null, low, 0.9);
  for (const at of [-13, 13]) (shape(ctx, `M${m + at - 2.4} ${y - 3}q-1-3 1-4.2h2.8q2 1.2 1 4.2z`, dark ? "#a9a2c4" : "#fffaf2", low, 0.8));
  for (let i = 0; i < 8; i++) shape(ctx, `M${m + (i % 2 ? 3 : -3)} ${y + 40 + i * 13}h${i % 2 ? 4 : -4}`, null, low, 1.3);
}

export const SOUNDS = {
  stamp: [1, 0, 640, 0, 0.02, 0.12, 0, 1.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.03],
  gold: [0.9, 0, 880, 0.01, 0.06, 0.35, 1, 1.4, 0, 0, 440, 0.07, 0, 0, 0, 0, 0.09, 0.6],
  heart: [0.9, 0, 523, 0.01, 0.08, 0.3, 1, 1, 0, 0, 262, 0.08, 0, 0, 0, 0, 0, 0.7],
  // paper through the air, a crumple, warm air
  throw: [0.5, 0, 210, 0.05, 0.05, 0.22, 4, 0.6, 6, 0, 0, 0, 0, 1.6, 0, 0, 0, 0.5, 0.03],
  bump: [1.2, 0.05, 210, 0, 0.03, 0.2, 1, 1.8, -5, 0, 0, 0, 0, 1.1, 0, 0, 0, 0.6, 0.02],
  draft: [0.32, 0, 300, 0.14, 0.12, 0.35, 4, 0.8, 3, 0, 0, 0, 0, 0.6, 0, 0, 0, 0.5, 0.1],
  hold: [0.12, 0, 380, 0.01, 0.01, 0.06, 4, 1, 4, 0, 0, 0, 0, 1, 0, 0, 0, 0.5, 0.02],
  coo: [0.9, 0, 340, 0.04, 0.12, 0.16, 0, 1.2, -0.5, 0, 0, 0, 0, 0, 6, 0, 0, 0.6, 0.05, 0.3],
  mew: [0.7, 0.02, 560, 0.04, 0.09, 0.16, 2, 0.8, 7, -9, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.06],
  swipe: [0.6, 0, 420, 0.01, 0.02, 0.12, 4, 0.5, 14, 0, 0, 0, 0, 1.2, 0, 0, 0, 0.6, 0.01],
  home: [0.8, 0, 523, 0.01, 0.09, 0.3, 1, 1.1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.7],
  over: [0.8, 0, 420, 0.05, 0.25, 0.4, 1, 1, -3, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.1],
};
