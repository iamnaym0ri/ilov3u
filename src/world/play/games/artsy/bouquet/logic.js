// Bouquet maker rules, apart from the screen (tested in scripts/test-games-artsy-bouquet.mjs).
// Bouquet space is a 300 × 400 card. Every stem gathers at the tie (TIE), under the ribbon; the
// flower heads sit in a fan above it. A placed flower is { id, kind, c, x, y, s, t }: (x, y) is the
// centre of its head, s its size (1 = as drawn), t partner A's own extra turn in degrees on top of the
// natural outward lean the fan gives it (lean(x, y)).
import { offSide, openFor } from "./paper.js";

export const W = 300;
export const H = 400;
// lists/66 U7: the picture shows PAD more on each side than bouquet space, so the back papers
// (turned ±10° about the tie, out to x -17 and 314) aren't clipped at the drawing's edge. Pointer
// positions map through VIEW_W (Game.jsx toBouquet); a flower's place stays in bouquet space.
export const PAD = 20;
export const VIEW_W = W + 2 * PAD;
export const VIEW = `${-PAD} 0 ${VIEW_W} ${H}`;
export const TIE = [150, 300];
export const FAN = { cx: 150, cy: 162, rx: 118, ry: 114, top: 40, bottom: 250 };
export const MAX_FLOWERS = 40;
export const MAX_SHELF = 24;
export const MIN_SIZE = 0.45;
export const MAX_SIZE = 1.9;
export const CARD_MAX = 20;
export const CARD_PRESETS = ["for you ♡", "ily", "just because", "my favourite", "happy day ♡", "thank you", "miss u", "always u"];

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round = (v, k = 10) => Math.round(v * k) / k;
export const clampSize = (s) => round(clamp(s, MIN_SIZE, MAX_SIZE), 100);

/** As low as a head may sit: its lower edge just goes behind the lips of the paper. */
const lowest = (x) => 212 - Math.abs(x - FAN.cx) * 0.28;

/** How far a kind reaches from the middle of its head, to the side and up (most are round: 31 and 40); tall and wide sprays keep off the edges by it. */
const REACH = { "babys-breath": [50, 58], lavender: [24, 60], lilac: [24, 52], cherry: [34, 60], "sweet-pea": [36, 44], eucalyptus: [32, 68], fern: [30, 64], leaves: [36, 62], pearls: [28, 60], daisy: [28, 34], forget: [27, 36], "heart-pick": [24, 30], butterfly: [28, 34], "star-pick": [24, 34] };

/** Keeps a flower head of size `s` (and `kind`, for how far that reaches) inside the fan: a soft ellipse above the tie, above the paper's lip and inside its two sides. */
export function clampToFan(x, y, s = 1, kind = null) {
  const [wide, tall] = REACH[kind] ?? [31, 40], top = Math.max(FAN.top, Math.min(92, tall * s + 12));
  let nx = clamp(x, FAN.cx - FAN.rx, FAN.cx + FAN.rx);
  let ny = clamp(y, top, FAN.bottom);
  const dx = (nx - FAN.cx) / FAN.rx, dy = (ny - FAN.cy) / FAN.ry;
  const d = Math.hypot(dx, dy);
  if (d > 1) {
    nx = FAN.cx + (dx / d) * FAN.rx;
    ny = clamp(FAN.cy + (dy / d) * FAN.ry, top, FAN.bottom);
  }
  ny = Math.min(ny, lowest(nx));
  // The paper's side runs from its corner to the tie: the head keeps off it, more the larger it is.
  const { far, n: [px, py] } = offSide(nx, ny), short = Math.min(58, wide * s) - far;
  if (short > 0) {
    nx += (nx <= FAN.cx ? 1 : -1) * short * px;
    ny = Math.max(top, ny + short * py);
  }
  return [round(nx), round(ny)];
}
/** A flower where it's shown: one kept from before the paper was folded this way moves up into it. */
export function seat(item) {
  const [x, y] = clampToFan(item.x, item.y, item.s ?? 1, item.kind);
  return x === item.x && y === item.y ? item : { ...item, x, y };
}

