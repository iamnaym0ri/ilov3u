// The little pictures the games of the brain and dexterity shelves have on the play page, drawn in the
// same flat way as the games themselves. Each is the inside of a 64×64 svg.
import { createElement as h } from "react";

const L = 'stroke="#46152a" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"';
const HEART = "M0 9.5C-9 3.3-12-2.2-10.2-6.6-8.3-11-2.3-11.2 0-6.7 2.3-11.2 8.3-11 10.2-6.6 12-2.2 9 3.3 0 9.5z";
const STAR = "M0-11c.9 0 1.5.7 2 1.7l2.2 4.8 5.3.7c2.2.3 2.9 2 1.3 3.5L7 3.5l1 5.2c.4 2.1-1.1 3.2-3 2.1L0 8.2l-5 2.6c-1.9 1.1-3.4 0-3-2.1l1-5.2-3.8-3.8c-1.6-1.5-.9-3.2 1.3-3.5l5.3-.7L-2-9.3c.5-1 1.1-1.7 2-1.7z";
const PETAL = "M0-1C-5.8-3.4-6.6-9.8-2.6-11.6-1.2-12.2 0-10.6 0-10.6S1.2-12.2 2.6-11.6C6.6-9.8 5.8-3.4 0-1z";
const MOON = "M3.5-10.5C-6-11-11-4-9.5 2.5-8 9.5 0 12.5 7 8.5 1 8-3 4-3-1.5-3-5.5 0-8.5 3.5-10.5z";
const LEAF = "M0 8C-7 4-8-4 0-11 8-4 7 4 0 8z";
const put = (d, x, y, s, fill, extra = L) => `<path transform="translate(${x} ${y}) scale(${s})" d="${d}" fill="${fill}" ${extra}/>`;
const flat = "";
/** A five-petalled flower: petals first (their outline once, under all of them), then its middle. */
const bloom = (x, y, s, fill, extra = L) => {
  const five = [0, 72, 144, 216, 288];
  const line = extra ? five.map((turn) => `<path transform="rotate(${turn})" d="${PETAL}" stroke="#46152a" stroke-width="${(4.4 / s).toFixed(1)}" stroke-linejoin="round"/>`).join("") : "";
  return `<g transform="translate(${x} ${y}) scale(${s})">${line}${five.map((turn) => `<path transform="rotate(${turn})" d="${PETAL}" fill="${fill}"/>`).join("")}<circle r="2.9" fill="#ffd36b"/></g>`;
};

