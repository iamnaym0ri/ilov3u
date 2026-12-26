// The pencil the backdrops are drawn with: small functions that give SVG as text. Every scene is drawn on a
// sheet 440 wide; a colour is written $name and becomes the scheme's own when the scene is opened (index.js).
// Flat shapes, two to four tones each, crisp edges, no filters: they stay sharp at any size.

const n = (v) => Math.round(v * 10) / 10;
/** A filled path, a circle, an ellipse, a (rounded) box, a line, a group. */
export const p = (d, fill, more = "") => `<path d="${d}" fill="${fill}" ${more}/>`;
export const c = (x, y, r, fill, more = "") => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${more}/>`;
export const e = (x, y, rx, ry, fill, more = "") => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${more}/>`;
export const r = (x, y, w, h, fill, rx = 0, more = "") => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" ${rx ? `rx="${rx}" ` : ""}fill="${fill}" ${more}/>`;
export const l = (d, stroke, w = 1.5, more = "") => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const g = (at, ...inside) => `<g transform="${at}">${inside.flat(9).join("")}</g>`;
export const many = (count, one) => Array.from({ length: count }, (_, i) => one(i)).join("");

/** Always the same "random": a scene looks the same on both phones. */
export function dice(seed) {
  let s = seed * 2654435761;
  return (low = 0, high = 1) => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return low + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (high - low);
  };
}

/** Land: a soft line through [x, y] points, filled down to `floor`. */
export function land(points, floor, fill, more = "") {
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [a, b, q, z] = [points[i - 1] ?? points[i], points[i], points[i + 1], points[i + 2] ?? points[i + 1]];
    d += `C${n(b[0] + (q[0] - a[0]) / 6)},${n(b[1] + (q[1] - a[1]) / 6)} ${n(q[0] - (z[0] - b[0]) / 6)},${n(q[1] - (z[1] - b[1]) / 6)} ${q[0]},${q[1]}`;
  }
  return p(`${d}V${floor}H${points[0][0]}Z`, fill, more);
}
/** A row of small waves (scallops), filled down to `floor`: `w` one wave's width, `tall` its height. */
export const swell = (from, to, y, w, tall, floor, fill) => p(`M${from},${y}${many(Math.ceil((to - from) / w), () => `q${w / 4},${-tall} ${w / 2},0t${w / 2},0`)}V${floor}H${from}Z`, fill);

const PUFFS = [[0.12, 0], [0.13, -0.15, 0.079], [0.33, -0.25, 0.128], [0.65, -0.23, 0.168], [0.87, -0.13, 0.135], [0.885, 0, 0.068]];
const FLAT = [[0.1, 0], [0.12, -0.11, 0.058], [0.4, -0.17, 0.18], [0.7, -0.14, 0.17], [0.9, -0.08, 0.15], [0.91, 0, 0.042]];
/** A cloud with a flat floor, its foot at 0,0 and `w` wide: `body`, and a rim of `under` below and to the right. */
export function cloud(w, body, under, flat = false) {
  const d = (flat ? FLAT : PUFFS).map(([x, y, rad], i) => (i ? `A${n(rad * w)},${n(rad * w)} 0 0 1 ${n(x * w)},${n(y * w)}` : `M${n(x * w)},${n(y * w)}`)).join("") + "Z";
  return p(d, under) + g(`translate(${n(w * 0.022)} ${n(-w * 0.035)}) scale(.95 .93)`, p(d, body));
}

/** A bank of cloud across the sheet: puffs [x, how high, how wide], filled down to `floor`. */
export function bank(from, to, y, floor, fill, seed, wide = 52, tall = 0.5) {
  const d = dice(seed);
  let x = from;
  let path = `M${from},${floor}V${y}`;
  while (x < to) {
    const w = wide * d(0.62, 1.4);
    const [rx, ry] = [w * 0.56, w * tall * d(0.8, 1.15)];
    path += `A${n(rx)},${n(ry)} 0 0 1 ${n((x += w))},${n(y + d(-7, 7))}`;
  }
  return p(`${path}V${floor}Z`, fill);
}
/** A fir, its foot at 0,0: `h` tall, lit from the left. */
export function fir(h, light, dark, trunk) {
  const w = h * 0.4;
  const tier = (top, foot, wide) => {
    const side = (s, fill) => p(`M0,${n(-h * top)}Q${n(s * wide * 0.32)},${n(-h * (top - (top - foot) * 0.55))} ${n(s * wide)},${n(-h * foot)}Q${n(s * wide * 0.5)},${n(-h * foot + h * 0.03)} 0,${n(-h * foot + h * 0.02)}Z`, fill);
    return side(-1, light) + side(1, dark);
  };
  return r(-h * 0.022, -h * 0.1, h * 0.044, h * 0.1, trunk) + tier(0.62, 0.08, w * 0.5) + tier(0.82, 0.3, w * 0.38) + tier(1, 0.54, w * 0.26);
}