// ---------------------------------------------------------------- which drawing of its kind it is
/** Each kind is drawn a few ways (open, half open, from the side). Which one a flower is follows from its id: the same on both phones. */
export const LOOKS = 6; // (a kind with two or three drawings takes what's left over)
export function lookOf(id) {
  let h = 2166136261;
  for (const letter of String(id)) h = Math.imul(h ^ letter.charCodeAt(0), 16777619);
  h ^= h >>> 15;
  return (h >>> 0) % LOOKS;
}
/** Which drawing the next one of `kind` will be: the rarest so far. (The bucket's front flower is that one already.) */
export function nextLook(items, kind) {
  const seen = new Array(LOOKS).fill(0);
  for (const item of items) if (item.kind === kind) seen[lookOf(item.id)]++;
  return seen.indexOf(Math.min(...seen));
}
/** A new id for one more `kind`: one whose drawing is the rarest of its kind in the bouquet so far. */
export function freshId(items, kind, random = Math.random) {
  const want = nextLook(items, kind);
  const make = () => `f${Date.now().toString(36)}${Math.floor(random() * 1e9).toString(36)}`;
  let id = make();
  for (let i = 0; i < 90 && lookOf(id) !== want; i++) id = make();
  return id;
}

/** How far a head leans outward at (x, y): flowers fan away from the tie, a little. */
export const lean = (x, y) => round((Math.atan2(x - TIE[0], TIE[1] - y) * 180) / Math.PI * 0.6, 10);

/** The head's full turn: its natural lean plus partner A's own. */
export const turnOf = (item) => round(lean(item.x, item.y) + (item.t ?? 0), 10);

/** Where a point in the head's own drawing (dx, dy) lands in bouquet space. */
export function headPoint(item, [dx, dy]) {
  const a = (turnOf(item) * Math.PI) / 180, s = item.s ?? 1;
  return [item.x + (dx * Math.cos(a) - dy * Math.sin(a)) * s, item.y + (dx * Math.sin(a) + dy * Math.cos(a)) * s];
}

/**
 * A stem as an SVG path: out of the head's base (`base`, in the head's own drawing) along the head's own axis, in one curve to the
 * tie, then on down into the paper's foot, crossing over like real bunched stems.
 */
export function stemPath(item, base = [0, 16]) {
  const [bx, by] = headPoint(item, base);
  const [tx, ty] = TIE;
  const a = (turnOf(item) * Math.PI) / 180, far = Math.hypot(tx - bx, ty - by) * 0.52;
  const cx = bx - Math.sin(a) * far, cy = Math.min(ty - 8, by + Math.max(0.2, Math.cos(a)) * far);
  const ex = tx + clamp((tx - bx) * 0.1, -14, 14);
  const f = (v) => Math.round(v * 10) / 10;
  return `M${f(bx)} ${f(by)}Q${f(cx)} ${f(cy)} ${f(tx)} ${f(ty)}L${f(ex)} ${H - 14}`;
}

/** A transform for the head's <g>. */
export const headTransform = (item) => `translate(${round(item.x)} ${round(item.y)}) rotate(${turnOf(item)}) scale(${item.s ?? 1})`;

// ---------------------------------------------------------------- placing and arranging

/** Spots on the fan, rings outward from the middle: the places a new flower can land, about a head apart. */
function fanSpots() {
  const spots = [];
  const rings = [
    { r: 0, n: 1 },
    { r: 0.45, n: 6 },
    { r: 0.76, n: 11 },
    { r: 0.95, n: 15 },
  ];
  for (const { r, n } of rings) {
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n + (r ? 0.6 * r + 0.25 : 0);
      const x = FAN.cx + Math.cos(a) * FAN.rx * r;
      const y = FAN.cy + 6 + Math.sin(a) * FAN.ry * r * 0.94;
      // (never so low that the front of the paper hides it)
      if (y <= lowest(x) + 4) spots.push([round(x), round(y), r]);
    }
  }
  return spots;
}
const SPOTS = fanSpots();

/** How a kind of flower likes to sit: greenery around the edge and behind, blooms in the middle. */
const ROLE = { bloom: { ring: 0.36, behind: false }, little: { ring: 0.7, behind: false }, green: { ring: 0.95, behind: true }, extra: { ring: 0.6, behind: false } };
const AS_WIDE = { bloom: 34, little: 25, green: 18, extra: 20 };

