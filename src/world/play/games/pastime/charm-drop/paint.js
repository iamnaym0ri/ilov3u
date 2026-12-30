// What's in the jar, drawn a frame at a time: the falling charm hangs on the finger and leans, turns on a spring, falls through
// when it's dropped; what it lands on gives way under it; a full row rolls up from the left, and the ones above come down.
import { COLS, PIECES, ROWS, cellsOf, ghostOf, move } from "./engine.js";
import { CHARM_LOOKS, drawCell } from "./art.jsx";

export const ROLL_MS = 270, SETTLE_MS = 170, LAND_MS = 340, EMPTY_MS = 420;
export const freshLoop = () => ({ dt: 0, lock: 0, resets: 0, hold: 0, strung: null, land: null, fall: null, empty: null, x: null, y: null, turn: 0, spin: 0, lean: 0, pull: 0, bump: 0, gx: null, who: "" });

/** Brings the falling charm after its place: sideways fast, down softly. True while anything of it still moves. */
export function glide(L, g, dt, calm) {
  const { x, y, type } = g.current;
  const who = `${g.pieces}:${type}`;
  if (calm || L.x == null || L.who !== who) {
    // (A new one comes in through the mouth of the jar.)
    const fresh = !calm && L.who && L.who !== who;
    Object.assign(L, { x, y: fresh ? y - 2.2 : y, who, turn: 0, spin: 0, lean: 0, bump: 0, gx: null });
    return fresh;
  }
  // The finger is a little further than the square it's on: the charm leans over there, less so against a wall.
  const free = L.pull && move(g, Math.sign(L.pull)) !== g;
  const to = x + (L.pull || 0) * (free ? 0.4 : 0.1) + L.bump;
  L.bump *= Math.exp(-dt * 22);
  L.x += (to - L.x) * (1 - Math.exp(-dt * 27));
  L.y += (y - L.y) * (1 - Math.exp(-dt * 19));
  L.lean += (Math.max(-0.17, Math.min(0.17, (to - L.x) * 0.2)) - L.lean) * (1 - Math.exp(-dt * 24));
  for (let i = 0; i < 4; i++) {
    L.spin += (-L.turn * 1000 - L.spin * 44) * (dt / 4);
    L.turn += L.spin * (dt / 4);
  }
  const busy = Math.abs(to - L.x) + Math.abs(y - L.y) > 0.015 || Math.abs(L.turn) > 0.004 || Math.abs(L.lean) > 0.003 || Math.abs(L.bump) > 0.01;
  if (!busy) Object.assign(L, { x: to, y, turn: 0, spin: 0, lean: 0, bump: 0 });
  return busy;
}

/** Everything that takes time has run out. True when something still shows. */
export function settle(L, now, calm) {
  if (L.fall && now - L.fall.at >= L.fall.ms) L.fall = null;
  if (L.strung && now - L.strung.at > (calm ? 120 : ROLL_MS + SETTLE_MS)) {
    // What came down lands, too, only more softly.
    const { rows, cells } = L.strung;
    if (!calm && cells) L.land = { at: now, hard: 0.55, cells: new Set(cells) };
    L.strung = null;
    L.just = rows;
  }
  if (L.land && now - L.land.at > LAND_MS) L.land = null;
  if (L.empty && now - L.empty.at > EMPTY_MS) L.empty = null;
  return Boolean(L.fall || L.strung || L.land || L.empty);
}

