// How the flowers are drawn. A petal here is a real little sheet: it grows out of the flower's axis, opens along its length, bends
// across, has a rim with waves, notches or teeth. It's turned to the eye, and what's seen of it is drawn: its inside, its outside, the
// lip that rolls over, each with its own light, its veins and the shadow it throws on the petals under it. So a half open flower or
// one from the side is the same plant seen another way. No hooks in here: all of it is painted once (_solo/paint.jsx).
import { inkOf, light, lit, mix, shade } from "./colour.js";

const RAD = Math.PI / 180;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
export const smooth = (v) => { const t = clamp(v); return t * t * (3 - 2 * t); };
const say = (v) => String(Math.round(v * 100) / 100);
export const xy = (p) => `${say(p[0])} ${say(p[1])}`;
/** The same numbers every time for the same seed. */
export function seeded(seed) {
  let at = (Math.abs(Math.round(seed * 7919)) + 17) % 2147483646 + 1;
  const next = () => ((at = (at * 16807) % 2147483647) / 2147483647);
  next.by = (much) => (next() - 0.5) * 2 * much;
  next();
  return next;
}
const tight = (v) => { const t = String(Math.round(v * 20) / 20); return t === "-0" ? "0" : t.replace(/^(-?)0\./, "$1."); };
const pair = (x, y) => { const b = tight(y); return `${tight(x)}${b[0] === "-" ? "" : " "}${b}`; };
/** The pen: soft lines through points, written short (each step from the last, its first handle mirrors the one before). */
function pen(d, from, points, closed) {
  let [x, y] = from; // (where the pen really is, rounding and all)
  const n = points.length, p = (i) => (closed ? points[(i + n) % n] : points[Math.min(n - 1, Math.max(0, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const a = p(i - 1), b = p(i), c = p(i + 1), e = p(i + 2);
    const h = [c[0] - (e[0] - b[0]) / 6 - x, c[1] - (e[1] - b[1]) / 6 - y], to = [c[0] - x, c[1] - y].map((v) => Math.round(v * 20) / 20);
    if (i === 0) d += `c${pair(b[0] + (c[0] - a[0]) / 6 - x, b[1] + (c[1] - a[1]) / 6 - y)} ${pair(...h)} ${pair(...to)}`;
    else d += `s${pair(...h)} ${pair(...to)}`;
    x += to[0];
    y += to[1];
  }
  return d;
}
const start = (p) => p.slice(0, 2).map((v) => Math.round(v * 20) / 20);
/** A soft line through points. `on`: goes on from where the pen is. */
export const curve = (points, on = false) => pen(`${on ? "L" : "M"}${pair(...start(points[0]))}`, start(points[0]), points, false);
/** A soft closed line through points. */
export const loop = (points) => `${pen(`M${pair(...start(points[0]))}`, start(points[0]), points, true)}Z`;

// ---------------------------------------------------------------- the eye and the light
const LIGHT = (() => { const v = [-0.52, 0.62, 0.6], l = Math.hypot(...v); return v.map((x) => x / l); })();
/** `tilt`: 0 looks straight into the flower, 90 sees it from the side. `roll`: leans it left or right. `at`: where its axis stands. */
export function eye({ tilt = 30, roll = 0, at = [0, 0], scale = 1 } = {}) {
  const ct = Math.cos(tilt * RAD), st = Math.sin(tilt * RAD), cr = Math.cos(roll * RAD), sr = Math.sin(roll * RAD);
  const turn = ([x, y, z]) => { const up = y * ct + z * st, near = z * ct - y * st; return [x * cr + up * sr, up * cr - x * sr, near]; };
  return { turn, see: (p) => { const [x, up, near] = turn(p); return [at[0] + x * scale, at[1] - up * scale, near * scale]; }, scale };
}
const bright = (n) => clamp(n[0] * LIGHT[0] + n[1] * LIGHT[1] + n[2] * LIGHT[2]);

// ---------------------------------------------------------------- one petal
const three = (list, v) => (typeof list === "function" ? list(v) : v < 0.5 ? list[0] + (list[1] - list[0]) * smooth(v * 2) * 1 : list[1] + (list[2] - list[1]) * ((v - 0.5) * 2) ** 1.5);
const HARDLY = 0.06;

/**
 * A petal: `phi` which way it grows (degrees, 0 is up, clockwise), `from` how far off the axis, `high` how far up it, `len`, `wid`
 * (half), `claw` how wide its foot is (of `wid`), `full` where it's at its widest, `drop` how far its rim falls to the sides, `round`
 * (1 pointed … 3 broad), `open` its angle off the axis at foot, middle and tip, `bend` the angle of its edges (more than 0: a cup) at
 * foot and tip, `rim(u)` waves or teeth on its rim, `wave` [how much, how many, where]: how it ripples.
 */
function sheet(p, look) {
  const { phi = 0, from = 0, high = 0, len, wid, claw = 0.3, full = 0.6, drop = 0.35, round = 2.4, open = [20, 40, 60], bend = [40, 20], rim, wave } = p;
  const N = 30, path = [[from, high, three(open, 0)]];
  for (let i = 1; i <= N * 1.15; i++) {
    const [r, z] = path[i - 1], a = three(open, Math.min(1, (i - 0.5) / N)) * RAD;
    path.push([r + (Math.sin(a) * len) / N, z + (Math.cos(a) * len) / N, three(open, Math.min(1, i / N))]);
  }
  const er = [Math.sin(phi * RAD), Math.cos(phi * RAD)], et = [er[1], -er[0]];
  const top = (u) => 1 - drop * Math.abs(u) ** round + (rim ? rim(u) : 0);
  const foot = bend[0] * RAD, more = (bend[1] - bend[0]) * RAD;
  return function spot(u, t) {
    const v = Math.max(0, t * top(u)), i = Math.min(path.length - 2, Math.floor(v * N)), f = v * N - i, p0 = path[i], p1 = path[i + 1];
    const r = p0[0] + (p1[0] - p0[0]) * f, z = p0[1] + (p1[1] - p0[1]) * f, a = (p0[2] + (p1[2] - p0[2]) * f) * RAD;
    const w = wid * (claw + (1 - claw) * smooth(v / full)), edge = foot + more * v || 1e-6, b = u * edge, k = edge / w;
    const nr = -Math.cos(a), nz = Math.sin(a); // its inside looks this way
    const side = Math.sin(b) / k, lie = Math.cos(b);
    let inward = (1 - lie) / k, lean = -Math.sin(b);
    if (wave) {
      const much = wave[0] * smooth(v * 1.1 - 0.1) ** 1.4, q = u * wave[1] + (wave[2] ?? 0);
      inward += much * Math.sin(q);
      lean -= ((much * wave[1] * Math.cos(q)) / w) * 0.75;
    }
    const out = r + nr * inward, flat = nr * lie;
    const nx = er[0] * flat + et[0] * lean, ny = er[1] * flat + et[1] * lean, nn = nz * lie, l = Math.sqrt(nx * nx + ny * ny + nn * nn);
    return { at: look.see([er[0] * out + et[0] * side, er[1] * out + et[1] * side, z + nz * inward]), n: look.turn([nx / l, ny / l, nn / l]), v };
  };
}

/** What's seen of a petal: pieces of its inside and its outside, with their outlines. */
function pieces(spot, cols) {
  const facing = (u, t) => spot(u, t).n[2];
  // Where the petal turns away sideways it's cut in two; then each column may roll over once.
  const cuts = [-1];
  let was = facing(-1, 0.55);
  for (let i = 1; i <= 24; i++) {
    const u = -1 + i / 12, is = facing(u, 0.55);
    if (was > 0 !== is > 0) {
      let lo = u - 1 / 12, hi = u;
      for (let k = 0; k < 9; k++) { const mid = (lo + hi) / 2; if (facing(mid, 0.55) > 0 === was > 0) lo = mid; else hi = mid; }
      if (lo - cuts.at(-1) > 0.05 && 1 - lo > 0.05) cuts.push(lo);
    }
    was = is;
  }
  cuts.push(1);
  const out = [];
  for (let c = 0; c < cuts.length - 1; c++) {
    const [a, b] = [cuts[c], cuts[c + 1]], n = Math.max(3, Math.round((b - a) * (cols ?? 5.5)));
    const us = Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
    const main = facing((a + b) / 2, 0.5) > 0;
    const rolls = us.map((u) => {
      const inside = Math.min(b - 0.02, Math.max(a + 0.02, u));
      for (let j = 11; j <= 20; j++) if (facing(inside, j / 20) > 0 !== main) {
        let lo = (j - 1) / 20, hi = j / 20;
        for (let k = 0; k < 7; k++) { const mid = (lo + hi) / 2; if (facing(inside, mid) > 0 === main) lo = mid; else hi = mid; }
        return lo;
      }
      return 1;
    });
    const rolled = rolls.some((t) => t < 1 - HARDLY);
    const one = (kind, low, high) => {
      const rimLine = us.map((u, i) => spot(u, high[i]).at), foot = us.map((u, i) => spot(u, low[i]).at);
      const rows = [0.2, 0.45, 0.7, 0.88];
      const left = rows.map((t) => spot(a, low[0] + (high[0] - low[0]) * t).at), right = rows.map((t) => spot(b, low[n] + (high[n] - low[n]) * t).at);
      const near = us.reduce((sum, u, i) => sum + [0.35, 0.65, 0.95].reduce((s, t) => s + spot(u, low[i] + (high[i] - low[i]) * t).at[2], 0) / 3, 0) / us.length;
      return { inside: kind, us, low, high, rim: rimLine, foot, left, right, near, tip: high.every((t) => t === 1), a, b };
    };
    out.push(one(main, us.map(() => 0), rolled ? rolls : us.map(() => 1)));
    if (rolled) out.push({ ...one(!main, rolls, us.map(() => 1)), roll: true });
  }
  return out;
}

/**
 * Draws petals (and whatever else stands among them: `{ near, node }`) from back to front.
 * Each petal: the numbers of `sheet`, and `c` its colour, `back` the colour of its outside, `dye(v, inside)` a colour of its own along its
 * length, `deep` how dark it is at its foot (0 … 1), `veins`, `line` how strong its line is, `marks(piece, on)` more on it, `near` a push forwards.
 */
export function draw(petals, look, key = "p") {
  const all = [];
  petals.forEach((p, i) => {
    if (p.node) return void all.push({ ...p, order: i });
    const spot = sheet(p, look);
    pieces(spot, p.cols).forEach((piece, k) => shows(spot, piece, p.thin ?? 0.2) && all.push({ p, spot, piece, near: piece.near + (p.near ?? 0) + (piece.roll ? 0.6 : 0), order: i, id: `${key}${i}${"abcdefgh"[k]}` }));
  });
  return stacked(all).map((one, i) => (one.node ? <g key={i}>{one.node}</g> : <Piece key={i} {...one} />));
}

/**
 * Is there anything to see of this piece? One that stands almost edge-on, or is so folded together that its outline crosses itself,
 * would only be a tangle of lines: what lies under it stays as calm shadow instead. `thin`: from how flat on it's drawn.
 */
function shows(spot, { us, low, high }, thin) {
  const rows = 6, grid = us.map((u, i) => Array.from({ length: rows + 1 }, (_, j) => spot(u, low[i] + ((high[i] - low[i]) * j) / rows)));
  let real = 0, seen = 0, net = 0;
  for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < rows; j++) {
    const [a, b, c, d] = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]].map((s) => s.at);
    const p = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], q = [d[0] - b[0], d[1] - b[1], d[2] - b[2]];
    const flat = p[0] * q[1] - p[1] * q[0];
    real += Math.hypot(p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], flat);
    seen += Math.abs(flat);
    net += flat;
  }
  return seen > real * thin && Math.abs(net) > seen * 0.72 && seen > 1.2;
}

