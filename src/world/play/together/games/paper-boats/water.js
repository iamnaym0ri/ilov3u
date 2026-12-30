// How things fall, fly and splash on the ponds, worked out frame by frame (moved by the browser: translate, rotate, scale, opacity).
import { stillness } from "../../../games/_solo/motion.js";

const FRAME = 1000 / 60;
const at = (x, y, scale, more) => ({ translate: `${x.toFixed(1)}px ${y.toFixed(1)}px`, scale: scale.toFixed(3), ...more });

/**
 * A pebble thrown from `a` to `b` ({ x, y } on the board): as fast along all the way, up and down with its weight, nearer to us
 * the higher it is. Its shadow stays on the ground. It lies there until `stop()`.
 */
export function throwPebble(node, shadow, a, b, { high = 120, ms = 520, big = 1.25, small = 0.8 } = {}) {
  const n = Math.round(ms / FRAME);
  const [stone, under] = [[], []];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const up = 4 * t * (1 - t);
    const [x, y] = [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t];
    const size = big + (small - big) * t;
    stone.push(at(x, y - high * up, size * (1 + 0.6 * up), { rotate: `${(-300 * t).toFixed(0)}deg`, opacity: 1 }));
    under.push(at(x + 10 * up, y + 5 + 12 * up, size * (1 - 0.35 * up), { opacity: Math.min(1, t * 5) * (0.34 - 0.2 * up) }));
  }
  const runs = [node.animate(stone, { duration: ms, fill: "forwards" }), shadow.animate(under, { duration: ms, fill: "forwards" })];
  return { stop: () => runs.forEach((run) => run.cancel()) };
}

/** It has struck a boat: off it goes once more, beside it into the water. `way`: how many squares ({ dx, dy }). */
export function bounceOff(node, shadow, from, cell, way) {
  const to = { x: from.x + way.dx * cell, y: from.y + way.dy * cell };
  return throwPebble(node, shadow, from, to, { high: cell * 0.9, ms: 330, big: 0.8, small: 0.55 });
}

/** What springs up where it went in: `drops` in a crown, each with its own weight. `cell`: a square's side, px. */
export function crown(drops, cell, hard = 1) {
  if (stillness()) return;
  drops.forEach((node, i) => {
    const a = (i / drops.length) * 6.283 + 0.4;
    const out = cell * (0.5 + ((i * 7) % 4) * 0.12) * hard;
    const high = cell * (0.55 + ((i * 5) % 3) * 0.2) * hard;
    const ms = 400 + ((i * 11) % 5) * 34;
    const n = Math.round(ms / FRAME);
    const frames = Array.from({ length: n + 1 }, (_, k) => {
      const t = k / n;
      return at(Math.cos(a) * out * t, Math.sin(a) * out * 0.8 * t - high * 4 * t * (1 - t), 1.15 - 0.55 * t, { opacity: t > 0.8 ? (1 - t) / 0.2 : 1 });
    });
    node.animate(frames, { duration: ms, fill: "both" });
  });
}