/** A four-pointed star, `s` from its middle to a point. */
export const star = (x, y, s, fill) => p(`M${n(x)},${n(y - s)}Q${n(x + s * 0.14)},${n(y - s * 0.14)} ${n(x + s)},${n(y)}Q${n(x + s * 0.14)},${n(y + s * 0.14)} ${n(x)},${n(y + s)}Q${n(x - s * 0.14)},${n(y + s * 0.14)} ${n(x - s)},${n(y)}Q${n(x - s * 0.14)},${n(y - s * 0.14)} ${n(x)},${n(y - s)}Z`, fill);
/** Small round stars strewn over a sheet, thinner towards its foot. */
export function strewn(seed, count, w, h, fill, low = 0.6, high = 1.5) {
  const d = dice(seed);
  return many(count, () => c(d(0, w), h * d(0, 1) ** 1.3, d(low, high), fill, `opacity="${n(d(0.35, 1))}"`));
}
/** A gull far off, its wings spread `w` wide, its body at 0,0. */
export const gull = (w, ink, more = "") => p(`M${n(-w / 2)},${n(-w * 0.13)}Q${n(-w * 0.24)},${n(-w * 0.3)} 0,0Q${n(w * 0.26)},${n(-w * 0.32)} ${n(w / 2)},${n(-w * 0.16)}Q${n(w * 0.26)},${n(-w * 0.19)} ${n(w * 0.05)},${n(w * 0.075)}Q0,${n(w * 0.11)} ${n(-w * 0.05)},${n(w * 0.075)}Q${n(-w * 0.24)},${n(-w * 0.16)} ${n(-w / 2)},${n(-w * 0.13)}Z`, ink, more);
/** A heart, its middle at x, y and `s` half its width. */
export const heart = (x, y, s, fill, more = "") => p(`M${n(x)},${n(y + s * 0.95)}C${n(x - s * 1.5)},${n(y - s * 0.05)} ${n(x - s * 0.95)},${n(y - s * 1.05)} ${n(x)},${n(y - s * 0.35)}C${n(x + s * 0.95)},${n(y - s * 1.05)} ${n(x + s * 1.5)},${n(y - s * 0.05)} ${n(x)},${n(y + s * 0.95)}Z`, fill, more);
/** A leaf from 0,0 along `len`, `wide` at its widest. */
export const leaf = (len, wide, fill, more = "") => p(`M0,0Q${n(len * 0.42)},${n(-wide)} ${len},0Q${n(len * 0.42)},${n(wide)} 0,0Z`, fill, more);
/** A twig with leaves in pairs, from 0,0 to the right along a soft bend. */
export function twig(len, count, size, wide, fill, bend = 0.16) {
  const at = (t) => [len * t, -Math.sin(t * Math.PI * 0.9) * len * bend];
  const [mx, my] = at(0.5);
  const [ex, ey] = at(1);
  return (
    l(`M0,0Q${n(mx)},${n(my * 2 - ey / 2)} ${n(ex)},${n(ey)}`, fill, 1.6) +
    many(count, (i) => {
      const t = (i + 1) / (count + 0.4);
      const [x, y] = at(t);
      const s = size * (1 - t * 0.4);
      return g(`translate(${n(x)} ${n(y)}) rotate(${-46 + t * 18})`, leaf(s, wide * (1 - t * 0.3), fill)) + g(`translate(${n(x + 3)} ${n(y)}) rotate(${40 - t * 10})`, leaf(s * 0.92, wide * (1 - t * 0.3), fill));
    }) +
    g(`translate(${n(ex)} ${n(ey)}) rotate(6)`, leaf(size * 0.7, wide * 0.7, fill))
  );
}
/** A small sitting bird that looks right (its feet at 0,0, about `s` tall). */
export const bird = (s, fill, more = "") => `<g transform="scale(${s / 20})" ${more}>${p("M-13,-1.6C-9,-3.5 -8,-7 -6,-10C-3.4,-14 0,-16.4 4,-17.6C7.6,-18.8 11,-16.6 11.6,-13.4L15.4,-12L11.6,-10.6C11.4,-5 7,-1 1,-.8C-3,-.6 -6,-1.2 -7.4,-2.2L-14.6,.6Z", fill)}${l("M0,-1V1.4M3.4,-1.2V1.4", fill, 1)}</g>`;
