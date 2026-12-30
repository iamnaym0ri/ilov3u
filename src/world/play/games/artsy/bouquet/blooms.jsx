// The big flowers, each built the way it grows (petals.jsx). `look`: 0 open, 1 half open or turned, 2 from the side or a bud.
import { inkOf, light, lit, mix, shade } from "./colour.js";
import { bright, curve, disk, draw, eye, laid, loop, say, seeded, smooth, star, xy } from "./petals.jsx";

const GREEN = "#7fae62";
/** The green leaves right under a flower (seen when it's turned to the side): `n` of them, `len` long, `open` how far they stand off. */
export const sepals = (n, { len = 12, wid = 2.6, from = 1.4, high = -1.5, open = [70, 95, 120], c = GREEN, turn = 0, ...rest } = {}) =>
  Array.from({ length: n }, (_, i) => ({ phi: turn + (360 / n) * i, c, back: mix(c, "#4d7a45", 0.35), len: len * (1 + 0.12 * Math.sin(i * 2.3)), wid, from, high, open, claw: 0.7, full: 0.35, drop: 0.75, round: 1.1, bend: [50, 20], veins: 1, deep: 0.4, near: -1.5, ...rest }));
/** The green knob a flower sits on, seen from the side. */
export function knob(view, { r = 3.4, z = -2.6, c = GREEN, tilt = 64, long = 1.25 } = {}) {
  const near = tilt > 56 ? 40 : -60;
  const [x, y] = view.see([0, 0, z]), line = inkOf(c), s = view.scale * r;
  const d = `M${say(x - s)} ${say(y - s * 0.7)}C${say(x - s * 1.05)} ${say(y + s * 0.7)} ${say(x - s * 0.45)} ${say(y + s * long)} ${say(x)} ${say(y + s * long)}C${say(x + s * 0.45)} ${say(y + s * long)} ${say(x + s * 1.05)} ${say(y + s * 0.7)} ${say(x + s)} ${say(y - s * 0.7)}Q${say(x)} ${say(y - s * 0.1)} ${say(x - s)} ${say(y - s * 0.7)}Z`;
  return { near, at: [[x, y, near]], node: <g><path d={d} fill={c} stroke={line} strokeWidth="0.4" strokeLinejoin="round" /><path d={`M${say(x + s * 0.2)} ${say(y - s * 0.3)}C${say(x + s * 0.5)} ${say(y + s * 0.5)} ${say(x + s * 0.2)} ${say(y + s)} ${say(x)} ${say(y + s * long)}C${say(x + s * 0.5)} ${say(y + s * long)} ${say(x + s * 1.05)} ${say(y + s * 0.6)} ${say(x + s)} ${say(y - s * 0.7)}Z`} fill={shade(c, 0.4)} opacity="0.6" /><path d={`M${say(x - s * 0.62)} ${say(y - s * 0.3)}C${say(x - s * 0.7)} ${say(y + s * 0.4)} ${say(x - s * 0.45)} ${say(y + s * long * 0.6)} ${say(x - s * 0.25)} ${say(y + s * long * 0.82)}`} fill="none" stroke={light(c, 0.55)} strokeWidth="0.7" strokeLinecap="round" /></g> };
}
/** A rim that's a little uneven, with one soft tip somewhere. */
export const uneven = (next, tip = 0.03, wave = 0.012) => { const a = next.by(0.35), s = next() * 6; return (u) => tip * Math.exp(-(((u - a) / 0.18) ** 2)) + wave * Math.sin(u * 7 + s); };
/** A rim with `n` notches in it. */
export const notched = (next, n = 2, much = 0.1) => { const cuts = Array.from({ length: n }, (_, i) => [-0.7 + (1.4 * (i + 0.5)) / n + next.by(0.16), much * (0.5 + next()), 0.05 + next() * 0.06]); const s = next() * 6; return (u) => cuts.reduce((sum, [a, h, w]) => sum - h * Math.exp(-(((u - a) / w) ** 2)), 0) + 0.02 * Math.sin(u * 9 + s); };

