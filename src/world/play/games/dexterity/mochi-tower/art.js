// mochi tower's pictures: squishy daifuku in five flavours, a plate on a laid table, a little cloud
// that holds the thread, and the sky the tower climbs through.
import { INK, line, shape } from "../_kit/sprites.js";

export const FLAVOUR_FILLS = ["#ffc9d6", "#cfe5b4", "#fff4e2", "#ddccf5", "#ffdc94"];

const EYES = {
  open: `<path d="M45 38c0-5 6-5 6 0s-6 5-6 0zM69 38c0-5 6-5 6 0s-6 5-6 0z" fill="${INK}"/>
         <path d="M48.6 36h.1M72.6 36h.1" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>`,
  happy: `<path d="M43.5 40q4.5-6.5 9 0M67.5 40q4.5-6.5 9 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`,
  // looking up at the one that's coming down, and a blink
  up: `<path d="M43.5 36c0-7 9-7 9 0s-9 7-9 0zM67.5 36c0-7 9-7 9 0s-9 7-9 0z" fill="${INK}"/><path d="M48 32.5h.1M72 32.5h.1" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>`,
  blink: `<path d="M44 38.5q4 3 8 0M68 38.5q4 3 8 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`,
  oops: `<path d="M44 34l7 4-7 4M76 34l-7 4 7 4" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`,
};
const MOUTHS = {
  open: `<path d="M56 43.6q2 2.6 4 0 2 2.6 4 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  happy: `<path d="M54.6 43.4h10.8c-.6 7.4-10.2 7.4-10.8 0z" fill="#d7385a" ${line(1.7)}/>`,
  up: `<path d="M57.6 45.4c0-3.6 4.8-3.6 4.8 0s-4.8 3.6-4.8 0z" fill="#d7385a" ${line(1.5)}/>`,
  blink: `<path d="M56 43.6q2 2.6 4 0 2 2.6 4 0" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`,
  oops: `<path d="M57 46.4c0-4.4 6-4.4 6 0s-6 4.4-6 0z" fill="#d7385a" ${line(1.6)}/>`,
};
const BODY = "M12 61.5C4 59 2 51 4.4 43 9.5 23.5 32 8.5 60 8.5s50.5 15 55.6 34.5C118 51 116 59 108 61.5 94 65.6 76 66.5 60 66.5s-34-.9-48-5z";
// Each flavour from its light to its shade, and the line round it: the shade goes warm, never grey.
const DOUGH = [
  ["#ffeef2", "#ffc9d6", "#f29ab3", "#c9587c", "#9c3258"], ["#f3fae4", "#cfe5b4", "#a3c97c", "#668f45", "#456a2b"], ["#ffffff", "#fff4e2", "#efd6ac", "#c69a62", "#8f6535"],
  ["#f7f1ff", "#ddccf5", "#b79ae2", "#7b5bb4", "#563a8c"], ["#fff8dc", "#ffdc94", "#f2b04a", "#bd7520", "#8a4f10"],
];
/** A round of rice dough: soft light from above left, the sides sagging a little into folds, rice flour on it. */
function mochi(flavour, face) {
  const [lit, , low, deep, edge] = DOUGH[flavour], mid = FLAVOUR_FILLS[flavour];
  let seed = 7 + flavour * 31, flour = "";
  const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = Math.sqrt(r()); flour += `<circle cx="${(56 + Math.cos(a) * d * 42).toFixed(1)}" cy="${(25 + Math.sin(a) * d * 13).toFixed(1)}" r="${(0.35 + r() * 0.75).toFixed(2)}"/>`; }
  return `<defs><clipPath id="b"><path d="${BODY}"/></clipPath><radialGradient id="d" gradientUnits="userSpaceOnUse" cx="44" cy="16" r="78" gradientTransform="matrix(1 0 0 .72 0 4)"><stop offset="0" stop-color="${lit}"/><stop offset=".42" stop-color="${mid}"/><stop offset=".9" stop-color="${low}"/><stop offset="1" stop-color="${low}"/></radialGradient><linearGradient id="u" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${deep}" stop-opacity="0"/><stop offset="1" stop-color="${deep}" stop-opacity=".34"/></linearGradient></defs>
    <path d="${BODY}" fill="url(#d)"/>
    <g clip-path="url(#b)"><rect y="50" width="120" height="18" fill="url(#u)"/>
      <path d="M20 66.5c-1.5-3.5-1-7 1-10M35 67.5c-.8-2.5-.5-5 .6-7M86 67.5c.8-2.5.5-5-.6-7M101 66.5c1.5-3.5 1-7-1-10" fill="none" stroke="${deep}" stroke-width="1.1" stroke-opacity=".55" stroke-linecap="round"/>
      <path d="M22 66c-1-3-.6-5.5 1-8M99 66c1-3 .6-5.5-1-8" fill="none" stroke="${lit}" stroke-width="1" stroke-opacity=".7" stroke-linecap="round"/>
      <path d="M8 62.5C30 66 90 66 112 62.5" fill="none" stroke="${lit}" stroke-width="1.3" stroke-opacity=".65"/>
      <ellipse cx="42" cy="19.5" rx="25" ry="7" fill="#fff" opacity=".42" transform="rotate(-17 42 19.5)"/><g fill="#fff" opacity=".8">${flour}</g></g>
    <path d="M24 25.5C31 19 40 15.3 49 14.2" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".95"/><path d="M16.8 33.5l1.4-2" stroke="#fff" stroke-width="3.2" stroke-linecap="round" opacity=".95"/>
    <path d="M110.5 38c1.6 3.5 2.3 7 2 11" fill="none" stroke="${lit}" stroke-width="1.7" stroke-linecap="round" stroke-opacity=".8"/>
    <path d="${BODY}" fill="none" stroke="${edge}" stroke-width="1.7" stroke-linejoin="round"/>
    <ellipse cx="39.5" cy="47.2" rx="6" ry="3" fill="#ee5f7f" opacity=".5"/><ellipse cx="80.5" cy="47.2" rx="6" ry="3" fill="#ee5f7f" opacity=".5"/>
    ${EYES[face]}${MOUTHS[face]}`;
}
const PUFF = "M20 44C8.5 44 2.5 37 4 29.5 5.4 23 11.5 20 18 21 20 10.5 30 4.5 40.5 7.5 47 .8 60 .8 66 8.5c9.5-2.6 18.5 2.6 20 11.6 8.5-.6 14.5 4.9 13.6 12-.8 7-6.6 11.9-15.6 11.9z";
const FAR = "M14 40C5 40 1 34.5 3 29c1.8-5 7-6.6 12-5.5C17 14 27 9 37 12.5 43 4 57 2.5 65.5 9.5 75 5.5 87 9.5 90.5 19c8-2.5 17 1.5 18 9 .8 6.5-4 12-12.5 12z";

export const SPRITES = {
  plate: [
    `<defs><linearGradient id="r" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#cdb6c6"/><stop offset=".22" stop-color="#ffffff"/><stop offset=".6" stop-color="#f1e4ea"/><stop offset="1" stop-color="#b59bb0"/></linearGradient><linearGradient id="t" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".6" stop-color="#fbf3f4"/><stop offset="1" stop-color="#e6d3dc"/></linearGradient><radialGradient id="w" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#fffdfb"/><stop offset=".8" stop-color="#f1e2e6"/><stop offset="1" stop-color="#d9c1cb"/></radialGradient><linearGradient id="g" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#a86d1c"/><stop offset=".25" stop-color="#ffe9a8"/><stop offset=".6" stop-color="#d99a35"/><stop offset="1" stop-color="#8a5210"/></linearGradient></defs>
     <path d="M60 33h72v3.5c-20 2.5-52 2.5-72 0z" fill="#b59bb0" stroke="#6d4a63" stroke-width="1"/><path d="M5 14c0 13 38 21 91 21s91-8 91-21z" fill="url(#r)" stroke="#6d4a63" stroke-width="1.5"/>
     <path d="M5 14C5 6 42 2 96 2s91 4 91 12-38 13-91 13S5 22 5 14z" fill="url(#t)" stroke="#6d4a63" stroke-width="1.4"/><ellipse cx="96" cy="14.3" rx="88.5" ry="11.2" fill="none" stroke="url(#g)" stroke-width="1.7"/>
     <path d="M26 13.5C26 9.5 56 7 96 7s70 2.5 70 6.5S136 21 96 21s-70-3.5-70-7.5z" fill="url(#w)" stroke="#d3b8c4" stroke-width=".8"/>
     <g fill="#d7385a" stroke="#8f1230" stroke-width=".5">${[[14, 16], [22, 20], [38, 23.4], [58, 24.7], [134, 24.7], [154, 23.4], [170, 20], [178, 16]].map(([x, y]) => `<path d="M${x} ${y + 1.6}c-2.6-1.7-3-3-2.1-3.9.8-.8 1.8-.5 2.1.2.3-.7 1.3-1 2.1-.2.9.9.5 2.2-2.1 3.9z"/>`).join("")}</g><path d="M17 18.3q2 1.2 3 1.3M26 21.6q5 1.2 8 1.5M43 24q6 .7 11 .8M138 24.7q6-.2 11-.9M158 23q5-.7 8-1.5M172 19.5q2-.6 3-1.3" fill="none" stroke="#4e9a6a" stroke-width="1" stroke-linecap="round"/>
     <path d="M16 11.5C28 6.5 52 4 78 3.7" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M22 27.5c10 3 22 4.7 36 5.7" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-opacity=".9"/>`,
    192, 40,
  ],
  anchor: [
    `<defs><radialGradient id="p" gradientUnits="userSpaceOnUse" cx="42" cy="10" r="62"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#fbf6ff"/><stop offset=".8" stop-color="#dccdf0"/><stop offset="1" stop-color="#b39fd6"/></radialGradient><radialGradient id="h" cx=".35" cy=".25" r=".9"><stop offset="0" stop-color="#ff9aa8"/><stop offset=".45" stop-color="#e2405e"/><stop offset="1" stop-color="#97143a"/></radialGradient><clipPath id="c"><path d="${PUFF}"/></clipPath></defs>
     <path d="${PUFF}" fill="url(#p)"/><g clip-path="url(#c)"><path d="M4 33C16 39 30 37 38 31C46 38 62 37 69 30C78 36 90 34 100 27V46H4z" fill="#c4b2e2" opacity=".45"/><path d="M20 21C25 20.5 29 23 30 27M66 9C62 11 60 14 60.5 18M86 20C82 20.5 79 23 78.5 26.5" fill="none" stroke="#a58fce" stroke-width="1.3" stroke-opacity=".6" stroke-linecap="round"/></g>
     <path d="${PUFF}" fill="none" stroke="#64498f" stroke-width="1.5" stroke-linejoin="round"/><path d="M9 28C10 25.5 12.5 24 15.5 24M23.5 18C25 13 30 10.3 35 10.6M46 7.8C50 5 56 5 60 7.5" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>
     <path d="M52 41.5c-6.5-5-9-8.6-7.4-11.8 1.7-3.2 5.8-3 7.4.1 1.6-3.1 5.7-3.3 7.4-.1 1.6 3.2-.9 6.8-7.4 11.8z" fill="url(#h)" stroke="#7d0f2e" stroke-width="1.2"/><path d="M46.7 32.5c0-1.2.7-2 1.7-2.2" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round"/>`,
    104, 47,
  ],
  sparkle: [`<path d="M10 1l2.2 6.8L19 10l-6.8 2.2L10 19l-2.2-6.8L1 10l6.8-2.2z" fill="#fff1b8" stroke="#d79a2c" stroke-width="1.2" stroke-linejoin="round"/>`, 20, 20],
  crumb: [`<path d="M2 6.2C1.5 3 4 1.2 6.5 1.7 9.3 2.2 10.5 5 9 7.3 7.4 9.6 2.6 9.3 2 6.2z" fill="#fffdfb" stroke="#e0c6cc" stroke-width="1.2"/>`, 11, 11],
  cloud: [
    `<defs><linearGradient id="p" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#ffffff"/><stop offset="1" stop-color="#dccff0"/></linearGradient><clipPath id="c"><path d="${FAR}"/></clipPath></defs><path d="${FAR}" fill="url(#p)"/><g clip-path="url(#c)" opacity=".5"><path d="M3 33C16 37 28 35 36 29C46 36 62 35 68 27C78 33 94 32 109 27V42H3z" fill="#d3c3ec"/><path d="M15 23.5C20 24 23 27 23.5 30M65.5 9.5C61 11.5 58.5 15 59 19M90.5 19C86 19.5 83 22 82 25.5" fill="none" stroke="#c0adde" stroke-width="1.2" stroke-linecap="round"/></g>`,
    112, 42,
  ],
};
for (let f = 0; f < FLAVOUR_FILLS.length; f++) {
  for (const face of ["open", "happy", "oops", "up", "blink"]) SPRITES[`mochi${f}.${face}`] = [mochi(f, face), 120, 70];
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

/** Something that comes out the same each time it's painted. */
const dice = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** Colours from top to bottom (or, with `x`, from left to right). */
const down = (ctx, from, to, colours, x) => {
  const g = x ? ctx.createLinearGradient(from, 0, to, 0) : ctx.createLinearGradient(0, from, 0, to);
  colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c));
  return g;
};
const inside = (ctx, d, draw) => {
  ctx.save();
  ctx.clip(new Path2D(d));
  draw();
  ctx.restore();
};

