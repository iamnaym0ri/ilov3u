// Colour club (phase 7b): one of you mixes a colour from the six paints, drop by drop, and names it
// ("the sea at six"); the other sees the colour and mixes their own to match it, by eye, in up to
// three tries. The name is a sealed `play` item (part "colour"). The server keeps the maker's drops
// to score each try (how close the two colours are, 0 to 100) and shows them only at the end.
import { illegal } from "./kit.js";
import { madeItem, madeView, receiverOnly, roles } from "./gift.js";

/** The six paints (the app's own). */
export const PAINTS = Object.freeze([
  Object.freeze({ id: "rose", hex: "#e86a92" }),
  Object.freeze({ id: "marigold", hex: "#f4b93e" }),
  Object.freeze({ id: "sky", hex: "#4f9fd8" }),
  Object.freeze({ id: "moss", hex: "#5f9a4f" }),
  Object.freeze({ id: "milk", hex: "#fbf7ee" }),
  Object.freeze({ id: "ink", hex: "#2d2640" }),
]);
export const DROPS_MAX = 6;
export const TRIES = 3;
/** A try this close or closer finishes it at once. */
export const PERFECT = 96;

/** Drops of each paint, checked: six whole numbers 0…DROPS_MAX, at least one drop. */
export function cleanDrops(drops) {
  if (!Array.isArray(drops) || drops.length !== PAINTS.length || drops.some((n) => !Number.isInteger(n) || n < 0 || n > DROPS_MAX) || drops.every((n) => n === 0))
    illegal("a colour is a few drops of the six paints ♡");
  return [...drops];
}

const channels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const fromLinear = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

/** The colour the drops make: a weighted mix of the paints in linear light, as #rrggbb. */
export function mixDrops(drops) {
  const total = drops.reduce((sum, n) => sum + n, 0);
  if (!total) return "#ffffff";
  const linear = [0, 0, 0];
  drops.forEach((n, i) => channels(PAINTS[i].hex).forEach((c, k) => (linear[k] += (toLinear(c) * n) / total)));
  return `#${linear.map((c) => Math.round(Math.min(1, Math.max(0, fromLinear(c))) * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** CIE L*a*b* of a #rrggbb (D65). */
function lab(hex) {
  const [r, g, b] = channels(hex).map(toLinear);
  const xyz = [(0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, 0.2126 * r + 0.7152 * g + 0.0722 * b, (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883];
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const [fx, fy, fz] = xyz.map(f);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** How close two colours look, 0…100 (100: the same; ΔE*76 of 50 or more: 0). */
export function closeness(a, b) {
  const [l1, a1, b1] = lab(a);
  const [l2, a2, b2] = lab(b);
  const delta = Math.hypot(l1 - l2, a1 - a2, b1 - b2);
  return Math.max(0, Math.min(100, Math.round(100 - delta * 2)));
}

export default {
  id: "colour-club",
  kind: "fun",
  made: true,
  title: "colour club",
  best: "high",
  part: "colour",
  setup({ starter, options }) {
    const drops = cleanDrops(options?.drops);
    return { ...roles(starter), item: madeItem(options, "your colour’s name"), phase: "sent", target: mixDrops(drops), tries: [], private: { drops } };
  },
  sealedOptions: (options) => (options?.item ? [options.item] : []),
  turn: (state) => (state.phase === "sent" ? state.receiver : null),
  move(state, { seat, move }) {
    receiverOnly(state, seat);
    if (move?.type !== "mix") illegal("that isn’t a colour club move");
    const drops = cleanDrops(move.drops);
    const colour = mixDrops(drops);
    const score = closeness(colour, state.target);
    const tries = [...state.tries, { drops, colour, score }];
    if (score < PERFECT && tries.length < TRIES) return { state: { ...state, tries } };
    const best = Math.max(...tries.map((t) => t.score));
    return { state: { ...state, tries, phase: "done" }, done: { score: best, won: best >= 80, tries: tries.length } };
  },
  view: madeView,
};