// ---------------------------------------------------------------- rose
// A spiral: every petal starts 144 degrees on from the last. The heart is still rolled up, further out they open, and the outermost
// roll their lip back.
export function Rose({ c, look = 0 }) {
  const next = seeded(11 + look * 7);
  const n = [30, 24, 16][look], tilt = [27, 37, 66][look], gape = [1, 0.72, 0.42][look], big = [1.05, 1.06, 1.14][look];
  const view = eye({ tilt, roll: [-6, 8, -7][look], at: [0, [7, 12, 16][look]], scale: big });
  const petals = look ? [...sepals(5, { len: 17, open: [60, 90, 130], turn: 20 }), knob(view, { tilt })] : [];
  for (let k = 0; k < n; k++) {
    const q = k / (n - 1), o = smooth(q * 1.1) * gape, w = 3.6 + q ** 0.8 * 14.4;
    petals.push({
      phi: 20 + k * 144 + next.by(9), c, deep: 1.15 - q * 0.4, under: look === 2 ? 0.35 : 1.25 - q * 0.5,
      from: 1.2 + q * 1.6, high: -q * 1.5, len: 15 + q * 15.5 + next.by(0.8), wid: w + next.by(0.5), claw: look === 2 ? 0.34 : 0.55, full: 0.5,
      drop: 0.24, round: 3, open: [6 + o * 30, 2 + o * 62, -10 + o * 122 + next.by(5)], bend: [160 - q * 105, 140 - q * 118 + next.by(6)],
      rim: uneven(next), veins: q < 0.35 ? 0 : 5, shadow: 1.2,
    });
  }
  return <g>{draw(petals, view, "r")}</g>;
}

// ---------------------------------------------------------------- peony
// Two rings of broad guard petals, a bowl, and in it a whole crowd of narrow ones, crumpled and torn at the rim, in a dome.
export function Peony({ c, look = 0 }) {
  const next = seeded(31 + look * 5), tilt = [26, 44, 64][look];
  const view = eye({ tilt, roll: [5, -7, 6][look], at: [0, [6, 12, 17][look]], scale: [1.04, 1.06, 1.12][look] });
  const petals = look ? [...sepals(4, { len: 11, wid: 4.2, open: [80, 46, 74], turn: 45, near: look === 2 ? 30 : -1.5 }), knob(view, { tilt })] : [];
  const shut = [0, 0.32, 0.62][look]; // (how far it's still closed)
  const guard = [[7, 29.5, 13.5, 1], [6, 25.5, 12.5, 0.72]];
  guard.forEach(([m, len, wid, out], ring) => {
    for (let i = 0; i < m; i++) petals.push({
      phi: ring * 27 + (360 / m) * i + next.by(7), c, deep: 0.8, under: 0.4, from: 2.4, high: ring, len: len + next.by(1.2), wid: wid + next.by(0.8), claw: 0.4, full: 0.58,
      drop: 0.22, round: 3, open: [66 - shut * 14, (74 - shut * 66) * out + 6, (84 - shut * 104) * out + 4 + next.by(8)], bend: [40 + shut * 30, 34 + shut * 34 + next.by(8)],
      rim: notched(next, 2, 0.07), veins: 6, shadow: 1.2, wave: [0.6, 5, next() * 6],
    });
  });
  const crowd = [[8, 10, 18.5, 7.4, 62], [8, 7.6, 19, 6.6, 46], [7, 5.2, 19.5, 5.8, 30], [5, 3, 19.5, 5, 14], [4, 1.3, 18.5, 4.2, -4]];
  crowd.forEach(([m, from, len, wid, open], ring) => {
    for (let i = 0; i < m; i++) petals.push({
      phi: ring * 21 + (360 / m) * i + next.by(12), c: mix(light(c, 0.16), shade(c, 0.3), ring * 0.1), deep: 1.05, under: 0.7, from: from * (1 - shut * 0.4), high: 0.5 + ring * 0.5, len: len + next.by(2.4), wid: wid + next.by(1), claw: 0.5, full: 0.75,
      drop: 0.16, round: 2.4, open: [open * (0.6 - shut * 0.4), open * (0.8 - shut * 0.5) + next.by(8), open * (1 - shut) - 30 + next.by(28)], bend: [60, 74 + next.by(26)],
      rim: notched(next, 2, 0.13), veins: ring < 2 ? 3 : 0, shadow: 1, line: 0.9, wave: [1, 5 + next() * 2, next() * 6],
    });
  });
  return <g>{draw(petals, view, "p")}</g>;
}

