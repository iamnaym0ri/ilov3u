// What the things on the shrine are made of. Every drawn item (candles.jsx, gifts.jsx) is filled with
// these shared gradients, so wax, brass, porcelain, petals and paper look the same wherever they turn up
// and all of it is lit from one side: from above and a little to the left. Five tones each (items.css
// `--it-gold-1` … `--it-gold-5`, light to deep), four ways of turning them into a form:
//   v  from above down      h  a standing cylinder      s  a ball      d  across, top left to bottom right
// The gradients live in one hidden drawing in the page, made once and never taken away, so an item is
// only its shapes: cheap to draw, and nothing to load when it appears.

export const RAMPS = ["wax", "lavender", "rosewax", "gold", "ruby", "leaf", "petal", "satin", "butter", "paper", "china", "milk", "wood", "tea", "yarn", "shell", "pumpkin", "sponge", "ice", "plum"];

/** A tone of a material, as a colour: `tone("gold", 2)`. */
export const tone = (ramp, n) => `var(--it-${ramp}-${n})`;
/** A material turned into a form, as a fill: `mat("gold", "s")`. */
export const mat = (ramp, form = "d") => `url(#it-${ramp}-${form})`;
/** One of the special fills below: `fx("glass")`. */
export const fx = (name) => `url(#it-${name})`;

const FORMS = {
  v: { box: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, 1], [0.34, 2], [0.72, 3], [1, 4]] },
  h: { box: { x1: 0, y1: 0, x2: 1, y2: 0 }, stops: [[0, 3], [0.12, 2], [0.3, 1], [0.54, 2], [0.8, 3], [1, 4]] },
  s: { round: { cx: 0.42, cy: 0.38, r: 0.66, fx: 0.3, fy: 0.22 }, stops: [[0, 1], [0.28, 2], [0.62, 3], [0.9, 4], [1, 5]] },
  d: { box: { x1: 0.1, y1: 0, x2: 0.9, y2: 1 }, stops: [[0, 1], [0.36, 2], [0.72, 3], [1, 4]] },
};