/** What the terrace looks out on: a round mountain with snow on it, over a lake; and the terrace's own rail. All of it sinks away as the tower grows. */
export const LAND = 236;
export function paintLand(ctx, width, height, dark) {
  const c = dark
    ? { hill: ["#5a517c", "#453d64", "#37324f"], side: "#2b2645", snow: ["#eee6fb", "#b7abd6"], fold: "#8a7fb4", far: ["#3a3856", "#2f2d48"], lake: ["#3a4a62", "#253345"], glint: "#7288a3", shore: ["#354a40", "#23332c"], tree: ["#3a5246", "#1d2b25"], wood: ["#8f6750", "#6d4c3a", "#4d3427"], line: "#2b1a13", mist: "rgb(80 74 110 / " }
    : { hill: ["#d3d2f4", "#b9bbe6", "#a9b8dc"], side: "#8f8fc9", snow: ["#ffffff", "#e3e4f8"], fold: "#b9bae4", far: ["#dfe0f5", "#cbd6ec"], lake: ["#d8edf4", "#a9d3e4"], glint: "#ffffff", shore: ["#cfe5bf", "#9cc79a"], tree: ["#a9d1a0", "#5f9c74"], wood: ["#f6deb9", "#e0b98e", "#bd8c5c"], line: "#7d5439", mist: "rgb(255 250 250 / " };
  const w = Math.max(1, width / 414), m = width * 0.33, r = dice(11);
  const FAR = `M${width * 0.5} 150C${width * 0.66} 92 ${width * 0.76} 88 ${width * 0.86} 118 ${width * 0.93} 104 ${width} 108 ${width + 20} 120V170H${width * 0.5}z`;
  shape(ctx, FAR, down(ctx, 90, 165, c.far));
  // the mountain, lit from the left: ridges run down from the top, each with a lit and a shaded side
  const HILL = `M${m - 190 * w} 172C${m - 110 * w} 138 ${m - 66 * w} 60 ${m - 34 * w} 24 ${m - 18 * w} 8 ${m + 18 * w} 8 ${m + 34 * w} 24 ${m + 66 * w} 60 ${m + 110 * w} 138 ${m + 190 * w} 172z`;
  shape(ctx, HILL, down(ctx, 10, 172, c.hill));
  inside(ctx, HILL, () => {
    const g = ctx.createLinearGradient(m - 40 * w, 0, m + 150 * w, 60);
    g.addColorStop(0, `${c.side}00`);
    g.addColorStop(1, c.side);
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, 175);
    for (let i = 0; i < 17; i++) {
      const go = (i - 8) / 8 + (r() - 0.5) * 0.07, from = 26 + Math.abs(go) * 30, x = m + go * 46 * w, far = go * (118 + r() * 34) * w;
      ctx.globalAlpha = 0.13 + r() * 0.12;
      shape(ctx, `M${x} ${from}C${x + far * 0.25} ${from + 34} ${m + far * 0.8} 120 ${m + far * 1.25} 176H${m + far * 1.25 + 17 * w}C${m + far * 0.8 + 9 * w} 122 ${x + far * 0.25 + 5 * w} ${from + 36} ${x} ${from}z`, go > 0.1 ? c.side : i % 2 ? c.side : c.snow[0]);
    }
    ctx.globalAlpha = 1;
  });
  const SNOW = `M${m - 58 * w} 56C${m - 48 * w} 40 ${m - 40 * w} 30 ${m - 34 * w} 24 ${m - 18 * w} 8 ${m + 18 * w} 8 ${m + 34 * w} 24 ${m + 40 * w} 30 ${m + 48 * w} 40 ${m + 58 * w} 56 ${m + 53 * w} 53 ${m + 50 * w} 60 ${m + 47 * w} 70 ${m + 43 * w} 58 ${m + 37 * w} 50 ${m + 32 * w} 64 ${m + 29 * w} 78 ${m + 24 * w} 60 ${m + 19 * w} 48 ${m + 13 * w} 58 ${m + 8 * w} 70 ${m + 5 * w} 84 ${m} 66 ${m - 6 * w} 50 ${m - 11 * w} 56 ${m - 16 * w} 64 ${m - 21 * w} 78 ${m - 26 * w} 60 ${m - 31 * w} 50 ${m - 36 * w} 56 ${m - 41 * w} 62 ${m - 45 * w} 68 ${m - 48 * w} 56 ${m - 52 * w} 52 ${m - 58 * w} 56z`;
  shape(ctx, SNOW, down(ctx, 8, 78, c.snow));
  inside(ctx, SNOW, () => {
    const g = ctx.createLinearGradient(m - 4 * w, 0, m + 52 * w, 26);
    g.addColorStop(0, `${c.fold}00`);
    g.addColorStop(1, c.fold);
    ctx.fillStyle = g;
    ctx.fillRect(m - 70 * w, 0, 140 * w, 90);
    ctx.globalAlpha = 0.5;
    for (const [x, y, to] of [[-22, 22, -36], [-9, 16, -13], [8, 16, 7], [20, 20, 28], [-31, 34, -46], [30, 32, 45]]) shape(ctx, `M${m + x * w} ${y}Q${m + ((x + to) / 2 + 1.5) * w} ${y + 16} ${m + to * w} ${y + 34}`, null, c.fold, 1.5);
    ctx.globalAlpha = 1;
  });
  // mist where the mountain meets the lake
  const mist = ctx.createLinearGradient(0, 118, 0, 160);
  mist.addColorStop(0, `${c.mist}0)`);
  mist.addColorStop(1, `${c.mist}${dark ? 0.35 : 0.72})`);
  ctx.fillStyle = mist;
  ctx.fillRect(0, 118, width, 42);
  // the lake with its glints and the mountain in it, and the near shore
  ctx.fillStyle = down(ctx, 158, 190, c.lake);
  ctx.fillRect(0, 158, width, height - 158);
  ctx.globalAlpha = 0.4;
  shape(ctx, `M${m - 120 * w} 158H${m + 120 * w}C${m + 60 * w} 172 ${m + 30 * w} 182 ${m} 186 ${m - 30 * w} 182 ${m - 60 * w} 172 ${m - 120 * w} 158z`, c.hill[1]);
  for (let i = 0; i < 22; i++) {
    const y = 160 + r() * 14, long = 8 + r() * 44;
    ctx.globalAlpha = 0.25 + r() * 0.55;
    shape(ctx, `M${r() * width} ${y}h${long}`, null, c.glint, 0.8 + r() * 1.2);
  }
  ctx.globalAlpha = 1;
  shape(ctx, `M0 178C${width * 0.12} 168 ${width * 0.24} 178 ${width * 0.34} 190H0zM${width} 172C${width * 0.88} 164 ${width * 0.76} 176 ${width * 0.66} 190H${width}z`, down(ctx, 166, 190, c.shore));
  // firs, tier over tier
  for (const [x, y, k] of [[0.18, 178, 0.5], [0.05, 178, 1], [0.13, 176, 0.72], [0.01, 180, 0.8], [0.9, 172, 0.95], [0.98, 174, 1.15], [0.82, 178, 0.6], [0.94, 177, 0.6], [0.77, 180, 0.42]]) {
    ctx.save();
    ctx.translate(width * x, y);
    ctx.scale(k, k);
    ctx.fillStyle = c.wood[2];
    ctx.fillRect(-1.6, -7, 3.2, 12);
    for (const [top, wide, low] of [[-22, 14, -4], [-31, 11, -14], [-39, 7.5, -24]]) {
      const tier = `M0 ${top}C${wide * 0.3} ${top + 8} ${wide * 0.6} ${low - 4} ${wide} ${low}Q${wide * 0.75} ${low + 2.5} ${wide * 0.5} ${low + 0.5}Q${wide * 0.25} ${low + 3.5} 0 ${low + 1}Q${-wide * 0.25} ${low + 3.5} ${-wide * 0.5} ${low + 0.5}Q${-wide * 0.75} ${low + 2.5} ${-wide} ${low}C${-wide * 0.6} ${low - 4} ${-wide * 0.3} ${top + 8} 0 ${top}z`;
      shape(ctx, tier, down(ctx, -wide, wide, c.tree, true));
      ctx.globalAlpha = 0.45;
      shape(ctx, `M${-wide * 0.8} ${low + 0.6}Q${-wide * 0.4} ${low - 5} -1 ${top + 5}`, null, dark ? "#6d8c7b" : "#e6f6d8", 1);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
  // the rail of the terrace: turned posts under a rounded board
  const posts = Math.max(6, Math.round(width / 62));
  for (let i = 0; i <= posts; i++) {
    const x = (i / posts) * width - 4.5;
    ctx.fillStyle = down(ctx, x, x + 9, c.wood, true);
    ctx.fillRect(x, 182, 9, 60);
    shape(ctx, `M${x} 182V242M${x + 9} 182V242`, null, c.line, 1);
  }
  ctx.fillStyle = "rgb(50 25 15 / 0.28)";
  ctx.fillRect(-4, 184, width + 8, 4);
  ctx.fillStyle = down(ctx, 172, 184, [dark ? "#a87c62" : "#fff0d6", c.wood[0], c.wood[1], c.wood[2]]);
  ctx.fillRect(-4, 172, width + 8, 12);
  shape(ctx, `M-4 172H${width + 8}M-4 184H${width + 8}`, null, c.line, 1.2);
  ctx.globalAlpha = 0.4;
  for (let i = 0; i < 9; i++) shape(ctx, `M${r() * width} ${175 + r() * 6}h${20 + r() * 50}`, null, c.wood[2], 0.7);
  ctx.globalAlpha = 1;
}

/** The table, laid with a runner for the plate. Its top edge is y = 0. */
export function paintTable(ctx, width, height, dark) {
  const wood = dark ? ["#8a6450", "#6b4b3b", "#543a2e", "#432c22"] : ["#fbe2bf", "#eecb9e", "#dcb080", "#c4935f"];
  const edge = dark ? "#2b1a13" : "#7d5439", r = dice(23);
  // boards, seen from a little above, with their grain; then the front under a rounded lip
  ctx.fillStyle = down(ctx, 0, 58, [wood[1], wood[0], wood[1]]);
  ctx.fillRect(0, 0, width, 58);
  ctx.fillStyle = down(ctx, 58, Math.max(160, height), [wood[2], wood[1], wood[2]]);
  ctx.fillRect(0, 58, width, height);
  const grain = (y, long, tone, thick, bend) => shape(ctx, `M${r() * width - long / 3} ${y}q${long * 0.3} ${bend} ${long * 0.55} 0t${long * 0.45} ${bend * 0.4}`, null, tone, thick);
  for (let i = 0; i < 46; i++) {
    ctx.globalAlpha = 0.18 + r() * 0.34;
    grain(2 + r() * 54, 40 + r() * width * 0.4, r() > 0.3 ? wood[2] : "#fff", 0.6 + r() * 0.9, (r() - 0.5) * 5);
  }
  ctx.globalAlpha = 1;
  shape(ctx, `M0 20H${width}M0 40H${width}`, null, wood[2], 1.1);
  shape(ctx, `M0 21.2H${width}M0 41.2H${width}`, null, dark ? "#9a735e" : "#fff3dd", 0.9);
  for (let i = 0; i < 38; i++) {
    ctx.globalAlpha = 0.2 + r() * 0.35;
    grain(74 + r() * Math.max(60, height - 74), 50 + r() * width * 0.4, r() > 0.25 ? wood[3] : wood[0], 0.7 + r(), (r() - 0.5) * 9);
  }
  for (const [x, y] of [[0.13, 104], [0.9, 148]]) for (const k of [9, 6, 3]) {
    ctx.globalAlpha = 0.45;
    shape(ctx, `M${width * x - k * 1.7} ${y}a${k * 1.7} ${k * 0.8} 0 1 0 ${k * 3.4} 0a${k * 1.7} ${k * 0.8} 0 1 0 ${-k * 3.4} 0z`, null, wood[3], 1);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = down(ctx, 54, 67, [dark ? "#a87c62" : "#fff3dc", wood[1], wood[3]]);
  ctx.fillRect(0, 54, width, 13);
  ctx.fillStyle = down(ctx, 67, 80, ["rgb(70 35 10 / 0.34)", "rgb(70 35 10 / 0)"]);
  ctx.fillRect(0, 67, width, 13);
  // the runner: linen, over the edge, with a hem, stitched hearts and a row of lace
  const c = width / 2, cloth = dark ? ["#e3ced2", "#cdb6bb", "#a68d95"] : ["#ffffff", "#fff7ee", "#efdcd6"], red = "#c81f3e";
  const TOP = `M${c - 74} 0H${c + 74}L${c + 84} 56H${c - 84}z`, HANG = `M${c - 84} 56H${c + 84}V116H${c - 84}z`;
  ctx.globalAlpha = 0.25;
  shape(ctx, `M${c - 74} 0H${c + 78}L${c + 90} 58V122H${c - 80}V58z`, "#5a2c12");
  ctx.globalAlpha = 1;
  // lace: scallops with a hole in each
  for (let i = 0; i < 12; i++) {
    const x = c - 77 + i * 14;
    shape(ctx, `M${x - 7} 114a7 9 0 0 0 14 0z`, cloth[1], dark ? "#7d636b" : "#cfa9a9", 0.9);
    shape(ctx, `M${x - 2} 117.5a2 2 0 1 0 4 0a2 2 0 1 0 -4 0z`, wood[2], dark ? "#7d636b" : "#cfa9a9", 0.7);
  }
  shape(ctx, TOP, down(ctx, 0, 56, [cloth[1], cloth[0]]));
  shape(ctx, HANG, down(ctx, 56, 116, [cloth[0], cloth[1], cloth[2]]));
  inside(ctx, `${TOP}${HANG}`, () => {
    ctx.globalAlpha = 0.16;
    for (let y = 3; y < 116; y += 3) shape(ctx, `M${c - 90} ${y}H${c + 90}`, null, cloth[2], 0.8);
    for (let x = -84; x <= 84; x += 3) shape(ctx, `M${c + x * 0.88} 0L${c + x} 56V116`, null, cloth[2], 0.8);
    ctx.globalAlpha = 0.28;
    for (const x of [-60, -22, 30, 66]) shape(ctx, `M${c + x} 62q${x > 0 ? 3 : -3} 26 0 54h7q-1 -26 -2 -54z`, dark ? "#a68d95" : "#ead2cd");
    ctx.globalAlpha = 1;
  });
  shape(ctx, `M${c - 74} 0L${c - 84} 56V116H${c + 84}V56L${c + 74} 0`, null, dark ? "#7d636b" : "#cfa9a9", 1);
  ctx.setLineDash([5, 3.5]);
  shape(ctx, `M${c - 69} 2L${c - 78} 56V110H${c + 78}V56L${c + 69} 2`, null, red, 1.5);
  ctx.setLineDash([]);
  const HEART = "M0 6C-7 .6-9.8-3.2-8-6.7-6.2-10.1-1.8-9.9 0-6.6 1.8-9.9 6.2-10.1 8-6.7 9.8-3.2 7 .6 0 6z";
  for (const [x, y, k] of [[-52, 88, 0.62], [-27, 88, 0.62], [0, 88, 1.05], [27, 88, 0.62], [52, 88, 0.62]]) {
    ctx.save();
    ctx.translate(c + x, y);
    ctx.scale(k, k);
    shape(ctx, HEART, red);
    ctx.clip(new Path2D(HEART));
    // satin stitch
    for (let i = -10; i < 11; i += 1.7) shape(ctx, `M${i} -12L${i + 3} 8`, null, i % 3.4 ? "#ff8798" : "#8f1230", 0.5);
    ctx.restore();
  }
  for (const x of [-39.5, -13.5, 13.5, 39.5]) shape(ctx, `M${c + x - 3} 88l3-3 3 3-3 3z`, "#4e9a6a");
  shape(ctx, `M0 0H${width}`, null, edge, 1.5);
}