/**
 * A new flower in the roomiest spot that suits it (so the very first taps already look like a bouquet: close together, from the
 * middle outwards), with a little wobble. `role` is the flower's group: bloom | little | green | extra.
 */
export function placeNew(items, { kind, c = 0, role = "bloom", s = 1 }, random = Math.random, id = freshId(items, kind, random)) {
  const want = (ROLE[role]?.ring ?? 0.4) * (role === "green" ? Math.min(1, 0.6 + items.length * 0.05) : Math.min(1, 0.2 + items.length * 0.12)) + (lookOf(id) % 3 === 2 && items.length ? 0.12 : 0);
  const now = openFor(items); // (the paper stays closed as long as there's room in it)
  let best = SPOTS[0], score = -Infinity;
  for (const [x, y, r] of SPOTS) {
    let room = 58;
    for (const other of items) room = Math.min(room, Math.hypot(other.x - x, other.y - y));
    const value = room - Math.abs(r - want) * 58 - (role === "green" && y > 170 ? 14 : 0) - (items.length < 9 && openFor([...items, { kind, x, y, s }]) > now ? (role === "green" ? 40 : 38) : 0) - (role === "green" && items.length < 9 ? Math.max(0, y - 125) * 0.7 : 0) + random() * 5;
    if (value > score) {
      score = value;
      best = [x, y, r];
    }
  }
  const size = clampSize(s * (0.95 + random() * 0.14));
  const [x, y] = clampToFan(best[0] + (random() - 0.5) * 9, best[1] + (random() - 0.5) * 9, size, kind);
  return { id, kind, c, x, y, s: size, t: round((random() - 0.5) * 16) };
}

/** Adds a flower: greenery slips in behind everything, the rest go on top. */
export function addFlower(items, flower, role) {
  if (items.length >= MAX_FLOWERS) return items;
  return ROLE[role]?.behind ? [flower, ...items] : [...items, flower];
}

/** Heads that sit too close make room for each other, a little at a time, as if a hand had fluffed them. */
function settle(list, rounds = 46) {
  const at = list.map(({ x, y }) => [x, y]);
  for (let k = 0; k < rounds; k++) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const need = (list[i].wide * (list[i].s ?? 1) + list[j].wide * (list[j].s ?? 1)) * 0.92;
      let dx = at[j][0] - at[i][0], dy = at[j][1] - at[i][1], d = Math.hypot(dx, dy);
      if (d >= need) continue;
      if (d < 0.5) [dx, dy, d] = [Math.cos(i * 2.4 + j), Math.sin(i * 2.4 + j), 1];
      const push = ((need - d) / d) * 0.24;
      at[i][0] -= dx * push;
      at[i][1] -= dy * push;
      at[j][0] += dx * push;
      at[j][1] += dy * push;
    }
    list.forEach((one, i) => {
      at[i][0] += (FAN.cx - at[i][0]) * one.home;
      at[i][1] += (FAN.cy - at[i][1]) * one.home;
      if (one.rim) { const dx = (at[i][0] - FAN.cx) / FAN.rx, dy = (at[i][1] - FAN.cy) / FAN.ry, d = Math.hypot(dx, dy) || 1; if (d < one.rim) at[i] = [FAN.cx + (dx / d) * one.rim * FAN.rx, FAN.cy + (dy / d) * one.rim * FAN.ry]; }
      at[i] = clampToFan(at[i][0], at[i][1], one.s ?? 1, one.kind);
    });
  }
  return at;
}

/**
 * "Arrange nicely": spreads the flowers over the fan again: big blooms in the middle, little ones
 * around them, greenery at the edge, keeping each flower's own size and colour. `roleOf(kind)`
 * says which group a kind is in. Deterministic, so the same bouquet always settles the same way.
 */