// ---------------------------------------------------------------- ranunculus
// Paper-thin cups one inside the other, dozens of them, all about as high; only their rims show. In the middle a green eye, still shut.
export const Ranunculus = ({ c, look = 0 }) => (look === 2 ? <RanunculusSide c={c} look={2} /> : <RanunculusOpen c={c} look={look} />);
/** From above the cups wrap over one another towards the eye: strictly one ring after the other, from the rim to the heart. */
function RanunculusOpen({ c, look }) {
  const next = seeded(51 + look * 3), rings = 13, wide = [32.5, 31.5][look], cos = [0.93, 0.74][look], sin = [0.36, 0.67][look], up = [13, 21][look], foot = [4, 9][look];
  const eyeGreen = "#a3bd5e", roll = [-7, 6][look], ink = inkOf(c), petals = [];
  const at = (r, a, h) => [Math.sin(a) * r, foot - Math.cos(a) * r * cos - h * sin];
  for (let ring = 0; ring < rings; ring++) {
    const q = 1 - ring / (rings - 1), r = 3.4 + (wide - 3.4) * q ** 0.94, m = ring < 2 ? 6 : ring < 9 ? 5 : ring < 11 ? 4 : 3, half = (Math.PI / m) * (ring < 2 ? 1.35 : 1.42), h = up * (1 - q * q), turn = ring * 0.73 + next() * 0.3;
    const own = ring > rings - 5 ? mix(c, eyeGreen, [0.3, 0.62, 0.86, 1][ring - (rings - 4)] ?? 0.1) : mix(c, light(c, 0.3), (ring % 3) * 0.32);
    for (let i = 0; i < m; i++) {
      const a = turn + (i * 2 * Math.PI) / m + next.by(0.07), s = next() * 6, dip = next.by(0.5), far = ring < 2 ? 1.6 : 0.5;
      // Its rim, a shade uneven, falling off to both sides; its foot is far under the next ring.
      const rim = Array.from({ length: 9 }, (_, k) => { const u = k / 4 - 1; return at(r * (1 - 0.13 * Math.abs(u) ** 2.6) + Math.sin(u * 3.4 + s) * far * 0.6 - Math.exp(-(((u - dip) / 0.16) ** 2)) * far * 0.8, a + u * half, h - Math.abs(u) ** 2 * 0.8); });
      petals.push({ rim, heart: at(r * 0.12, a, h), a, r, q, h, own, ring, half, m: at(r, a, h) });
    }
  }
  return (
    <g transform={`rotate(${roll})`} strokeLinejoin="round" strokeLinecap="round">
      {look === 1 && <g>{draw([...sepals(5, { len: 15, wid: 3.6, from: 8, open: [92, 86, 100], c: "#8fb46c", turn: 20 })], eye({ tilt: 48, at: [0, 11], scale: 1.05 }), "nc")}</g>}
      {petals.map(({ rim, heart, a, r, q, own, ring, m }, i) => {
        // Lit from above left: a petal there turns its back to the light, one below right lies in the shade of the dome.
        const toLight = Math.cos(a + 0.7), high = clampTo(0.7 + toLight * 0.14 - q * 0.02), low = clampTo(0.3 + toLight * 0.12 - (1 - q) * 0.05), tone = inkOf(own);
        const d = `${curve(rim)}L${xy(heart)}Z`, inner = rim.slice(1, -1).map(([x, y]) => [x + (heart[0] - x) * (0.9 / r + 0.02), y + (heart[1] - y) * (0.9 / r + 0.02)]), id = `rn${i}`, step = Math.max(0.35, 1 - 5.6 / r);
        return (
          <g key={i}>
            <defs><path id={id} d={d} /><linearGradient id={`${id}l`} gradientUnits="userSpaceOnUse" x1={say(heart[0])} y1={say(heart[1])} x2={say(m[0])} y2={say(m[1])}><stop offset={say(step * 0.9)} stopColor={lit(own, low)} /><stop offset={say(step + (1 - step) * 0.55)} stopColor={lit(own, (low + high) / 2 + 0.04)} /><stop offset="1" stopColor={lit(own, high)} /></linearGradient></defs>
            <use href={`#${id}`} transform="translate(0.9 1.700)" fill={ring < 1 ? ink : tone} opacity={ring < 1 ? 0.13 : 0.17} />
            <use href={`#${id}`} fill={`url(#${id}l)`} />
            {ring < 2 && [-0.5, -0.15, 0.2, 0.55].map((u) => { const p = rim[Math.round((u + 1) * 4)], f = (k) => [heart[0] + (p[0] - heart[0]) * k, heart[1] + (p[1] - heart[1]) * k]; return <path key={u} d={`M${xy(f(0.72))}L${xy(f(0.93))}`} stroke={ink} strokeOpacity="0.16" strokeWidth="0.35" />; })}
            <path d={curve(inner)} fill="none" stroke={light(own, 0.75)} strokeOpacity={say(0.34 + Math.max(0, toLight) * 0.4)} strokeWidth="0.6" />
            <path d={curve(rim)} fill="none" stroke={tone} strokeOpacity="0.86" strokeWidth={ring < 1 ? 0.42 : 0.34} />
          </g>
        );
      })}
      <circle cx={say(at(0, 0, up)[0])} cy={say(at(0, 0, up)[1])} r="2.300" fill={shade(eyeGreen, 0.35)} stroke={inkOf(eyeGreen)} strokeWidth="0.35" />
      <path d={`M${xy([-0.9, at(0, 0, up)[1] - 0.7])}q0.9-0.9 1.800 0`} fill="none" stroke={light(eyeGreen, 0.6)} strokeWidth="0.55" />
    </g>
  );
}
const clampTo = (v) => Math.max(0, Math.min(1, v));
function RanunculusSide({ c, look = 0 }) {
  const next = seeded(51 + look * 3);
  const rings = [12, 11, 9][look], tilt = [24, 45, 64][look], wide = [25, 24, 20][look];
  const view = eye({ tilt, roll: [-7, 7, -5][look], at: [0, [7, 13, 13][look]], scale: [1.1, 1.12, 1.26][look] });
  const eyeGreen = "#9dba5c";
  const petals = look ? [...sepals(5, { len: 10, wid: 3.4, open: [84, 78, 96], c: "#8fb46c", near: look === 2 ? 30 : -1.5 }), knob(view, { tilt, c: "#8fb46c" })] : [];
  for (let ring = 0; ring < rings; ring++) {
    const q = ring / (rings - 1), m = ring < 2 ? 3 : 5, last = Math.max(0, (q - 0.8) / 0.2) * [1, 0.7, 0.2][look];
    // Its rim stands `out` from the middle and `up` high: the whole crowd makes a flat dome.
    const from = 0.8 + q * 6.5, out = 1.7 + q ** 0.92 * wide - 1.7 * q, up = [15, 15, 19][look] - q * q * 5 - last * 5, lean = (Math.atan2(out - from, up) * 180) / Math.PI;
    for (let i = 0; i < m; i++) petals.push({
      phi: ring * 41 + (360 / m) * i + next.by(6), c: ring < 4 ? mix(eyeGreen, c, 0.1 + ring * 0.24) : mix(c, light(c, 0.3), (ring % 3) * 0.3), deep: 1.35 - q * 0.6, under: 0.9 - q * 0.5, from, high: 0, len: Math.hypot(out - from, up) * 1.09 + next.by(0.5), wid: (out + 1) * (m === 3 ? 1.35 : 0.84), claw: 0.5, full: 0.55,
      drop: 0.2 + last * 0.14, round: 2.6 - last * 0.3, open: [lean + 34, lean + 6, lean - 44 + last * 58 + next.by(4)], bend: [100, m === 3 ? 92 : 78 - last * 16],
      rim: uneven(next, 0.012, 0.01), veins: q < 0.9 ? 0 : 5, shadow: 1.1, line: 0.86,
    });
  }
  return <g>{draw(petals, view, "n")}</g>;
}

