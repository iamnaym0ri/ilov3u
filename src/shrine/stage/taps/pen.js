// Drawing with words: the same hand as items/parts.jsx (one line weight, four flat tones, the light from above left),
// but as plain text. A pose is drawn only when somebody presses a thing, put in the page at once, and taken out again.
const r1 = (v) => Math.round(v * 10) / 10;
export const ink = (k, n) => `var(--i-${k}-${n})`;

/** One cut shape: `k` its material, `by` how far the light falls across it, `inside` what is drawn on it. */
export function cut(id, d, k, { by = [-3.4, -2.4], line = 2, base = 2, shade = 3, inside = "" } = {}) {
  const lit = by ? `<path d="${d}" fill="${ink(k, base)}" transform="translate(${by[0]} ${by[1]})"/>` : "";
  return `<clipPath id="tp-${id}"><path d="${d}"/></clipPath><path d="${d}" fill="${ink(k, by ? shade : base)}"/>${by || inside ? `<g clip-path="url(#tp-${id})">${lit}${inside}</g>` : ""}${line ? `<path d="${d}" fill="none" stroke="${ink(k, 4)}" stroke-width="${line}" stroke-linejoin="round" stroke-linecap="round"/>` : ""}`;
}
export const stroke = (d, k, n = 4, w = 1.4, more = "") => `<path d="${d}" fill="none" stroke="${ink(k, n)}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
/** A thick line with a line round it: a stem, a thread, an arm. */
export const rod = (d, k, w = 3, n = 2) => stroke(d, k, 4, w + 3.4) + stroke(d, k, n, w);
export const fill = (d, k, n = 2, more = "") => `<path d="${d}" fill="${ink(k, n)}" ${more}/>`;
/** Flat, with the family's line round it. */
export const flat = (d, k, n = 2, w = 1.6) => `<path d="${d}" fill="${ink(k, n)}" stroke="${ink(k, 4)}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
export const shine = (d, w = 2.2) => `<path d="${d}" fill="none" stroke="var(--it-shine)" stroke-width="${w}" stroke-linecap="round" opacity=".9"/>`;
export const dot = (x, y, r, k, n = 2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${ink(k, n)}"/>`;
export const oval = (x, y, rx, ry, k, n = 2, more = "") => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${ink(k, n)}" ${more}/>`;
/** What it stands on (parts.jsx, `Contact`); nothing when it hangs. */
export const shadow = (x, w) => `<ellipse class="it-contact" cx="${x}" cy="111.6" rx="${w}" ry="3.9" fill="var(--it-shadow)"/>`;
export const g = (transform, inside) => `<g transform="${transform}">${inside}</g>`;
export const at = (x, y, inside) => g(`translate(${x} ${y})`, inside);
export const disc = (x, y, r, ry = r) => `M${x - r} ${y}A${r} ${ry} 0 1 1 ${x + r} ${y}A${r} ${ry} 0 1 1 ${x - r} ${y}Z`;

export const heartPath = (x, y, s) => {
  const p = (dx, dy) => `${r1(x + (dx * s) / 20)} ${r1(y + (dy * s) / 20)}`;
  return `M${p(0, 9)}C${p(-5, 5)} ${p(-10, 1)} ${p(-10, -4)}C${p(-10, -8.4)} ${p(-3, -10.4)} ${p(0, -4.6)}C${p(3, -10.4)} ${p(10, -8.4)} ${p(10, -4)}C${p(10, 1)} ${p(5, 5)} ${p(0, 9)}Z`;
};
export const heart = (x, y, s, k = "red", n = 2) => fill(heartPath(x, y, s), k, n);
/** A heart with its line and its light: one that is given. */
export const gift = (id, x, y, s, k = "red") => cut(id, heartPath(x, y, s), k, { by: [-s / 12, -s / 14], line: 1.8 }) + shine(`M${r1(x - s * 0.33)} ${r1(y - s * 0.12)}C${r1(x - s * 0.33)} ${r1(y - s * 0.24)} ${r1(x - s * 0.27)} ${r1(y - s * 0.29)} ${r1(x - s * 0.2)} ${r1(y - s * 0.3)}`, Math.max(1.4, s / 11));
export const glint = (x, y, r) => `<path d="M${x} ${y - r}Q${r1(x + r * 0.14)} ${r1(y - r * 0.14)} ${x + r} ${y}Q${r1(x + r * 0.14)} ${r1(y + r * 0.14)} ${x} ${y + r}Q${r1(x - r * 0.14)} ${r1(y + r * 0.14)} ${x - r} ${y}Q${r1(x - r * 0.14)} ${r1(y - r * 0.14)} ${x} ${y - r}Z" fill="var(--it-spark)"/>`;
/** A quaver. */
export const quaver = (x, y, k = "red") => stroke(`M${x + 3.4} ${y + 3}V${y - 9}C${x + 5} ${y - 6} ${x + 8} ${y - 6} ${x + 8} ${y - 2}`, k, k === "gold" ? 3 : 2, 2.4) + `<ellipse cx="${x + 0.6}" cy="${y + 3.4}" rx="3.6" ry="2.9" fill="${ink(k, k === "gold" ? 3 : 2)}" transform="rotate(-18 ${x} ${y + 3})"/>`;

// ---------- faces ----------
/** Two round eyes; `look`: where to. */
export const eyes = (x, y, gap, r = 2, look = [0, 0]) =>
  [x - gap, x + gap].map((cx) => dot(r1(cx + look[0]), r1(y + look[1]), r, "ink") + `<circle cx="${r1(cx + look[0] - r * 0.32)}" cy="${r1(y + look[1] - r * 0.34)}" r="${r1(r * 0.34)}" fill="var(--it-shine)"/>`).join("");
const pair = (x, gap, one) => one(x - gap) + one(x + gap);
/** Shut in a smile, ^ ^. */
export const glad = (x, y, gap, w = 2.6, lw = 1.9) => pair(x, gap, (cx) => stroke(`M${r1(cx - w)} ${y + 1}Q${r1(cx)} ${r1(y - w)} ${r1(cx + w)} ${y + 1}`, "ink", 2, lw));
/** Shut and at peace. */
export const shut = (x, y, gap, w = 2.6, lw = 1.9) => pair(x, gap, (cx) => stroke(`M${r1(cx - w)} ${y - 0.6}Q${r1(cx)} ${r1(y + w * 0.9)} ${r1(cx + w)} ${y - 0.6}`, "ink", 2, lw));
/** Squeezed, > <. */
export const squeezed = (x, y, gap, w = 2.2, lw = 1.8) => stroke(`M${r1(x - gap - w)} ${y - w}L${r1(x - gap + w)} ${y}L${r1(x - gap - w)} ${y + w}M${r1(x + gap + w)} ${y - w}L${r1(x + gap - w)} ${y}L${r1(x + gap + w)} ${y + w}`, "ink", 2, lw);
export const smile = (x, y, w = 3, lw = 1.7) => stroke(`M${r1(x - w)} ${y}Q${x} ${r1(y + w)} ${r1(x + w)} ${y}`, "ink", 2, lw);
export const mouth = (x, y, rx, ry) => oval(x, y, rx, ry, "red", 4) + (ry > 2 ? `<ellipse cx="${x}" cy="${r1(y + ry * 0.45)}" rx="${r1(rx * 0.62)}" ry="${r1(ry * 0.42)}" fill="${ink("red", 1)}"/>` : "");
export const blush = (x, y, gap, k = "blush", n = 2, rx = 3) => oval(x - gap, y, rx, r1(rx * 0.62), k, n) + oval(x + gap, y, rx, r1(rx * 0.62), k, n);

/** `n` ellipse petals round x, y, with one line round all of them; `skip`: how many are gone. */
export function daisy(id, x, y, { n = 9, r = 10, rx = 4.6, ry = 7.6, k = "paper", heart: h = 5.6, left = n } = {}) {
  const list = Array.from({ length: n }, (_, i) => i).filter((i) => i >= n - left);
  const petal = (i, style) => `<ellipse cx="${x}" cy="${y - r}" rx="${rx}" ry="${ry}" transform="rotate(${r1((i * 360) / n)} ${x} ${y})" ${style}/>`;
  return list.map((i) => petal(i, `fill="${ink(k, 4)}" stroke="${ink(k, 4)}" stroke-width="3.6"`)).join("") + list.map((i) => petal(i, `fill="${ink(k, i > 2 && i < 5 ? 3 : 2)}" stroke="${ink(k, 4)}" stroke-width=".7"`)).join("") + (h ? cut(`heart-${id}`, disc(x, y, h), "gold", { by: [-1.8, -1.6], line: 1.6 }) : "");
}