const art = {
  charmGrid: `<rect x="6" y="6" width="52" height="52" rx="12" fill="#fffdfb" ${L}/><path d="M32 7v50M7 32h50" stroke="#e3cbc4" stroke-width="2.2"/>
    ${put(HEART, 19.5, 20, 0.86, "#d7385a", flat)}${put(STAR, 44.5, 19.5, 0.86, "#f6c04d", flat)}${put(MOON, 20, 44.5, 0.84, "#7fb4d8", flat)}${bloom(44.5, 44.5, 0.84, "#a98be0", flat)}`,
  herbSequence: `<path d="M10 12c0-2.5 1.5-4 4-4h36c2.5 0 4 1.5 4 4v34l-9 10H14c-2.5 0-4-1.5-4-4z" fill="#fffaf0" ${L}/><path d="M54 46h-6c-2 0-3 1-3 3v7z" fill="#e9d3b4" ${L}/>
    <path d="M20 41v-9M32 41v-9M44 38v-6" stroke="#4f8463" stroke-width="2.4" stroke-linecap="round"/>${put(LEAF, 20, 25, 0.86, "#8fc08f")}${put(LEAF, 32, 25, 0.86, "#a98be0")}${put(LEAF, 44, 24, 0.8, "#f6c04d")}<path d="M17 48h16" stroke="#d7385a" stroke-width="2.6" stroke-linecap="round"/>`,
  lantern: `<path d="M32 3v7" ${L}/><path d="M23 10h18l2 5H21z" fill="#b01832" ${L}/><path d="M20 15h24c7 6 9 12 9 17s-2 11-9 16H20c-7-5-9-11-9-16s2-11 9-17z" fill="#ffd36b"/><path d="M27 15h10c4 6 5 12 5 17s-1 11-5 16H27c-4-5-5-11-5-16s1-11 5-17z" fill="#ffeaa8"/><path d="M27 15c-4 6-5 12-5 17s1 11 5 16M37 15c4 6 5 12 5 17s-1 11-5 16" fill="none" stroke="#e0a43a" stroke-width="2"/><path d="M20 15h24c7 6 9 12 9 17s-2 11-9 16H20c-7-5-9-11-9-16s2-11 9-17z" fill="none" ${L}/><path d="M21 48h22l-2 5H23z" fill="#b01832" ${L}/><path d="M32 53v8M28.5 53v5M35.5 53v5" stroke="#d7385a" stroke-width="2.2" stroke-linecap="round"/>`,
  drawer: `<path d="M9 10c0-2 1.5-3.5 3.5-3.5h39C53.5 6.5 55 8 55 10v44H9z" fill="#c99566" ${L}/><path d="M14 53.5v5M50 53.5v5" stroke="#7d5439" stroke-width="5" stroke-linecap="round"/><path d="M14 12h36v14H14z" fill="#e3b57f" ${L}/><path d="M29 19h6" stroke="#7d5439" stroke-width="3.4" stroke-linecap="round"/><path d="M14 31h36v7H14z" fill="#5f3a2a" ${L}/>${put(HEART, 25, 33, 0.72, "#d7385a")}${put(LEAF, 40, 31, 0.72, "#8fc08f")}<path d="M10.5 37h43v14h-43z" fill="#efc793" ${L}/><path d="M29 44h6" stroke="#7d5439" stroke-width="3.4" stroke-linecap="round"/>`,
  oddJar: `<path d="M8 25c0-4 3-6 5-7h12c2 1 5 3 5 7v26c0 3-2 5-5 5H13c-3 0-5-2-5-5z" fill="#e3effa" ${L}/><path d="M9.5 38h19v13c0 2-1.5 3.5-3.5 3.5H13c-2 0-3.5-1.5-3.5-3.5z" fill="#c9b5f0"/><path d="M11 11h16v7H11z" fill="#dcae75" ${L}/>${put(STAR, 19, 38, 0.62, "#fffdfb", flat)}
    <path d="M34 25c0-4 3-6 5-7h12c2 1 5 3 5 7v26c0 3-2 5-5 5H39c-3 0-5-2-5-5z" fill="#fdeceb" ${L}/><path d="M35.5 33h19v18c0 2-1.5 3.5-3.5 3.5H39c-2 0-3.5-1.5-3.5-3.5z" fill="#f2a3ae"/><path d="M37 11h16v7H37z" fill="#d7385a" ${L}/>${put(HEART, 45, 39, 0.66, "#fffdfb", flat)}`,
  stitch: `<rect x="6" y="6" width="44" height="44" rx="8" fill="#fffdfb" ${L}/><path d="M14 15h9v8h10v-8h9v16h-5v6h-5v6h-8v-6h-5v-6h-5z" fill="#d7385a"/><path d="M17 7v42M28 7v42M39 7v42M7 17h42M7 28h42M7 39h42" stroke="#46152a" stroke-width="1.2" opacity=".18"/><path d="M58 30L40 59" stroke="#46152a" stroke-width="4.6" stroke-linecap="round"/><path d="M58 30L40 59" stroke="#dfe3ee" stroke-width="2" stroke-linecap="round"/><path d="M57 33c-7-2-9 5-14 5" fill="none" stroke="#d7385a" stroke-width="2.2" stroke-linecap="round"/>`,
  word: `<path d="M32 40V24" stroke="#4f8463" stroke-width="3" stroke-linecap="round"/><path d="M32 36c-3-7-9-8.5-14-7 1 6 7 9.5 14 7zM32 33c3-6 8-7.5 13-6-1 5.5-6.5 8.5-13 6z" fill="#8fc08f" ${L}/>${bloom(32, 15, 1.02, "#f08c9c")}<path d="M15 40h34l-4 17c-.4 2-1.8 3-4 3H23c-2.2 0-3.6-1-4-3z" fill="#e3a06b" ${L}/><path d="M12.5 38.5h39v7h-39z" fill="#f0bd8a" ${L}/><path d="M29 51.5c0-3.5 6-3.5 6 0 0 2-3 2-3 4.2" fill="none" ${L}/>`,
  shade: `<rect x="5" y="5" width="25.5" height="25.5" rx="8" fill="#d3c2f4"/><rect x="33.5" y="5" width="25.5" height="25.5" rx="8" fill="#d3c2f4"/><rect x="5" y="33.5" width="25.5" height="25.5" rx="8" fill="#d3c2f4"/><rect x="33.5" y="33.5" width="25.5" height="25.5" rx="8" fill="#b49be8"/><path d="M39.5 45.5q2.2 2.6 4.4 0M48.6 45.5q2.2 2.6 4.4 0M44.7 50.5q1.6 1.8 3.2 0" fill="none" ${L}/><path d="M37 50.5h3.5M52 50.5h3.5" stroke="#ee7f92" stroke-width="3" stroke-linecap="round"/>`,
  threeRow: `<path d="M23 8v48M41 8v48M8 23h48M8 41h48" stroke="#b98a62" stroke-width="3.4" stroke-linecap="round"/>${bloom(13, 14, 0.68, "#f07f97")}${bloom(32, 32, 0.68, "#f07f97")}${bloom(51, 51, 0.68, "#f07f97")}${put(LEAF, 51, 15, 0.78, "#8fc08f")}${put(LEAF, 13, 51, 0.78, "#8fc08f")}`,
  paperPlane: `<path d="M6 46h15V36l8-7 8 7v10h5V39h16v19H6z" fill="#e2694a" ${L}/><path d="M57 14 13 7l9 10z" fill="#e3e6f3" ${L}/><path d="M57 14 19 22l7 11z" fill="#c3c9e2" ${L}/><path d="M57 14 5 12l14 10z" fill="#fffdfb" ${L}/>${put(HEART, 21, 16.4, 0.3, "#ee3f5c", flat)}`,
  redThread: `<rect x="6" y="6" width="52" height="52" rx="12" fill="#2f6670" ${L}/><path d="M17 45V30c0-3 2-5 5-5h20c3 0 5-2 5-5" stroke="#46152a" stroke-width="7.4" stroke-linecap="round" fill="none"/><path d="M17 45V30c0-3 2-5 5-5h20c3 0 5-2 5-5" stroke="#ee3f5c" stroke-width="3.8" stroke-linecap="round" fill="none"/><path d="M17 17.1v-.1M32 40.100v-.1M47 40.100v-.1" stroke="#f1cd86" stroke-width="5" stroke-linecap="round"/><circle cx="17" cy="46" r="7" fill="#fffaf2" ${L}/><circle cx="47" cy="18" r="7" fill="#fffaf2" ${L}/>${put(HEART, 17, 46.5, 0.4, "#ee3f5c", flat)}${put(HEART, 47, 18.5, 0.4, "#ee3f5c", flat)}`,
  boop: `<path d="M17 25L18.5 8l11.5 8M47 25L45.5 8 34 16" fill="#f3a867" ${L}/><path d="M20 21l.6-7.5 6 4.5zM44 21l-.6-7.5-6 4.5z" fill="#f7a9b4"/><path d="M14 30c0-10 8-15.5 18-15.5S50 20 50 30s-6 16-18 16-18-6-18-16z" fill="#fffaf4" ${L}/><path d="M15.5 24c3-5.5 8-8.5 13-9.3 2 6-3 12.3-13.6 14.3z" fill="#f3a867"/><path d="M23 29q2.5-3.6 5 0M36 29q2.5-3.6 5 0" fill="none" ${L}/><path d="M28.5 33.5h7c-.4 5-6.6 5-7 0z" fill="#d7385a" ${L}/><path d="M9 40h46v18c0 1.5-1 2.5-2.5 2.5h-41C10 60.5 9 59.5 9 58z" fill="#ecc692" ${L}/><path d="M9 40h46v5H9z" fill="#dcae75"/><path d="M9 40h46" ${L}/>${put(HEART, 32, 52.5, 0.56, "#c98f5a", flat)}<path d="M17 40c0-5 8-5 8 0s-8 4-8 0zM39 40c0-5 8-5 8 0s-8 4-8 0z" fill="#fffaf4" ${L}/>`,
  mochi: `<path d="M6 55c0 4 11 6 26 6s26-2 26-6z" fill="#fffdfb" ${L}/>${[["#cfe5b4", 43, 21], ["#ffc9d6", 28.5, 18.5], ["#ddccf5", 15, 16]].map(([fill, y, half]) => `<path d="M${32 - half} ${y + 11}c-2.5-1-3.2-3.5-2.5-6 1.8-6.5 9-10.5 ${half + 2.5}-10.5s${half + 0.7} 4 ${half + 2.5} 10.5c.7 2.5 0 5-2.5 6-8 2-${2 * half - 8} 2-${2 * half} 0z" fill="${fill}" ${L}/>`).join("")}<path d="M25.5 19q2-2.8 4 0M34.5 19q2-2.8 4 0M30.5 21.5q1.5 1.8 3 0" fill="none" ${L}/><path d="M32 2v2.5" stroke="#d7385a" stroke-width="2.4" stroke-linecap="round"/>`,
  petals: `<path d="M7 34c0-4 11-6.5 25-6.5S57 30 57 34s-11 6.5-25 6.5S7 38 7 34z" fill="#a8764c" ${L}/>${bloom(22, 28, 0.86, "#cbb2f3")}${bloom(41, 27, 0.92, "#ffc4d2")}${bloom(32, 20, 0.86, "#ffd97a")}<path d="M9 38c12 5 34 5 46 0l-4 18c-.5 2.5-2 4-4.5 4.3-9 1-20 1-29 0-2.5-.3-4-1.8-4.5-4.3z" fill="#e3b57f" ${L}/><path d="M7 33c0 4.5 11 7.5 25 7.5S57 37.5 57 33v3.5c0 4.5-11 7.5-25 7.5S7 41 7 36.5z" fill="#f3d2a2" ${L}/>${put(HEART, 32, 52.5, 0.6, "#d7385a", flat)}<path d="M12 6c5 0 7 3 6 8-5 0-7-3-6-8zM49 5c-4 1-5 4-3.5 7.5C49.5 11.5 50.5 9 49 5z" fill="#ffc4d2" ${L}/>`,
  rhythm: `<path d="M13 4v56M32 4v56M51 4v56" stroke-width="2.6" stroke-linecap="round" stroke="#e0a43a"/><path d="M32 4v56" stroke-width="2.6" stroke-linecap="round" stroke="#d7385a"/><path d="M51 4v56" stroke-width="2.6" stroke-linecap="round" stroke="#a98be0"/>${put(STAR, 13, 22, 0.94, "#f6c04d")}${put(HEART, 32, 44, 1.02, "#d7385a")}${bloom(51, 16, 0.86, "#b397ea")}`,
};

const drawn = (inside) => {
  const html = { __html: inside };
  return function Icon() {
    return h("svg", { viewBox: "0 0 64 64", "aria-hidden": "true", dangerouslySetInnerHTML: html });
  };
};

export const CharmGridIcon = drawn(art.charmGrid);
export const HerbSequenceIcon = drawn(art.herbSequence);
export const LanternIcon = drawn(art.lantern);
export const DrawerIcon = drawn(art.drawer);
export const OddJarIcon = drawn(art.oddJar);
export const StitchIcon = drawn(art.stitch);
export const WordIcon = drawn(art.word);
export const ShadeIcon = drawn(art.shade);
export const ThreeRowIcon = drawn(art.threeRow);
export const PaperPlaneIcon = drawn(art.paperPlane);
export const RedThreadIcon = drawn(art.redThread);
export const BoopIcon = drawn(art.boop);
export const MochiIcon = drawn(art.mochi);
export const PetalsIcon = drawn(art.petals);
export const RhythmIcon = drawn(art.rhythm);