// ---------------------------------------------------------------- tulip
// Three petals inside, three outside, a cup on a bare stem. Each has a fold down its middle and is streaked pale from its foot.
export function Tulip({ c, look = 0 }) {
  const next = seeded(71 + look * 9);
  const view = eye({ tilt: [70, 40, 80][look], roll: [-5, 9, 6][look], at: [0, [23, 15, 24][look]], scale: [1.2, 1.12, 1.18][look] });
  const heart = look === 1 ? "#4a2745" : "#f6e7a6", foot = mix(c, "#fff3c4", 0.72);
  const dye = (v, inside) => (inside && look === 1 ? (v < 0.2 ? heart : v < 0.34 ? "#f7e08c" : c) : mix(foot, c, smooth(v * 2.6)));
  const marks = (piece, at, ink) => {
    if (piece.roll) return null;
    const mid = Math.max(piece.a + 0.1, Math.min(piece.b - 0.1, 0));
    const line = (u, a, b) => curve([a, a + (b - a) * 0.35, a + (b - a) * 0.7, b].map((t) => at(u, t).at));
    return (
      <g fill="none" strokeLinecap="round">
        {[-0.62, -0.34, 0.3, 0.6].filter((u) => u > piece.a && u < piece.b).map((u, i) => <path key={u} d={line(u, 0.16, 0.46 + (i % 2) * 0.14)} stroke={light(c, 0.55)} strokeOpacity="0.42" strokeWidth="0.9" />)}
        {mid === 0 && <><path d={line(0.035, 0.2, 0.96)} stroke={ink} strokeOpacity="0.4" strokeWidth="0.7" /><path d={line(-0.05, 0.22, 0.93)} stroke={light(c, 0.7)} strokeOpacity="0.55" strokeWidth="0.7" /></>}
      </g>
    );
  };
  const petals = [];
  const cup = [[74, 4, -24], [66, 24, 34], [60, 1, -18]][look];
  for (const outer of [0, 1]) for (let i = 0; i < 3; i++) petals.push({
    phi: (outer ? 180 : 120) + i * 120 + [14, 8, 24][look] + next.by(4), c: mix(c, shade(c, 0.3), outer ? 0 : 0.12), dye, marks, deep: 0.35, under: 0.45,
    from: 1.6 + outer * 0.5, high: 0, len: [41, 36, 38][look] + next.by(1.2) + (outer ? 0 : 1.5), wid: [14.5, 14, 11][look], claw: 0.36, full: 0.5, drop: 0.52, round: 1.7,
    open: [cup[0] + outer * 3, cup[1] + outer * (look === 2 ? 2 : 6), cup[2] + outer * 12 + next.by(6)], bend: [86, look === 1 ? 44 : 62],
    rim: uneven(next, 0.02, 0.012), veins: 6, shadow: 1.1,
  });
  petals.push(cupFoot(view, foot, look, c));
  if (look === 1) petals.push(...stamens(view, 6, { r: 3.6, high: 11, c: "#3a2140", thread: "#6b4a5e" }), { near: 60, at: [], node: null });
  return <g>{draw(petals.filter((p) => p.node !== null), view, "t")}</g>;
}