export function arrange(items, roleOf) {
  const order = { bloom: 0, extra: 1, little: 2, green: 3 };
  const ranked = items.map((item, i) => ({ item, i, role: roleOf(item.kind) })).sort((a, b) => (order[a.role] ?? 1) - (order[b.role] ?? 1) || a.i - b.i);
  const heads = ranked.filter(({ role }) => role !== "green"), greens = ranked.filter(({ role }) => role === "green");
  const golden = Math.PI * (3 - Math.sqrt(5));
  const wide = Math.min(0.94, 0.42 + heads.length * 0.05); // (a few flowers stay together)
  const start = heads.map(({ item, role }, k) => {
    // A sunflower's spiral, squashed into the fan.
    const r = Math.sqrt((k + 0.35) / Math.max(heads.length, 1)) * wide, a = Math.PI * 0.5 + k * golden;
    return { x: FAN.cx + Math.cos(a) * FAN.rx * r, y: FAN.cy + 8 + Math.sin(a) * FAN.ry * r * 0.9, s: item.s, kind: item.kind, wide: AS_WIDE[role] ?? 22, home: role === "bloom" ? 0.012 : 0.003 };
  });
  const placed = new Map();
  settle(start).forEach(([x, y], k) => placed.set(heads[k].item.id, { ...heads[k].item, x, y, t: 0 }));
  // Greenery fans out behind, from one side over the top to the other.
  greens.forEach(({ item }, k) => {
    const a = (-Math.PI * (greens.length === 1 ? 0.7 : 0.97 - (0.94 * k) / (greens.length - 1)));
    const [x, y] = clampToFan(FAN.cx + Math.cos(a) * FAN.rx * 0.99, FAN.cy - 6 + Math.sin(a) * FAN.ry * 0.96, item.s ?? 1, item.kind);
    placed.set(item.id, { ...item, x, y, t: 0 });
  });
  // Greenery stays behind; everything else keeps its layer order.
  const back = items.filter((item) => roleOf(item.kind) === "green");
  const rest = items.filter((item) => roleOf(item.kind) !== "green");
  return [...back, ...rest].map((item) => placed.get(item.id));
}

/** Moving a head: it stays in the fan. */
export const moveTo = (item, x, y) => {
  const [nx, ny] = clampToFan(x, y, item.s ?? 1, item.kind);
  return { ...item, x: nx, y: ny };
};

/** Two fingers: grow or shrink by `ratio` and turn by `turn` degrees from where the pinch began. */
export const pinchTo = (start, ratio, turn) => seat({ ...start, s: clampSize(start.s * ratio), t: round(clamp((start.t ?? 0) + turn, -180, 180)) });

/** The corner handle: size and turn follow the finger around the head's centre. */
export function handleTo(start, [ax, ay], [bx, by]) {
  const d0 = Math.hypot(ax - start.x, ay - start.y) || 1;
  const d1 = Math.hypot(bx - start.x, by - start.y);
  const turn = ((Math.atan2(by - start.y, bx - start.x) - Math.atan2(ay - start.y, ax - start.x)) * 180) / Math.PI;
  return pinchTo(start, d1 / d0, turn);
}

export const updateItem = (items, id, change) => items.map((item) => (item.id === id ? { ...item, ...change } : item));
export const removeItem = (items, id) => items.filter((item) => item.id !== id);
export const toFront = (items, id) => [...items.filter((item) => item.id !== id), ...items.filter((item) => item.id === id)];
export const toBack = (items, id) => [...items.filter((item) => item.id === id), ...items.filter((item) => item.id !== id)];
export function duplicate(items, id, newId) {
  const at = items.findIndex((each) => each.id === id);
  if (at < 0 || items.length >= MAX_FLOWERS) return items;
  const item = items[at];
  const [x, y] = clampToFan(item.x + 26, item.y - 16, item.s ?? 1, item.kind);
  return [...items.slice(0, at + 1), { ...item, id: newId, x, y }, ...items.slice(at + 1)];
}

/** A small history for undo (newest last, at most `limit`). */
export function pushHistory(history, state, limit = 40) {
  if (history.length && history.at(-1) === state) return history;
  return [...history, state].slice(-limit);
}

// ---------------------------------------------------------------- the card and a name

export const tidyCard = (text) => String(text ?? "").replace(/\s+/g, " ").trim().slice(0, CARD_MAX);

