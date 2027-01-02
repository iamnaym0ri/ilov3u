// A week without anybody, day by day: how much of it shows, as numbers from 0 to 1. Its coat loses its colour and its fur stands up
// where nobody smooths it, its spirits sink (neck, ears and tail go with them), its strength goes, and it rests longer and longer.
// Never ugly, never a reproach: it only misses them. The stages themselves (lib/pet.js, BODY_STATES) say what it does; this says how
// far on it is in between, so that no day looks like the one before. And on its last day it packs. Pure: scripts/test-pet-worn.mjs
import { BODY_STATES, LEAVES_AFTER } from "../../../lib/pet.js";

/** [hours, its coat, its fur, its spirits, its strength, its rest] */
const WEEK = [
  [0, 0, 0, 0, 0, 0],
  [16, 0.03, 0, 0.06, 0.05, 0.06],
  [30, 0.1, 0.12, 0.2, 0.15, 0.18],
  [40, 0.2, 0.3, 0.46, 0.36, 0.3],
  [60, 0.3, 0.5, 0.62, 0.48, 0.44],
  [80, 0.4, 0.7, 0.8, 0.72, 0.6],
  [105, 0.46, 0.85, 0.88, 0.82, 0.75],
  [130, 0.52, 1, 0.94, 0.92, 0.88],
  [144, 0.56, 1, 1, 1, 1],
];
const WATER = 0.9; // (as in lib/pet.js: thirst is a little quicker)
const mix = (a, b, t) => a + (b - a) * t;
const LAST_DAY = 24 * 3600;

/** How long nobody has looked after it, in hours of hunger, within what its state allows. */
export function longAlone(how) {
  const n = BODY_STATES.findIndex(([name]) => name === how?.body);
  if (n < 0) return 0;
  const [from, to] = [BODY_STATES[n][1], BODY_STATES[n + 1]?.[1] ?? 144];
  return Math.min(to, Math.max(from, how.hours?.food ?? 0, (how.hours?.water ?? 0) / WATER));
}
/** { grey, rough, sad, low, rest } for that. */
export function wornBy(hours) {
  let i = 1;
  while (i < WEEK.length - 1 && hours > WEEK[i][0]) i++;
  const [a, b] = [WEEK[i - 1], WEEK[i]];
  const t = Math.min(1, Math.max(0, (hours - a[0]) / (b[0] - a[0])));
  const [, grey, rough, sad, low, rest] = a.map((v, k) => mix(v, b[k], t));
  return { grey, rough, sad, low, rest };
}
/** Its last day here: tomorrow it goes to look for them. (`how.where.last`: when anybody last did anything for it.) */
export const packsNow = (how, now = Date.now()) => Boolean(!how?.gone && how?.body === "curled" && how.where?.last && now / 1000 > how.where.last + LEAVES_AFTER - LAST_DAY);
