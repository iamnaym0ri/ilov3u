// What lies about: a ball, a ball of yarn and its thread, bowls, the basket, the red dot, a feather on its string. The same line and
// flat colours as the pet. `things(layer)` keeps one small drawing for each and moves it; nothing here decides anything.
import { INK } from "../body/draw.js";
import { bedOr } from "../../../lib/petWear.js";
import { BED_HALF, bedArt } from "../home/beds.js";
import { overEdge } from "../home/overEdge.js";
import { BUNDLE, CLOTH, PICTURE, biscuit } from "./bag.js";

const L = `stroke="${INK}" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"`;
const svg = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false">${inner}</svg>`;

export const BALL = `<circle cx="13" cy="13" r="10.6" fill="#d3e36c"/><path d="M23.6 13A10.6 10.6 0 0 1 5.2 20.2C12.6 22.6 20.2 19 21.4 6.6A10.6 10.6 0 0 1 23.6 13Z" fill="#a9c04a"/><path d="M4.6 7C9.6 8.4 12.8 6.4 13.6 2.6M22 18.8C17 17 13.2 19.2 12.4 23.4" fill="none" stroke="#fffbe4" stroke-width="2.2" stroke-linecap="round"/><path d="M6.2 11.4c.3-1.4.9-2.5 1.7-3.5" fill="none" stroke="#f6fbc4" stroke-width="1.7" stroke-linecap="round"/><path d="M10 12.200l.9.700M14.400 9.600l1 .3M11.400 16.600l.9.5M16.200 14.200l1 .2M7.600 15l.6.9M17.200 9.800l.4 1" fill="none" stroke="#b9cd55" stroke-width="1" stroke-linecap="round"/><circle cx="13" cy="13" r="10.6" fill="none" ${L}/>`;
const BONE = `<path d="M5.4 14.6C6 10.6.4 9.8-.4 13.4c-4.2.2-4 5.6-.2 6-1.8 3.2 1.8 6.2 4.4 4.2 1.8 2.6 5.6 1.2 5.4-2l8-1.6c1.2 3 5.4 2.4 5.6-.6 3.8.6 5.6-4 2.6-6 2.6-2.4.6-6.4-2.6-5.6-1-3.6-6.2-3-6.2 1Z" transform="translate(1.5 0)" fill="#fff4de" ${L}/><path d="M9.4 18.6l7.6-1.6" fill="none" stroke="#e5cfa4" stroke-width="2" stroke-linecap="round"/>`;
// (Felt, stitched, with a red woollen tail; it stands on the ground as the ball does.)
export const MOUSE = `<path d="M21.600 20.600C25.200 20.400 25.400 16.200 22.800 15.400" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M21.600 20.600C25.200 20.400 25.400 16.200 22.800 15.400" fill="none" stroke="#e0647c" stroke-width="1.700" stroke-linecap="round"/><path d="M2.200 20.600C2.400 15.600 7.400 10.200 13.600 10.600 18.800 11 22 15.400 22.200 21.200 22.200 22.600 21.400 23.400 20 23.400H4.600C3 23.400 2.100 22.200 2.200 20.600Z" fill="#c3b0e2" ${L}/><path d="M3.300 20.400C8.400 21.600 15.600 21.400 21 18.600 21.200 20.400 21 22.300 19.800 22.300H4.800C3.700 22.300 3.200 21.500 3.300 20.400Z" fill="#a48fcd"/><path d="M14.800 13.400l1.200 2.200M17.600 15l.6 2.200" fill="none" stroke="#8c76b8" stroke-width="1.200" stroke-linecap="round"/><circle cx="10.200" cy="10.800" r="3.600" fill="#c3b0e2" ${L}/><circle cx="10.200" cy="11" r="1.700" fill="#f7b0bd"/><circle cx="6.400" cy="17" r="1.200" fill="${INK}"/><circle cx="2.400" cy="19.600" r="1.500" fill="#ee7f8b"/>`;
export const YARN = `<circle cx="13" cy="13" r="10.4" fill="#ee7a90" ${L}/><path d="M22.700 9.600A10.300 10.300 0 0 1 4.700 19.200C11.400 21.600 20.800 18.400 22.700 9.600Z" fill="#d4566f"/><path d="M4 9.600C8.600 6 15 4.800 19.800 5.800M2.900 13.200C8 8.800 15.800 7.200 21.800 8.600M3.300 16.800C7.400 12.400 13 10.400 18 10.600M10.600 23C10.800 18.600 14.200 13.800 22.800 12M14.600 23.200C15 19.600 17.600 16.400 23 15.400" fill="none" stroke="#b33a56" stroke-width="1.300" stroke-linecap="round"/><path d="M6.200 7.400C8.200 5.200 10.600 4.200 13.200 4" fill="none" stroke="#ffc6d0" stroke-width="1.700" stroke-linecap="round"/><circle cx="13" cy="13" r="10.4" fill="none" ${L}/>`;
// A bowl in two halves, so that a head goes into it: the rim, the hollow and what's in it lie behind the pet, the wall before it.
const DISH = { water: ["#6fa5d8", "#a5cdf0", "#4a7fb5"], food: ["#e0647c", "#f79aa9", "#b83a56"] };
const kibble = (cat) => {
  const at = [[10.2, 7.6], [15, 8.8], [20.4, 9], [25.8, 8.6], [30, 7.4], [12.6, 4.8], [17.6, 5.4], [23, 5.4], [27.6, 4.6], [16.2, 2.2], [20.8, 1.7], [24.8, 2.6]];
  const one = cat ? `<path d="M-2.6 0C-1.4-1.9 1-1.9 2 0l1.5-1.3v2.6L2 0C1 1.9-1.4 1.9-2.6 0Z"/>` : `<path d="M-1.3-.8a1.2 1.2 0 1 0-1.3 1 1.2 1.2 0 1 0 1.5.8H1.2a1.2 1.2 0 1 0 1.5-.8 1.2 1.2 0 1 0-1.3-1Z"/>`;
  return at.map(([x, y], i) => `<g transform="translate(${x} ${y}) rotate(${(i * 67) % 90 - 40})" fill="${i % 3 ? (cat ? "#e59a6c" : "#c98348") : cat ? "#f3bd8e" : "#e0a566"}">${one}</g>`).join("");
};
const FILL = `class="pt-fill" style="transform-origin:50% 82%"`;
const bowlBack = ({ kind, cat }) => {
  const [, light, dark] = DISH[kind === "water" ? "water" : "food"];
  const full = kind === "water"
    ? `<g ${FILL}><ellipse cx="20" cy="8.6" rx="13.6" ry="3.5" fill="#9ed6f5"/><path d="M10.6 8.2c2-1.3 4.6-1.9 7.4-2" fill="none" stroke="#eefaff" stroke-width="1.3" stroke-linecap="round"/></g><ellipse class="pt-lap" cx="22" cy="8.8" rx="7" ry="1.9" fill="none" stroke="#eefaff" stroke-width="1" style="opacity:0;transform-box:fill-box;transform-origin:50% 50%"/>`
    : `<g ${FILL}><path d="M6.4 8.8C7 5 12 .4 20 .2s13 4.8 13.6 8.6c-1.4 2.2-7 3.4-13.6 3.4S7.8 11 6.4 8.8Z" fill="${cat ? "#b9633f" : "#8f5528"}" stroke="${INK}" stroke-width="1.7"/>${kibble(cat)}</g>`;
  return `<ellipse cx="20" cy="8.2" rx="17" ry="5.2" fill="${light}" ${L}/><ellipse cx="20" cy="8.6" rx="14.2" ry="3.7" fill="${dark}"/><path d="M5.9 8.2C7.4 5.8 13 4.7 20 4.7s12.6 1.1 14.1 3.5" fill="none" stroke="${INK}" stroke-opacity=".35" stroke-width="1.2"/>${full}`;
};
const bowl = ({ kind, cat }) => {
  const [c, light, dark] = DISH[kind === "water" ? "water" : "food"];
  const sign = kind === "water"
    ? `<path d="M20 14.6c1.5 1.7 2.3 2.7 2.3 3.7a2.3 2.3 0 0 1-4.6 0c0-1 .8-2 2.3-3.7Z" fill="#fff3e8"/>`
    : cat
      ? `<path d="M14.8 17.6c2-2.6 5.6-2.6 7.4-.4l2.8-1.9v4.6l-2.8-1.9c-1.8 2.2-5.4 2.2-7.4-.4Z" fill="#fff3e8"/><circle cx="17.3" cy="17.1" r=".7" fill="${dark}"/>`
      : `<path d="M20 20.6c-1.4-1-3.1-2.2-3.1-3.9 0-1.2.9-2 1.9-1.9.6 0 1 .4 1.2.9.2-.5.6-.9 1.2-.9 1-.1 1.9.7 1.9 1.9 0 1.7-1.7 2.9-3.1 3.9Z" fill="#fff3e8"/>`;
  return `<path d="M3 8.4c.6 2.9 8 5 17 5s16.4-2.1 17-5l1.7 11.8c.2 1.6-.9 2.6-2.5 2.6H3.8c-1.6 0-2.7-1-2.5-2.6Z" fill="${c}"/><path d="M36.6 10.4 38 20.2c.2 1.5-.8 2.2-2 2.2H22c8-.6 13-4.4 14.6-12Z" fill="${dark}" opacity=".45"/><path d="M3.2 9c1.2 2.6 8.2 4.4 16.8 4.4S35.6 11.6 36.8 9l.4 2.4c-2 2.7-9 4.4-17.2 4.4S4.8 14.1 2.8 11.4Z" fill="${light}"/><path d="M3.400 12.300C8 15 13.500 16.300 20 16.300S32 15 36.600 12.300C36 15 34.600 14.800 34 16.600 33.500 18 32 17.600 31.700 16.200 31.400 15 29.800 15.500 29.400 16.700 29 18 27.400 17.600 27 16.500 26.600 15.600 24 16 20 16S13.800 15.700 13.200 16.700C12.600 17.900 11.200 17.500 10.900 16.300 10.600 15.200 9 15.400 8.500 16.800 8 18.200 6.300 17.800 6 16.200 5.700 14.800 4 14.900 3.400 12.300Z" fill="${light}"/><path d="M4.100 17.200l-.4 2.400" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.600" stroke-linecap="round"/><g transform="translate(0 1.700)">${sign}</g><path d="M3 8.4c.6 2.9 8 5 17 5s16.4-2.1 17-5l1.7 11.8c.2 1.6-.9 2.6-2.5 2.6H3.8c-1.6 0-2.7-1-2.5-2.6Z" fill="none" ${L}/>`;
};
/** A bowl standing somewhere by itself, `full`: 0 to 1. */
export const bowlArt = ({ kind = "food", cat = false, full = 1 }) => bowlBack({ kind, cat }).replace("transform-origin:50% 82%", `transform-origin:50% 82%;transform:scale(${(0.62 + 0.38 * full).toFixed(2)},${(0.25 + 0.75 * full).toFixed(2)});opacity:${full > 0.02 ? 1 : 0}`) + bowl({ kind, cat });
// (Low, so all of it is seen that lies on it: quilted, piped, a tassel at either end, and a dent in the middle.)
const TASSEL = (x, way) => `<circle cx="${x + way * 1.600}" cy="12.800" r="3.100" fill="#fff1e6" stroke="${INK}" stroke-width="1.900"/><path d="M${x + way * 1.600 - 1.500} 12.200l1.100 1.100M${x + way * 1.600 + 0.400} 11.400l1 1M${x + way * 1.600 + 0.200} 14.200l.9.4" stroke="#e8b9bd" stroke-width=".9" stroke-linecap="round"/>`;
export const CUSHION =
  TASSEL(5.400, -1) + TASSEL(86.600, 1) +
  `<path d="M5 11.400C5 5.600 21 2.300 46 2.300S87 5.600 87 11.400C87.600 18.400 84.600 21.300 78 21.300H14C7.400 21.300 4.400 18.400 5 11.400Z" fill="#c9627a" ${L}/>` +
  `<path d="M6.600 13.400C12 17.800 28 19 46 19S80 17.800 85.400 13.400C85.600 18 83.600 20 78 20H14C8.400 20 6.400 18 6.600 13.400Z" fill="#a8455f"/>` +
  `<path d="M6.600 10.800C8 6 22 3.600 46 3.600S84 6 85.400 10.800C85 15.200 70 17 46 17S7 15.200 6.600 10.800Z" fill="#f3b3b9"/>` +
  `<path d="M9.400 8.800C14 5.700 27 4.400 46 4.400S78 5.700 82.600 8.800C74 7 60 6.300 46 6.300S18 7 9.400 8.800Z" fill="#fde0de"/>` +
  `<path d="M20 11.200C22 7.800 33 7 46 7S70 7.800 72 11.200C69 14.400 58 15.200 46 15.200S23 14.400 20 11.200Z" fill="#e5949f"/><path d="M26.500 11.300C29 9.200 37 8.700 46 8.700S63 9.200 65.500 11.300C62 13.500 55 13.900 46 13.900S30 13.500 26.500 11.300Z" fill="#d67f8d"/>` +
  `<path d="M12.600 11.400l5.200-.5M14.600 13.400l3.600-1.600M79.400 11.400l-5.200-.5M77.400 13.400l-3.600-1.600" fill="none" stroke="#d67f8d" stroke-width="1.100" stroke-linecap="round"/>` +
  `<path d="M6.800 12.400C12 16.700 28 17.900 46 17.900S80 16.700 85.200 12.400" fill="none" stroke="#fff1e6" stroke-width="1.900" stroke-linecap="round"/><path d="M6.800 12.400C12 16.700 28 17.900 46 17.900S80 16.700 85.200 12.400" fill="none" stroke="#d9909c" stroke-width="1.900" stroke-dasharray=".9 2.300"/>`;
