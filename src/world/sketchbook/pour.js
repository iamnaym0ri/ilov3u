// The pot of paint (round 11): a tap inside a closed line and it's coloured in. What's found is kept as an outline, points on
// the plane like any other stroke, so it paints the same at every size. How: the ink is looked at as a small picture;
// from the tap the colour runs until it meets a line. If it finds a way out through a tiny gap, it runs once more with
// the lines made thicker, so the gap is shut, and then back up to them.
import { paintPlane } from "./plane.js";
import { WIDE } from "./strokes.js";

const MOST = 480_000; // dots looked at, at the most

/** How far each dot is from the nearest wall, in thirds of a dot (two passes; far enough for what's asked). */
function distances(wall, w, h) {
  const d = new Uint16Array(w * h);
  for (let i = 0; i < d.length; i += 1) d[i] = wall[i] ? 0 : 60_000;
  for (let y = 0, i = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1, i += 1) {
      if (!d[i]) continue;
      let least = d[i];
      if (x) least = Math.min(least, d[i - 1] + 3);
      if (y) {
        least = Math.min(least, d[i - w] + 3);
        if (x) least = Math.min(least, d[i - w - 1] + 4);
        if (x < w - 1) least = Math.min(least, d[i - w + 1] + 4);
      }
      d[i] = least;
    }
  for (let y = h - 1, i = w * h - 1; y >= 0; y -= 1)
    for (let x = w - 1; x >= 0; x -= 1, i -= 1) {
      if (!d[i]) continue;
      let least = d[i];
      if (x < w - 1) least = Math.min(least, d[i + 1] + 3);
      if (y < h - 1) {
        least = Math.min(least, d[i + w] + 3);
        if (x < w - 1) least = Math.min(least, d[i + w + 1] + 4);
        if (x) least = Math.min(least, d[i + w - 1] + 4);
      }
      d[i] = least;
    }
  return d;
}

/** From `seed` as far as `open(i)` lets it: { got: 1 where it came, count, edge: whether it reached the picture's edge }. `cells`: a list for where it came. */
function run(seed, w, h, open, got = new Uint8Array(w * h), cells = null) {
  const stack = [seed];
  let [count, edge] = [0, false];
  while (stack.length) {
    let i = stack.pop();
    if (got[i] || !open(i)) continue;
    const row = i - (i % w);
    while (i > row && !got[i - 1] && open(i - 1)) i -= 1;
    let [up, down] = [false, false];
    for (; i < row + w && !got[i] && open(i); i += 1) {
      got[i] = 1;
      cells?.push(i);
      count += 1;
      if (i === row || i === row + w - 1 || row === 0 || row === w * (h - 1)) edge = true;
      if (row) {
        const free = !got[i - w] && open(i - w);
        if (free && !up) stack.push(i - w);
        up = free;
      }
      if (row < w * (h - 1)) {
        const free = !got[i + w] && open(i + w);
        if (free && !down) stack.push(i + w);
        down = free;
      }
    }
  }
  return { got, count, edge };
}
/** One dot further all round, `times` over; only onto dots `open` lets it, if there's such a rule. */
function wider(got, w, h, times, open = null) {
  const last = w * (h - 1);
  let rim = [];
  for (let i = 0; i < got.length; i += 1) if (got[i] && !(got[i - 1] && got[i + 1] && got[i - w] && got[i + w])) rim.push(i);
  for (let n = 0; n < times; n += 1) {
    const next = [];
    const to = (j) => {
      if (got[j] || (open && !open(j))) return;
      got[j] = 1;
      next.push(j);
    };
    for (const i of rim) {
      const x = i % w;
      if (x > 0) to(i - 1);
      if (x < w - 1) to(i + 1);
      if (i >= w) to(i - w);
      if (i < last) to(i + w);
    }
    rim = next;
  }
}

