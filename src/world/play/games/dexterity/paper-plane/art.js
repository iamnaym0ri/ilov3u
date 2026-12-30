// paper plane's pictures: the letter, what flies and hangs and stands in its way, the rooftops, and a sky
// for every letter. Whatever can be bumped into has the ink outline; whatever is only far away has none.
import { INK, line, shape } from "../_kit/sprites.js";

const HEART = "M0 9.5C-9 3.3-12-2.2-10.2-6.6-8.3-11-2.3-11.2 0-6.7 2.3-11.2 8.3-11 10.2-6.6 12-2.2 9 3.3 0 9.5z";
const heart = (x, y, s, fill, extra = "") => `<path transform="translate(${x} ${y}) scale(${s})" d="${HEART}" fill="${fill}" ${extra}/>`;
/** n copies along a row or down a column. */
const row = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");

// ---------- the letter ----------
// One sheet, folded: the wing behind, the keel below, the wing in front. Each bump leaves a crease; a
// plaster holds it together after the second.
export const PAPERS = [
  { paper: "#ffffff", back: "#e3e6f3", keel: "#c3c9e2", edge: "#ee4a64", other: "#5b8fd8" },
  { paper: "#fff0f3", back: "#fbd3dc", keel: "#eeb0bf", edge: "#c73a5a", other: "#f0a43a" },
  { paper: "#f0f8ff", back: "#cfe3f6", keel: "#a9c9e8", edge: "#3f77c4", other: "#ee4a64" },
  { paper: "#fff8dd", back: "#f5e2a8", keel: "#e2c678", edge: "#4d9a6b", other: "#ee4a64" },
];
const plane = ({ paper, back, keel, edge, other }, worn) => {
  const tail = worn ? "M65 25 6 12.5 11.500 17 7.500 21.500 23 31.500z" : "M65 25 4 15.500 23 31.500z";
  return [
    `<path d="M65 25 18 5 28 21z" fill="${back}" ${line(2.4)}/>
     <path d="M65 25 23 31 29.500 45z" fill="${keel}" ${line(2.4)}/>
     <path d="M29.500 45 34.800 41.400 27 30.400 23 31z" fill="${edge}"/><path d="M36.600 40.200 40.600 37.500 34.500 29.300 30.400 29.900z" fill="${other}"/>
     <path d="M65 25 23 31 29.500 45z" fill="none" ${line(2.4)}/>
     <path d="${tail}" fill="${paper}" ${line(2.4)}/>
     <path d="M58 24.600 22 27.200" fill="none" stroke="${back}" stroke-width="2.200" stroke-linecap="round"/>
     ${heart(27, 23.400, 0.36, "#ee4a64")}
     ${worn ? `<path d="M36 21 33.500 25.500 38 28.200M46 22.200 44.500 26.400" fill="none" stroke="${keel}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
     ${worn > 1 ? `<g transform="translate(43 25.500) rotate(-52)"><rect x="-9" y="-3.600" width="18" height="7.200" rx="3.600" fill="#f7c9a0" ${line(1.8)}/><path d="M-1.500-1.200v.1M1.500-1.200v.1M-1.500 1.300v.1M1.500 1.300v.1" ${line(1.5)}/></g>` : ""}`,
    70, 50,
  ];
};

// ---------- on the way ----------
const scallop = (w, h, step) => {
  // A stamp's edge: little bites all the way round.
  const across = Math.round((w - 4) / step), down = Math.round((h - 4) / step), a = (w - 4) / across, b = (h - 4) / down;
  return `M2 2${row(across, () => `q${a / 2} 2.600 ${a} 0`)}${row(down, () => `q-2.600 ${b / 2} 0 ${b}`)}${row(across, () => `q${-a / 2}-2.600 ${-a} 0`)}${row(down, () => `q2.600 ${-b / 2} 0 ${-b}`)}z`;
};
const EDGE = scallop(32, 36, 5.4);
const stamp = (ground, inside, paper = "#fffdf8") => [`<path d="${EDGE}" fill="${paper}" ${line(2)}/><rect x="6.500" y="6.500" width="19" height="23" rx="2.500" fill="${ground}"/>${inside}`, 32, 36];
const petals = (x, y, r, fill, middle) => `${row(5, (i) => `<circle cx="${x + Math.sin(i * 1.2566) * r}" cy="${y - Math.cos(i * 1.2566) * r}" r="${r * 0.72}" fill="${fill}"/>`)}<circle cx="${x}" cy="${y}" r="${r * 0.52}" fill="${middle}"/>`;

const lantern = (body, deep, light) => [
  `<path d="M21 0v7" ${line(2.4)}/><path d="M21 8.500c13 0 19 6.500 19 16s-6 16-19 16-19-6.500-19-16 6-16 19-16z" fill="${body}"/>
   <path d="M39.900 21c1.200 13-5.500 19.500-18.900 19.500-7 0-12-2-15.200-5.200C20 38 33 33 39.900 21z" fill="${deep}"/>
   <path d="M21 8.500c-8.500 5-8.500 27 0 32M21 8.500c8.500 5 8.500 27 0 32" fill="none" stroke="${deep}" stroke-width="2.200"/>
   <path d="M8 21.500c.8-4 3-6.800 6.200-8" fill="none" stroke="${light}" stroke-width="2.800" stroke-linecap="round"/>
   <path d="M21 8.500c13 0 19 6.500 19 16s-6 16-19 16-19-6.500-19-16 6-16 19-16z" fill="none" ${line(2.4)}/>
   <path d="M14 5.500h14v4.500H14zM14 39h14v4.500H14z" fill="#7a3b2e" ${line(2.2)}/>`,
  42, 46,
];
const pigeon = (up) => [
  // It flies to the left, with a postman's cap on.
  `<path d="M38 24.500 55 19.500 53 25 56 28.500 40 32z" fill="#7f86ac" ${line(2.2)}/>
   ${up ? "" : `<path d="M27 25C31 34 38 41 47 42.500 44 34 40 27 35 23z" fill="#9aa1c4" ${line(2.2)}/>`}
   <path d="M7 19.500C7.500 13 12.500 10.500 17 11.500 22 12.700 23 17 26 18.500 33 18 41 20 43 26 40 33.500 32 36.500 25 35 17 33.500 12.500 28.500 12 23.500z" fill="#b4badb" ${line(2.4)}/>
   <path d="M17.500 24c1.500 4.500 5 8 10 9.300 6 1 11-1 14-5C35 31 24 31 17.500 24z" fill="#9aa1c4"/>
   <path d="M7.500 18 1.500 21.500 8.500 23z" fill="#f4b04a" ${line(2)}/><path d="M13.500 17.600v.1" ${line(3.4)}/><path d="M17.500 21.500h.1" stroke="#f59ab0" stroke-width="4" stroke-linecap="round"/>
   ${up ? `<path d="M24 24C24 14 30 5 41 2 42 12 39 21 33.500 27z" fill="#c9cee8" ${line(2.2)}/><path d="M36 9c-1 5-3 9-6 12.500" fill="none" stroke="#9aa1c4" stroke-width="2" stroke-linecap="round"/>` : ""}
   <path d="M8.500 12.500C9 6.500 20 5 22 11.500L22.500 14 8 15.500z" fill="#3f63b0" ${line(2)}/><path d="M8 15.600 3.500 15 8.300 12.700z" fill="#2c4684" ${line(1.8)}/><path d="M15 9.800v.1" stroke="#ffd15e" stroke-width="3.400" stroke-linecap="round"/>`,
  58, 46,
];

// ---------- the cat on the roof: sitting, about to, and at it ----------
const FUR = "#8c8fb8", FUR_DEEP = "#6f7199", FUR_LIGHT = "#d9dbf0";
const catHead = (x, y, eyes) => `<g transform="translate(${x} ${y})"><path d="M-13-4-14.500-17-4.500-11h9L14.500-17 13-4c1.500 8.500-4.500 14-13 14S-14.500 4.500-13-4z" fill="${FUR}" ${line(2.4)}/><path d="M-2.500-10.500v5M2.500-10.500v5" stroke="${FUR_DEEP}" stroke-width="2.200" stroke-linecap="round"/><path d="M-6 5.500C-4 9.500 4 9.500 6 5.500 5 2 2 1 0 1S-5 2-6 5.500z" fill="${FUR_LIGHT}"/>${eyes}<path d="M-1.600 2.200h3.200L0 4z" fill="#f2849b" ${line(1.4)}/></g>`;
const LOOKING = `<path d="M-6-1.500v.1M6-1.500v.1" ${line(4)}/>`;
const KEEN = `<circle cx="-6" cy="-1.500" r="3.600" fill="#ffe08a" ${line(1.8)}/><circle cx="6" cy="-1.500" r="3.600" fill="#ffe08a" ${line(1.8)}/><path d="M-6.800-2v.1M5.200-2v.1" ${line(2.8)}/>`;
const CROSS = `<path d="M-8.500-4-4-1.500-8.500.8M8.500-4 4-1.500 8.500.8" fill="none" ${line(2)}/>`;
const catSits = [
  `<path d="M40 50c12 2 17-5 14-13-1.500-4-7-3-6 1 1.200 4.500-3 6-8 4z" fill="${FUR}" ${line(2.4)}/>
   <path d="M14 53C11 40 17 28 28 28s17 12 14 25z" fill="${FUR}" ${line(2.4)}/><path d="M22.500 53c-1-8 1-15 5.500-15s6.500 7 5.500 15z" fill="${FUR_LIGHT}"/><path d="M14 53h28" ${line(2.4)}/>
   <path d="M17 31c6 4.500 16 4.500 22 0" fill="none" stroke="#ee4a64" stroke-width="4" stroke-linecap="round"/>${catHead(28, 21, LOOKING)}`,
  60, 56,
];
const catLow = [
  `<path d="M50 30c10-1 13-10 9-16-2.500-3.500-7-1-5 2.500 2.300 4-1 7-6 7z" fill="${FUR}" ${line(2.4)}/>
   <path d="M8 41C8 30 20 28 30 28 40 21 54 24 56 34c.8 4 0 7-1 9H8z" fill="${FUR}" ${line(2.4)}/><path d="M38 43c-2-7 3-12 10-11" fill="none" stroke="${FUR_DEEP}" stroke-width="2.400" stroke-linecap="round"/>
   ${catHead(18, 27, KEEN)}`,
  66, 45,
];
const catSwipe = [
  `<path d="M42 88c10 3 16-3 14-11-1.500-5-6.500-3.500-5.500.5 1 4-3 5.500-8 3.500z" fill="${FUR}" ${line(2.4)}/>
   <path d="M20 43C16 33 14 20 18.500 9 20.500 4 28 5 28 11c0 10 0 20 4 28z" fill="${FUR}" ${line(2.4)}/><path d="M18.500 9C20.500 4 28 5 28 11c0 2.200 0 4 .1 6-3.600 1.800-7.600 1.600-11.500-.2C17 14 17.500 11.500 18.500 9z" fill="${FUR_LIGHT}" ${line(2.2)}/><path d="M21.500 7.500v4M25 7.500v4" ${line(1.8)}/>
   <path d="M15 92C13 72 13 52 25 48c14-3 22 12 20 44z" fill="${FUR}" ${line(2.4)}/><path d="M23 91c-1-14 0-26 6-27s9 12 8 27z" fill="${FUR_LIGHT}"/><path d="M15 92h30" ${line(2.4)}/>
   <path d="M20 56c6 4.500 16 4 22-1" fill="none" stroke="#ee4a64" stroke-width="4" stroke-linecap="round"/>${catHead(32, 45, CROSS)}`,
  62, 95,
];

// ---------- the town ----------
const DAY = {
  walls: ["#ee9a72", "#fbe3b4", "#eda3a0", "#a9cbd6"], shade: ["#d87f58", "#efcb8d", "#d98583", "#8cb2c0"], roofs: ["#b8493f", "#c8623f", "#7d5a86", "#a8433f"], light: ["#d8685a", "#e58457", "#9c78a5", "#cb5f56"],
  glass: "#7fb0c4", glassLight: "#bfe0ea", lit: "#ffe39a", frame: "#fffaf0", leaf: "#6fae72", ledge: "#fff3dc", room: "#f7c884", roomDeep: "#eeb06a",
};
const NIGHT = {
  walls: ["#8a4f55", "#8d7466", "#80506b", "#4c6680"], shade: ["#6f3d48", "#735c55", "#663f58", "#3b5169"], roofs: ["#5d2a3c", "#6b3a3a", "#46355f", "#542a40"], light: ["#7d3d4c", "#8a4f45", "#5e4a7c", "#733c52"],
  glass: "#33405f", glassLight: "#4c5f85", lit: "#ffcf6b", frame: "#cdb9ae", leaf: "#3f6e58", ledge: "#cbb3a4", room: "#ffc766", roomDeep: "#f0a04a",
};
const pane = (c, x, y, w, h, lit, arch) => {
  const d = arch ? `M${x} ${y + h}V${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}z` : `M${x} ${y}h${w}v${h}h${-w}z`;
  return `<path d="${d}" fill="${lit ? c.lit : c.glass}" stroke="${c.frame}" stroke-width="6"/>${lit ? "" : `<path d="M${x + 4} ${y + h - 7}l${w - 9}-${w - 6}v7l-${w - 12} ${w - 9}z" fill="${c.glassLight}"/>`}<path d="M${x + w / 2} ${y + 2}V${y + h}M${x} ${y + h * 0.5}h${w}" stroke="${c.frame}" stroke-width="2.600"/><path d="${d}" fill="none" ${line(1.8)}/><path d="M${x - 5} ${y + h + 1}h${w + 10}v5h${-w - 10}z" fill="${c.ledge}" ${line(1.8)}/>`;
};
const box = (c, x, y, flowers) => `<path d="M${x} ${y}q4-9 8-1 4-9 8 0 4-8 8 1z" fill="${c.leaf}" ${line(1.6)}/>${row(3, (i) => `<circle cx="${x + 5 + i * 7}" cy="${y - 4 - (i % 2) * 2}" r="2.800" fill="${flowers}"/>`)}`;
const TALL = 640;
/** A house as a column: its roof at the top (12 px of pots and chimneys above it), its floors going down out of sight. */
const house = (c, i) => {
  const wall = c.walls[i], shade = c.shade[i], roof = c.roofs[i], light = c.light[i];
  const lit = (n) => (n * 7 + i * 3) % 5 < (c === NIGHT ? 3 : 1);
  const floors = row(8, (f) => pane(c, 20, 74 + f * 72, 22, 32, lit(f * 2), i === 1) + pane(c, 62, 74 + f * 72, 22, 32, lit(f * 2 + 1), i === 1) + (f % 3 === i % 3 ? box(c, f % 2 ? 61 : 19, 106 + f * 72, i % 2 ? "#ee6a7f" : "#fff3f0") : ""));
  const body = `<path d="M10 40h84v${TALL}H10z" fill="${wall}"/><path d="M80 40h14v${TALL}H80z" fill="${shade}"/>${i === 2 ? row(20, (n) => `<path d="M${14 + ((n * 37) % 58)} ${62 + n * 30}h9M${24 + ((n * 23) % 44)} ${70 + n * 30}h9" stroke="${shade}" stroke-width="2.600" stroke-linecap="round"/>`) : ""}<path d="M10 40v${TALL}M94 40v${TALL}" ${line(2.6)}/>${floors}`;
  const tops = [
    // a roof terrace, with somebody's pots on it
    `<path d="M23 13c-5-5-2-10 2-9 1-3 6-2.500 6 .5 4-.5 5 5 2 8.500z" fill="${c.leaf}" ${line(2)}/><path d="M21 11h14l-2 8H23z" fill="${light}" ${line(2)}/><path d="M70 13c-4-3-5-8-1-9 2 1 3 3 3.500 4.500C73 5 75 2.500 78 3.500c2 3.500 0 7.500-4 9.500z" fill="${c.leaf}" ${line(2)}/><path d="M66 11h14l-2 8H68z" fill="${light}" ${line(2)}/>
     <path d="M6 18h92v11H6z" fill="${c.ledge}" ${line(2.6)}/><path d="M10 29h84v14H10z" fill="${light}" ${line(2.6)}/>${row(6, (n) => `<path d="M${17 + n * 14} 33v6" stroke="${roof}" stroke-width="4" stroke-linecap="round"/>`)}`,
    // a mansard with a round window
    `<path d="M14 14h76l8 34H6z" fill="${roof}" ${line(2.6)}/><path d="M17 18h52l2 9H14.500z" fill="${light}"/><path d="M4 46h96v8H4z" fill="${c.ledge}" ${line(2.4)}/><path d="M12 14h80" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="52" cy="33" r="9" fill="${c.lit}" stroke="${c.frame}" stroke-width="4"/><circle cx="52" cy="33" r="11" fill="none" ${line(1.8)}/><path d="M52 25v16M44 33h16" stroke="${c.frame}" stroke-width="2.400"/>`,
    // a round barrel of a roof
    `<path d="M7 46C7 24 20 14 34 14h36c14 0 27 10 27 32z" fill="${roof}" ${line(2.6)}/><path d="M14 38c2-12 11-19 21-19h20c-14 3-22 10-26 19z" fill="${light}"/><path d="M27 45c0-13 3-25 9-31M52 45V14M77 45c0-13-3-25-9-31" fill="none" stroke="${INK}" stroke-width="1.800" opacity=".5"/><path d="M4 45h96v8H4z" fill="${c.ledge}" ${line(2.4)}/>`,
    // tiles, with a fat little chimney
    `<path d="M66 16V3h15v13z" fill="${wall}" ${line(2.4)}/><path d="M63 1h21v5H63z" fill="${c.ledge}" ${line(2)}/><path d="M12 14h80l9 34H3z" fill="${roof}" ${line(2.6)}/>${row(3, (r) => `<path d="M${11 - r * 2.200} ${24 + r * 9}${row(8, () => `q${5.1 + r * 0.25} 6 ${10.2 + r * 0.5} 0`)}" fill="none" stroke="${light}" stroke-width="2.800" stroke-linecap="round"/>`)}<path d="M12 14h80l9 34H3z" fill="none" ${line(2.6)}/>`,
  ];
  return [`${body}${tops[i]}`, 104, TALL];
};
/** The window a letter leaves from or comes to: big and open, somebody's light on behind it. */
const home = (c, whose) => {
  const wall = whose ? (c === NIGHT ? "#6a5078" : "#d9c4ec") : c === NIGHT ? "#93644f" : "#ffd9a0", shade = whose ? (c === NIGHT ? "#553f62" : "#bfa5d8") : c === NIGHT ? "#784f41" : "#f0bd78";
  const cloth = whose ? "#4f9f97" : "#e4506a";
  return [
    `<path d="M12 62h152v${TALL}H12z" fill="${wall}"/><path d="M142 62h22v${TALL}H142z" fill="${shade}"/><path d="M12 62v${TALL}M164 62v${TALL}" ${line(2.6)}/>
     <path d="M28 18h120l24 44H4z" fill="${c.roofs[whose ? 2 : 0]}" ${line(2.8)}/><path d="M32 22h84l3 11H26z" fill="${c.light[whose ? 2 : 0]}"/><path d="M2 60h172v10H2z" fill="${c.ledge}" ${line(2.6)}/>
     <path d="M40 184v-46c0-26 20-42 48-42s48 16 48 42v46z" fill="${c.room}"/><path d="M40 184v-18c32 8 64 8 96 0v18z" fill="${c.roomDeep}"/><path d="M88 97v13" ${line(2)}/><path d="M78 120c0-6 4-10 10-10s10 4 10 10z" fill="#fff6d8" ${line(2)}/>
     <path d="M40 184v-46c0-26 20-42 48-42s48 16 48 42v46" fill="none" stroke="${c.frame}" stroke-width="8"/><path d="M36 184v-46c0-29 22-46 52-46s52 17 52 46v46M44 184v-46c0-23 18-38 44-38s44 15 44 38v46" fill="none" ${line(2)}/>
     <path d="M31 97c5-13 26-24 57-24s52 11 57 24l4 11c-4 4-10 4-14.500 0-4.500 4-11 4-15.500 0-4.500 4-11 4-15.500 0-4.500 4-11.500 4-16 0-4.500 4-11 4-15.500 0-4.500 4-11 4-15.500 0-4.500 4-10.500 4-14.500 0z" fill="${cloth}" ${line(2.4)}/><path d="M56 80c-4 7-7 17-8 28l8 0c1-12 4-23 9-31zM84 73v35h8V73zM120 80c4 7 7 17 8 28h-8c-1-12-4-23-9-31z" fill="#fff6ee" opacity=".92"/>
     ${row(5, (f) => pane(c, 38, 262 + f * 84, 28, 40, f % 2 === 0, false) + pane(c, 108, 262 + f * 84, 28, 40, f % 3 === 1, false))}`,
    176, TALL,
  ];
};
// What is in front of whoever stands at that window: the sill, and flowers.
const sill = (c, whose) => [
  `<path d="M6 13h132v11H6z" fill="${c.ledge}" ${line(2.6)}/><path d="M18 24h108l-5 21H23z" fill="${whose ? "#4f9f97" : "#e4506a"}" ${line(2.6)}/><path d="M24 30h96" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/>
   ${row(6, (i) => `<g transform="translate(${28 + i * 18} ${23 + (i % 2) * 2})"><path d="M-9 3C-10-4-3-6 0-2 3-6 10-4 9 3z" fill="${c.leaf}" ${line(1.8)}/>${petals(i % 2 ? 1 : -1, -4, 4, i % 3 === 0 ? "#fff6f2" : whose ? "#a78be0" : "#f7a3b4", "#ffd15e")}</g>`)}`,
  144, 50,
];
/** The low roofs along the bottom, over and over. Their ridges run at y = 34. */
export const LOW_WIDE = 540;
const lows = (c) => {
  const roofs = [[0, 96, 0, 34], [92, 82, 2, 38], [170, 112, 1, 32], [278, 74, 3, 38], [348, 104, 0, 33], [448, 96, 2, 36]];
  return [
    roofs.map(([x, w, i, y], n) => {
      const middle = x + w / 2;
      return `<path d="M${x + 6} ${y + 44}h${w - 12}v170h${12 - w}z" fill="${c.walls[(i + n) % 4]}" ${line(2.4)}/>${pane(c, middle - 11, y + 62, 22, 26, n % 2 === 0, false)}
        <path d="M${x + 16} ${y}h${w - 32}l18 46h${-w - 4}z" fill="${c.roofs[i]}" ${line(2.6)}/><path d="M${x + 19} ${y + 4}h${w * 0.42}l2 9h${-w * 0.42 - 6}z" fill="${c.light[i]}"/>
        ${row(Math.floor((w - 20) / 14), (k) => `<path d="M${x + 14 + k * 14} ${y + 27}q3.500 5 7 0M${x + 8 + k * 14} ${y + 37}q3.500 5 7 0" fill="none" stroke="${c.light[i]}" stroke-width="2.400" stroke-linecap="round"/>`)}`;
    }).join(""),
    LOW_WIDE + 6, 260,
  ];
};
const chimney = (c) => [`<path d="M12 16h28v46H12z" fill="${c.walls[0]}" ${line(2.6)}/><path d="M31 18h8v43h-8z" fill="${c.shade[0]}"/><path d="M7 6h38v11H7z" fill="${c.ledge}" ${line(2.6)}/><path d="M16 27h8M27 35h8M16 43h8M27 51h8" stroke="${c.shade[0]}" stroke-width="3" stroke-linecap="round"/>`, 52, 62];

const town = (c) => Object.fromEntries([
  ...[0, 1, 2, 3].map((i) => [`house${i}`, house(c, i)]),
  ["home0", home(c, 0)], ["home1", home(c, 1)], ["sill0", sill(c, 0)], ["sill1", sill(c, 1)], ["lows", lows(c)], ["chimney", chimney(c)],
]);
const named = (set, end) => Object.fromEntries(Object.entries(set).map(([key, value]) => [key + end, value]));

export const SPRITES = {
  ...Object.fromEntries(PAPERS.flatMap((paper, i) => [0, 1, 2].map((worn) => [`plane${i}${worn}`, plane(paper, worn)]))),
  letter: [`<path d="M5 8 36 4l4 27-31 4z" fill="#fff" ${line(2.4)}/><path d="M20.500 5.900 24.500 33M7 22l31.500-4.200" stroke="#cfd4ea" stroke-width="2"/>${heart(22.500, 19.500, 0.78, "#ee4a64", line(2.2))}`, 45, 40],
  stamp0: stamp("#ffd9df", heart(16, 18.500, 0.74, "#ee4a64")),
  stamp1: stamp("#e6dbfb", petals(16, 18.500, 5.400, "#9a7be0", "#ffd15e")),
  stamp2: stamp("#cfeadf", `<path d="M16 24.500c-4 0-5.600-2.200-4.800-4.400.7-1.900 2.600-3.400 4.800-3.400s4.100 1.500 4.800 3.400c.8 2.200-.8 4.400-4.800 4.400z" fill="#3f8f78"/><path d="M10.200 15.800v.1M14 12.600v.1M18 12.600v.1M21.800 15.800v.1" stroke="#3f8f78" stroke-width="4" stroke-linecap="round"/>`),
  stamp3: stamp("#cfe4f8", `<path d="M20.500 22.500A6.600 6.600 0 1 1 15.600 11.600a5.600 5.600 0 0 0 4.900 10.900z" fill="#4f7fc8"/><path d="M21.500 12.500v.1" stroke="#ffd15e" stroke-width="3.600" stroke-linecap="round"/>`),
  gold: stamp("#ffd15e", `<path d="M16 10.500l2.300 4.900 5.200.7-3.800 3.700 1 5.300-4.700-2.600-4.700 2.600 1-5.300-3.800-3.700 5.200-.7z" fill="#fff9e4" ${line(1.8)}/>`, "#fff1bf"),
  heart: [`<g transform="translate(17 17.500)"><path d="${HEART}" transform="scale(1.35)" fill="#e2405c" ${line(1.8)}/><path d="M-9.500-6.500c.3-2.500 1.800-3.800 4.200-4" fill="none" stroke="#ffc9d3" stroke-width="2.800" stroke-linecap="round"/></g>`, 34, 34],
  lantern0: lantern("#f2596e", "#cf3a55", "#ffc0c8"), lantern1: lantern("#ffc65a", "#ec9f38", "#fff3c9"), lantern2: lantern("#7cc7b4", "#52a493", "#d5f3ea"),
  birdUp: pigeon(true), birdDown: pigeon(false),
  birdSits: [
    `<path d="M36 31 53 34.500 50 39 36 40z" fill="#7f86ac" ${line(2.2)}/><path d="M9 17C9 10 15 7.500 20 9.500 25 11.500 25 17 28 20 36 22 43 29 42 38 38 43.500 24 45 16 41 9 37 9 28 12 23z" fill="#b4badb" ${line(2.4)}/><path d="M22 27c8-1 15 3 19 10-8 3-18 0-19-10z" fill="#9aa1c4" ${line(2)}/>
     <path d="M9 16.500 3 20l7.500 1.500z" fill="#f4b04a" ${line(2)}/><path d="M15.500 16v.1" ${line(3.4)}/><path d="M19 20.500h.1" stroke="#f59ab0" stroke-width="4" stroke-linecap="round"/><path d="M20 43v4M28 43.500v4" ${line(2.4)}/>
     <path d="M10.500 11C11 4.500 23 3.500 25 10l.5 3L10 14.500z" fill="#3f63b0" ${line(2)}/><path d="M10 14.600 5.500 14l4.800-2.600z" fill="#2c4684" ${line(1.8)}/><path d="M17.500 8v.1" stroke="#ffd15e" stroke-width="3.400" stroke-linecap="round"/>`,
    56, 49,
  ],
  catSits, catLow, catSwipe,
  balloon: [
    `<path d="M31 3C15 3 5 14 5 28c0 12 10 21 18 32h16c8-11 18-20 18-32C57 14 47 3 31 3z" fill="#fff" opacity=".94"/><path d="M31 3C24 3 18 14 18 28c0 12 4 21 8 32h10c4-11 8-20 8-32C44 14 38 3 31 3z" fill="#f59aa9"/><path d="M23 63l2 9M39 63l-2 9" stroke="#b08a70" stroke-width="1.800"/><path d="M23 71h16l-2 11H25z" fill="#c98f5c"/>`,
    62, 86,
  ],
  cloud: [`<path d="M14 40C5 40 1 34 4 28.500 6.500 24 12 23 16 24.500 18 13 30 9 39 14 46 5 62 5 68 15 78 10 90 15 92 24c9-2 16 3 16 9 0 5-4 7-10 7z" fill="#fff"/>`, 112, 42],
  puff: [`<path d="M8 25C2 25 0 18 5 15 4 9 10 6 14 8 17 2 27 4 26 11 32 12 32 22 26 24 22 29 12 29 8 25z" fill="#fff"/>`, 32, 32],
  mini: [heart(10, 10, 0.8, "#ee5a73", `stroke="#a5132f" stroke-width="1.600"`), 20, 20],
  scrap: [`<path d="M2 3 9 1l2 6-6 3z" fill="#fff" stroke="#a9afd0" stroke-width="1.200" stroke-linejoin="round"/>`, 13, 12],
  feather: [`<path d="M2 12C3 5 9 1 15 1c0 6-5 11-13 11z" fill="#c9cee8" stroke="#7f86ac" stroke-width="1.300"/>`, 17, 14],
  sparkle: [`<path d="M10 1l2.200 6.800L19 10l-6.800 2.200L10 19l-2.200-6.800L1 10l6.800-2.200z" fill="#fff1b8" stroke="#d79a2c" stroke-width="1.200" stroke-linejoin="round"/>`, 20, 20],
};
/** The town by day or by night: made when it's needed. */
export const townSprites = (dark) => named(town(dark ? NIGHT : DAY), "");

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
export function paintSky(ctx, width, height, { top, bottom, dark }, look) {
  const sky = ctx.createLinearGradient(0, -top, 0, height);
  look.sky.forEach((colour, i) => sky.addColorStop(Math.min(1, i * 0.5), colour));
  ctx.fillStyle = sky;
  ctx.fillRect(0, -top, width, top + height + bottom);
  let seed = 23;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  if (dark) {
    ctx.fillStyle = "#fff6e4";
    for (let i = 0; i < 46; i++) {
      const y = -top + random() * (top + height * 0.55);
      ctx.globalAlpha = 0.25 + random() * 0.5;
      ctx.beginPath();
      ctx.arc(random() * width, y, 0.7 + random() * 1.1, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (!look.sun) return;
  const x = width * 0.76, y = height * 0.2;
  ctx.fillStyle = look.sun;
  for (const [r, alpha] of [[62, 0.16], [46, 0.26], [31, 1]]) {
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (dark) {
    ctx.fillStyle = "#e0d6b4";
    for (const [dx, dy, r] of [[-9, -8, 6], [8, 4, 8], [-7, 12, 4]]) {
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, r, 0, 7);
      ctx.fill();
    }
  }
}
export const FAR_WIDE = 680;
/** A row of the town far away, over and over: roofs, a church, a dome, a few lights. No outline: nothing to bump into. */
export function paintFar(ctx, width, height, colour, light, seed, big) {
  let at = seed;
  const random = () => ((at = (at * 16807) % 2147483647) / 2147483647);
  const lights = [];
  ctx.fillStyle = colour;
  let x = 0, n = 0;
  while (x < width) {
    const w = Math.min(width - x, (34 + random() * 34) * big), left = width - x - w < 24 * big ? width - x : w;
    const y = height * (0.34 + random() * 0.34);
    ctx.fillRect(x, y, left + 0.6, height);
    const middle = x + left / 2, kind = n++ % 5;
    ctx.beginPath();
    if (kind === 0) ctx.moveTo(x - 3 * big, y + 0.5), ctx.lineTo(middle, y - 20 * big), ctx.lineTo(x + left + 3 * big, y + 0.5);
    else if (kind === 1) ctx.rect(x + left * 0.6, y - 12 * big, 9 * big, 14 * big);
    else if (kind === 2) ctx.moveTo(middle - 9 * big, y + 1), ctx.lineTo(middle - 9 * big, y - 26 * big), ctx.lineTo(middle, y - 52 * big), ctx.lineTo(middle + 9 * big, y - 26 * big), ctx.lineTo(middle + 9 * big, y + 1);
    else if (kind === 3) ctx.arc(middle, y + 2, left * 0.42, Math.PI, 0), ctx.rect(middle - 1.5 * big, y - left * 0.42 - 11 * big, 3 * big, 14 * big);
    else ctx.moveTo(x, y + 0.5), ctx.lineTo(x + 7 * big, y - 13 * big), ctx.lineTo(x + left - 7 * big, y - 13 * big), ctx.lineTo(x + left, y + 0.5);
    ctx.fill();
    for (let wy = y + 12 * big; wy < height - 30; wy += 19 * big) for (let wx = x + 9 * big; wx < x + left - 10 * big; wx += 13 * big) if (random() < 0.34) lights.push(wx, wy);
    x += left;
  }
  ctx.fillStyle = light;
  ctx.globalAlpha = 0.6;
  for (let i = 0; i < lights.length; i += 2) ctx.fillRect(lights[i], lights[i + 1], 4.5 * big, 7 * big);
  ctx.globalAlpha = 1;
}
export { shape };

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
