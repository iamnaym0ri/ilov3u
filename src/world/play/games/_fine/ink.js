// Finely drawn things as SVG text, for pictures that are put together from many pieces (look twice, colour by number). A pen keeps the
// gradients of one piece under names of its own, so any number of pieces can lie in one picture: `const p = pen("m3-")`, draw with it,
// then `p.wrap(what was drawn)` puts the gradients in front.
import { deep, f, pale } from "./lines.js";

const stop = (one, i, all) => {
  const [at, c, o] = Array.isArray(one) ? one : [all.length > 1 ? i / (all.length - 1) : 0, one];
  return `<stop offset="${f(at)}" stop-color="${c}"${o == null ? "" : ` stop-opacity="${f(o)}"`}/>`;
};
/** A line: thin inside, a little thicker outside; always with round ends. */
export const line = (d, c, w = 0.6, o = 1, more = "") => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"${o === 1 ? "" : ` stroke-opacity="${o}"`} stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const fill = (d, c, o = 1, more = "") => `<path d="${d}" fill="${c}"${o === 1 ? "" : ` fill-opacity="${o}"`} ${more}/>`;
export const oval = (cx, cy, rx, ry, c, o = 1, more = "") => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${c}"${o === 1 ? "" : ` fill-opacity="${o}"`} ${more}/>`;
export const put = (x, y, art, { r = 0, s = 1, sx = s, o = 1 } = {}) => `<g transform="translate(${f(x)} ${f(y)})${r ? ` rotate(${f(r)})` : ""}${sx !== 1 || s !== 1 ? ` scale(${f(sx)} ${f(s)})` : ""}"${o === 1 ? "" : ` opacity="${o}"`}>${art}</g>`;

export function pen(own) {
  let defs = "";
  let n = 0;
  const grad = (kind, where, stops, more = "") => {
    const id = `${own}${n++}`;
    defs += `<${kind}Gradient id="${id}" gradientUnits="userSpaceOnUse" ${where} ${more}>${stops.map(stop).join("")}</${kind}Gradient>`;
    return `url(#${id})`;
  };
  const p = {
    /** Colours along a line: `p.lin([x1, y1, x2, y2], "#…", "#…", [0.8, "#…", opacity])`. */
    lin: ([x1, y1, x2, y2], ...stops) => grad("linear", `x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"`, stops),
    rad: ([cx, cy, r, fx, fy], ...stops) => grad("radial", `cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"${fx == null ? "" : ` fx="${f(fx)}" fy="${f(fy)}"`}`, stops),
    clip: (d, rule) => { const id = `${own}${n++}`; defs += `<clipPath id="${id}"><path d="${d}"${rule ? ` clip-rule="${rule}"` : ""}/></clipPath>`; return `clip-path="url(#${id})"`; },
    /** Something of one colour with a light and a dark side: from above left unless `to` says otherwise. */
    body: (d, c, to, { w = 0.9, hi = 0.42, lo = 0.3, edge = 0.62, o = 1 } = {}) => `<path d="${d}" fill="${to.length === 4 ? p.lin(to, pale(c, hi), [0.42, c], deep(c, lo)) : p.rad(to, pale(c, hi + 0.12), [0.5, c], deep(c, lo))}" stroke="${deep(c, edge)}" stroke-width="${w}" stroke-linejoin="round"${o === 1 ? "" : ` opacity="${o}"`}/>`,
    /** Light or shade that fades out evenly. */
    soft: (cx, cy, rx, ry, c, o = 1) => { const k = ry / rx, id = `${own}${n++}`; defs += `<radialGradient id="${id}">${[[0, c, o], [0.3, c, o * 0.74], [0.55, c, o * 0.36], [0.8, c, o * 0.09], [1, c, 0]].map(stop).join("")}</radialGradient>`; return `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(rx * k)}" fill="url(#${id})"/>`; },
    /** The shadow of something on what it stands on. */
    under: (cx, cy, rx, ry = rx * 0.2, o = 0.5, c = "#4a1c2c") => p.soft(cx, cy, rx, ry, c, o),
    /** One small thing drawn many times: `const sprig = p.stamp("<path …/>")`, then `sprig(x, y, { r, s, o })` wherever it goes. */
    stamp: (art) => { const id = `${own}${n++}`; defs += `<g id="${id}">${art}</g>`; return (x, y, { r = 0, s = 1, sx = s, o = 1 } = {}) => `<use href="#${id}" transform="translate(${f(x)} ${f(y)})${r ? ` rotate(${f(r)})` : ""}${sx !== 1 || s !== 1 ? ` scale(${f(sx)} ${f(s)})` : ""}"${o === 1 ? "" : ` opacity="${f(o)}"`}/>`; },
    /** A weave or a print that repeats, as a paint: `w` by `h` of it. */
    tile: (w, h, art, turn = 0) => { const id = `${own}${n++}`; defs += `<pattern id="${id}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"${turn ? ` patternTransform="rotate(${turn})"` : ""}>${art}</pattern>`; return `url(#${id})`; },
    wrap: (art) => (defs ? `<defs>${defs}</defs>${art}` : art),
  };
  return p;
}