const CELL = 1.7, WIDE = 96; // (a coarse grid over the drawing: what lies where, and how near)
/** What lies over what: wherever two pieces share a place, the nearer one is drawn later. */
function stacked(all) {
  const plots = all.map((one) => {
    const cells = new Map();
    const put = (at, near) => { const cell = Math.round(at[0] / CELL + WIDE / 2) + WIDE * Math.round(at[1] / CELL + WIDE / 2); const was = cells.get(cell); cells.set(cell, was == null ? near : (was + near) / 2); };
    if (one.piece) {
      const { us, low, high } = one.piece, n = us.length - 1;
      for (let i = 0; i <= n * 2; i++) {
        const k = i / 2, a = Math.floor(k), b = Math.ceil(k), u = (us[a] + us[b]) / 2, lo = (low[a] + low[b]) / 2, hi = (high[a] + high[b]) / 2;
        if (hi - lo < 0.03) continue;
        for (let j = 1; j <= 11; j++) { const at = one.spot(u * 0.97, lo + ((hi - lo) * j) / 11.5).at; put(at, at[2] + (one.p.near ?? 0)); }
      }
    } else for (const at of one.at ?? []) put(at, at[2]);
    return cells;
  });
  const n = all.length, over = Array.from({ length: n }, () => []), waits = new Array(n).fill(0);
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const [few, many, turn] = plots[i].size < plots[j].size ? [plots[i], plots[j], 1] : [plots[j], plots[i], -1];
    let sum = 0, shared = 0;
    for (const [cell, near] of few) { const other = many.get(cell); if (other != null) { shared++; sum += Math.max(-1.5, Math.min(1.5, near - other)); } }
    if (!shared) continue;
    const front = sum * turn > 0 ? i : j, behind = front === i ? j : i, much = Math.abs(sum) + 0.01;
    over[behind].push([front, much]);
    waits[front] += much;
  }
  const left = new Set(all.keys()), out = [];
  while (left.size) {
    let best = -1;
    for (const i of left) if (best < 0 || waits[i] < waits[best] - 1e-6 || (Math.abs(waits[i] - waits[best]) < 1e-6 && all[i].near < all[best].near)) best = i;
    left.delete(best);
    out.push(all[best]);
    for (const [front, much] of over[best]) waits[front] -= much;
  }
  return out;
}