/** Where the petals of a tulip meet: a round, pale foot that goes over into the stem. */
function cupFoot(view, c, look, own) {
  const [x, y] = view.see([0, 0, 0]), near = look === 1 ? -60 : 60, green = "#93bf80", w = [8.6, 5.4, 7.6][look], h = 6.6, ink = inkOf(own);
  const d = `M${say(x - w)} ${say(y - h * 0.55)}C${say(x - w * 0.9)} ${say(y + h * 0.22)} ${say(x - w * 0.42)} ${say(y + h * 0.34)} ${say(x - 1.9)} ${say(y + h * 0.46)}L${say(x - 1.7)} ${say(y + h)}H${say(x + 1.7)}L${say(x + 1.9)} ${say(y + h * 0.46)}C${say(x + w * 0.42)} ${say(y + h * 0.34)} ${say(x + w * 0.9)} ${say(y + h * 0.22)} ${say(x + w)} ${say(y - h * 0.55)}Q${say(x)} ${say(y - h * 1.5)} ${say(x - w)} ${say(y - h * 0.55)}Z`;
  const side = (s) => `M${say(x + s * w)} ${say(y - h * 0.55)}C${say(x + s * w * 0.9)} ${say(y + h * 0.22)} ${say(x + s * w * 0.42)} ${say(y + h * 0.34)} ${say(x + s * 1.9)} ${say(y + h * 0.46)}L${say(x + s * 1.7)} ${say(y + h)}`;
  return { near, at: [[x, y, near], [x - 3, y - 2, near], [x + 3, y - 2, near]], node: (
    <g>
      <defs><linearGradient id="tfoot" gradientUnits="userSpaceOnUse" x1="0" y1={say(y - h * 1.1)} x2="0" y2={say(y + h)}><stop offset="0" stopColor={c} stopOpacity="0" /><stop offset="0.42" stopColor={c} stopOpacity="0.5" /><stop offset="0.66" stopColor={mix(c, green, 0.2)} /><stop offset="0.8" stopColor={mix(c, green, 0.7)} /><stop offset="0.92" stopColor={green} /></linearGradient></defs>
      <path d={d} fill="url(#tfoot)" />
      <path d={`${side(-1)}${side(1)}`} fill="none" stroke={look === 1 ? inkOf(green) : ink} strokeOpacity="0.8" strokeWidth="0.4" strokeLinecap="round" />
      <path d={`M${say(x - w * 0.5)} ${say(y - h * 0.4)}Q${say(x - w * 0.36)} ${say(y + h * 0.1)} ${say(x - 1)} ${say(y + h * 0.4)}`} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="0.7" strokeLinecap="round" />
    </g>
  ) };
}

/** Stamens: a thread and what's on its tip, standing in a ring. */
export function stamens(view, n, { r = 6, high = 14, low = 0, c = "#c9772f", thread = "#dfe6b0", turn = 0, long = 2.6, wide = 1.05, bow = 0.4, near = 8, w = 0.75 }) {
  return Array.from({ length: n }, (_, i) => {
    const a = ((turn + (360 / n) * i + (i % 2) * 7) * Math.PI) / 180, h = high * (1 - (i % 3) * 0.05), at = (t) => view.see([Math.sin(a) * r * (bow * t + (1 - bow) * t * t), Math.cos(a) * r * (bow * t + (1 - bow) * t * t), low + (h - low) * t]);
    const way = [0, 0.35, 0.7, 1].map(at), tip = way[3], from = way[2], lie = (Math.atan2(tip[1] - from[1], tip[0] - from[0]) * 180) / Math.PI + 90 + (i % 2 ? 62 : -58);
    return {
      near: tip[2] + near, at: [[...tip.slice(0, 2), tip[2] + near]],
      node: (
        <g>
          <path d={curve(way)} fill="none" stroke={inkOf(thread)} strokeWidth={say(w + 0.5)} strokeOpacity="0.75" strokeLinecap="round" />
          <path d={curve(way)} fill="none" stroke={thread} strokeWidth={say(w)} strokeLinecap="round" />
          <g transform={`translate(${xy(tip)}) rotate(${say(lie)})`}>
            <ellipse cx="0.35" cy="0.6" rx={wide} ry={long} fill={inkOf(c)} opacity="0.25" />
            <ellipse rx={wide} ry={long} fill={c} stroke={inkOf(c)} strokeWidth="0.35" />
            <path d={`M${say(-wide * 0.3)} ${say(-long * 0.7)}V${say(long * 0.6)}`} stroke={light(c, 0.5)} strokeWidth={say(wide * 0.5)} strokeLinecap="round" opacity="0.7" />
          </g>
        </g>
      ),
    };
  });
}