const FEATHER = `<path d="M12.600 1.500C17.600 5.400 20.200 11.600 18.600 17.400L16 17.600 17.700 20.800C16.700 24 14.800 26.800 12 29 9 26.600 7 23.800 6.100 20.400L8.600 19.400 5.500 16.800C4.500 11 7.400 5 12.600 1.500Z" fill="#a8d3f6" ${L}/><path d="M12.700 3.200C16.800 7 18.700 12 17.500 16.300L14 16.500 16.500 21C15.600 23.500 14.200 25.700 12.200 27.400 12.800 19 13 10.600 12.700 3.200Z" fill="#79aee2"/><path d="M12.600 6.500C12.900 14 12.600 21.500 12 30M12.800 12.400l3-2.600M12.700 17l2.600-2.200M12.500 12.400L9.300 10M12.500 16.800L9.400 14.400M12.200 22.400L9.800 20.600" fill="none" stroke="#41729f" stroke-width="1.200" stroke-linecap="round"/><circle cx="12" cy="31.800" r="2.700" fill="#f7ca75" stroke="${INK}" stroke-width="1.900"/><circle cx="11.300" cy="31.100" r=".8" fill="#fff3cf"/>`;

// Its wings are two hearts lying on their sides, folded together with every stroke.
const WINGS = { rose: ["#f58ca0", "#ffc4cb", "#d9566f"], lilac: ["#b79af0", "#dccdfb", "#8a68cf"] };
const flyArt = ({ kind }) => {
  const [c, light, deep] = WINGS[kind] ?? WINGS.rose;
  const half = `<path d="M13 13C11.600 6.800 7 2.600 3.400 3.800 0 5 1.200 11 5.200 13 2.400 14.200 2.600 18.800 6 19.600c3.200.7 6.200-2.600 7-6.600Z" fill="${c}" stroke="${INK}" stroke-width="1.500" stroke-linejoin="round"/><path d="M11 11.600C9.600 8 7 5.600 4.900 6.100c-1.700.5-1 3.900 1.900 5.200 1.400.6 2.800.6 4.200.3Z" fill="${light}"/><path d="M10.800 14.800c-1.400-.4-3.400.2-4.200 1.500-.6 1 .3 1.900 1.400 1.600 1.300-.3 2.300-1.700 2.800-3.100Z" fill="${deep}" opacity=".55"/>`;
  return `<g class="pt-wings">${half}<g transform="matrix(-1 0 0 1 26 0)">${half}</g></g><path d="M12.200 8.400C11.600 6 10.400 4.600 9 4.200M13.800 8.400c.6-2.400 1.800-3.800 3.200-4.200" fill="none" stroke="${INK}" stroke-width="1.100" stroke-linecap="round"/><path d="M13 8.200v11" stroke="${INK}" stroke-width="2.800" stroke-linecap="round"/>`;
};
const DREAMS = {
  bone: `<path d="M-6.600-2.700a2.500 2.500 0 1 0-2.700 2.500 2.500 2.500 0 1 0 3.100 1.900l12.200-1.600a2.500 2.500 0 1 0 2.700-2.500A2.500 2.500 0 1 0 5.700-4.200Z" fill="#fff" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"/>`,
  ball: `<circle r="6.400" fill="#d3e36c" stroke="${INK}" stroke-width="1.600"/><path d="M-4.800-3.600C-1.800-2.800.2-4 .6-6.200M5.400 3.400C2.400 2.400.4 3.600-.2 6.200" fill="none" stroke="#fffbe0" stroke-width="1.500" stroke-linecap="round"/>`,
  heart: `<path d="M0 6.400C-3.600 4-7.600 1.200-7.600-2.400-7.600-5-5.600-6.600-3.400-6.400-1.800-6.200-.6-5.200 0-3.800.6-5.200 1.800-6.200 3.400-6.400c2.200-.2 4.200 1.400 4.200 4C7.600 1.200 3.600 4 0 6.400Z" fill="#e0475b" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"/><path d="M-4.800-3.200c.3-.8.9-1.200 1.600-1.200" stroke="#ffb3bd" stroke-width="1.400" stroke-linecap="round" fill="none"/>`,
  fish: `<path d="M-8 .2C-5.400-4.200 1.200-5 4.600-.6L8.600-4V4.600L4.600 1.200C1.200 5.200-5.400 4.600-8 .2Z" fill="#8fc3ea" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"/><circle cx="-4.400" cy="-.8" r=".95" fill="${INK}"/><path d="M-1.200-2.600c.9 1.600.9 3.600 0 5.200" fill="none" stroke="#fff" stroke-width="1.200" stroke-linecap="round"/>`,
  mouse: `<path d="M-7.600 3.600C-7.600-.8-3.800-3.800.2-3.800c4.200 0 6.800 3 6.800 7.400Z" fill="#c7b8c4" stroke="${INK}" stroke-width="1.600" stroke-linejoin="round"/><circle cx="-2.400" cy="-3.600" r="2.200" fill="#f3b3b9" stroke="${INK}" stroke-width="1.400"/><circle cx="-4.900" cy=".6" r=".9" fill="${INK}"/><path d="M7 3.400c2.200 0 2.600-2 1.400-3" fill="none" stroke="${INK}" stroke-width="1.500" stroke-linecap="round"/>`,
};
const dreamArt = ({ kind, way }) =>
  `<g class="pt-cloud"><g fill="#fffaf5" stroke="${INK}" stroke-width="1.700"><circle cx="5" cy="42" r="2.300"/><circle cx="10.500" cy="35.500" r="3.500"/><path d="M18 30.500c-5 .3-7.800-3-7-6.800.6-3 3.200-4.600 5.600-4.400C15.800 14 19.600 10.600 24 11.600 26 7.400 31.600 6 35.400 9.200c4.600-2 9.600.8 9.800 5.600 4 .9 5.800 4 5 7.400-.8 3.500-4 5.400-7.200 4.800-2 3.600-7 4.800-10.600 2.500-3.800 3.300-10.600 3.300-14.400 1Z" stroke-linejoin="round"/></g><g transform="translate(31 20.400) scale(${way < 0 ? -1 : 1} 1)">${DREAMS[kind] ?? DREAMS.heart}</g></g>`;

