// petal catch's pictures: what falls, the basket, and a spring garden that fills the whole screen.
import { line, shape } from "../_kit/sprites.js";

const HEART = "M15 27C4.5 19.5 2 13 4 8.4 6.2 3.7 12.2 3.3 15 7.9 17.8 3.3 23.8 3.7 26 8.4 28 13 25.5 19.5 15 27z";

export const SPRITES = {
  lilac: [
    `<path d="M14 14C9 8 12 2.5 17 2.5S25 8 20 14c6-5 11.5-2 11.5 3S26 25 20 20c5 6 2 11.5-3 11.5S9 26 14 20C8 25 2.5 22 2.5 17S8 9 14 14z" fill="#cbb2f3" ${line(2)}/>
     <path d="M14.5 6.5c.8-1 2-1.4 3.4-1.1M27.8 14.6c1 .8 1.4 2 1.1 3.4" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>
     <path d="M17 12.6l1.3 3.1 3.1 1.3-3.1 1.3L17 21.4l-1.3-3.1-3.1-1.3 3.1-1.3z" fill="#ffd97a" ${line(1.3)}/>`,
    34, 34,
  ],
  sakura: [
    `<path d="M16 29C7 23.5 3.5 14.5 7 7.4 9 3.4 12.4 2.8 14.5 5.4L16 7.8l1.5-2.4C19.6 2.8 23 3.4 25 7.4 28.5 14.5 25 23.5 16 29z" fill="#ffc4d2"/>
     <path d="M16 29C7 23.5 3.5 14.5 7 7.4c.6-1.2 1.3-2.1 2.1-2.6C7.5 13 10.5 22 16 29z" fill="#f59fb4"/>
     <path d="M16 29C7 23.5 3.5 14.5 7 7.4 9 3.4 12.4 2.8 14.5 5.4L16 7.8l1.5-2.4C19.6 2.8 23 3.4 25 7.4 28.5 14.5 25 23.5 16 29z" fill="none" ${line(2)}/>
     <path d="M16.2 24.5c.6-4 1.6-7 3.4-9.6" fill="none" stroke="#d8607c" stroke-width="1.7" stroke-linecap="round"/>`,
    32, 32,
  ],
  star: [
    `<path d="M20 4.5c1.2 0 1.9.9 2.5 2.2l3 6.6 7.2.9c2.9.4 3.8 2.7 1.7 4.7l-5.3 4.9 1.4 7.1c.5 2.8-1.5 4.2-4 2.8L20 30.2l-6.5 3.5c-2.5 1.4-4.5 0-4-2.8l1.4-7.1-5.3-4.9c-2.1-2-1.2-4.3 1.7-4.7l7.2-.9 3-6.6c.6-1.3 1.3-2.2 2.5-2.2z" fill="#ffd05e" ${line(2.2)}/>
     <path d="M14.5 16.8l3-.5 1.3-3" fill="none" stroke="#fff6d8" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
     <path d="M16 22.6c2.2 2.6 5.8 2.6 8 0" fill="none" ${line(1.8)}/>`,
    40, 38,
  ],
  heart: [
    `<path d="${HEART}" fill="#d7385a" ${line(2.2)}/>
     <path d="M7.8 11.5c.4-1.9 1.6-2.9 3.5-2.9" fill="none" stroke="#ffc9d3" stroke-width="2.4" stroke-linecap="round"/>`,
    30, 30,
  ],
  // A burr: prickles all the way round, so nothing about it says "catch me".
  thorn: [
    `<path d="M24 1.5l3.2 8.3 6.7-5.9.1 8.9 8.5-2.6-3.6 8 8.9.9-6.8 5.7 7.2 5.1-8.6 1.8 4.2 7.9-8.7-1.7.6 8.9-7.4-4.8-3 8.4-4.2-7.7-5.9 6.6-.6-8.9-8.3 3.2 3-8.3-8.9-.3 6.4-6.1-7.6-4.6 8.5-2.5-4.7-7.6 8.8 1.2-1.2-8.8 7.6 4.5z" fill="#b07a5e" ${line(2)}/>
     <path d="M13.5 27c1.2 5.8 6 9.5 11.5 9.2 5.6-.4 9.7-4.6 10-10.2-3 3.4-6.8 5-11.2 4.8-4-.2-7.2-1.4-10.3-3.8z" fill="#8f5c49"/>
     <path d="M17 19l4 2.2M31 19l-4 2.2" ${line(2.2)}/><path d="M19.6 23.6v.1M28.4 23.6v.1" ${line(3.4)}/><path d="M21.5 29c1.6-1.4 3.4-1.4 5 0" fill="none" ${line(2)}/>`,
    48, 48,
  ],
  basketBack: [
    `<path d="M4 20c0-6.5 21-10.5 50-10.5S104 13.5 104 20s-21 10.5-50 10.5S4 26.5 4 20z" fill="#a8764c" ${line(2.4)}/>`,
    108, 34,
  ],
  basket: [
    `<path d="M9 12c10 6 26 8.5 45 8.5S89 18 99 12l-8.2 41.5C90 58 86.5 60.5 82 61c-18 2-38 2-56 0-4.5-.5-8-3-8.8-7.5z" fill="#e3b57f"/>
     <path d="M91 50c-.9 7-4 10.5-9 11-18 2-38 2-56 0-4.5-.5-8-3-8.8-7.5L16 47c22 6.5 50 7.5 75 3z" fill="#cf9b63"/>
     <path d="M13 28c25 7 57 7 82 0M15.6 41c23 6.5 54 6.5 77 0" fill="none" stroke="#b27f4c" stroke-width="2.2" stroke-linecap="round"/>
     <path d="M30 20.5l3.2 38M46 22.5l1.5 38.5M62 22.5L60.5 61M78 20.5l-3.2 38" fill="none" stroke="#b27f4c" stroke-width="2.2" stroke-linecap="round"/>
     <path d="M9 12c10 6 26 8.5 45 8.5S89 18 99 12l-8.2 41.5C90 58 86.5 60.5 82 61c-18 2-38 2-56 0-4.5-.5-8-3-8.8-7.5z" fill="none" ${line(2.4)}/>
     <path d="M4 5c0 7.5 21 12.5 50 12.5S104 12.5 104 5v5.5C104 18 83 23.5 54 23.5S4 18 4 10.5z" fill="#f3d2a2" ${line(2.4)}/>
     <path d="M54 44c-9-7-12.8-11.9-10.5-16.4 2.4-4.4 8.1-4.1 10.5.2 2.4-4.3 8.1-4.6 10.5-.2C66.8 32.1 63 37 54 44z" fill="#d7385a" ${line(2)}/>`,
    108, 65,
  ],
  sparkle: [`<path d="M10 1l2.2 6.8L19 10l-6.8 2.2L10 19l-2.2-6.8L1 10l6.8-2.2z" fill="#fff1b8" stroke="#d79a2c" stroke-width="1.2" stroke-linejoin="round"/>`, 20, 20],
  mini: [`<g transform="scale(.56)"><path d="${HEART}" fill="#e8637d" stroke="#a5132f" stroke-width="1.6"/></g>`, 17, 17],
  bit: [`<path d="M2 7C2 3.5 5 1.5 9 1.5c.5 4-1.5 7-5 7.5z" fill="#ffc4d2" stroke="#d8607c" stroke-width="1"/>`, 11, 11],
  cloud: [
    `<path d="M14 40C5 40 1 34.5 3 29c1.8-5 7-6.6 12-5.5C17 14 27 9 37 12.5 43 4 57 2.5 65.5 9.5 75 5.5 87 9.5 90.5 19c8-2.5 17 1.5 18 9 .8 6.5-4 12-12.5 12z" fill="#fff"/>
     <path d="M3 32c10 3.5 30 2 50 1s40 0 55-4c.8 6-4.5 11-12 11H14C7 40 3.2 36.5 3 32z" fill="#e6e3f6" opacity=".75"/>`,
    112, 42,
  ],
};

