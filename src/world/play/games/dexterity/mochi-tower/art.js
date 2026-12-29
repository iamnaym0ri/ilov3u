// mochi tower's pictures: squishy daifuku in five flavours, a plate on a laid table, a little cloud
// that holds the thread, and the sky the tower climbs through.
import { INK, line, shape } from "../_kit/sprites.js";

export const FLAVOUR_FILLS = ["#ffc9d6", "#cfe5b4", "#fff4e2", "#ddccf5", "#ffdc94"];
const SHADE = ["#f4a9bd", "#b0cd92", "#efdcc0", "#c2abe4", "#f0c069"];

const EYES = {
  open: `<path d="M45 38c0-5 6-5 6 0s-6 5-6 0zM69 38c0-5 6-5 6 0s-6 5-6 0z" fill="${INK}"/>
         <path d="M48.6 36h.1M72.6 36h.1" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
  happy: `<path d="M43.5 40q4.5-6.5 9 0M67.5 40q4.5-6.5 9 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`,
  oops: `<path d="M44 34l7 4-7 4M76 34l-7 4 7 4" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
};
const MOUTHS = {
  open: `<path d="M56 43.6q2 2.6 4 0 2 2.6 4 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  happy: `<path d="M54.6 43.4h10.8c-.6 7.4-10.2 7.4-10.8 0z" fill="#d7385a" ${line(1.7)}/>`,
  oops: `<path d="M57 46.4c0-4.4 6-4.4 6 0s-6 4.4-6 0z" fill="#d7385a" ${line(1.6)}/>`,
};
const BODY = "M12 61.5C4 59 2 51 4.4 43 9.5 23.5 32 8.5 60 8.5s50.5 15 55.6 34.5C118 51 116 59 108 61.5 94 65.6 76 66.5 60 66.5s-34-.9-48-5z";

function mochi(flavour, face) {
  return `<defs><clipPath id="b"><path d="${BODY}"/></clipPath></defs>
    <path d="${BODY}" fill="${FLAVOUR_FILLS[flavour]}"/>
    <path clip-path="url(#b)" d="M-4 40c10 14 34 17 64 17s56-4 66-19v34H-4z" fill="${SHADE[flavour]}" opacity=".62"/>
    <path d="M25 25.5C32 19 41 15.6 50 14.6" fill="none" stroke="#fff" stroke-width="4.2" stroke-linecap="round" opacity=".92"/>
    <path d="M17.5 33.5l1.5-2" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".92"/>
    <path d="${BODY}" fill="none" ${line(2.6)}/>
    <path d="M34.5 47c3-1.8 7-1.8 10 0-3 2.6-7 2.6-10 0zM75.5 47c3-1.8 7-1.8 10 0-3 2.6-7 2.6-10 0z" fill="#ee7f92" opacity=".72"/>
    ${EYES[face]}${MOUTHS[face]}`;
}

