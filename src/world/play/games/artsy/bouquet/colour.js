// Tiny colour helpers for shading: every tone of a flower is mixed from its own colour, so each colour choice shades itself.
const parse = (hex) => {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, (x) => x + x) : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const hex = (rgb) => `#${rgb.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, "0")).join("")}`;

export function mix(a, b, t) {
  const x = parse(a), y = parse(b);
  return hex(x.map((v, i) => v + (y[i] - v) * t));
}
export const deep = (c, t = 0.3) => mix(c, "#5d2f74", t);
export const light = (c, t = 0.5) => mix(c, "#ffffff", t);

// Where the shadows of a colour go: pink to raspberry, yellow to amber, violet to indigo, white to lilac or peach. Never to grey.
const DUSK = [[0, "#a01236"], [16, "#b5341f"], [38, "#bd5a17"], [52, "#b96a12"], [75, "#6f7a1c"], [100, "#3d6b2f"], [135, "#28583f"], [170, "#1d5a5e"], [215, "#33439a"], [250, "#46309a"], [280, "#5f2590"], [308, "#86196f"], [326, "#a01458"], [340, "#a0124a"], [360, "#a01236"]];
const known = new Map();
/** The deepest shadow of a colour, and how pale it is (0 … 1: white). */
function dusk(c) {
  if (known.has(c)) return known.get(c);
  const [r, g, b] = parse(c), most = Math.max(r, g, b), least = Math.min(r, g, b), span = most - least || 1;
  const hue = (((most === r ? ((g - b) / span) % 6 : most === g ? (b - r) / span + 2 : (r - g) / span + 4) * 60) + 360) % 360;
  const i = Math.max(1, DUSK.findIndex(([h]) => h >= hue)), [h0, c0] = DUSK[i - 1], [h1, c1] = DUSK[i];
  const pale = Math.min(1, Math.max(0, (least - 205) / 40));
  const soft = r >= b + 6 ? "#cc8f7c" : "#8f78bb"; // (a warm white, a cool one)
  const one = [mix(mix(c0, c1, (hue - h0) / (h1 - h0 || 1)), soft, pale * 0.86), pale];
  known.set(c, one);
  return one;
}
/** The colour in shadow: `t` 0 … 1. */
export function shade(c, t) {
  const [to, pale] = dusk(c);
  return mix(c, to, Math.min(1, Math.max(0, t * (1 - pale * 0.3))));
}
/** The line round something of this colour: a deep tone of its own. */
export function inkOf(c) {
  const [to, pale] = dusk(c);
  return mix(to, "#3b1034", 0.24 - pale * 0.1);
}
/** The colour under light: 0 (deep in the flower) … 0.62 (as it is) … 1 (full light). */
export const lit = (c, i) => (i >= 0.62 ? light(c, Math.min(0.75, (i - 0.62) * 1.75)) : shade(c, (0.62 - i) * 1.25));