// ---------------------------------------------------------------- lily
// Six pointed petals out of a green throat, three broad over three narrow, all rolled back at the tip, a rib and freckles on each; six
// long stamens with rust-brown anthers and one pistil.
export function Lily({ c, look = 0 }) {
  const next = seeded(91 + look * 4);
  const view = eye({ tilt: [30, 52, 74][look], roll: [-8, 10, -12][look], at: [0, [5, 11, 18][look]], scale: [1.08, 1.08, 1.1][look] });
  const pale = light(c, 0.6), rich = mix(c, shade(c, 0.6), 0.35), freckle = mix(shade(c, 0.85), "#a83a5c", 0.45);
  const dye = (v, inside) => (inside ? (v < 0.12 ? "#b9cf7a" : v < 0.3 ? mix("#dfe7a8", c, (v - 0.12) / 0.18) : pale) : mix("#b7cc86", mix(c, pale, 0.4), smooth(v * 3)));
  const band = (at, wide) => loop([[0, 0.1], [wide * 0.8, 0.3], [wide, 0.5], [wide * 0.6, 0.78], [0.02, 0.95], [-wide * 0.6, 0.78], [-wide, 0.5], [-wide * 0.8, 0.3]].map(([u, t]) => at(u, t).at));
  const petals = [];
  for (const under of [1, 0]) for (let i = 0; i < 3; i++) {
    const dots = Array.from({ length: 15 }, () => [next.by(0.6), 0.2 + next() * 0.4, 0.3 + next() * 0.35]);
    petals.push({
      phi: (under ? 0 : 60) + i * 120 + [8, 20, 34][look] + next.by(5), c, dye, deep: 0.55, under: 0.3, from: 1.6, high: 0, len: (look === 2 ? 36 : 38) - under * 1.5 + next.by(1), wid: under ? 7.6 : 11, claw: 0.36, full: 0.42, drop: 0.8, round: 1.15,
      open: look === 2 ? [14, 26 + under * 4, 84 + under * 18 + next.by(10)] : [24, 66 + under * 6, 122 + under * 14 + next.by(12)], bend: [74, -26], wave: [under ? 0.25 : 0.7, 4.4, next() * 6],
      rim: null, veins: 4, shadow: 1.25,
      marks: (piece, at, ink) => {
        if (piece.roll) return null;
        const line = (u, a, b) => curve([a, a + (b - a) * 0.35, a + (b - a) * 0.7, b].map((t) => at(u, t).at));
        const on = piece.a < -0.1 && piece.b > 0.1;
        return (
          <g strokeLinecap="round">
            {on && piece.inside && <><path d={band(at, 0.66)} fill={c} opacity="0.55" /><path d={band(at, 0.4)} fill={rich} opacity="0.5" /></>}
            {on && <><path d={line(0.1, 0.06, 0.93)} fill="none" stroke={ink} strokeOpacity="0.32" strokeWidth="0.8" /><path d={line(-0.02, 0.05, 0.95)} fill="none" stroke={piece.inside ? mix(pale, "#dbe6a0", 0.25) : "#c4d598"} strokeOpacity="0.95" strokeWidth="1.1" /></>}
            {piece.inside && dots.filter(([u]) => Math.abs(u) > 0.12 && u > piece.a && u < piece.b).map(([u, t, r], k) => { const [x, y] = at(u, t).at; return <circle key={k} cx={say(x)} cy={say(y)} r={say(r)} fill={freckle} opacity="0.85" />; })}
          </g>
        );
      },
    });
  }
  petals.push(...stamens(view, 6, { r: look === 2 ? 9 : 11, high: look === 2 ? 34 : 21, turn: 30, c: "#b5592b", thread: "#dbe8ac", long: 3.1, wide: 1.15, bow: 0.55 }));
  petals.push(...stamens(view, 1, { r: 3, high: look === 2 ? 38 : 25, turn: 200, c: "#a9b765", thread: "#cfe09a", long: 1.2, wide: 1.7, near: 12, w: 1 }));
  if (look === 2) petals.push(knob(view, { r: 2.4, c: "#9dbd74", tilt: 74 }));
  return <g>{draw(petals, view, "l")}</g>;
}