/** One of its beds (home/beds.js), half of it behind the pet. */
const bed = (one, half) => {
  const { tall, ...art } = bedArt(one.kind, one);
  return { w: BED_HALF * 2, h: tall + 2, art: () => `<svg viewBox="${-BED_HALF} ${-tall} ${BED_HALF * 2} ${tall + 2}" width="${BED_HALF * 2}" height="${tall + 2}" aria-hidden="true" focusable="false">${art[half]}</svg>`, at: [BED_HALF, tall], back: half === "back" };
};
let home = { bed: "wicker", name: "" };
/** Which bed is theirs, and the name on it: for whoever draws a life that doesn't say so itself (`life.home`). */
export const setHome = (bed, name = "") => void (home = { bed: bedOr(bed), name });

const KINDS = {
  fly: { w: 26, h: 24, art: (one) => svg(26, 24, flyArt(one)), at: [13, 20] },
  dream: { w: 54, h: 46, art: (one) => svg(54, 46, dreamArt(one)), at: [3, 45] },
  ball: { w: 26, h: 26, art: (one) => svg(26, 26, one.kind === "mouse" ? MOUSE : one.kind === "bone" ? BONE : BALL), at: [13, 13] },
  yarn: { w: 26, h: 26, art: () => svg(26, 26, YARN), at: [13, 13] },
  bowlBack: { w: 40, h: 24, art: (one) => svg(40, 24, bowlBack(one)), at: [20, 22.8], back: true },
  bowl: { w: 40, h: 24, art: (one) => svg(40, 24, bowl(one)), at: [20, 22.8] },
  basketBack: (one) => bed(one, "back"),
  basketFront: (one) => bed(one, "front"),
  cushion: { w: 92, h: 23, art: () => svg(92, 23, CUSHION), at: [46, 22], back: true },
  cloth: { w: 69, h: 19, art: () => svg(69, 19, CLOTH), at: [34, 17], back: true },
  bundle: { w: 36, h: 39, art: () => svg(36, 39, BUNDLE), at: [18, 37] },
  bit0: { w: 26, h: 26, art: (one) => svg(26, 26, one.kind === "yarn" ? YARN : BALL), at: [13, 13] },
  bit1: { w: 24, h: 14, art: (one) => svg(24, 14, biscuit(one.cat)), at: [12, 12] },
  bit2: { w: 26, h: 28, art: () => svg(26, 28, PICTURE), at: [13, 26] },
  feather: { w: 24, h: 36, art: () => svg(24, 36, FEATHER), at: [12, 35] },
};

