// What grows in the drawn places (svg strings, with ink.js): grass, daisies, leaves, the crowns of trees. All of it from a seed.
import { TAU, fall, mix, n, round } from "./ink.js";

const each = (count, make) => Array.from({ length: count }, (_, i) => make(i)).join("");

/** Blades of grass that stand on the places of `where(r)` ([x, y, size]), a few together, in `tones` from dark to lit. */
export function grass(r, count, where, tones, { blades = 4, wide = 0.9, o = 1 } = {}) {
  const by = tones.map(() => "");
  for (let i = 0; i < count; i++) {
    const at = where(r);
    if (!at) continue;
    const [x, y, s = 10] = at;
    for (let k = 0; k < blades; k++) {
      const lean = (r() - 0.5) * 1.1 + (k - (blades - 1) / 2) * 0.22, h = s * (0.55 + r() * 0.6), x0 = x + (k - blades / 2) * s * 0.14, w = wide * (0.7 + r() * 0.5) * (s / 10);
      const tx = x0 + lean * h * 0.8, ty = y - h * Math.cos(lean * 0.7), mx = x0 + lean * h * 0.18, my = y - h * 0.55;
      by[Math.min(tones.length - 1, Math.floor(r() * tones.length))] += `M${n(x0 - w)} ${n(y)}Q${n(mx - w * 0.7)} ${n(my)} ${n(tx)} ${n(ty)}Q${n(mx + w)} ${n(my)} ${n(x0 + w)} ${n(y)}Z`;
    }
  }
  return `<g${o < 1 ? ` opacity="${o}"` : ""}>${by.map((d, i) => (d ? `<path d="${d}" fill="${tones[i]}"/>` : "")).join("")}</g>`;
}

/** A daisy, seen a little from the side: thin petals (none like the other), a domed yellow middle. */
export function daisy(x, y, s, r, { petal = ["#ffffff", "#dfe6f4"], line = "#93a4c4", heart = ["#ffe58a", "#f0b22f", "#a8690f"], flat = 0.8, petals = 12 } = {}) {
  const turn = r() * TAU, one = (i, long) => {
    const a = turn + (i / petals) * TAU + (r() - 0.5) * 0.16, l = s * long * (0.9 + r() * 0.2), w = 0.23 + r() * 0.05, p = (u, v) => `${n(x + Math.cos(a + v) * l * u)} ${n(y + Math.sin(a + v) * l * u * flat)}`;
    return `M${p(0.2, 0)}C${p(0.5, -w * 1.2)} ${p(0.95, -w)} ${p(1, -0.06)}L${p(0.95, 0)}L${p(1, 0.06)}C${p(0.95, w)} ${p(0.5, w * 1.2)} ${p(0.2, 0)}Z`;
  };
  const back = each(petals, (i) => one(i + 0.5, 0.96)), front = each(petals, (i) => one(i, 1));
  return `<ellipse cx="${n(x + s * 0.12)}" cy="${n(y + s * 0.3)}" rx="${n(s * 0.95)}" ry="${n(s * 0.75)}" fill="#1f4a3a" opacity=".16"/><path d="${back}" fill="${petal[1]}" stroke="${line}" stroke-width="${n(s * 0.045)}"/><path d="${front}" fill="${petal[0]}" stroke="${line}" stroke-width="${n(s * 0.05)}" stroke-linejoin="round"/><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(s * 0.3)}" ry="${n(s * 0.27)}" fill="${heart[1]}" stroke="${heart[2]}" stroke-width="${n(s * 0.05)}"/><path d="${each(5, (i) => `M${n(x + Math.cos(i * 2.4) * s * 0.13)} ${n(y + Math.sin(i * 2.4) * s * 0.12)}h.01`)}" stroke="${heart[0]}" stroke-width="${n(s * 0.11)}" stroke-linecap="round"/>`;
}

