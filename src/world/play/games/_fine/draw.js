// What finely drawn things need as elements (painted by _solo/paint.jsx): gradients, and light that falls off without a blur filter.
// The colours, lines and numbers are in lines.js.
import { createElement as h } from "react";
import { f } from "./lines.js";
export * from "./lines.js";

/** `stops`: [[offset, colour, opacity?], …] */
const stops = (list) => list.map(([at, c, o], i) => h("stop", { key: i, offset: at, stopColor: c, stopOpacity: o }));
/** Along a line in the drawing's own units: `Lin("wood", [x1, y1, x2, y2], stops)`. */
export const Lin = (id, [x1, y1, x2, y2], list, more) => h("linearGradient", { key: id, id, gradientUnits: "userSpaceOnUse", x1, y1, x2, y2, ...more }, stops(list));
/** From a point outwards. `more`: { fx, fy, gradientTransform }. */
export const Rad = (id, [cx, cy, r], list, more) => h("radialGradient", { key: id, id, gradientUnits: "userSpaceOnUse", cx, cy, r, ...more }, stops(list));
/** In the box of whatever it fills. */
export const LinB = (id, [x1, y1, x2, y2], list) => h("linearGradient", { key: id, id, x1, y1, x2, y2 }, stops(list));
export const RadB = (id, [cx, cy, r], list, more) => h("radialGradient", { key: id, id, cx, cy, r, ...more }, stops(list));
/** Light or shade that fades out evenly (needs `Soft` in the defs: `softly("glow", "#fff")`). */
export const softly = (id, c, o = 1) => RadB(id, [0.5, 0.5, 0.5], [[0, c, o], [0.25, c, 0.78 * o], [0.5, c, 0.4 * o], [0.75, c, 0.12 * o], [1, c, 0]]);
/** The shadow under something, on what it stands on: an ellipse that fades. */
export const under = (id, cx, cy, rx, ry, o = 1) => h("ellipse", { cx, cy, rx, ry, fill: `url(#${id})`, opacity: o });
/** A soft edge without a filter: the same outline a few times, thinner each time. */
export const haze = (d, c, w, o = 0.3, n = 5, more) => Array.from({ length: n }, (_, i) => h("path", { key: i, d, fill: "none", stroke: c, strokeWidth: f((w * (n - i)) / n), strokeOpacity: f((1.6 * o) / n), strokeLinejoin: "round", strokeLinecap: "round", ...more }));