/** One drawing for each thing there is, in two layers: behind the pet and before it. */
export function things(back, front) {
  const on = {};
  const node = (key, one) => {
    const id = `${key}:${one.kind ?? ""}:${one.name ?? ""}${one.mess ? ":mess" : ""}`;
    if (on[key]?.id === id) return on[key].el;
    const kind = typeof KINDS[key] === "function" ? KINDS[key](one) : KINDS[key];
    on[key]?.el.remove();
    const el = document.createElement("div");
    el.className = `pt-thing pt-thing--${key}`;
    el.innerHTML = kind.art(one);
    el.style.cssText = `width:${kind.w}px;height:${kind.h}px;margin:${-kind.at[1]}px 0 0 ${-kind.at[0]}px;transform-origin:${kind.at[0]}px ${kind.at[1]}px`;
    (kind.back ? back : front).append(el);
    on[key] = { id, el, last: "" };
    return el;
  };
  const move = (key, one, transform) => {
    const el = node(key, one);
    if (on[key].last !== transform) el.style.transform = on[key].last = transform;
    return el;
  };
  const drop = (key) => {
    if (!on[key]) return;
    on[key].el.remove();
    delete on[key];
  };
  const n = (v) => Math.round(v * 10) / 10;
  let thread = null;
  let string = null;
  let dot = null;
  let over = null;
  const line = (name) => {
    const el = document.createElement("div");
    el.className = name;
    front.append(el);
    return el;
  };
  return {
    /** `y0`: the ground. `u`: px a unit of the pet's sheet. */
    paint(l) {
      const t = l.toys;
      const y0 = l.room.floor;
      const u = l.scale;
      if (t.ball) move("ball", t.ball, `translate3d(${n(t.ball.x)}px,${n(t.ball.y - (t.ball.kind === "mouse" ? 0 : 0))}px,0) rotate(${n(t.ball.kind === "mouse" || t.ball.kind === "bone" ? 0 : t.ball.spin)}deg) scale(${n(t.ball.size * 10) / 10 * (t.ball.kind === "mouse" ? 0.76 : 0.7)})`);
      else drop("ball");
      if (t.yarn) {
        const shrink = 1 - Math.min(0.3, t.yarn.long / 500);
        move("yarn", t.yarn, `translate3d(${n(t.yarn.x)}px,${n(y0 - 9.4 * shrink)}px,0) rotate(${n(t.yarn.spin)}deg) scale(${n(t.yarn.size * 10) / 10 * 0.82 * shrink})`);
        // Its thread lies in soft waves from where it began.
        if (!thread) {
          thread = document.createElementNS("http://www.w3.org/2000/svg", "svg");
          thread.setAttribute("class", "pt-thread");
          thread.innerHTML = `<path fill="none" stroke="#e0647c" stroke-width="2" stroke-linecap="round"/>`;
          back.append(thread);
        }
        const [a, b] = [Math.min(t.yarn.from, t.yarn.x), Math.max(t.yarn.from, t.yarn.x)];
        let d = `M${n(a)} ${y0 - 1.6}`;
        const k = Math.max(1, Math.round((b - a) / 16));
        for (let i = 1; i <= k; i++) d += `Q${n(a + ((b - a) * (i - 0.5)) / k)} ${n(y0 - 1.6 - (i % 2 ? 4.6 : -0.6) * Math.min(1, (b - a) / 40))} ${n(a + ((b - a) * i) / k)} ${y0 - 1.6}`;
        thread.firstChild.setAttribute("d", b - a > 2 ? d : "");
        thread.style.opacity = t.yarn.want ? 1 : t.yarn.size;
      } else {
        drop("yarn");
        thread?.remove();
        thread = null;
      }
      if (t.bowl) {
        const one = { kind: t.bowl.kind, cat: l.cat };
        const s = `translate3d(${n(t.bowl.x)}px,${y0 + 1}px,0) scale(${n(t.bowl.size * 10) / 10})`;
        move("bowl", one, s);
        const el = move("bowlBack", one, s);
        const full = n(Math.max(0, t.bowl.full) * 10) / 10;
        if (el.dataset.full !== `${full}`) {
          el.dataset.full = full;
          for (const part of el.querySelectorAll(".pt-fill")) (part.style.transform = `scale(${n((0.62 + 0.38 * full) * 10) / 10},${n((0.25 + 0.75 * full) * 10) / 10})`), (part.style.opacity = full > 0.02 ? 1 : 0);
        }
        // Rings on the water, as it drinks.
        const ring = one.kind === "water" ? el.querySelector(".pt-lap") : null;
        if (ring) {
          const at = l.rig.move?.name === "drink" ? (l.rig.t % 0.38) / 0.38 : 1;
          ring.style.transform = `scale(${n((0.35 + at) * 10) / 10})`;
          ring.style.opacity = n((1 - at) * 9) / 10;
        }
      } else drop("bowl"), drop("bowlBack");
      if (t.basket) {
        const own = l.home ?? home, one = { kind: own.bed, name: own.name, mess: Boolean(own.mess) };
        const s = `translate3d(${n(t.basket.x)}px,${y0 + 1}px,0) scale(${(t.basket.size * u).toFixed(3)})`;
        move("basketBack", one, s);
        move("basketFront", one, s);
      } else drop("basketBack"), drop("basketFront");
      over = overEdge(over, front, l);
      if (t.cushion) move("cushion", t.cushion, `translate3d(${n(t.cushion.x)}px,${y0 + 1}px,0) scale(${n(t.cushion.size * 100) / 100 * u * 1.2})`);
      else drop("cushion");
      const p = t.pack;
      if (p) {
        const put = (key, one, s) => move(key, one, `translate3d(${n(one.x)}px,${n(y0 - (one.y ?? 0))}px,0) rotate(${n(one.spin ?? 0)}deg) scale(${n(s * 100) / 100})`);
        if (p.tied) {
          for (const key of ["cloth", "bit0", "bit1", "bit2"]) drop(key);
          move("bundle", p, `translate3d(${n(p.x)}px,${y0}px,0) scale(${n(u * 85 * (p.size ?? 1)) / 100})`).classList.add("pt-pop");
        } else {
          put("cloth", { x: p.x, y: 0 }, u);
          p.bits.forEach((one, k) => (one.gone ? drop(`bit${k}`) : put(`bit${k}`, k ? one : { ...one, y: one.y + 9.8 * u }, u * 0.92)));
        }
      } else for (const key of ["cloth", "bundle", "bit0", "bit1", "bit2"]) drop(key);
      if (t.fly) {
        const f = t.fly;
        const el = move("fly", f, `translate3d(${n(f.x)}px,${n(f.y)}px,0) rotate(${n(f.lean)}deg) scale(${n(f.size * 100 * u * 1.16) / 100})`);
        if ((el.dataset.sits === "1") !== Boolean(f.on)) el.dataset.sits = f.on ? "1" : "";
      } else drop("fly");
      if (t.dream) move("dream", t.dream, `translate3d(${n(t.dream.x + t.dream.way * 7 * u)}px,${n(t.dream.y - 3 * u)}px,0) scale(${n(t.dream.size * 100 * u * t.dream.way * 1.1) / 100},${n(t.dream.size * 100 * u * 1.1) / 100})`);
      else drop("dream");
      if (t.feather) {
        const f = t.feather;
        move("feather", f, `translate3d(${n(f.px)}px,${n(f.py)}px,0) rotate(${n(180 + f.spin)}deg) scale(.86)`);
        string ??= line("pt-string");
        const [dx, dy] = [f.px - f.x, f.py - f.y];
        string.style.transform = `translate3d(${n(f.x)}px,${n(f.y)}px,0) rotate(${n((Math.atan2(dy, dx) * 180) / Math.PI)}deg) scaleX(${n(Math.hypot(dx, dy)) / 100})`;
      } else {
        drop("feather");
        string?.remove();
        string = null;
      }
      if (t.dot?.on) {
        dot ??= line("pt-thing pt-thing--dot");
        dot.style.transform = `translate3d(${n(t.dot.x)}px,${n(t.dot.y)}px,0)`;
        dot.style.opacity = t.dot.under ? 0.25 : 1;
      } else {
        dot?.remove();
        dot = null;
      }
    },
    ball: () => on.ball?.el ?? null,
    clear() {
      for (const key of Object.keys(on)) drop(key);
      for (const one of [thread, string, dot, over?.canvas]) one?.remove();
      thread = string = dot = over = null;
    },
  };
}
