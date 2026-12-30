// "look twice": four little places, re-coloured and re-arranged every round, and the rules that
// pick five differences between the two copies. Written for this site; pure (tested).
import { seeded, shuffle } from "../_shared/rng.js";
import { ASYMMETRIC, COLOURS, FOOT, RADIUS, VARIANTS, drawItem } from "./drawings.js";
import { PLACES } from "./places.js";

export const WIDTH = 360;
export const HEIGHT = 260;
export const DIFFERENCES = 5;
export const TAP_SLACK = 16; // a tap this far outside a drawing still counts

const SOFT = ["lilac", "pink", "peach", "butter", "mint", "sky", "coral", "teal"];
const ALL = Object.keys(COLOURS);

// Items: [type, x, y, scale, colours (one or a list), extra options]. `hung`: it hangs on a thread this long. What they stand on and
// hang from is painted in places.js.
const SCENES = [
  {
    id: "room",
    title: "a cosy room",
    items: [
      ["window", 68, 72, 1, "cream", { gone: false, size: false, variants: [0, 1] }],
      ["frame", 196, 44, 0.9, ["pink", "lilac", "sky", "butter"]],
      ["frame", 246, 48, 0.72, ["mint", "peach", "lilac"]],
      ["clock", 318, 42, 1, ["sky", "pink", "butter", "mint"]],
      ["bow", 196, 18, 0.9, ["rose", "plum", "sky"]],
      ["jar", 170, 80, 1, SOFT],
      ["books", 214, 82, 0.95, ["plum", "rose", "teal", "coral"]],
      ["plant", 272, 74, 0.95, ["peach", "sky", "lilac", "coral"]],
      ["lamp", 324, 168, 1.1, ["butter", "pink", "lilac", "mint"]],
      ["cushion", 112, 214, 1.15, ["pink", "lilac", "sky", "butter"], { size: false }],
      ["cat", 112, 190, 1, ["peach", "grey", "cream", "butter"]],
      ["yarn", 196, 228, 1, ["sky", "pink", "mint", "lilac"]],
      ["cup", 258, 186, 0.95, ["mint", "pink", "sky", "butter"]],
      ["star", 26, 150, 1, ["butter", "pink", "sky"], { hung: 43 }],
      ["heart", 140, 140, 0.9, ["pink", "rose", "lilac"], { hung: 35 }],
      ["plant", 30, 212, 1.05, ["coral", "teal", "butter", "lilac"]],
    ],
  },
  {
    id: "garden",
    title: "the herb garden",
    items: [
      ["sun", 312, 40, 1, ["butter", "peach"]],
      ["cloud", 78, 38, 1, ["cream", "sky", "pink"]],
      ["cloud", 196, 26, 0.75, ["cream", "lilac", "sky"]],
      ["bird", 148, 76, 1, ["sky", "pink", "butter", "coral"]],
      ["butterfly", 252, 92, 1, ["pink", "lilac", "butter", "sky"]],
      ["butterfly", 56, 112, 0.85, ["coral", "teal", "lilac"]],
      ["plant", 50, 204, 1.15, ["peach", "coral", "sky"]],
      ["plant", 104, 214, 0.95, ["lilac", "pink", "teal"]],
      ["can", 166, 214, 1, ["sky", "mint", "pink", "butter"]],
      ["flower", 214, 202, 1, ["pink", "lilac", "butter", "coral"]],
      ["flower", 240, 212, 0.9, ["butter", "sky", "pink"]],
      ["flower", 264, 198, 1.05, ["lilac", "coral", "peach"]],
      ["plant", 314, 206, 1.15, ["teal", "butter", "lilac"]],
      ["mushroom", 22, 240, 0.95, ["rose", "peach", "lilac"]],
      ["snail", 330, 244, 1, ["peach", "pink", "lilac"]],
      ["heart", 120, 140, 0.8, ["pink", "rose"], { hung: 12 }],
    ],
  },
  {
    id: "market",
    title: "the night market",
    items: [
      ["moon", 316, 38, 1.1, ["butter", "cream", "peach"]],
      ["star", 42, 30, 1, ["butter", "cream", "pink"]],
      ["star", 210, 24, 0.95, ["butter", "sky", "pink"]],
      ["lantern", 54, 66, 0.85, ["pink", "peach", "coral", "butter"]],
      ["lantern", 118, 73, 0.85, ["lilac", "peach", "butter"]],
      ["lantern", 182, 76, 0.85, ["coral", "pink", "teal"]],
      ["lantern", 246, 73, 0.85, ["butter", "lilac", "pink"]],
      ["lantern", 306, 66, 0.85, ["peach", "sky", "coral"]],
      ["cupcake", 42, 134, 1, ["pink", "lilac", "mint", "butter"]],
      ["cupcake", 76, 134, 1, ["sky", "peach", "pink"]],
      ["macaron", 116, 140, 1, ["mint", "pink", "lilac", "butter"]],
      ["jar", 146, 134, 1, SOFT],
      ["teapot", 228, 131, 0.8, ["mint", "sky", "pink", "lilac"]],
      ["cup", 272, 138, 0.9, ["pink", "butter", "teal"]],
      ["cup", 308, 138, 0.9, ["lilac", "coral", "mint"]],
      ["cat", 178, 226, 1, ["grey", "cream", "peach"]],
      ["balloon", 336, 170, 0.9, ["pink", "lilac", "sky", "butter"], { size: false }],
    ],
  },
  {
    id: "tea",
    title: "a tea party",
    items: [
      ["flag", 30, 28, 1, ["pink", "lilac", "sky"]],
      ["flag", 78, 32, 1, ["butter", "mint", "peach"]],
      ["flag", 128, 31, 1, ["lilac", "coral", "pink"]],
      ["flag", 230, 30, 1, ["sky", "pink", "butter"]],
      ["flag", 280, 34, 1, ["mint", "lilac", "coral"]],
      ["flag", 330, 36, 1, ["peach", "pink", "sky"]],
      ["clock", 54, 92, 1, ["lilac", "sky", "butter"]],
      ["frame", 306, 92, 0.85, ["pink", "mint", "lilac"]],
      ["heart", 180, 78, 1.1, ["pink", "rose", "lilac"], { hung: 61 }],
      ["teapot", 180, 136, 1.25, ["sky", "mint", "pink", "lilac"]],
      ["cup", 104, 150, 1, ["pink", "butter", "lilac"]],
      ["cup", 256, 150, 1, ["mint", "sky", "coral"]],
      ["cupcake", 48, 148, 1.05, ["pink", "lilac", "butter"]],
      ["cupcake", 312, 148, 1.05, ["mint", "peach", "sky"]],
      ["macaron", 130, 196, 1, ["pink", "mint", "lilac"]],
      ["macaron", 160, 204, 1, ["butter", "sky", "coral"]],
      ["vase", 236, 200, 1.1, ["sky", "lilac", "teal"]],
      ["candle", 300, 210, 1.1, ["pink", "butter", "lilac"]],
      ["bow", 60, 222, 1, ["rose", "plum", "teal"]],
    ],
  },
];