/** A row rolled up: a sweet of its own charms' colours, turned by `angle`. */
export function drawRoll(ctx, x, y, r, angle, kinds) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "#5a2338";
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, 7);
  ctx.fill();
  const rings = 3, wide = (r * 0.9) / (rings + 0.35);
  ctx.lineCap = "butt";
  ctx.lineWidth = wide * 0.86;
  let k = 0;
  for (let ring = 0; ring < rings; ring++) {
    const at = r * 0.92 - wide * (ring + 0.5), parts = 5 - ring;
    for (let i = 0; i < parts; i++) {
      ctx.strokeStyle = CHARM_LOOKS[kinds[k++ % kinds.length]][i % 2 ? "top" : "fill"];
      ctx.beginPath();
      ctx.arc(0, 0, at, (i / parts) * 6.283 + ring, ((i + 1) / parts) * 6.283 + ring + 0.03);
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#fffaf5";
  ctx.beginPath();
  ctx.arc(0, 0, wide * 0.42, 0, 7);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
  ctx.lineWidth = r * 0.1;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(x, y, r * 0.74, 3.6, 4.5);
  ctx.stroke();
}

/** How flat something is this long after it was hit: at once, then back, a touch too far, still. */
const flat = (t) => Math.min(1, t / 0.09) * Math.exp(-5.2 * t) * Math.cos(10.5 * Math.max(0, t - 0.09));

export function paint(ctx, g, cell, sprites, L, now) {
  const w = COLS * cell, h = ROWS * cell;
  const dark = document.documentElement.dataset.scheme === "dark";
  ctx.clearRect(0, 0, w, h);
  // The inside of the jar: every other column a breath darker, so a charm can be aimed by eye.
  ctx.fillStyle = dark ? "rgba(190, 210, 255, 0.05)" : "rgba(77, 99, 168, 0.075)";
  for (let x = 1; x < COLS; x += 2) ctx.fillRect(x * cell, 0, cell, h);

  const one = (type, x, y) => drawCell(ctx, sprites, type, x * cell, y * cell, cell);
  const falling = L.fall && now < L.fall.at + L.fall.ms ? L.fall : null;
  const skip = falling ? new Set(falling.cells.map(([x, y]) => `${x},${y}`)) : null;

  if (L.empty) {
    // Tipped out: row by row they go up and over the lip.
    const { grid, at } = L.empty;
    grid.forEach((row, y) => row.forEach((type, x) => {
      if (!type) return;
      const t = Math.max(0, Math.min(1, (now - at - (y * 7 + ((x * 5) % 9) * 6)) / 250));
      if (t < 1) ctx.globalAlpha = 1 - t * t, one(type, x + ((x % 3) - 1) * t * 0.6, y - t * t * 5 + t * 0.6);
    }));
    ctx.globalAlpha = 1;
  } else if (L.strung && now >= L.strung.at) {
    const { rows, grid, at } = L.strung;
    const t = (now - at) / ROLL_MS;
    const down = Math.min(1, Math.max(0, ((t - 1) * ROLL_MS) / SETTLE_MS)) ** 2;
    for (let y = 0; y < ROWS; y++) {
      if (rows.includes(y)) continue;
      const by = rows.filter((row) => row > y).length * down;
      for (let x = 0; x < COLS; x++) if (grid[y][x]) one(grid[y][x], x, y + by);
    }
    if (t < 1)
      for (const y of rows) {
        // (It gathers speed, and grows with every charm it takes up.)
        const far = t * t * (2.1 - 1.1 * t) * (COLS + 0.4) - 0.3;
        for (let x = Math.max(0, Math.floor(far + 0.4)); x < COLS; x++) one(grid[y][x], x, y);
        drawRoll(ctx, (far + 0.1) * cell, (y + 0.92) * cell - (0.42 + far * 0.035) * cell, (0.42 + Math.max(0, far) * 0.035) * cell, far * 1.5, grid[y]);
      }
  } else if (L.land && now >= L.land.at) {
    // What has just come down presses itself flat for a moment, and so does what's under it, less with every charm.
    const b = flat((now - L.land.at) / LAND_MS) * 0.2 * (L.land.hard ?? 1);
    for (let x = 0; x < COLS; x++) {
      let top = -1;
      for (let y = 0; y < ROWS; y++) if (L.land.cells.has(`${x},${y}`)) top = y;
      let sunk = 0;
      for (let y = ROWS - 1; y >= 0; y--) {
        const type = g.grid[y][x];
        if (!type) { sunk = 0; continue; }
        const under = y - top;
        const give = top < 0 || y < top - 3 ? 0 : L.land.cells.has(`${x},${y}`) ? 1 : under > 0 && under < 5 ? 0.5 * 0.6 ** (under - 1) : 0;
        const s = 1 - b * give;
        ctx.drawImage(sprites[type], (x - (1 - s) * 0.22) * cell, (y + 1 - s) * cell + sunk, cell * (1 + (1 - s) * 0.44), cell * s);
        sunk += (1 - s) * cell;
      }
    }
  } else {
    const grid = L.strung?.grid ?? g.grid; // (a row that's about to roll up still lies there while its last charm falls)
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (grid[y][x] && !skip?.has(`${x},${y}`)) one(grid[y][x], x, y);
  }

  if (falling) {
    // Let go: it falls through, long and thin, and a breath of its colour hangs behind it.
    const t = Math.min(1, (now - falling.at) / falling.ms), y0 = -falling.far * (1 - t * t);
    ctx.fillStyle = CHARM_LOOKS[falling.type].fill;
    for (const x of new Set(falling.cells.map(([cx]) => cx))) {
      const top = Math.min(...falling.cells.filter(([cx]) => cx === x).map(([, cy]) => cy));
      ctx.globalAlpha = 0.2;
      ctx.fillRect((x + 0.16) * cell, (top - falling.far) * cell, cell * 0.68, (falling.far + y0 + 0.4) * cell);
    }
    ctx.globalAlpha = 1;
    for (const [x, y] of falling.cells) ctx.drawImage(sprites[falling.type], (x + 0.04) * cell, (y + y0 - 0.1) * cell, cell * 0.92, cell * 1.12);
  }

  if (g.over || !g.current || L.empty) return;
  const look = CHARM_LOOKS[g.current.type];
  // Where it will land: an outline, never mistaken for a charm that's there.
  if (!L.strung) {
    const ghost = ghostOf(g);
    L.gx = L.gx == null ? ghost.x : L.gx + (ghost.x - L.gx) * 0.5;
    ctx.strokeStyle = dark ? look.top : look.edge;
    ctx.fillStyle = look.fill;
    ctx.lineWidth = Math.max(1.4, cell * 0.06);
    for (const [x, y] of cellsOf(ghost)) {
      if (y < 0) continue;
      ctx.beginPath();
      ctx.roundRect?.((x + L.gx - ghost.x) * cell + 2.5, y * cell + 2.5, cell - 5, cell - 5, cell * 0.22);
      ctx.globalAlpha = 0.14;
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  if (falling) return;
  const { x, y, type } = g.current, half = PIECES[type].size / 2;
  ctx.save();
  ctx.translate(((L.x ?? x) + half) * cell, ((L.y ?? y) + half) * cell);
  ctx.rotate((L.turn || 0) + (L.lean || 0));
  for (const [cx, cy] of cellsOf(g.current)) one(type, cx - x - half, cy - y - half);
  ctx.restore();
}
