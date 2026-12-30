// How the papers lie, in bouquet units (300 × 400, the stems gather at the tie, 150 × 300): only numbers, so a test can read them.
// A sheet stands behind the flowers like a fan out of the tie: its rim has soft peaks, and creases run from the rim down to the tie.
const RAD = Math.PI / 180;
export const PIVOT = [150, 322];
const seeded = (seed) => { let at = seed * 7919 + 13; return () => ((at = (at * 16807) % 2147483647) / 2147483647); };

/** Where a point `r` from the tie lies, `a` degrees from straight up. */
export const fanPoint = (a, r) => [PIVOT[0] + Math.sin(a * RAD) * r, PIVOT[1] - Math.cos(a * RAD) * r];
/** The rim's distance from the tie at `a`: shorter to the sides, so the whole fan stays in the picture. */
const reach = (a, tall, open) => Math.min(tall - 14 * Math.abs(Math.sin(a * RAD)) ** 2, (163 * open) / Math.max(0.2, Math.abs(Math.sin(a * RAD))));

/** The paper is folded close round a few flowers and opens with many: how far, in three steps (1: all the way). */
export const OPEN = [0.7, 0.85, 1];
const higher = (open) => 1 - (1 - open) * 0.42;

/**
 * One sheet: `turn` where its middle points, `spread` to each side, `tall` its height, `folds` how many creases, `soft`: how much its rim
 * waves (thin paper) or stands in flat facets (stiff paper). Gives { rim: points, creases: [[a, rim point], …] }.
 */
export function sheet({ seed = 1, turn = 0, spread = 50, tall = 268, folds = 9, soft = 0, peak = 9 }, open = 1) {
  [turn, spread, tall] = [turn * open, spread * open, tall * higher(open)];
  const next = seeded(seed), creases = [], rim = [];
  for (let i = 0; i <= folds; i++) creases.push(turn - spread + ((2 * spread) / folds) * (i + (i && i < folds ? (next() - 0.5) * 0.5 : 0)));
  const heights = creases.map((_, i) => (i % 2 ? 1 : -1) * peak * (0.35 + next() * 0.4));
  const steps = soft ? 5 : 2;
  for (let i = 0; i < folds; i++) for (let k = 0; k < steps; k++) {
    const f = k / steps, a = creases[i] + (creases[i + 1] - creases[i]) * f;
    const wave = soft ? soft * Math.sin(f * Math.PI * 2 + i * 1.9) * (0.6 + next() * 0.8) : next() * 1.2;
    rim.push(fanPoint(a, reach(a, tall, open) + heights[i] + (heights[i + 1] - heights[i]) * f + wave - 7));
  }
  rim.push(fanPoint(creases[folds], reach(creases[folds], tall, open) + heights[folds] - 7));
  return { rim, creases, heights };
}

/** The sheets behind the flowers, back to front: two of the paper itself, crossed, and a thin one lining them. */
export const SHEETS = {
  left: { seed: 3, turn: -15, spread: 37, tall: 272, folds: 8 },
  right: { seed: 8, turn: 16, spread: 36, tall: 266, folds: 8 },
  thin: { seed: 5, turn: 0, spread: 46, tall: 252, folds: 13, soft: 3.2, peak: 11 },
};
/** The front: two flaps folded over each other, their lips turned down; the left one's outer corner, and where the paper is tied. */
export const cornerOf = (open = 1) => [150 - 140 * open, 184 + 14 * (1 - open)];
export const WAIST = [129, 300];
/** A point of the front as it lies when the paper is only `open` so far: closer in, the more so the further from the tie. */
export const closer = ([x, y], open) => { const up = Math.max(0, Math.min(1, (300 - y) / 100)); return [150 + (x - 150) * (1 - (1 - open) * up), y + 14 * (1 - open) * up]; };
/** What's drawn below a corner's height must lie between these lines, or it would hang out beside the paper. */
export const insideOf = (open = 1) => { const [x, y] = cornerOf(open), low = closer([83, 256], open); return `M-20 0H320V${y - 6}L${299 - x} ${y + 3}Q${300 - low[0]} ${low[1]} 171 300V400H129V300Q${low[0]} ${low[1]} ${x + 1} ${y + 3}L-20 ${y - 6}Z`; };
/** How far head (x, y) keeps from the paper's side, which runs from its corner to the tie. */
export function offSide(x, y, open = 1) {
  const [ax, ay] = cornerOf(open), l = Math.hypot(WAIST[0] - ax, WAIST[1] - ay), n = [(WAIST[1] - ay) / l, -(WAIST[0] - ax) / l], left = x <= 150 ? x : 300 - x;
  return { far: (left - ax) * n[0] + (y - ay) * n[1], n };
}
/** How far a kind's head reaches from its middle; the round ones: 38. */
const HEAD = { cosmos: 45, "babys-breath": 46, daisy: 31, lavender: 22, lilac: 22, forget: 26, "sweet-pea": 34, cherry: 30, eucalyptus: 26, fern: 26, leaves: 28, "heart-pick": 22, pearls: 24, butterfly: 26, "star-pick": 22 };
/** The room between a head's middle and the paper's side below its corner (less than nothing: beside it). Above the corner a head may lean out. */
function roomAt(x, y, open) {
  const [ax, ay] = cornerOf(open), left = x <= 150 ? x : 300 - x, [dx, dy] = [WAIST[0] - ax, WAIST[1] - ay];
  const along = Math.max(0, Math.min(1, ((left - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), far = Math.hypot(left - ax - along * dx, y - ay - along * dy);
  return along > 0 && offSide(x, y, open).far < 0 ? -far : far;
}
/** The smallest paper all of these heads have room in ({ kind, x, y, s }): the same on both phones, it follows from where they are. */
export function openFor(items) {
  const fits = (open) => items.every(({ kind, x, y, s = 1 }) => Math.abs(x - 150) + 27 * s <= 150 * open && roomAt(x, y, open) >= ((HEAD[kind] ?? 38) - 4) * s && y - 16 * s >= PIVOT[1] - 262 * higher(open));
  return OPEN.find(fits) ?? 1;
}