export const SPRITES = {
  plate: [
    `<path d="M5 14c0 13 38 22 91 22s91-9 91-22z" fill="#e9d3da" ${line(2.4)}/>
     <path d="M5 14C5 6 42 2 96 2s91 4 91 12-38 13-91 13S5 22 5 14z" fill="#fffdfb" ${line(2.4)}/>
     <path d="M26 13.5C26 9.5 56 7 96 7s70 2.5 70 6.5S136 21 96 21s-70-3.5-70-7.5z" fill="#f6e8ea"/>
     <path d="M12 17c8 5 26 8 46 9.6M134 26.6c20-1.6 38-4.6 46-9.6" fill="none" stroke="#c81f3e" stroke-width="2" stroke-linecap="round"/>`,
    192, 40,
  ],
  anchor: [
    `<path d="M20 44C8.5 44 2.5 37 4 29.5 5.4 23 11.5 20 18 21 20 10.5 30 4.5 40.5 7.5 47 .8 60 .8 66 8.5c9.5-2.6 18.5 2.6 20 11.6 8.5-.6 14.5 4.9 13.6 12-.8 7-6.6 11.9-15.6 11.9z" fill="#fff" ${line(2.4)}/>
     <path d="M7 35.5c6 4 16 4.4 26 3.5 20-1.8 42-1 63-6.5-.6 6.5-5 10.3-12.6 10.3H20.5c-7.5 0-12-3-13.5-7.3z" fill="#eadff5"/>
     <path d="M20 44C8.5 44 2.5 37 4 29.5 5.4 23 11.5 20 18 21 20 10.5 30 4.5 40.5 7.5 47 .8 60 .8 66 8.5c9.5-2.6 18.5 2.6 20 11.6 8.5-.6 14.5 4.9 13.6 12-.8 7-6.6 11.9-15.6 11.9z" fill="none" ${line(2.4)}/>
     <path d="M52 41.5c-6.5-5-9-8.6-7.4-11.8 1.7-3.2 5.8-3 7.4.1 1.6-3.1 5.7-3.3 7.4-.1 1.6 3.2-.9 6.8-7.4 11.8z" fill="#d7385a" ${line(1.8)}/>`,
    104, 47,
  ],
  sparkle: [`<path d="M10 1l2.2 6.8L19 10l-6.8 2.2L10 19l-2.2-6.8L1 10l6.8-2.2z" fill="#fff1b8" stroke="#d79a2c" stroke-width="1.2" stroke-linejoin="round"/>`, 20, 20],
  crumb: [`<path d="M2 6.2C1.5 3 4 1.2 6.5 1.7 9.3 2.2 10.5 5 9 7.3 7.4 9.6 2.6 9.3 2 6.2z" fill="#fffdfb" stroke="#e0c6cc" stroke-width="1.2"/>`, 11, 11],
  cloud: [
    `<path d="M14 40C5 40 1 34.5 3 29c1.8-5 7-6.6 12-5.5C17 14 27 9 37 12.5 43 4 57 2.5 65.5 9.5 75 5.5 87 9.5 90.5 19c8-2.5 17 1.5 18 9 .8 6.5-4 12-12.5 12z" fill="#fff"/>
     <path d="M3 32c10 3.5 30 2 50 1s40 0 55-4c.8 6-4.5 11-12 11H14C7 40 3.2 36.5 3 32z" fill="#e8dcf4" opacity=".75"/>`,
    112, 42,
  ],
};
for (let f = 0; f < FLAVOUR_FILLS.length; f++) {
  for (const face of ["open", "happy", "oops"]) SPRITES[`mochi${f}.${face}`] = [mochi(f, face), 120, 70];
}

export const SOUNDS = {
  plop: [1, 0, 300, 0, 0.03, 0.14, 0, 2, -14, 0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.02],
  perfect: [0.9, 0, 660, 0.01, 0.07, 0.35, 1, 1.3, 0, 0, 330, 0.07, 0, 0, 0, 0, 0.08, 0.6],
  drop: [1, 0.05, 220, 0.01, 0.05, 0.3, 1, 1.6, -4, 0, 0, 0, 0, 0.2, 0, 0, 0, 0.6],
  over: [0.8, 0, 392, 0.02, 0.18, 0.6, 1, 1, -1.2, 0, 0, 0, 0.18, 0, 0, 0, 0, 0.7],
};

// Three skies: morning, evening, and a dusk full of stars. In the light scheme every one of them stays
// light at the top: the phone's own clock stands there in dark letters.
const SKIES = {
  light: [["#dcebf6", "#efeaf6", "#fff1e6"], ["#fbe3d2", "#fbd6d4", "#fde6c8"], ["#d8cdf0", "#e8cfe8", "#fbdcd6"]],
  dark: [["#25273b", "#30273a", "#3d2a33"], ["#3a2532", "#4b2b36", "#5a3a3c"], ["#17152a", "#251f3c", "#3a2742"]],
};
const STAR = "M0-4.6L1.2-1.2 4.6 0 1.2 1.2 0 4.6-1.2 1.2-4.6 0-1.2-1.2z";

