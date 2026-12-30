// How a foot is carried through the air, cat or dog. Pure functions of how far on it is.
import { clamp } from "./bones.js";

/** How a foot is carried through the air at `u` (0 it leaves the ground, 1 it's down): how much of the way it's gone. */
export const onWay = (u) => u * u * (3 - 2 * u);
/** And how much of the ground's own speed it still has where it leaves it, and has again where it comes down: so neither is a jerk. */
export const withGround = (u) => u * (1 - u) * (1 - 2 * u);
// Quickly up, softly down: highest a good third of the way on.
const [P, Q] = [1.35, 1.75];
const TOP = (P / (P + Q)) ** P * (Q / (P + Q)) ** Q;
export const high = (u) => (u <= 0 || u >= 1 ? 0 : (u ** P * (1 - u) ** Q) / TOP);
// Its paw: heel first off the ground, loose from the wrist while it's carried, the toes a little up before it's put down flat.
const PAW = [[0, 18], [0.16, 44], [0.38, 42], [0.62, 10], [0.82, -9], [1, 0]];
export function pawAt(u) {
  let i = 1;
  while (i < PAW.length - 1 && u > PAW[i][0]) i++;
  const [a, b] = [PAW[i - 1], PAW[i]], [z, c] = [PAW[Math.max(0, i - 2)], PAW[Math.min(PAW.length - 1, i + 1)]];
  const w = b[0] - a[0], t = clamp((u - a[0]) / w, 0, 1), t2 = t * t, t3 = t2 * t;
  const [m, n] = [((b[1] - z[1]) / (b[0] - z[0] || 1)) * w, ((c[1] - a[1]) / (c[0] - a[0] || 1)) * w];
  return a[1] * (2 * t3 - 3 * t2 + 1) + m * (t3 - 2 * t2 + t) + b[1] * (3 * t2 - 2 * t3) + n * (t3 - t2);
}
