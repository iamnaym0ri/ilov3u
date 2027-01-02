// Fur that nobody has smoothed for days: a few small tufts stand up, on its back, on its hip and between its ears. They're drawn
// before the body and the head, so they grow out from behind the line round it. Both kinds have them.
import { clamp, mix } from "./bones.js";

// Two little spikes, standing at 0, 0, blown to the left. A point each: x, y.
const TUFT = [[-4.6, 2.5], [-5.4, -1.800], [-7.2, -4.700], [-2.900, -3.600], [-1.600, -7.200], [0.600, -3.400], [3.800, -4.800], [3.600, 2.500]];
function tuft(ctx, x, y, deg, size, way) {
  const a = (deg * Math.PI) / 180, [s, c] = [Math.sin(a), Math.cos(a)];
  const at = ([px, py]) => [x + (px * way * c - py * s) * size, y + (px * way * s + py * c) * size];
  ctx.beginPath();
  const [start, ...rest] = TUFT.map(at);
  ctx.moveTo(...start);
  rest.forEach((p, i) => {
    const q = i ? rest[i - 1] : start;
    // (A spike's two sides are a little hollow.)
    ctx.quadraticCurveTo(mix(q[0], p[0], 0.5) + (x - mix(q[0], p[0], 0.5)) * 0.1, mix(q[1], p[1], 0.5) + (y - mix(q[1], p[1], 0.5)) * 0.1, p[0], p[1]);
  });
}
function paint(ctx, color, ink, width) {
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fill();
}

/** On its back. `line`: its spine ([x, y, how thick]), `map`: where that is on the sheet, `k`: which way it looks, `much`: 0 to 1. */
export function backTufts(ctx, { line, roll, map, k, much, color, ink, width }) {
  const size = much * (1 - clamp(roll * 1.6, 0, 1)) * mix(0.45, 1, Math.abs(k));
  if (size < 0.12) return;
  const way = k < 0 ? -1 : 1;
  for (const [n, along, out, deg, big] of [[0, 0.1, 0.94, -24, 0.94], [1, -0.1, 0.96, -6, 0.72]]) {
    const [ax, ay, ar] = line[n], [bx, by, br] = line[n + 1];
    const [x, y] = map([mix(ax, bx, along + 0.25), mix(ay, by, along + 0.25) - mix(ar, br, 0.25) * out]);
    tuft(ctx, x, y + 1, deg * way, size * big, way);
    paint(ctx, color, ink, width);
  }
}
/** Between its ears: in the head's own place, `top`: how high its crown is, `x`: where its middle is. */
export function crownTuft(ctx, { x = 0, top, k, much, color, ink, width }) {
  if (much < 0.3) return;
  const way = k < 0 ? -1 : 1;
  tuft(ctx, x - 2 * way, top + 1.6, -8 * way, mix(0.5, 0.92, (much - 0.3) / 0.7), way);
  paint(ctx, color, ink, width);
}
