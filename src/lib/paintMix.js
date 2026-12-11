// ilov3u's own paint mixing, written for this app (no third-party mixer). Colours mix like thin
// paint: each sRGB channel becomes an absorbance (-ln of its linear reflectance), absorbances add
// up by weight, and the result turns back into sRGB. So yellow and blue make a dull green and
// mixing always darkens a little, as pigments do; it is an approximation, not a spectral model.
// Same shape as the calls the studio and palette party make: lerp, rgbToLatent, latentToRgb.

const EPS = 1 / 255 / 12.92 / 4; // keeps black finite
const toLinear = (c) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const toSrgb = (v) => {
  const c = v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, c)) * 255);
};

/** "#rrggbb", "#rgb" or [r, g, b] (0-255) -> [r, g, b]. */
export function parseColour(colour) {
  if (Array.isArray(colour)) return colour.slice(0, 3).map(Number);
  let hex = String(colour).trim().replace(/^#/, "");
  if (hex.length === 3) hex = [...hex].map((c) => c + c).join("");
  if (!/^[0-9a-f]{6}$/i.test(hex)) throw new Error("Not a colour");
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/** [r, g, b] -> the absorbance "latent" that mixes linearly. */
export function rgbToLatent(r, g, b) {
  return [r, g, b].map((c) => -Math.log(toLinear(c) + EPS));
}

/** A (weighted-sum) latent -> [r, g, b]. */
export function latentToRgb(latent) {
  return latent.slice(0, 3).map((a) => toSrgb(Math.max(0, Math.exp(-a) - EPS)));
}

/** The mix of two colours, t of the way from a to b: [r, g, b]. */
export function lerp(a, b, t) {
  const za = rgbToLatent(...parseColour(a));
  const zb = rgbToLatent(...parseColour(b));
  return latentToRgb(za.map((v, i) => v * (1 - t) + zb[i] * t));
}

export default { lerp, rgbToLatent, latentToRgb, parseColour };
