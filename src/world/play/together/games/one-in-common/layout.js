// Where the eight pictures sit on a card, like a real printed deck: one in the middle and seven
// around it, each with its own size and tilt. Everything follows from the match's seed and the
// card, so a card looks the same on both phones and for the whole match. Units: % of the card.
import { seeded } from "../../../../../../shared/duo/one-in-common.js";

// Ring sizes alternate big and small so neighbours never crowd each other.
const RING_SCALES = [1.14, 0.88, 1.06, 0.9, 1.1, 0.86, 1.0];
const cache = new Map();

export function cardLayout(seed, cardId) {
  const key = `${seed}:${cardId}`;
  if (cache.has(key)) return cache.get(key);
  const rng = seeded((Math.imul(seed | 0, 31) + Math.imul(cardId + 1, 2654435761)) >>> 0);
  const spread = (amount) => (rng() * 2 - 1) * amount;
  const turn = rng() * Math.PI * 2;
  const start = Math.floor(rng() * RING_SCALES.length);
  const slots = [{ x: 50 + spread(1.5), y: 50 + spread(1.5), size: 28 * (0.92 + rng() * 0.18), rot: spread(50) }];
  for (let i = 0; i < 7; i += 1) {
    const angle = turn + (i * Math.PI * 2) / 7 + spread(0.06);
    const radius = 31 + spread(1.6);
    slots.push({
      x: 50 + Math.cos(angle) * radius,
      y: 50 + Math.sin(angle) * radius,
      size: 23 * RING_SCALES[(start + i) % RING_SCALES.length],
      rot: spread(60),
    });
  }
  // Which of the card's pictures goes in which spot.
  const order = [0, 1, 2, 3, 4, 5, 6, 7];
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const layout = slots.map((slot, i) => ({ ...slot, pick: order[i] }));
  if (cache.size > 200) cache.clear();
  cache.set(key, layout);
  return layout;
}
