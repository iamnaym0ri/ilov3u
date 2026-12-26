// Every backdrop, as a place: its sky, its layers from back to front, and the few things in it that live.
// Scene.jsx puts them on the page, atelier/make.mjs draws the same data into the editor's samples and into
// backdrops.css (the ground colours, there before any picture). A sheet is 440 wide; `u` is its unit.
//
//   { night, sky: [[light, dark, %], ...], c: { name: [light, dark] }, low, draw: () => [item, ...], air }
//
// A night place says each colour once: the dark scheme takes it a little deeper.
import { papers } from "./papers.js";
import { rooms } from "./rooms.js";
import { sky } from "./sky.js";
import { town } from "./town.js";
import { water } from "./water.js";
import { wild } from "./wild.js";

export const PLACES = { ...papers, ...sky, ...wild, ...water, ...town, ...rooms };
export const isNight = (key) => Boolean(PLACES[key]?.night);

/** The dark scheme's shade of a night place's colour. */
export function deeper(hex, by = 0.8) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return hex;
  return `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * by).toString(16).padStart(2, "0")).join("")}`;
}
const pick = (colour, dark) => (Array.isArray(colour) ? colour[dark ? 1 : 0] : dark ? deeper(colour) : colour);

const open = new Map();
/** A place in one scheme: `{ key, night, top, low, sky: [[colour, %]], items, air }`, its colours filled in. */
export function placeOf(key, dark = false) {
  const name = PLACES[key] ? key : "lilac";
  const id = `${name} ${dark}`;
  if (!open.has(id)) {
    const place = PLACES[name];
    const ink = (text) => text.replace(/\$([a-z]\w*)/gi, (all, colour) => (place.c[colour] === undefined ? all : pick(place.c[colour], dark)));
    const sky = place.sky.map(([light, night, at]) => (at === undefined ? [dark ? deeper(light) : light, night] : [dark ? night : light, at]));
    open.set(id, {
      key: name,
      night: Boolean(place.night),
      sky,
      top: sky[0][0],
      low: pick(place.low ?? [place.sky.at(-1)[0], sky.at(-1)[0]], dark),
      items: place.draw({ dark }).flat(9).filter(Boolean).map((item, i) => ({ ...item, id: i, art: ink(item.art) })),
      air: place.air ? { ...place.air, ink: place.air.ink.map(ink) } : null,
    });
  }
  return open.get(id);
}
export const skyCss = (sky) => `linear-gradient(180deg, ${sky.map(([colour, at]) => `${colour} ${at}%`).join(", ")})`;

const VIEW = { w: 440, h: 956 };
/** The whole place as one still picture (the editor's samples). */
export function stillOf(key, dark = false, { w = VIEW.w, h = VIEW.h, top = 50 } = {}) {
  const place = placeOf(key, dark);
  const stops = place.sky.map(([colour, at]) => `<stop offset="${at / 100}" stop-color="${colour}"/>`).join("");
  const parts = place.items
    .filter((item) => item.rest !== 0)
    .map((item) => {
      const y = item.at === "top" ? item.y + top : h - item.y - item.h;
      const faint = item.rest === undefined ? "" : ` opacity="${item.rest}"`;
      return `<g transform="translate(${item.x} ${Math.round(y * 10) / 10})"${faint}>${item.art}</g>`;
    });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient></defs><rect width="${w}" height="${h}" fill="url(#sky)"/>${parts.join("")}</svg>`;
}
