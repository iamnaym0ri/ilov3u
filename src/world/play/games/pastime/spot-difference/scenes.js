// "look twice": four little places, re-coloured and re-arranged every round, and the rules that
// pick five differences between the two copies. Written for this site; pure (tested).
import { seeded, shuffle } from "../_shared/rng.js";
import { ASYMMETRIC, COLOURS, RADIUS, VARIANTS, drawItem } from "./drawings.js";

export const WIDTH = 360;
export const HEIGHT = 260;
export const DIFFERENCES = 5;
export const TAP_SLACK = 16; // a tap this far outside a drawing still counts

const SOFT = ["lilac", "pink", "peach", "butter", "mint", "sky", "coral", "teal"];
const ALL = Object.keys(COLOURS);

// Items: [type, x, y, scale, colours (one or a list), extra options].
const SCENES = [
  {
    id: "room",
    title: "a cosy room",
    background: () => `
      <rect width="360" height="192" fill="#fdeacb"/>
      <path d="${Array.from({ length: 13 }, (_, i) => `M${i * 30 + 1} 0V192`).join("")}" stroke="#f8dcb2" stroke-width="11"/>
      <rect y="178" width="360" height="12" fill="#fff8ea"/><path d="M0 178H360M0 190H360" stroke="#46152a" stroke-width="2"/>
      <rect y="191" width="360" height="70" fill="#d9a674"/>
      <path d="M0 212H360M0 236H360M58 191V212M176 191V212M300 191V212M118 212V236M246 212V236M40 236V260M190 236V260M318 236V260" stroke="#b5804f" stroke-width="2"/>
      <path d="M160 208C232 208 286 217 286 232S232 256 160 256 34 247 34 232 88 208 160 208Z" fill="#e8708a" stroke="#46152a" stroke-width="2"/>
      <path d="M160 215C220 215 264 222 264 232S220 249 160 249 56 242 56 232 100 215 160 215Z" fill="none" stroke="#fde3cf" stroke-width="3"/>
      <path d="M172 102 178 112M288 102 282 112" stroke="#46152a" stroke-width="3" stroke-linecap="round"/>
      <path d="M148 94H312V101.500H148Z" fill="#c58c58" stroke="#46152a" stroke-width="2" stroke-linejoin="round"/>
      <path d="M242 202 238 230M274 202 278 230" stroke="#46152a" stroke-width="5" stroke-linecap="round"/><path d="M242 202 238 230M274 202 278 230" stroke="#c58c58" stroke-width="1.800" stroke-linecap="round"/>
      <path d="M232 196H284V203H232Z" fill="#c58c58" stroke="#46152a" stroke-width="2" stroke-linejoin="round"/>`,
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
      ["star", 26, 150, 1, ["butter", "pink", "sky"]],
      ["heart", 140, 140, 0.9, ["pink", "rose", "lilac"]],
      ["plant", 30, 212, 1.05, ["coral", "teal", "butter", "lilac"]],
    ],
  },
  {
    id: "garden",
    title: "the herb garden",
    background: () => `
      <defs><linearGradient id="g-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe0fb"/><stop offset="1" stop-color="#f3f3e4"/></linearGradient></defs>
      <rect width="360" height="176" fill="url(#g-sky)"/>
      <path d="M0 122C40 96 96 98 138 118S246 92 296 100 344 112 360 108V180H0Z" fill="#bfe0a4"/><path d="M0 146C60 124 120 134 176 146S300 130 360 140V180H0Z" fill="#a3d18c"/>
      ${Array.from({ length: 15 }, (_, i) => `<path d="M${i * 25 + 4} 184V136C${i * 25 + 4} 134 ${i * 25 + 10} 127 ${i * 25 + 12} 127S${i * 25 + 20} 134 ${i * 25 + 20} 136V184Z" fill="#fffaf0" stroke="#46152a" stroke-width="2" stroke-linejoin="round"/>`).join("")}
      <path d="M0 145H360V151.500H0ZM0 167H360V173.500H0Z" fill="#fffaf0" stroke="#46152a" stroke-width="2"/>
      <path d="M0 184C60 176 130 182 190 179S310 183 360 178V260H0Z" fill="#86c274"/><path d="M0 184C60 176 130 182 190 179S310 183 360 178" fill="none" stroke="#3f7a45" stroke-width="2"/>
      ${Array.from({ length: 24 }, (_, i) => `<path d="M${(i * 37) % 360 + 6} ${200 + ((i * 53) % 56)}l2.500-6 2 5 3-4" fill="none" stroke="#5b9a55" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round"/>`).join("")}`,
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
      ["heart", 120, 140, 0.8, ["pink", "rose"]],
    ],
  },
  {
    id: "market",
    title: "the night market",
    background: () => `
      <defs><linearGradient id="m-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a63b8"/><stop offset=".55" stop-color="#b38ac4"/><stop offset="1" stop-color="#f3a9a0"/></linearGradient></defs>
      <rect width="360" height="200" fill="url(#m-sky)"/>
      <path d="M0 108 26 84 52 108V96H78V122L104 100 130 122V88H168V112L196 86 224 112V98H262V120L290 94 318 120V104H360V200H0Z" fill="#7a64ab" opacity=".75"/>
      <rect y="196" width="360" height="64" fill="#a688bd"/>
      <path d="M0 212C90 208 270 208 360 212M0 234C90 229 270 229 360 234M50 197 40 211M120 197 116 210M190 197 190 209M260 197 266 210M322 197 332 211M20 212 6 234M92 211 84 231M164 210 162 230M238 210 244 231M306 211 320 233" fill="none" stroke="#8d6fa8" stroke-width="2"/>
      <path d="M0 196H360" stroke="#46152a" stroke-width="2"/>
      <path d="M10 40Q180 80 350 40" fill="none" stroke="#46152a" stroke-width="1.800"/>
      ${[0, 1].map((k) => {
        const x = 14 + k * 178;
        return `<path d="M${x + 6} 112V150M${x + 148} 112V150" stroke="#46152a" stroke-width="6"/><path d="M${x + 6} 112V150M${x + 148} 112V150" stroke="#c58c58" stroke-width="2.400"/>
        <rect x="${x}" y="150" width="154" height="50" rx="3" fill="#dcaa74" stroke="#46152a" stroke-width="2"/><path d="M${x + 1} 167H${x + 153}M${x + 1} 184H${x + 153}" stroke="#b5804f" stroke-width="2"/>
        <rect x="${x - 4}" y="145" width="162" height="9" rx="3" fill="#f0c998" stroke="#46152a" stroke-width="2"/>
        ${Array.from({ length: 7 }, (_, i) => `<path d="M${x + i * 22} 96H${x + i * 22 + 22}V113C${x + i * 22 + 22} 121 ${x + i * 22} 121 ${x + i * 22} 113Z" fill="${i % 2 ? "#fffaf0" : k ? "#e2456a" : "#3fa796"}" stroke="#46152a" stroke-width="2" stroke-linejoin="round"/>`).join("")}`;
      }).join("")}
      ${Array.from({ length: 12 }, (_, i) => `<path d="M${(i * 71) % 350 + 6} ${(i * 29) % 34 + 6}h.1" stroke="#fff" stroke-width="2.600" stroke-linecap="round" opacity=".85"/>`).join("")}`,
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
    background: () => `
      <rect width="360" height="260" fill="#ffd9bd"/>
      ${Array.from({ length: 21 }, (_, i) => { const x = (i % 7) * 56 + (Math.floor(i / 7) % 2) * 28 - 4, y = Math.floor(i / 7) * 36 + 62; return `<path d="M${x} ${y + 6}V${y - 4}M${x} ${y + 2}C${x - 5} ${y + 2} ${x - 7} ${y - 1} ${x - 6} ${y - 4}M${x} ${y}C${x + 5} ${y} ${x + 7} ${y - 3} ${x + 6} ${y - 6}" fill="none" stroke="#f2b890" stroke-width="2.200" stroke-linecap="round"/>`; }).join("")}
      <path d="M0 18q90 22 180 6t180 8" fill="none" stroke="#d9304f" stroke-width="2"/>
      <path d="M-4 160H364V264H-4Z" fill="#fffaf0"/>
      <path d="M0 200H360M0 232H360M40 160V260M120 160V260M200 160V260M280 160V260" stroke="#fbd5cb" stroke-width="7"/>
      <path d="M-4 160H364" stroke="#46152a" stroke-width="2"/><path d="M-4 167${Array.from({ length: 23 }, () => "q8 7 16 0").join("")}" fill="none" stroke="#d9304f" stroke-width="2"/>
      <path d="M180 158C214 158 238 162.500 238 168S214 178 180 178 122 173.500 122 168 146 158 180 158Z" fill="#fff" stroke="#46152a" stroke-width="2"/><path d="M180 161.500C208 161.500 228 164.500 228 168S208 174.500 180 174.500 132 171.500 132 168 152 161.500 180 161.500Z" fill="none" stroke="#82b2f3" stroke-width="2"/>`,
    items: [
      ["flag", 30, 28, 1, ["pink", "lilac", "sky"]],
      ["flag", 78, 32, 1, ["butter", "mint", "peach"]],
      ["flag", 128, 31, 1, ["lilac", "coral", "pink"]],
      ["flag", 230, 30, 1, ["sky", "pink", "butter"]],
      ["flag", 280, 34, 1, ["mint", "lilac", "coral"]],
      ["flag", 330, 36, 1, ["peach", "pink", "sky"]],
      ["clock", 54, 92, 1, ["lilac", "sky", "butter"]],
      ["frame", 306, 92, 0.85, ["pink", "mint", "lilac"]],
      ["heart", 180, 78, 1.1, ["pink", "rose", "lilac"]],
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
      return { ...item, s: item.s * (radiusOf(item) > 18 ? 0.66 : 1.45) };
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
    diffs: chosen.map((c) => ({ id: c.item.id, kind: c.kind, side: c.side, x: c.item.x, y: c.item.y, r: c.r })),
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

export function sceneSvg(round, side) {
  const scene = SCENES.find((each) => each.id === round.scene);
  const items = side === "top" ? round.top : round.bottom;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH * 2}" height="${HEIGHT * 2}">${scene.background()}${items.map(drawItem).join("")}</svg>`;
}

export const svgUrl = (svg) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** A finished, undisturbed picture of a scene (the slide puzzle's own pictures use these). */
export function scenePicture(sceneIndex, seed = 1) {
  const { scene, items } = dressScene(sceneIndex, seeded(seed));
  return { id: `scene-${scene.id}`, title: scene.title, svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH * 2}" height="${HEIGHT * 2}">${scene.background()}${items.map(drawItem).join("")}</svg>` };
}