/** The lines round what was got, as rings of points in dots. */
function rings(got, w, h) {
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h && got[y * w + x] === 1;
  const steps = new Map(); // corner → the corners after it, the colour always on the right
  const wide = w + 1;
  const go = (ax, ay, bx, by) => {
    const from = ay * wide + ax, to = by * wide + bx, had = steps.get(from);
    if (had === undefined) steps.set(from, to);
    else steps.set(from, [had, to]);
  };
  for (let y = 0; y < h; y += 1)
    for (let x = 0; x < w; x += 1) {
      const i = y * w + x;
      if (!got[i] || (x > 0 && y > 0 && x < w - 1 && y < h - 1 && got[i - 1] && got[i + 1] && got[i - w] && got[i + w])) continue;
      if (!inside(x, y - 1)) go(x, y, x + 1, y);
      if (!inside(x + 1, y)) go(x + 1, y, x + 1, y + 1);
      if (!inside(x, y + 1)) go(x + 1, y + 1, x, y + 1);
      if (!inside(x - 1, y)) go(x, y + 1, x, y);
    }
  const out = [];
  while (steps.size) {
    const [start] = steps.keys();
    const ring = [];
    let at = start;
    do {
      const next = steps.get(at);
      let to = next;
      if (Array.isArray(next)) {
        to = next[0];
        steps.set(at, next[1]);
      } else steps.delete(at);
      if (to === undefined) break;
      // The middle of each step: no staircase.
      ring.push([((at % wide) + (to % wide)) / 2, (Math.floor(at / wide) + Math.floor(to / wide)) / 2]);
      at = to;
    } while (at !== start);
    if (ring.length > 8) out.push(ring);
  }
  return out;
}
const within = ([x, y], ring) => ring.reduce((odd, [ax, ay], i) => { const [bx, by] = ring[(i + 1) % ring.length]; return ay <= y !== by <= y && x < ax + ((y - ay) / (by - ay)) * (bx - ax) ? !odd : odd; }, false);
const areaOf = (ring) => ring.reduce((sum, [x, y], i) => { const [nx, ny] = ring[(i + 1) % ring.length]; return sum + x * ny - nx * y; }, 0) / 2;
/** Calmer, and only the points it needs. */
function simpler(ring, off) {
  const n = ring.length;
  const soft = ring.map(([x, y], i) => { const [[ax, ay], [bx, by]] = [ring[(i + n - 1) % n], ring[(i + 1) % n]]; return [(ax + bx + x * 2) / 4, (ay + by + y * 2) / 4]; });
  const keep = new Uint8Array(n + 1);
  const at = (i) => soft[i % n];
  const half = n >> 1;
  keep[0] = keep[half] = keep[n] = 1;
  const stack = [[0, half], [half, n]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [[ax, ay], [bx, by]] = [at(a), at(b)];
    const [dx, dy] = [bx - ax, by - ay], long = Math.hypot(dx, dy);
    let [most, which] = [off, -1];
    for (let i = a + 1; i < b; i += 1) {
      const [x, y] = at(i);
      const d = long ? Math.abs(dy * (x - ax) - dx * (y - ay)) / long : Math.hypot(x - ax, y - ay);
      if (d > most) [most, which] = [d, i];
    }
    if (which > 0) {
      keep[which] = 1;
      stack.push([a, which], [which, b]);
    }
  }
  return soft.filter((_, i) => keep[i]);
}

/**
 * What a tap at `at` colours in: { points, holes, under } on the plane, or null (nothing there to fill). `win`: the page; `near`: the
 * part of it that's seen, close up (then only that is looked at, finely, as long as the colour stays in it). `mirror`: its like on
 * the other side too, unless the colour is there already.
 */