// ---------------------------------------------------------------- hydrangea
// A ball of forty small flowers, each four round petals laid flat on the ball; the ones that look away are darker, and no two are quite
// the same colour.
export function Hydrangea({ c, look = 0 }) {
  const next = seeded(111 + look * 13), R = [31, 29, 27][look], flat = [0.94, 0.86, 1][look], n = [46, 40, 36][look];
  const view = eye({ tilt: [30, 46, 62][look], roll: [-6, 8, -5][look], at: [0, [2, 5, 6][look]] });
  const other = mix(c, shade(c, 0.6), 0.16), young = mix(c, "#e4f0b8", 0.8);
  const spots = Array.from({ length: Math.round(n * 1.6) }, (_, i) => { const z = 1 - (i + 0.5) / n, r = Math.sqrt(Math.max(0, 1 - z * z)), a = i * 2.39996 + next.by(0.16), v = [Math.sin(a) * r, Math.cos(a) * r, z + next.by(0.05)]; return { at: view.see([v[0] * R, v[1] * R, v[2] * R * flat]), n: view.turn(v), tint: next(), turn: next() * 90, big: 0.92 + next() * 0.2, top: z }; })
    .filter(({ n: v }) => v[2] > 0.02).sort((a, b) => a.n[2] - b.n[2]);
  const ink = inkOf(c), leaf = star(4, 8.8, 5.4), rim = Array.from({ length: 16 }, (_, i) => [Math.sin((i * Math.PI) / 8) * R * 0.93, [2, 5, 6][look] - Math.cos((i * Math.PI) / 8) * R * 0.9]);
  return (
    <g>
      <defs>
        <path id="hf" d={leaf} />
        <path id="hv" d={[0, 90, 180, 270].map((a) => { const r = (a * Math.PI) / 180, p = (x, y) => xy([x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)]); return `M${p(0, -1.4)}L${p(0, -7)}M${p(-0.7, -2.4)}L${p(-2.4, -6)}M${p(0.7, -2.4)}L${p(2.4, -6)}`; }).join("")} />
        <radialGradient id="hc" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="7.500"><stop offset="0" stopColor={shade(c, 0.85)} stopOpacity="0.75" /><stop offset="0.5" stopColor={shade(c, 0.7)} stopOpacity="0.2" /><stop offset="1" stopColor="#fff" stopOpacity="0.22" /></radialGradient>
      </defs>
      <path d={loop(rim)} transform="translate(1.200 2.600)" fill={ink} opacity="0.16" />
      <path d={loop(rim)} fill={shade(c, 0.8)} />
      {spots.map((one, i) => {
        const base = look === 1 && one.top > 0.86 ? young : mix(light(c, 0.12), other, one.tint), light0 = 0.36 + 0.42 * bright(one.n) + 0.14 * one.n[2], fill = lit(base, light0);
        return (
          <g key={i} transform={laid(one.at, one.n, one.turn, one.big)} strokeLinejoin="round">
            <use href="#hf" transform="translate(0.7 1.700)" fill={ink} opacity="0.24" />
            <use href="#hf" fill={fill} /><use href="#hf" fill="url(#hc)" />
            <use href="#hv" stroke={ink} strokeOpacity="0.2" strokeWidth="0.36" fill="none" />
            <use href="#hf" fill="none" stroke={ink} strokeOpacity="0.8" strokeWidth="0.42" />
            <circle r="1.150" fill={light(c, 0.72)} stroke={ink} strokeWidth="0.4" />
          </g>
        );
      })}
    </g>
  );
}

// ---------------------------------------------------------------- carnation
// Fans packed into a green tube: every petal widens to a rim cut like with pinking shears, and they crumple each other.
export function Carnation({ c, look = 0 }) {
  const next = seeded(131 + look * 11), tilt = [28, 48, 74][look], open = [1, 0.84, 0.62][look];
  const view = eye({ tilt, roll: [6, -8, 5][look], at: [0, [5, 11, 17][look]], scale: [1.06, 1.08, 1.06][look] });
  const teeth = () => { const n = 8 + Math.floor(next() * 3), s = next(); return (u) => 0.055 * (Math.abs((((u * n) / 2 + s + 20) % 1) * 2 - 1) * 2 - 1) + 0.035 * Math.sin(u * 4 + s * 6); };
  const petals = look ? [knob(view, { tilt, r: look === 2 ? 5 : 4, z: -3, long: look === 2 ? 2.6 : 1.6, c: "#8fb8a0" })] : [];
  const rings = [[8, 29, 11.5, 86], [8, 26, 10.5, 70], [8, 24, 9.5, 52], [7, 22.5, 8.5, 34], [5, 21, 7.5, 16], [3, 20, 6, 2]];
  rings.forEach(([m, len, wid, lean], ring) => {
    for (let i = 0; i < m; i++) petals.push({
      phi: ring * 24 + (360 / m) * i + next.by(9), c: mix(c, light(c, 0.22), ring % 2 ? 0.7 : 0), deep: 1.05, under: 0.6, from: 1.4, high: ring * 0.4, len: len + next.by(1.6), wid: wid + next.by(1), claw: 0.16, full: 0.86, drop: 0.16, round: 2.2,
      open: [lean * open * 0.7, lean * open * 0.86, lean * open + next.by(16)], bend: [40, 22 + next.by(14)], wave: [1.5 - ring * 0.1, 5.4 + next() * 2, next() * 6], rim: teeth(), cols: 10, sharp: true, veins: ring < 3 ? 5 : 2, shadow: 1.05, line: 0.9,
    });
  });
  return <g>{draw(petals, view, "c")}</g>;
}