function Piece({ p, spot, piece, id }) {
  const { c, back = null, dye, deep = 0.7, under = 0.55, veins = 5, line = 1, shadow = 1, ink = inkOf(back && !piece.inside ? back : c), marks, gloss = 1, sharp = false } = p;
  const face = piece.inside ? 1 : -1;
  const { us, low, high, rim, foot, left, right } = piece, n = us.length - 1;
  const at = (u, t) => { // (t runs within this piece)
    const k = clamp(((u - piece.a) / (piece.b - piece.a)) * n, 0, n), i = Math.min(n - 1, Math.floor(k)), f = k - i;
    const lo = low[i] + (low[i + 1] - low[i]) * f, hi = high[i] + (high[i + 1] - high[i]) * f;
    return spot(u, lo + (hi - lo) * t);
  };
  const mid = (piece.a + piece.b) / 2;
  const base = (v) => (dye ? dye(v, piece.inside) : !piece.inside && back ? back : c);
  const glow = (s) => {
    const hit = bright(s.n.map((x) => x * face)), dark = deep * (1 - smooth(s.v * 1.25)) ** 1.3 * (piece.inside ? 1 : under);
    return clamp(0.4 + 0.42 * hit + 0.09 * s.v - dark * 0.6);
  };
  // Light along it.
  const steps = [0, 0.22, 0.42, 0.62, 0.82, 1].map((t) => at(mid, t));
  const [p0, p1] = [steps[0].at, steps.at(-1).at], dx = p1[0] - p0[0], dy = p1[1] - p0[1], l2 = dx * dx + dy * dy;
  let last = 0;
  const flat = l2 < 1.4;
  const stops = steps.map((s) => { const o = flat ? 0 : clamp(((s.at[0] - p0[0]) * dx + (s.at[1] - p0[1]) * dy) / l2); last = Math.max(last, o); return [last, lit(base(s.v), glow(s))]; });
  // … and across it.
  const row = [0.02, 0.25, 0.5, 0.75, 0.98].map((f) => at(piece.a + (piece.b - piece.a) * f, 0.62));
  const [q0, q1] = [row[0].at, row.at(-1).at], middle = glow(row[2]);
  const across = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) > 1;
  const edge = sharp && piece.tip ? `L${rim.map((q) => pair(q[0], q[1])).join("L")}` : curve(rim, true);
  const outline = `${curve([foot[0], ...left, rim[0]])}${edge}${curve([rim[n], ...[...right].reverse(), foot[n]], true)}${foot.length > 2 && piece.roll ? curve([...foot].reverse(), true) : ""}Z`;
  const rib = (u, from = 0.14, to = 0.9) => curve([from, from + (to - from) * 0.33, from + (to - from) * 0.66, to].map((t) => at(u, t).at));
  const lines = [];
  for (let k = 1; k <= veins; k++) lines.push(rib(piece.a + ((piece.b - piece.a) * k) / (veins + 1), 0.16, 0.86 - (k % 2) * 0.1));
  const small = Math.abs([...foot, ...right, ...[...rim].reverse(), ...[...left].reverse()].reduce((sum, p, i, ring) => { const q = ring[(i + 1) % ring.length]; return sum + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2 < 2.2;
  const inner = us.slice(1, -1).map((u) => at(u, 0.95).at);
  const rimLight = bright(at(mid, 0.9).n.map((x) => x * face));
  return (
    <g>
      <defs>
        <path id={id} d={outline} />
        <linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1={say(p0[0])} y1={say(p0[1])} x2={say(flat ? p0[0] + 1 : p1[0])} y2={say(p1[1])}>
          {flat ? <stop offset="0" stopColor={stops[3][1]} /> : stops.map(([o, colour], i) => <stop key={i} offset={say(o)} stopColor={colour} />)}
        </linearGradient>
        {across && (
          <linearGradient id={`${id}x`} gradientUnits="userSpaceOnUse" x1={say(q0[0])} y1={say(q0[1])} x2={say(q1[0])} y2={say(q1[1])}>
            {row.map((s, i) => { const more = glow(s) - middle; return <stop key={i} offset={i / 4} stopColor={more > 0 ? "#fff" : shade(base(0.6), 1)} stopOpacity={say(Math.min(0.55, Math.abs(more) * (more > 0 ? 0.9 : 1.15)))} />; })}
          </linearGradient>
        )}
      </defs>
      {shadow > 0 && <use href={`#${id}`} transform="translate(1.1 2.3)" fill={ink} opacity={say(0.09 * shadow)} />}
      {shadow > 0 && <use href={`#${id}`} transform="translate(0.5 1.1)" fill={ink} opacity={say(0.18 * shadow)} />}
      <use href={`#${id}`} fill={`url(#${id}l)`} />
      {across && <use href={`#${id}`} fill={`url(#${id}x)`} />}
      {lines.length > 0 && <path d={lines.join("")} fill="none" stroke={ink} strokeOpacity={piece.inside ? 0.17 : 0.13} strokeWidth="0.34" strokeLinecap="round" />}
      {marks?.(piece, at, ink)}
      {piece.tip && inner.length > 1 && <path d={curve(inner)} fill="none" stroke={light(base(1), 0.7)} strokeOpacity={say((0.12 + rimLight * 0.5) * gloss)} strokeWidth="0.6" strokeLinecap="round" />}
      <use href={`#${id}`} fill="none" stroke={ink} strokeOpacity={small ? 0.25 : 0.86} strokeWidth={say(0.38 * line)} strokeLinejoin="round" />
    </g>
  );
}

// ---------------------------------------------------------------- small flowers on a cluster, seeds on a disk
/** `n` petals round a middle, as one line: `notch` how deep each tip is cut, `sharp` how pointed (0 … 1). */
export function star(n, len, wid, notch = 0, sharp = 0) {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n, c = Math.cos(a), s = Math.sin(a), at = (x, y) => pair(x * c - y * s, x * s + y * c), w = wid * (1 - sharp * 0.55);
    d += `M0 0C${at(-wid * 0.85, -len * 0.2)} ${at(-wid * 1.2, -len * (0.98 - sharp * 0.25))} ${at(-w * (notch ? 0.42 : 0.12), -len)}${notch ? `Q${at(0, -len * (1 - notch))} ${at(w * 0.42, -len)}` : `Q${at(0, -len * 1.02)} ${at(w * 0.12, -len)}`}C${at(wid * 1.2, -len * (0.98 - sharp * 0.25))} ${at(wid * 0.85, -len * 0.2)} 0 0Z`;
  }
  return d;
}
/** Lays something flat on a surface that looks the way `n` (as the eye sees it): a small flower on a ball of them. */
export const laid = (at, n, turn = 0, scale = 1) => {
  const a = Math.atan2(-n[1], n[0]), k = Math.max(0.22, n[2]), c = Math.cos(a), s = Math.sin(a), t = (turn * Math.PI) / 180, ct = Math.cos(t), st = Math.sin(t);
  // (squeezed along the way it leans)
  const m = [c * c * k + s * s, c * s * (k - 1), c * s * (k - 1), s * s * k + c * c].map((v) => v * scale);
  return `matrix(${say(m[0] * ct + m[2] * st)} ${say(m[1] * ct + m[3] * st)} ${say(-m[0] * st + m[2] * ct)} ${say(-m[1] * st + m[3] * ct)} ${say(at[0])} ${say(at[1])})`;
};
/** Seeds or tiny florets in a sunflower's spiral on a low dome: `tone(q)` their colour from the middle (0) to the rim (1), `size(q)`. */
export function disk(view, { r = 8, high = 2, up = 2.4, n = 60, tone, size, near = 6, under }) {
  const grains = Array.from({ length: n }, (_, i) => { const q = Math.sqrt((i + 0.5) / n), a = i * 2.39996, z = high + up * (1 - q * q); const at = view.see([Math.sin(a) * r * q, Math.cos(a) * r * q, z]); return { at, q }; }).sort((a, b) => a.at[2] - b.at[2]);
  const rim = Array.from({ length: 14 }, (_, i) => view.see([Math.sin((i * Math.PI) / 7) * r * 1.05, Math.cos((i * Math.PI) / 7) * r * 1.05, high - 0.4])), c = under ?? tone(0.8), ink = inkOf(c);
  return {
    near: view.see([0, 0, high + up])[2] + near, at: rim.map(([x, y, z]) => [x, y, z + near]),
    node: (
      <g>
        <path d={loop(rim)} transform="translate(0.7 1.6)" fill={ink} opacity="0.3" />
        <path d={loop(rim)} fill={shade(c, 0.45)} stroke={ink} strokeWidth="0.5" />
        {grains.map(({ at, q }, i) => { const t = tone(Math.round(q * 7) / 7), s = (size?.(q) ?? 0.9) * view.scale; return <circle key={i} cx={say(at[0])} cy={say(at[1])} r={say(s)} fill={t} stroke={ink} strokeOpacity="0.55" strokeWidth="0.25" />; })}
        <path d={grains.filter((_, i) => i % 2 === 0).map(({ at, q }) => { const s = (size?.(q) ?? 0.9) * view.scale; return `M${pair(at[0] - s * 0.35, at[1] - s * 0.35)}h.01`; }).join("")} stroke="#fff" strokeOpacity="0.6" strokeWidth="0.6" strokeLinecap="round" />
      </g>
    ),
  };
}

/** Something round and small, lit from above left: a pearl, a seed, an anther. */
export const dot = (x, y, r, c, key) => (
  <g key={key}>
    <circle cx={say(x)} cy={say(y)} r={say(r)} fill={c} stroke={inkOf(c)} strokeWidth={say(Math.min(0.4, r * 0.3))} />
    <circle cx={say(x - r * 0.28)} cy={say(y - r * 0.32)} r={say(r * 0.38)} fill={light(c, 0.65)} />
  </g>
);
export { clamp, mix, RAD, say, bright };