export const SCENE_IDS = SCENES.map((scene) => scene.id);
export const sceneTitle = (id) => SCENES.find((scene) => scene.id === id)?.title ?? "";

const radiusOf = (item) => RADIUS[item.type] * item.s;

/** This round's version of a scene: colours and looks picked, small things nudged. */
export function dressScene(sceneIndex, random) {
  const scene = SCENES[sceneIndex % SCENES.length];
  const items = scene.items.map(([type, x, y, s, colours, options = {}], i) => {
    const colour = Array.isArray(colours) ? colours[Math.floor(random() * colours.length)] : colours;
    const variants = options.variants ?? (VARIANTS[type] ? Array.from({ length: VARIANTS[type] }, (_, k) => k) : [0]);
    const small = RADIUS[type] * s < 24;
    return {
      id: `${scene.id}-${i}`,
      type,
      x: x + (small ? Math.round((random() - 0.5) * 8) : 0),
      y: y + (small ? Math.round((random() - 0.5) * 6) : 0),
      s,
      r: 0,
      flip: ASYMMETRIC.has(type) && type !== "window" && random() < 0.3,
      colour,
      colours: Array.isArray(colours) ? colours : [colours],
      variant: variants[Math.floor(random() * variants.length)],
      variants,
      options,
    };
  });
  return { scene, items };
}

function changesFor(item) {
  const kinds = [];
  if (item.options.colour !== false) kinds.push("colour");
  if (item.options.gone !== false) kinds.push("gone");
  if (ASYMMETRIC.has(item.type) && item.options.flip !== false && item.type !== "window") kinds.push("flip");
  if (item.options.size !== false) kinds.push("size");
  if (item.variants.length > 1) kinds.push("look");
  return kinds;
}

