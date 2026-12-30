// How a piece comes down: over to its column if it isn't there yet, then with its weight, two bounces (the second hardly one), and
// it lies still. Frames for `node.animate`, one for each sixtieth of a second, and when it touches.
const G = 5200; // px a second, each second
const FRAME = 1000 / 60;

export function fall({ high, dx = 0, turn = 0 }) {
  const frames = [];
  const put = (x, y, r, flat = 0) => frames.push({ translate: `${x.toFixed(2)}px ${y.toFixed(2)}px`, rotate: `${r.toFixed(2)}deg`, scale: `${(1 + flat).toFixed(3)} ${(1 - flat * 1.15).toFixed(3)}` });
  const over = Math.abs(dx) < 1.5 ? 1 : Math.min(17, Math.round(4 + Math.abs(dx) / 13));
  for (let i = 0; i < over; i++) {
    const t = i / over;
    put(dx * (1 - t * t * (3 - 2 * t)), -high - Math.min(9, Math.abs(dx) / 9) * Math.sin(Math.PI * t), turn);
  }
  const down = Math.max(4, Math.round(Math.sqrt((2 * high) / G) * 60));
  for (let i = 0; i < down; i++) put(0, -high * (1 - (i / down) ** 2), turn * (1 - 0.7 * (i / down)), -0.03 * (i / down));
  const hits = [frames.length * FRAME];
  put(0, 0, turn * 0.3, 0.075);
  let up = 3 + Math.min(15, high * 0.05), r = turn * 0.3;
  for (const next of [0.24, 0]) {
    const n = Math.max(4, Math.round(2 * Math.sqrt((2 * up) / G) * 60));
    for (let i = 1; i < n; i++) put(0, -up * 4 * (i / n) * (1 - i / n), r * (1 - 1.35 * (i / n)), i === 1 ? 0.03 : -0.01);
    if (next) hits.push(frames.length * FRAME);
    put(0, 0, r * -0.35, next ? 0.035 : 0.012);
    r *= -0.35;
    up *= next;
  }
  put(0, 0, 0);
  return { frames, hits, ms: frames.length * FRAME };
}
