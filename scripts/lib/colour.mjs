// Colour maths for the theme checks (setup 2j): sRGB hex to OKLCH, and whether a colour is in the
// old lilac/grape family the v3 palette moved away from (hue 270-335 with some chroma; the palest
// tints count from a lower chroma, because a whisper of lilac on white still reads as lilac).
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/** [r, g, b] (0-255) from "#rgb", "#rrggbb" or "#rrggbbaa". */
export function hexRgb(hex) {
  let h = hex.replace("#", "");
  if (h.length === 3 || h.length === 4) h = [...h].map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** OKLCH of an sRGB colour: { L (0-1), C, H (degrees) }. */
export function oklch([r, g, b]) {
  [r, g, b] = [r, g, b].map((v) => lin(v / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  let H = (Math.atan2(B, A) * 180) / Math.PI;
  if (H < 0) H += 360;
  return { L, C: Math.hypot(A, B), H };
}

/** True for the old app's lilac, violet and grape (not the v3 palette's plum-rose at 339-350°). */
export function isLilac(rgb) {
  const { L, C, H } = oklch(rgb);
  return H >= 270 && H <= 335 && C >= (L > 0.85 ? 0.012 : 0.02);
}

/** Every colour written in a piece of source: CSS/JS hex, rgb()/rgba(), Swift red:green:blue and 0xRRGGBB. */
export function coloursIn(text) {
  const out = [];
  for (const m of text.matchAll(/#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g)) out.push({ at: m.index, text: m[0], rgb: hexRgb(m[0]) });
  for (const m of text.matchAll(/%23([0-9a-fA-F]{6})\b/g)) out.push({ at: m.index, text: m[0], rgb: hexRgb(m[1]) });
  for (const m of text.matchAll(/rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/g)) out.push({ at: m.index, text: m[0], rgb: [+m[1], +m[2], +m[3]] });
  for (const m of text.matchAll(/red:\s*([0-9.]+),\s*green:\s*([0-9.]+),\s*blue:\s*([0-9.]+)/g)) {
    out.push({ at: m.index, text: m[0], rgb: [m[1], m[2], m[3]].map((v) => Math.round(parseFloat(v) * 255)) });
  }
  for (const m of text.matchAll(/0x([0-9a-fA-F]{6})\b/g)) out.push({ at: m.index, text: m[0], rgb: hexRgb(m[1]) });
  return out;
}