export function paintSky(which) {
  return (ctx, width, height, { top, bottom, dark }) => {
    const [high, middle, low] = SKIES[dark ? "dark" : "light"][which];
    const sky = ctx.createLinearGradient(0, -top, 0, height + bottom);
    sky.addColorStop(0, high);
    sky.addColorStop(0.55, middle);
    sky.addColorStop(1, low);
    ctx.fillStyle = sky;
    ctx.fillRect(0, -top, width, top + height + bottom);
    if (which !== 2) return;
    let seed = 3;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const star = new Path2D(STAR);
    for (let i = 0; i < 42; i++) {
      ctx.save();
      ctx.translate(rand() * width, 40 + rand() * height * 0.86);
      ctx.scale(...Array(2).fill(0.35 + rand() * 0.75));
      ctx.fillStyle = rand() < 0.35 ? (dark ? "#f3cf7a" : "#fff3c4") : "#fff";
      ctx.globalAlpha = dark ? 0.4 + rand() * 0.6 : 0.9;
      ctx.fill(star);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(width * 0.8, height * 0.24);
    shape(ctx, "M6-27C-10-29-26-16-26 2S-9 31 9 27C-4 22-11 12-10 0-9-12-3-21 6-27z", dark ? "#f6dfa4" : "#fff6d6");
    ctx.restore();
  };
}

/** Far hills behind the table: they sink away as the tower grows. */
export function paintLand(ctx, width, height, dark) {
  const w = width / 414;
  ctx.save();
  ctx.scale(w, 1);
  shape(ctx, `M0 74C40 40 86 34 128 58 160 30 214 18 262 46 300 26 356 24 414 62V${height}H0z`, dark ? "#3b3149" : "#e2d6f0");
  shape(ctx, `M0 112C54 78 104 88 150 108 206 74 276 76 322 104 350 90 386 88 414 98V${height}H0z`, dark ? "#33413f" : "#d3e6cd");
  // A few trees along the nearer hill, one flat shape each.
  const tree = "M0 0C-1-7-1-9-1-13-9-13-13-19-10-25-13-32-6-39 0-39S13-32 10-25C13-19 9-13 1-13 1-9 1-7 2 0z";
  for (const [x, y, s] of [[36, 101, 0.9], [62, 96, 0.62], [338, 101, 0.7], [368, 95, 1]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s / w, s);
    shape(ctx, tree, dark ? "#2b3936" : "#b6d3b3");
    ctx.restore();
  }
  ctx.restore();
}

/** The table, laid with a runner for the plate. Its top edge is y = 0. */
export function paintTable(ctx, width, height, dark) {
  const wood = dark ? ["#7a5746", "#63453a", "#54392f"] : ["#edcfa9", "#e0b98d", "#d3a87a"];
  const edge = dark ? "#2b1a13" : "#7d5439";
  ctx.fillStyle = wood[1];
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = wood[0];
  ctx.fillRect(0, 0, width, 58);
  ctx.strokeStyle = wood[1];
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  for (const [x, y, long] of [[0.03, 18, 0.12], [0.86, 15, 0.1], [0.08, 41, 0.09], [0.8, 44, 0.16]]) {
    ctx.beginPath();
    ctx.moveTo(width * x, y);
    ctx.lineTo(width * (x + long), y);
    ctx.stroke();
  }
  // the front of the table, under its lip
  ctx.fillStyle = wood[2];
  ctx.fillRect(0, 58, width, 9);
  ctx.strokeStyle = wood[2];
  for (const [x, y, long] of [[0.06, 92, 0.2], [0.7, 88, 0.22], [0.12, 126, 0.12], [0.62, 132, 0.28], [0.03, 164, 0.3]]) {
    ctx.beginPath();
    ctx.moveTo(width * x, y);
    ctx.quadraticCurveTo(width * (x + long / 2), y + 4, width * (x + long), y);
    ctx.stroke();
  }
  // the runner hangs over the front
  const c = width / 2;
  const cloth = dark ? "#cdb6bb" : "#fffaf4";
  const fold = dark ? "#b39aa1" : "#f3e2dd";
  shape(ctx, `M${c - 74} 0H${c + 74}L${c + 84} 58H${c - 84}z`, cloth);
  shape(ctx, `M${c - 84} 58H${c + 84}V118Q${c + 70} 130 ${c + 56} 118T${c + 28} 118T${c} 118T${c - 28} 118T${c - 56} 118T${c - 84} 118z`, fold);
  ctx.setLineDash([7, 6]);
  shape(ctx, `M${c - 78} 104H${c + 78}`, null, "#c81f3e", 2.4);
  ctx.setLineDash([]);
  shape(ctx, `M${c} 92c-7-5.4-9.8-9.2-8-12.7 1.8-3.4 6.2-3.2 8 .1 1.8-3.3 6.2-3.5 8-.1 1.8 3.5-1 7.3-8 12.7z`, "#c81f3e");
  shape(ctx, `M0 0H${width}`, null, edge, 2.4);
}
