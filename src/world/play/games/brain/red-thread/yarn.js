// How a thread is drawn on the board: a line of yarn that goes straight from pin to pin and round at every
// turn. Straight stretches can swing like a plucked string; the pins hold them still.

const ROUND = 0.36; // of a cell: how wide it goes round a pin

/**
 * The points a thread runs through. `stops`: the pins it passes, as [x, y]; the last may be a fingertip
 * anywhere. `swing`: how far a stretch swings out in its middle, `beat` where in its swing it is.
 */
export function route(stops, cell, swing = 0, beat = 0) {
  // Only the pins it turns at count.
  const turns = stops.filter((at, i) => {
    if (i === 0 || i === stops.length - 1) return true;
    const [a, b] = [stops[i - 1], stops[i + 1]];
    return Math.abs((at[0] - a[0]) * (b[1] - at[1]) - (at[1] - a[1]) * (b[0] - at[0])) > 0.5;
  });
  const points = [];
  if (turns.length < 2) return turns;
  for (let i = 0; i < turns.length - 1; i++) {
    const [ax, ay] = turns[i], [bx, by] = turns[i + 1];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    const dx = (bx - ax) / long, dy = (by - ay) / long;
    const round = Math.min(ROUND * cell, long / 2);
    const from = i === 0 ? 0 : round, to = long - (i === turns.length - 2 ? 0 : round);
    const parts = swing ? Math.max(2, Math.round((to - from) / (cell * 0.16))) : 1;
    for (let k = 0; k <= parts; k++) {
      const at = from + ((to - from) * k) / parts;
      const out = swing ? Math.sin((Math.PI * k) / parts) * swing * Math.cos(beat + i * 0.9) * Math.min(1, long / cell / 2.4) : 0;
      points.push([ax + dx * at - dy * out, ay + dy * at + dx * out]);
    }
    const after = turns[i + 2];
    if (!after) continue;
    const next = Math.hypot(after[0] - bx, after[1] - by) || 1;
    const wide = Math.min(ROUND * cell, next / 2);
    const [px, py] = [bx - dx * round, by - dy * round], [qx, qy] = [bx + ((after[0] - bx) / next) * wide, by + ((after[1] - by) / next) * wide];
    for (let k = 1; k < 7; k++) {
      const t = k / 7, u = 1 - t;
      points.push([u * u * px + 2 * u * t * bx + t * t * qx, u * u * py + 2 * u * t * by + t * t * qy]);
    }
  }
  return points;
}

const line = (points) => {
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  return path;
};

/** Yarn along the points: its shadow on the felt, a dark edge, its colour, and the twist of its plies. */
export function drawYarn(ctx, points, { colour, ink, ply }, width, { alpha = 1, shade = true } = {}) {
  if (points.length < 2) return;
  const path = line(points);
  ctx.save();
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.globalAlpha = alpha;
  if (shade) {
    ctx.save();
    ctx.translate(0, width * 0.32);
    ctx.strokeStyle = "rgba(6, 22, 28, 0.36)";
    ctx.lineWidth = width;
    ctx.stroke(path);
    ctx.restore();
  }
  ctx.strokeStyle = ink;
  ctx.lineWidth = width;
  ctx.stroke(path);
  ctx.strokeStyle = colour;
  ctx.lineWidth = width * 0.74;
  ctx.stroke(path);
  // The twist: short slanting strokes, one dark and one light, all the way along.
  const dark = new Path2D(), bright = new Path2D();
  const each = width * 0.66, half = width * 0.27;
  let want = each * 0.6;
  for (let i = 1, gone = 0; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const long = Math.hypot(bx - ax, by - ay);
    if (!long) continue;
    const dx = (bx - ax) / long, dy = (by - ay) / long;
    for (; want <= gone + long; want += each) {
      const x = ax + dx * (want - gone), y = ay + dy * (want - gone);
      dark.moveTo(x - dx * half * 0.9 + dy * half, y - dy * half * 0.9 - dx * half);
      dark.quadraticCurveTo(x + dx * half * 0.1, y + dy * half * 0.1, x + dx * half * 0.9 - dy * half, y + dy * half * 0.9 + dx * half);
      const lx = x + dx * each * 0.42, ly = y + dy * each * 0.42;
      bright.moveTo(lx - dx * half * 0.55 + dy * half * 0.75, ly - dy * half * 0.55 - dx * half * 0.75);
      bright.lineTo(lx + dx * half * 0.1 + dy * half * 0.05, ly + dy * half * 0.1 - dx * half * 0.05);
    }
    gone += long;
  }
  ctx.globalAlpha = alpha * 0.42;
  ctx.strokeStyle = ink;
  ctx.lineWidth = Math.max(1, width * 0.1);
  ctx.stroke(dark);
  ctx.globalAlpha = alpha * 0.85;
  ctx.strokeStyle = ply;
  ctx.lineWidth = Math.max(1.1, width * 0.13);
  ctx.stroke(bright);
  ctx.restore();
}

/** The way a thread should go, shown for a moment: a row of stitches. `along`: 0 to 1, how much of it is there. */
export function drawStitches(ctx, points, { colour }, width, along, alpha) {
  if (points.length < 2) return;
  let long = 0;
  for (let i = 1; i < points.length; i++) long += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  const shown = [points[0]];
  for (let i = 1, left = long * along; i < points.length && left > 0; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const part = Math.hypot(bx - ax, by - ay);
    const t = Math.min(1, left / (part || 1));
    shown.push([ax + (bx - ax) * t, ay + (by - ay) * t]);
    left -= part;
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = colour;
  ctx.lineWidth = width * 0.36;
  ctx.lineCap = "round";
  ctx.setLineDash([width * 0.62, width * 0.72]);
  ctx.stroke(line(shown));
  ctx.restore();
}

/** Where a point lies `part` (0 to 1) of the way along. */
export function along(points, part) {
  let long = 0;
  for (let i = 1; i < points.length; i++) long += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  let left = long * part;
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1], [bx, by] = points[i];
    const step = Math.hypot(bx - ax, by - ay);
    if (left <= step) return [ax + ((bx - ax) * left) / (step || 1), ay + ((by - ay) * left) / (step || 1)];
    left -= step;
  }
  return points.at(-1);
}