/** One leaf from its stem to its tip as a path; `w`: how wide for its length. */
export function leaf(x, y, long, a, w = 0.3) {
  const dx = Math.cos(a) * long, dy = Math.sin(a) * long, P = (u, v) => `${n(x + dx * u - dy * v)} ${n(y + dy * u + dx * v)}`;
  return `M${P(0, 0)}C${P(0.2, w)} ${P(0.62, w * 0.95)} ${P(1, 0)}C${P(0.62, -w * 0.95)} ${P(0.2, -w)} ${P(0, 0)}Z`;
}
/** Leaves with their ribs, each half lit: `list` of [x, y, long, angle, wide]. `tones`: lit, mid, low, line. */
export function leaves(list, [lit, mid, low, deep], stroke = 0.9) {
  const half = ([x, y, l, a, w = 0.3]) => {
    const dx = Math.cos(a) * l, dy = Math.sin(a) * l, up = Math.cos(a) > 0 ? -1 : 1, P = (u, v) => `${n(x + dx * u - dy * v * up)} ${n(y + dy * u + dx * v * up)}`;
    return `M${P(0, 0)}C${P(0.2, w)} ${P(0.62, w * 0.95)} ${P(1, 0)}Q${P(0.5, -0.04)} ${P(0, 0)}Z`;
  };
  const ribs = ([x, y, l, a, w = 0.3]) => {
    const dx = Math.cos(a) * l, dy = Math.sin(a) * l, P = (u, v) => `${n(x + dx * u - dy * v)} ${n(y + dy * u + dx * v)}`;
    return `M${P(0, 0)}L${P(0.92, 0)}${[0.25, 0.45, 0.65].map((u) => `M${P(u, 0)}L${P(u + 0.14, w * 0.5)}M${P(u, 0)}L${P(u + 0.14, -w * 0.5)}`).join("")}`;
  };
  return `<path d="${list.map((o) => leaf(...o)).join("")}" fill="${mid}" stroke="${deep}" stroke-width="${stroke}" stroke-linejoin="round"/><path d="${list.map(half).join("")}" fill="${lit}"/><path d="${list.map(ribs).join("")}" fill="none" stroke="${mix(low, deep, 0.4)}" stroke-width="${n(stroke * 0.55)}" stroke-opacity=".7"/>`;
}

/**
 * The crown of a tree or a bush: `puffs` [x, y, radius] lie over one another, each lit from above left and covered with small leaves.
 * No line round it: it stands far off.
 */
export function crown(id, r, puffs, [lit, mid, low, deep], dab = 3) {
  const sorted = [...puffs].sort((a, b) => a[1] - b[1]);
  return `<defs>${round(`${id}p`, [[0, lit], [0.45, mid], [1, low]], [0.34, 0.24, 0.8])}</defs>${sorted.map(([x, y, q]) => {
    const some = (count, from, to, size) => each(Math.round(count), () => {
      const a = from + r() * (to - from), d = q * Math.sqrt(r()) * 1.02, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
      return leaf(px, py, dab * size * (0.8 + r() * 0.5), a * 0.5 + r() * 2.4, 0.42);
    }), k = (q * q) / (dab * dab * 3);
    return `<circle cx="${n(x)}" cy="${n(y)}" r="${n(q)}" fill="${low}"/><path d="${some(k * 1.1, 0, TAU, 1.15)}" fill="${low}"/><circle cx="${n(x)}" cy="${n(y)}" r="${n(q * 0.97)}" fill="url(#${id}p)"/><path d="${some(k * 0.55, -0.5, 1.9, 1)}" fill="${deep}" opacity=".35"/><path d="${some(k * 0.8, 0, TAU, 1)}" fill="${mid}"/><path d="${some(k * 0.7, 2.5, 5.1, 1)}" fill="${lit}"/>`;
  }).join("")}`;
}

/** A summer cloud, 100 by 44 round (0, 0): heaps of white (`shine`: their lit edge), their undersides in shade. */
export function cloud(id, [top, mid, low], shine = "#fff") {
  const d = "M-38 18C-50 18-54 8-46 2-45-8-34-13-26-8-21-22-3-26 6-14 15-22 31-17 32-4 44-7 54 3 49 12 47 17 42 18 37 18Z";
  return `<defs>${fall(`${id}c`, [[0, top], [0.55, mid], [1, low]], [0.4, 0, 0.55, 1])}<clipPath id="${id}k"><path d="${d}"/></clipPath></defs><path d="${d}" fill="url(#${id}c)"/><g clip-path="url(#${id}k)"><path d="M-54 14C-40 5-32 11-22 7-14 14 0 6 10 10 20 14 34 5 54 13V24H-54Z" fill="${low}" opacity=".7"/><path d="M6-14C1-11-2-6-2-1M-26-8c6 1 9 5 10 9M32-4c-5 1-8 4-9 8" fill="none" stroke="${low}" stroke-width="1.4" stroke-linecap="round" opacity=".8"/><path d="M-25-8C-20-21-4-24 5-14M7-14C15-21 29-17 31-5" fill="none" stroke="${shine}" stroke-width="2.4" opacity=".7"/></g>`;
}