/**
 * A name from what's in it, like "peonies & lavender" (the two kinds there are most of).
 * `nameOf(kind)` gives { one, many } for a kind.
 */
export function bouquetName(items, nameOf) {
  const counts = new Map();
  for (const item of items) counts.set(item.kind, (counts.get(item.kind) ?? 0) + 1);
  const top = [...counts.entries()]
    .map(([kind, n]) => ({ kind, n, name: nameOf(kind) }))
    .filter((each) => each.name && !each.name.quiet)
    .sort((a, b) => b.n - a.n)
    .slice(0, 2)
    .map(({ n, name }) => (n > 1 ? name.many : name.one));
  return top.join(" & ") || "a little bouquet";
}

// ---------------------------------------------------------------- partner A's vase shelf

/** Just the parts that make a bouquet (what the shelf keeps). */
export const pickBouquet = (draft) => ({ items: draft.items ?? [], wrap: draft.wrap, ribbon: draft.ribbon, card: draft.card ?? "" });

export function sameBouquet(a, b) {
  const key = (one) => JSON.stringify({ i: (one.items ?? []).map(({ kind, c, x, y, s, t }) => [kind, c, x, y, s, t]), w: one.wrap, r: one.ribbon, c: one.card ?? "" });
  return key(a) === key(b);
}

/**
 * Puts a bouquet on the shelf: a new one goes first; one partner A re-opened (`editing`) is updated in
 * place. Returns { shelf, entry, added }.
 */
export function shelve(shelf, bouquet, { id, name, editing = null, at = new Date().toISOString() }) {
  const existing = editing ? shelf.find((each) => each.id === editing) : null;
  if (existing) {
    const entry = { ...existing, ...pickBouquet(bouquet), name, at };
    return { shelf: [entry, ...shelf.filter((each) => each.id !== editing)], entry, added: false };
  }
  if (shelf.length && sameBouquet(shelf[0], bouquet)) return { shelf, entry: shelf[0], added: false };
  const entry = { id, name, ...pickBouquet(bouquet), at };
  return { shelf: [entry, ...shelf].slice(0, MAX_SHELF), entry, added: true };
}
export const unshelve = (shelf, id) => shelf.filter((each) => each.id !== id);

// ---------------------------------------------------------------- a surprise bouquet