// ---------------------------------------------------------------- cosmos
// Eight thin broad petals in one flat ring, pleated like paper, three soft teeth at each tip; a small gold disk.
export function Cosmos({ c, look = 0 }) {
  const next = seeded(151 + look * 3), tilt = [24, 54, 76][look], cup = [0, 6, 26][look];
  const view = eye({ tilt, roll: [8, -10, 9][look], at: [0, [2, 8, 15][look]], scale: [1.08, 1.12, 1.1][look] });
  const petals = look === 2 ? [...sepals(6, { len: 7, wid: 1.8, open: [60, 80, 100] }), knob(view, { tilt, r: 2.8, z: -1.6 })] : [];
  for (let i = 0; i < 8; i++) petals.push({
    phi: i * 45 + 10 + next.by(4), c: i % 2 ? c : light(c, 0.1), deep: 0.75, under: 0.3, from: 3.2, high: (i % 2) * 0.8, len: 28 + next.by(1.4), wid: 11.6 + next.by(0.6), claw: 0.26, full: 0.68, drop: 0.2, round: 3.2,
    open: [76 - cup, 84 - cup, 92 - cup + next.by(9)], bend: [26, 14 + next.by(8)], rim: ((s) => (u) => 0.045 * Math.cos((u + s) * 7.4) - 0.01)(next.by(0.1)), veins: 0, shadow: 1.2,
    marks: (piece, at, ink) => {
      const line = (u, from, to) => curve([from, (from + to) / 2, to].map((t) => at(u, t).at)), us = [-0.72, -0.45, -0.2, 0.08, 0.34, 0.6].filter((u) => u > piece.a && u < piece.b);
      return <g fill="none" strokeLinecap="round"><path d={us.map((u) => line(u, 0.12, 0.92)).join("")} stroke={ink} strokeOpacity="0.26" strokeWidth="0.6" /><path d={us.map((u) => line(u + 0.07, 0.24, 0.9)).join("")} stroke="#fff" strokeOpacity="0.42" strokeWidth="0.9" /></g>;
    },
  });
  if (look < 2) petals.push(disk(view, { r: 6.2, high: 1.4, up: 2.2, n: 52, tone: (q) => (q > 0.78 ? "#f7c93f" : q > 0.4 ? "#eeb02e" : "#d98f24"), size: (q) => 0.62 + q * 0.4 }));
  return <g>{draw(petals, view, "o")}</g>;
}

// ---------------------------------------------------------------- sunflower
// Two rows of long pointed rays round a broad disk, where the seeds stand in their double spiral.
export function Sunflower({ c, look = 0 }) {
  const next = seeded(171 + look * 5), tilt = [18, 44, 58][look];
  const view = eye({ tilt, roll: [-6, 9, -8][look], at: [0, [1, 6, 9][look]], scale: [1.04, 1.08, 1.12][look] });
  const petals = look ? [...sepals(11, { len: 14, wid: 3.4, from: 9, open: [70, 60, 74], c: "#7ba14f" })] : [];
  const cup = [0, 4, 12][look];
  [[17, 20.5, 5.4, 86, 0.14], [16, 18.5, 5, 78, 0]].forEach(([m, len, wid, lean, dark], ring) => {
    for (let i = 0; i < m; i++) petals.push({
      phi: ring * 11 + (360 / m) * i + next.by(6), c: mix(c, shade(c, 0.6), dark), deep: 0.7, under: 0.4, from: 10.5, high: ring * 1.2, len: len + next.by(1.8), wid: wid + next.by(0.5), claw: 0.5, full: 0.45, drop: 0.72, round: 1.35,
      open: [lean - cup, lean - 6 - cup + next.by(8), lean + 6 - cup + next.by(18)], bend: [44, 26], veins: 3, shadow: 1.1, line: 0.95,
    });
  });
  petals.push(disk(view, { r: 13, high: 1.6, up: 2.8, n: 190, near: 9, under: "#5d3722", tone: (q) => (q > 0.9 ? "#e8a63a" : q > 0.72 ? "#a9642c" : q > 0.42 ? "#6d4027" : q > 0.24 ? "#8a6a34" : "#a59a4a"), size: (q) => 0.52 + q * 0.42 }));
  return <g>{draw(petals, view, "s")}</g>;
}