export const SOUNDS = {
  pop: [1.1, 0, 620, 0, 0.02, 0.13, 0, 1.6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.03],
  star: [0.9, 0, 880, 0.01, 0.06, 0.35, 1, 1.4, 0, 0, 440, 0.07, 0, 0, 0, 0, 0.09, 0.6],
  heart: [0.9, 0, 523, 0.01, 0.08, 0.3, 1, 1, 0, 0, 262, 0.08, 0, 0, 0, 0, 0, 0.7],
  thorn: [1.3, 0.05, 150, 0, 0.04, 0.22, 1, 2, -5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0.6, 0.02],
  flurry: [0.35, 0, 400, 0.18, 0.2, 0.45, 4, 1, 0, 0, 0, 0, 0, 0.4, 0, 0, 0, 0.5, 0, 0, 1800],
  over: [0.9, 0, 392, 0.02, 0.18, 0.6, 1, 1, -1.2, 0, 0, 0, 0.18, 0, 0, 0, 0, 0.7],
};

const LOOK = {
  light: { glow: "#fdf3ec", sun: "#fff6d3", sky: ["#dcebf6", "#eee9f7", "#fff0ea"], far: "#ddd3f0", mid: "#cfe4cb", near: "#bcd9b4", grass: "#a9cca1", tuft: "#8fb98a", tree: "#a9cda6", trunk: "#a47a5c", bloom: "#f7b9c8", bloomDeep: "#ec97ac", white: "#fffdfb", gold: "#f3c357", bough: "#a5785c", boughLine: "#6b4334", bloomLine: "#c65f7c", leaf: "#9cc79a", leafLine: "#4f8463" },
  dark: { glow: "#33314a", sun: "#f1e4c4", sky: ["#25273b", "#30273a", "#3d2a33"], far: "#3b3149", mid: "#33413f", near: "#2c3b36", grass: "#24322d", tuft: "#3f5a4b", tree: "#294038", trunk: "#4a342c", bloom: "#b3677f", bloomDeep: "#8c4a62", white: "#d9c6cc", gold: "#c99a3f", bough: "#6b4b3f", boughLine: "#241612", bloomLine: "#54273a", leaf: "#48705c", leafLine: "#16261f" },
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

  // The light comes from above left: a low sun behind the boughs, in two flat rounds.
  const sun = [width * 0.2, Math.min(210, height * 0.27)];
  for (const [r, colour] of [[92, c.glow], [54, c.sun]]) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(sun[0], sun[1], r, 0, Math.PI * 2);
    ctx.fill();
  }
  const at = (x, y, sx, sy, draw) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    draw();
    ctx.restore();
  };
  at(0, ground - 128, w, 1, () => {
    shape(ctx, `M0 62C46 22 94 20 140 48 178 14 236 6 284 38 326 16 376 18 414 44V${floor}H0z`, c.far);
    shape(ctx, `M0 104C60 66 118 74 168 98 224 62 292 62 340 94 366 82 392 80 414 88V${floor}H0z`, c.mid);
  });
  // two trees in bloom, one each side
  const crown = "M-6 0C-18 2-34-6-33-20-46-26-45-46-31-50-32-66-12-76 0-67 13-76 32-66 31-50 45-46 46-26 33-20 34-6 18 2 6 0z";
  const lit = "M-31-50C-32-66-12-76 0-67 13-76 32-66 31-50 20-40 6-46-4-40-14-36-26-40-31-50z";
  for (const [x, y, s] of [[0.09, ground - 26, 0.92], [0.93, ground - 34, 0.72]]) {
    at(width * x, y, s, s, () => {
      shape(ctx, "M-5 22C-3 8-3 0-5-12H5C3 0 3 8 6 22z", c.trunk);
      shape(ctx, crown, c.bloomDeep);
      shape(ctx, lit, c.bloom);
    });
  }
  shape(ctx, `M0 ${ground + 6}C${width * 0.24} ${ground - 20} ${width * 0.5} ${ground - 14} ${width * 0.68} ${ground + 2}S${width * 0.92} ${ground + 8} ${width} ${ground - 4}V${floor}H0z`, c.near);
  shape(ctx, `M0 ${ground + 62}C${width * 0.3} ${ground + 44} ${width * 0.66} ${ground + 74} ${width} ${ground + 52}V${floor}H0z`, c.grass);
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
export function paintBough(ctx, dark) {
  const c = LOOK[dark ? "dark" : "light"];
  ctx.translate(BOUGH.x, 4);
  shape(ctx, "M-12 22C14 20 40 28 62 24 82 21 96 28 118 23 100 33 84 30 66 33 59 35 55 41 51 50 50 42 51 37 54 34 36 37 16 33-12 37z", c.bough, c.boughLine, 1.8);
  for (const [x, y, r] of [[28, 24, -0.6], [72, 40, 0.9], [94, 34, 0.4], [112, 28, 0.2], [44, 46, 2.2]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(r);
    shape(ctx, "M0 0C5-7 13-7 19-1 13 5 5 5 0 0z", c.leaf, c.leafLine, 1.5);
    ctx.restore();
  }
  const blossoms = [[16, 20, 1.15, 0], [38, 40, 1, 1], [60, 20, 1.2, 1], [82, 36, 0.95, 0], [51, 58, 0.85, 0], [105, 23, 0.85, 1], [2, 42, 1, 1]];
  for (const [x, y, s, deep] of blossoms) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(x * 0.4);
    ctx.scale(s, s);
    shape(ctx, BLOSSOM, deep ? c.bloomDeep : c.bloom, c.bloomLine, 1.5);
    shape(ctx, "M-2.8-2C-2.8-5.6 2.8-5.6 2.8-2S-2.8 1.6-2.8-2z", c.gold);
    ctx.restore();
  }
}