export function pour({ strokes, at, win, near = null, mirror = false }) {
  const look = (part, whole) => {
    const k = Math.min(3.500, Math.sqrt(MOST / (part.w * part.h)));
    const [w, h] = [Math.max(8, Math.round(part.w * k)), Math.max(8, Math.round(part.h * k))];
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    paintPlane(ctx, strokes, part, k, false);
    const { data } = ctx.getImageData(0, 0, w, h);
    canvas.width = 0;
    const [sx, sy] = [Math.floor((at[0] - part.x) * k), Math.floor((at[1] - part.y) * k)];
    if (sx < 0 || sy < 0 || sx >= w || sy >= h) return null;
    let seed = sy * w + sx;
    const [r, g, b, a] = data.subarray(seed * 4, seed * 4 + 4);
    const empty = a < 40;
    const wall = new Uint8Array(w * h);
    for (let i = 0, j = 0; i < wall.length; i += 1, j += 4) {
      if (empty) wall[i] = data[j + 3] >= 70 ? 1 : 0;
      else wall[i] = data[j + 3] < 110 || Math.abs(data[j] - r) + Math.abs(data[j + 1] - g) + Math.abs(data[j + 2] - b) > 90 ? 1 : 0;
    }
    if (wall[seed]) return null;
    let { got, count, edge: out } = run(seed, w, h, (i) => !wall[i]);
    // Did it leak? With the small gaps shut, the same tap would have stayed in a much smaller place.
    const shut = Math.max(2, Math.round(Math.min(9 * k, w / 60)));
    const d = distances(wall, w, h);
    if (d[seed] <= shut * 3) {
      // Tapped close to a line: from the nearest free place on.
      let [best, where] = [Infinity, -1];
      const reach = shut * 3;
      for (let y = Math.max(0, sy - reach); y <= Math.min(h - 1, sy + reach); y += 1)
        for (let x = Math.max(0, sx - reach); x <= Math.min(w - 1, sx + reach); x += 1) {
          const i = y * w + x, away = Math.hypot(x - sx, y - sy);
          if (away < best && got[i] && d[i] > shut * 3) [best, where] = [away, i];
        }
      if (where >= 0) seed = where;
    }
    if (d[seed] > shut * 3) {
      const tight = run(seed, w, h, (i) => d[i] > shut * 3);
      // Back up to the lines, as far as they were made thicker and no further: through the gap it doesn't come out.
      const back = tight.got.slice(), reach = distances(back, w, h);
      wider(back, w, h, shut * 2, (i) => !wall[i] && reach[i] <= shut * 3 + 3);
      // What's left in the corners is small and shut in; what's left outside is neither.
      const seen = back.slice();
      for (let i = w; i < back.length - w; i += 1) {
        if (seen[i] || wall[i] || !(back[i - 1] || back[i + 1] || back[i - w] || back[i + w])) continue;
        const cells = [], rest = run(i, w, h, (j) => !wall[j], seen, cells);
        if (!rest.edge && rest.count < tight.count * 0.08) for (const j of cells) back[j] = 1;
      }
      const grown = back.reduce((sum, v) => sum + v, 0);
      if (grown < count * 0.72) [got, count, out] = [back, grown, tight.edge];
    }
    if (count < 12) return null;
    if (out && !whole) return undefined; // it goes on outside what was looked at
    // A little under the lines, so no paper shows between.
    wider(got, w, h, empty ? Math.max(1, Math.round(1.800 * k)) : 1);
    const all = rings(got, w, h).map((ring) => ({ ring, area: Math.abs(areaOf(ring)) })).sort((x, y) => y.area - x.area);
    const back = (ring) => simpler(ring, 0.45).map(([x, y]) => [part.x + x / k, part.y + y / k]);
    const [outer, ...inner] = all;
    return { points: back(outer.ring), holes: inner.filter(({ area }) => area > 14).slice(0, 60).map(({ ring }) => back(ring)), under: empty };
  };
  const got = (near && look(near, false)) ?? look(win, true) ?? null;
  return got && mirror && !within([WIDE - at[0], at[1]], got.points) ? { ...got, mirror } : got;
}