// The rest: light, glass and shadow. [offset, colour, opacity]
const GLOW = "var(--it-glow)";
const DEEP = "var(--it-shadow)";
const WHITE = "var(--it-shine)";
const SPECIAL = {
  // the flame: blue at the wick, orange, then a pale gold tip that thins out
  flame: { box: { x1: 0.5, y1: 1, x2: 0.5, y2: 0 }, stops: [[0, "var(--it-flame-blue)", 0.12], [0.1, "var(--it-flame-deep)", 0.6], [0.34, "var(--it-flame-mid)", 0.96], [0.66, "var(--it-flame-light)", 1], [1, "var(--it-flame-mid)", 0.82]] },
  flamecore: { round: { cx: 0.5, cy: 0.62, r: 0.56 }, stops: [[0, "var(--it-flame-white)", 1], [0.5, "var(--it-flame-light)", 0.92], [1, "var(--it-flame-light)", 0]] },
  // light inside wax, just under a flame
  inglow: { box: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, GLOW, 0.92], [0.4, GLOW, 0.42], [1, GLOW, 0]] },
  inviolet: { box: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, "var(--it-melt-violet)", 1], [0.42, "var(--it-melt-violet)", 0.5], [1, "var(--it-melt-violet)", 0]] },
  // a soft round of light; a contact shadow
  halo: { round: { cx: 0.5, cy: 0.5, r: 0.5 }, stops: [[0, GLOW, 1], [0.18, GLOW, 0.66], [0.42, GLOW, 0.28], [0.7, GLOW, 0.08], [1, GLOW, 0]] },
  contact: { round: { cx: 0.5, cy: 0.5, r: 0.5 }, stops: [[0, DEEP, 0.62], [0.4, DEEP, 0.42], [0.74, DEEP, 0.12], [1, DEEP, 0]] },
  // a candle beside it: warm light on the left side, or the right
  warml: { box: { x1: 0, y1: 0.5, x2: 1, y2: 0.4 }, stops: [[0, GLOW, 0.95], [0.16, GLOW, 0.5], [0.42, GLOW, 0.12], [0.62, GLOW, 0]] },
  warmr: { box: { x1: 1, y1: 0.5, x2: 0, y2: 0.4 }, stops: [[0, GLOW, 0.95], [0.16, GLOW, 0.5], [0.42, GLOW, 0.12], [0.62, GLOW, 0]] },
  // glass: almost nothing in the middle, light at the edges
  glass: { box: { x1: 0, y1: 0, x2: 1, y2: 0 }, stops: [[0, WHITE, 0.62], [0.09, WHITE, 0.16], [0.3, WHITE, 0.1], [0.72, WHITE, 0.04], [0.9, WHITE, 0.22], [1, WHITE, 0.5]] },
  sheen: { box: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, WHITE, 0.95], [1, WHITE, 0]] },
  sheenh: { box: { x1: 0, y1: 0, x2: 1, y2: 0 }, stops: [[0, WHITE, 0.9], [1, WHITE, 0]] },
  shade: { box: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, DEEP, 0], [1, DEEP, 0.4]] },
  shadeh: { box: { x1: 0, y1: 0, x2: 1, y2: 0 }, stops: [[0, DEEP, 0], [0.55, DEEP, 0], [1, DEEP, 0.36]] },
  steam: { box: { x1: 0, y1: 1, x2: 0, y2: 0 }, stops: [[0, "var(--it-steam)", 0], [0.3, "var(--it-steam)", 0.85], [0.7, "var(--it-steam)", 0.5], [1, "var(--it-steam)", 0]] },
  dusk: { box: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, "var(--it-dusk)", 0.3], [0.5, "var(--it-dusk)", 0.62], [1, "var(--it-dusk)", 0.8]] },
  globe: { box: { x1: 0.3, y1: 0, x2: 0.7, y2: 1 }, stops: [[0, "var(--it-sky-1)", 1], [0.7, "var(--it-sky-2)", 1], [1, "var(--it-sky-3)", 1]] },
  firefly: { round: { cx: 0.5, cy: 0.5, r: 0.5 }, stops: [[0, "var(--it-firefly)", 1], [0.24, "var(--it-firefly)", 0.62], [0.55, "var(--it-firefly)", 0.2], [1, "var(--it-firefly)", 0]] },
  pearl: { round: { cx: 0.46, cy: 0.44, r: 0.62, fx: 0.34, fy: 0.28 }, stops: [[0, WHITE, 1], [0.3, "var(--it-china-1)", 1], [0.62, "var(--it-petal-2)", 1], [0.84, "var(--it-lavender-2)", 1], [1, "var(--it-china-4)", 1]] },
};

const NS = "http://www.w3.org/2000/svg";
const HOST = "shrine-materials";

function gradient(doc, id, { box, round, stops }, colourOf) {
  const node = doc.createElementNS(NS, box ? "linearGradient" : "radialGradient");
  node.setAttribute("id", id);
  for (const [key, value] of Object.entries(box ?? round)) node.setAttribute(key, String(value));
  for (const [offset, colour, opacity = 1] of stops) {
    const stop = doc.createElementNS(NS, "stop");
    stop.setAttribute("offset", String(offset));
    stop.style.setProperty("stop-color", colourOf(colour));
    if (opacity !== 1) stop.style.setProperty("stop-opacity", String(opacity));
    node.append(stop);
  }
  return node;
}

/** Puts the materials in the page, once. Runs when an item's file loads; safe to call again. */
export function ensureMaterials(doc = globalThis.document) {
  if (!doc?.body || doc.getElementById(HOST)) return;
  const svg = doc.createElementNS(NS, "svg");
  svg.setAttribute("id", HOST);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  // Not display:none: some engines then leave every shape that uses these empty.
  svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
  const defs = doc.createElementNS(NS, "defs");
  for (const ramp of RAMPS) for (const [form, spec] of Object.entries(FORMS)) defs.append(gradient(doc, `it-${ramp}-${form}`, spec, (n) => tone(ramp, n)));
  for (const [name, spec] of Object.entries(SPECIAL)) defs.append(gradient(doc, `it-${name}`, spec, (colour) => colour));
  svg.append(defs);
  doc.body.append(svg);
}

if (typeof document !== "undefined") {
  ensureMaterials();
  if (!document.body) document.addEventListener("DOMContentLoaded", () => ensureMaterials(), { once: true });
}