function alter(item, kind, random) {
  switch (kind) {
    case "colour": {
      // A clearly different colour: from its own list if it has one, else any soft one.
      const pool = (item.colours.length > 1 ? item.colours : ALL).filter((c) => c !== item.colour);
      const fallback = ALL.filter((c) => c !== item.colour);
      const list = pool.length ? pool : fallback;
      return { ...item, colour: list[Math.floor(random() * list.length)] };
    }
    case "gone":
      return null;
    case "flip":
      return { ...item, flip: !item.flip };
    case "size":
      // (`home`: how large it was, so it still stands on the same spot, or hangs from it.)
      return { ...item, s: item.s * (radiusOf(item) > 18 ? 0.66 : 1.45), home: item.s };
    case "look": {
      const others = item.variants.filter((v) => v !== item.variant);
      return { ...item, variant: others[Math.floor(random() * others.length)] };
    }
    default:
      return item;
  }
}

/**
 * Round `n` (0-based): a scene, two copies of it ("top" and "bottom") and the five things that
 * differ. Each difference lives in one copy or the other, and no two sit on top of each other.
 */
export function buildRound(n) {
  const random = seeded(Math.imul(n + 1, 2654435761) ^ 0x5bd1e995);
  const { scene, items } = dressScene(n % SCENES.length, random);
  const chosen = [];
  const usedKinds = {};
  for (const item of shuffle(items, random)) {
    if (chosen.length >= DIFFERENCES) break;
    const kinds = changesFor(item);
    if (!kinds.length) continue;
    const r = radiusOf(item);
    if (chosen.some((other) => Math.hypot(other.item.x - item.x, other.item.y - item.y) < r + other.r + 6)) continue;
    // Prefer a kind of change partner A hasn't seen much of this round.
    const ordered = shuffle(kinds, random).sort((a, b) => (usedKinds[a] ?? 0) - (usedKinds[b] ?? 0));
    const kind = ordered[0];
    usedKinds[kind] = (usedKinds[kind] ?? 0) + 1;
    const changed = alter(item, kind, random);
    const reach = Math.max(r, changed ? radiusOf(changed) : 0);
    chosen.push({ item, kind, changed, side: random() < 0.5 ? "top" : "bottom", r: reach });
  }
  const top = [], bottom = [];
  for (const item of items) {
    const diff = chosen.find((c) => c.item.id === item.id);
    if (!diff) {
      top.push(item);
      bottom.push(item);
      continue;
    }
    const altered = diff.changed;
    if (diff.side === "top") {
      if (altered) top.push(altered);
      bottom.push(item);
    } else {
      top.push(item);
      if (altered) bottom.push(altered);
    }
  }
  return {
    n,
    scene: scene.id,
    title: scene.title,
    top,
    bottom,
    // (`y` is where a tap counts; `ring` where the pencil goes round: a larger cup reaches up from its saucer, not down.)
    diffs: chosen.map((c) => ({ id: c.item.id, kind: c.kind, side: c.side, x: c.item.x, y: c.item.y, r: c.r, ring: c.item.y + (c.kind === "size" ? ((FOOT[c.item.type] ?? 0) * (c.item.s - c.changed.s)) / 2 : 0) })),
  };
}

/** Which difference (not yet found) a tap at scene point (x, y) lands on, or null. */
export function hitTest(round, found, x, y) {
  let best = null;
  let bestDistance = Infinity;
  for (const diff of round.diffs) {
    if (found.includes(diff.id)) continue;
    const d = Math.hypot(diff.x - x, diff.y - y);
    if (d <= diff.r + TAP_SLACK && d < bestDistance) {
      best = diff.id;
      bestDistance = d;
    }
  }
  return best;
}

/** All that's in a picture, back to front, as SVG text (its frame: `sheet`, or paint.jsx, which makes a finished picture of it). */
const inside = (scene, items) => `${PLACES[scene.id]()}${items.map((item) => drawItem(item, `${item.id}-`)).join("")}`;
const sheet = (svg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH * 2}" height="${HEIGHT * 2}">${svg}</svg>`;

export const sceneArt = (round, side) => inside(SCENES.find((each) => each.id === round.scene), side === "top" ? round.top : round.bottom);
export const sceneSvg = (round, side) => sheet(sceneArt(round, side));

export const svgUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** A finished, undisturbed picture of a scene (the slide puzzle's own pictures use these). `art`: without its frame, for paint.jsx. */
export function scenePicture(sceneIndex, seed = 1) {
  const { scene, items } = dressScene(sceneIndex, seeded(seed));
  const art = () => inside(scene, items);
  return { id: `scene-${scene.id}`, title: scene.title, art, get svg() { return sheet(art()); } };
}
