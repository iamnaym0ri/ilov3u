// What the things on the shrine are made of. They are drawn, not rendered: every material is four flat
// tones (items.css, `--i-red-1` … `--i-red-4`) and every shape uses them the same way:
//   1  the one small highlight      2  the thing itself
//   3  its shaded side (always lower right: one light, above and a little left)      4  its line
// Only what the eye should land on has soft light in it: a flame and the wax under it, and glass. Those few
// gradients live in one hidden drawing in the page, made once and never taken away.

/** A tone of a material, as a colour: `ink("red", 2)`. */
export const ink = (material, n) => `var(--i-${material}-${n})`;
/** One of the soft fills below: `fx("flame")`. */
export const fx = (name) => `url(#it-${name})`;

const GLOW = "var(--it-glow)";
const WHITE = "var(--it-shine)";
// [offset, colour, opacity]
const SOFT = {
  // the flame: deep at the wick, a pale gold tip
  flame: { box: { x1: 0.5, y1: 1, x2: 0.5, y2: 0 }, stops: [[0, "var(--it-flame-deep)", 0.92], [0.42, "var(--it-flame-mid)", 1], [1, "var(--it-flame-light)", 1]] },
  // light inside wax, just under a flame
  melt: { box: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, "var(--it-melt)", 1], [0.45, "var(--it-melt)", 0.5], [1, "var(--it-melt)", 0]] },
  // a candle beside it: warm light on the left side, or the right, and the bright edge it draws there
  warml: { box: { x1: 0, y1: 0.5, x2: 1, y2: 0.4 }, stops: [[0, GLOW, 0.5], [0.2, GLOW, 0.2], [0.44, GLOW, 0]] },
  warmr: { box: { x1: 1, y1: 0.5, x2: 0, y2: 0.4 }, stops: [[0, GLOW, 0.5], [0.2, GLOW, 0.2], [0.44, GLOW, 0]] },
  riml: { box: { x1: 0, y1: 0.5, x2: 1, y2: 0.4 }, stops: [[0, "var(--it-flame-light)", 1], [0.22, "var(--it-flame-light)", 0.5], [0.44, "var(--it-flame-light)", 0]] },
  rimr: { box: { x1: 1, y1: 0.5, x2: 0, y2: 0.4 }, stops: [[0, "var(--it-flame-light)", 1], [0.22, "var(--it-flame-light)", 0.5], [0.44, "var(--it-flame-light)", 0]] },
  // glass: almost nothing in the middle, light where it turns away
  glass: { box: { x1: 0, y1: 0, x2: 1, y2: 0 }, stops: [[0, WHITE, 0.5], [0.14, WHITE, 0.12], [0.8, WHITE, 0.04], [1, WHITE, 0.34]] },
  firefly: { round: { cx: 0.5, cy: 0.5, r: 0.5 }, stops: [[0, "var(--it-firefly)", 0.95], [0.3, "var(--it-firefly)", 0.5], [0.62, "var(--it-firefly)", 0.14], [1, "var(--it-firefly)", 0]] },
  sky: { box: { x1: 0, y1: 0, x2: 0, y2: 1 }, stops: [[0, "var(--i-night-2)", 1], [1, "var(--i-lilac-3)", 1]] },
};

const NS = "http://www.w3.org/2000/svg";
const HOST = "shrine-materials";

function gradient(doc, id, { box, round, stops }) {
  const node = doc.createElementNS(NS, box ? "linearGradient" : "radialGradient");
  node.setAttribute("id", id);
  for (const [key, value] of Object.entries(box ?? round)) node.setAttribute(key, String(value));
  for (const [offset, colour, opacity = 1] of stops) {
    const stop = doc.createElementNS(NS, "stop");
    stop.setAttribute("offset", String(offset));
    stop.style.setProperty("stop-color", colour);
    if (opacity !== 1) stop.style.setProperty("stop-opacity", String(opacity));
    node.append(stop);
  }
  return node;
}

/** Puts the soft fills in the page, once. Runs when an item's file loads; safe to call again. */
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
  for (const [name, spec] of Object.entries(SOFT)) defs.append(gradient(doc, `it-${name}`, spec));
  svg.append(defs);
  doc.body.append(svg);
}

if (typeof document !== "undefined") {
  ensureMaterials();
  if (!document.body) document.addEventListener("DOMContentLoaded", () => ensureMaterials(), { once: true });
}
