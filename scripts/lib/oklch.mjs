// The palette's colour maths, for tests: hex <-> oklch, CSS color-mix(in oklch, a, b p%) on the
// shorter hue arc with chroma reduced into sRGB as browsers do, and WCAG contrast. The same formulas
// as brand/theme/contrast.mjs (which runs as a script, so it can't be imported).
const hexRgb = (h) => {
  h = h.replace("#", "");
  if (h.length <= 4) h = [...h].map((x) => x + x).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
};
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGam = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

export const luminance = (hex) => {
  const [r, g, b] = hexRgb(hex).map(toLin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a, b) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

export function oklch(hex) {
  const [r, g, b] = hexRgb(hex).map(toLin);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}
function linRgb(L, C, H) {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const inGamut = (v) => v.every((x) => x >= -1e-4 && x <= 1 + 1e-4);
export function oklchHex(L, C, H) {
  if (!inGamut(linRgb(L, C, H))) {
    let lo = 0;
    let hi = C;
    for (let i = 0; i < 30; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(linRgb(L, mid, H))) lo = mid;
      else hi = mid;
    }
    C = lo;
  }
  const byte = (x) => Math.round(Math.min(1, Math.max(0, toGam(Math.min(1, Math.max(0, x))))) * 255);
  return `#${linRgb(L, C, H)
    .map((x) => byte(x).toString(16).padStart(2, "0"))
    .join("")}`;
}
/** CSS color-mix(in oklch, base, other p%). */
export function mix(base, other, p) {
  if (p <= 0) return base;
  const [L1, C1, H1] = oklch(base);
  const [L2, C2, H2] = oklch(other);
  const t = p / 100;
  let d = H2 - H1;
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return oklchHex(L1 + (L2 - L1) * t, C1 + (C2 - C1) * t, (H1 + d * t + 360) % 360);
}
/** How far apart two colours look (Euclidean in oklab). */
export function distance(a, b) {
  const lab = (hex) => {
    const [L, C, H] = oklch(hex);
    return [L, C * Math.cos((H * Math.PI) / 180), C * Math.sin((H * Math.PI) / 180)];
  };
  const [x, y] = [lab(a), lab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}