// Colours that are beautiful together: each flower of a story comes in the colour of its own that's nearest to one of these.
const STORIES = [
  { name: "blush", of: ["#ffc2d6", "#fff1e6", "#f59ab9", "#ffffff"], paper: ["#d8b48c", "#ffdbe8", "#fffaf5"], bow: ["#fffaf5", "#f59ab9"] },
  { name: "sunset", of: ["#ffb9a3", "#ffd36b", "#ff9e7a", "#fff1e6"], paper: ["#e6cdb0", "#fff3dc", "#f4efe4"], bow: ["#e8577f", "#fff0c9", "#c9a46a"] },
  { name: "lilac", of: ["#c9b1ee", "#b9c6f5", "#ffffff", "#e2cff7"], paper: ["#e9dcff", "#f8eefc", "#e8dcff"], bow: ["#b38ad9", "#fffaf5", "#c9a8f0"] },
  { name: "berry", of: ["#e8577f", "#e590b8", "#c9a8ec", "#ffd6e6"], paper: ["#ffdbe8", "#c9a07a", "#fff1f6"], bow: ["#7b2d5b", "#e8577f", "#b7334f"] },
  { name: "meadow", of: ["#ffffff", "#ffd04d", "#9cc0f2", "#f7b3d2"], paper: ["#d8b48c", "#d9f2ea", "#fffaf5"], bow: ["#c9a46a", "#8fb3e8", "#fffaf5"] },
  { name: "cream", of: ["#fff4ee", "#ffffff", "#ffe1a6", "#ffd6e6"], paper: ["#d8b48c", "#fffaf5", "#e6cdb0"], bow: ["#fffaf5", "#c9a46a", "#fffaf2"] },
  { name: "peach and violet", of: ["#ffcf8a", "#c9b1ee", "#ffb9a3", "#fff6f0"], paper: ["#fff3dc", "#e9dcff", "#e6cdb0"], bow: ["#c9a8f0", "#f6a9c7"] },
];
const far = (a, b) => {
  const [p, q] = [a, b].map((hex) => { const n = parseInt(String(hex).slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; });
  return p.reduce((sum, v, i) => sum + Math.abs(v - q[i]) * [1, 1.3, 0.9][i], 0);
};
const near = (colour, list) => (typeof colour === "string" && colour[0] === "#" ? Math.min(...list.map((one) => far(colour, one))) : 60);

/**
 * A whole surprise bouquet that's always a composed one: a colour story, three of one big flower in the middle with two of another
 * beside them, little ones between and around, greenery fanned out behind, now and then an extra, and the paper and ribbon that go
 * with it. `catalogue` = { flowers: [{ id, role, colors }], wraps, ribbons }.
 */
export function surprise(catalogue, random = Math.random) {
  const pick = (list) => list[Math.floor(random() * list.length)];
  const story = pick(STORIES);
  // What there is of a role, the ones that suit the story first; one colour per kind, so the same flowers match.
  const choice = (role, n) => {
    const all = catalogue.flowers.filter((flower) => flower.role === role).map((flower) => {
      const ways = flower.colors.map((colour, c) => ({ c, d: near(colour, story.of) + random() * 26 })).sort((a, b) => a.d - b.d);
      return { flower, c: ways[0].c, d: (role === "green" || role === "extra" ? 0 : ways[0].d) + random() * 62 };
    }).sort((a, b) => a.d - b.d);
    return Array.from({ length: all.length ? n : 0 }, (_, i) => all[i % all.length]);
  };
  const [main, second, third] = choice("bloom", 3), [air, dots, more] = choice("little", 3), [branch, leaf] = choice("green", 2), [extra] = choice("extra", 1);
  const big = random() < 0.5;
  const plan = [
    ...Array.from({ length: 3 }, () => [branch, 1.1]), ...Array.from({ length: 2 }, () => [leaf, 1.05]),
    ...Array.from({ length: 2 }, () => [air, 1.05]), ...Array.from({ length: 2 }, () => [dots, 1]), ...(big ? [] : [[more, 1]]),
    ...Array.from({ length: 3 }, () => [main, 1.14]), ...Array.from({ length: 2 }, () => [second, 1]), ...(big ? [[third, 0.94]] : []),
    ...(extra && random() < 0.22 ? [[extra, 0.95]] : []),
  ].filter(([one]) => one);
  let items = [];
  for (const [{ flower, c }, s] of plan) items = [...items, { id: freshId(items, flower.id, random), kind: flower.id, c, x: FAN.cx, y: FAN.cy, s: clampSize(s * (0.96 + random() * 0.09)), t: 0 }];
  items = items.map((item, i) => (items.findIndex((other) => other.id === item.id) === i ? item : { ...item, id: `${item.id}${i}` }));
  const roleOf = (kind) => catalogue.flowers.find((flower) => flower.id === kind)?.role ?? "bloom";
  // (the main ones first: they get the middle)
  items = arrange([...items].sort((a, b) => (a.kind === main?.flower.id ? 0 : 1) - (b.kind === main?.flower.id ? 0 : 1)), roleOf);
  // What stands lower stands nearer; little ones look out from behind the big ones.
  const depth = (item) => (roleOf(item.kind) === "green" ? -1000 : roleOf(item.kind) === "little" ? -34 : 0) + item.y;
  items = items.sort((a, b) => depth(a) - depth(b)).map((item) => ({ ...item, t: round((random() - 0.5) * 14) }));
  const dressed = (list, tones) => {
    const all = list.flatMap((one) => one.colors.map((colour, c) => ({ id: one.id, c, d: near(Array.isArray(colour) ? (one.id === "gingham" || one.id === "hearts" ? colour[1] : colour[0]) : colour, tones) + random() * 70 }))).sort((a, b) => a.d - b.d);
    return { id: all[0].id, c: all[0].c };
  };
  return { items, wrap: dressed(catalogue.wraps, story.paper), ribbon: dressed(catalogue.ribbons, story.bow) };
}
