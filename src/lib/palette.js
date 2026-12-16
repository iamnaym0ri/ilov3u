// One palette from the photo (request 445 B2, lists/144 note 1): the phone reads the portrait's main
// colours (and the backdrop's, when it's their own photo) and the shrine tints its decorations from
// them: the name's swash and heart, the halo and spotlight, the sparkles, the song card, the candle
// glow, the backdrop's soft shapes. Worked out here, on the phone, from a tiny copy of the picture;
// nothing goes to the server. Text keeps the theme's own inks; the palette's ink is fixed in
// lightness per scheme (dark enough on light paper, light enough on dark), so it always reads.
import { useEffect, useState } from "react";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);

/** sRGB 0..255 to OKLab. */
export function oklab(r, g, b) {
  const [R, G, B] = [r, g, b].map((v) => toLinear(v / 255));
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}

/** OKLCH to linear-free sRGB 0..1 (null when outside sRGB). */
function rgbOf(L, C, h) {
  const a = C * Math.cos((h * Math.PI) / 180);
  const b = C * Math.sin((h * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const out = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return out.every((v) => v >= -0.0005 && v <= 1.0005) ? out.map((v) => clamp(v, 0, 1)) : null;
}

/** An OKLCH colour as #rrggbb, its chroma lowered until it fits sRGB. */
export function hexOf(L, C, h) {
  let c = C;
  let rgb = rgbOf(L, c, h);
  while (!rgb && c > 0) {
    c = Math.max(0, c - 0.005);
    rgb = rgbOf(L, c, h);
  }
  return `#${(rgb ?? [L, L, L]).map((v) => Math.round(toGamma(v) * 255).toString(16).padStart(2, "0")).join("")}`;
}

/** WCAG contrast of two #rrggbb colours. */
export function contrast(x, y) {
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [a, b] = [lum(x), lum(y)].sort((p, q) => q - p);
  return (a + 0.05) / (b + 0.05);
}

const hueGap = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
const BINS = 12;
/** A photo with almost no colour (black and white, grey): the app's own pink and lilac. */
export const PALETTE_DEFAULT = Object.freeze({ main: { h: 350, c: 0.11 }, accent: { h: 300, c: 0.09 }, neutral: true });

/**
 * Where a pastel, an ink or an evening of a hue turns drab. Skin, wood and lamplight (20 to 112, most
 * photos of people) would give beige ribbons and a brown page, so they lend their warmth to a rose or
 * an apricot instead; olive (112 to 150) goes to mint. Every other hue stays itself.
 */
export const dyeHue = (h) => (h >= 20 && h < 112 ? Math.round(2 + (h - 20) * 0.36) : h >= 112 && h < 150 ? 156 : h);
/** Two hues mixed the short way round. */
const between = (a, b, t) => (a + (((b - a + 540) % 360) - 180) * t + 360) % 360;

/**
 * The main and accent colours of a picture's pixels (RGBA, `width` x `height`): hues are pooled in
 * twelve slices, each weighted by how colourful it is; the middle of the picture (where a face
 * usually is) counts a third, so the backdrop and the clothes set the mood, not skin.
 */
export function paletteFromPixels(data, width, height) {
  const bins = Array.from({ length: BINS }, () => ({ w: 0, a: 0, b: 0 }));
  let total = 0;
  let light = 0;
  let lights = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4;
      if (data[i + 3] < 128) continue;
      const [L, a, b] = oklab(data[i], data[i + 1], data[i + 2]);
      const C = Math.hypot(a, b);
      if (y < height * 0.36) {
        light += L;
        lights += 1;
      }
      if (C < 0.03 || L < 0.18 || L > 0.97) continue;
      const centre = x > width * 0.25 && x < width * 0.75 && y > height * 0.2 && y < height * 0.7;
      const w = C * (centre ? 0.33 : 1);
      const h = (Math.atan2(b, a) * 180) / Math.PI + 360;
      const bin = bins[Math.floor((h % 360) / (360 / BINS))];
      bin.w += w;
      bin.a += a * w;
      bin.b += b * w;
      total += w;
    }
  }
  // How light the picture is where the words sit (its top third): the shrine's side, when it's their backdrop.
  const tone = Math.round((light / Math.max(1, lights)) * 100) / 100;
  if (total < width * height * 0.004) return { ...PALETTE_DEFAULT, tone };
  const colour = (bin) => {
    const a = bin.a / bin.w;
    const b = bin.b / bin.w;
    return { h: Math.round(((Math.atan2(b, a) * 180) / Math.PI + 360) % 360), c: Math.round(clamp(Math.hypot(a, b), 0.05, 0.16) * 1000) / 1000 };
  };
  const ranked = bins.filter((bin) => bin.w > 0).sort((p, q) => q.w - p.w);
  const main = colour(ranked[0]);
  const other = ranked.slice(1).find((bin) => bin.w > ranked[0].w * 0.12 && hueGap(colour(bin).h, main.h) >= 40);
  const accent = other ? colour(other) : { h: (main.h + 40) % 360, c: main.c };
  return { main, accent, tone };
}

/** The picture's backdrop, when it's their own, lends the accent: the page holds the two together. */
export function blendPalettes(photo, backdrop) {
  if (!backdrop || backdrop.neutral) return photo;
  if (!photo || photo.neutral) return backdrop;
  return { main: photo.main, accent: hueGap(backdrop.main.h, photo.main.h) >= 25 ? backdrop.main : photo.accent };
}

/**
 * The palette as the shrine's CSS custom properties, light and dark (`-l`, `-d`; stage.css picks one by
 * the scheme). Inks sit at a fixed lightness, so they read on the page's paper in either scheme.
 */
export function paletteVars(palette = PALETTE_DEFAULT) {
  const main = { ...palette.main, h: dyeHue(palette.main.h) };
  const accent = { ...palette.accent, h: dyeHue(palette.accent.h) };
  // Sparks are gold or the accent itself, never drab.
  const spark = palette.accent.h > 40 && palette.accent.h < 112 ? 76 : accent.h;
  const c = (most) => Math.min(main.c, most);
  const ca = (most) => Math.min(accent.c, most);
  const rgba = (hex, alpha) => `rgb(${parseInt(hex.slice(1, 3), 16)} ${parseInt(hex.slice(3, 5), 16)} ${parseInt(hex.slice(5, 7), 16)} / ${alpha})`;
  return {
    "--pal-ink-l": hexOf(0.5, clamp(main.c, 0.09, 0.15), main.h),
    "--pal-ink-d": hexOf(0.84, c(0.1), main.h),
    "--pal-glow-l": rgba(hexOf(0.8, c(0.13), main.h), 0.55),
    "--pal-glow-d": rgba(hexOf(0.62, c(0.13), main.h), 0.45),
    "--pal-soft-l": hexOf(0.955, 0.028, main.h),
    "--pal-soft-d": hexOf(0.27, 0.04, between(main.h, 340, main.h < 60 || main.h > 320 ? 0.5 : 0)),
    "--pal-line-l": hexOf(0.86, c(0.07), main.h),
    "--pal-line-d": hexOf(0.42, c(0.07), main.h),
    "--pal-spark-l": hexOf(0.82, clamp(palette.accent.c, 0.12, 0.14), spark),
    "--pal-spark-d": hexOf(0.86, clamp(palette.accent.c, 0.09, 0.12), spark),
    "--pal-accent-l": hexOf(0.58, clamp(accent.c, 0.12, 0.16), accent.h),
    "--pal-accent-d": hexOf(0.8, clamp(accent.c, 0.08, 0.11), accent.h),
    // A heart stays a heart: rose to ruby, whatever the photo.
    "--pal-heart-l": hexOf(0.6, 0.16, accent.h > 300 || accent.h < 24 ? accent.h : 8),
    "--pal-heart-d": hexOf(0.8, 0.1, accent.h > 300 || accent.h < 24 ? accent.h : 8),
    // What dyed things wear (frames.css --dye), the scene's light and its shadow (scene.css --light, --shade).
    "--dye-l": hexOf(0.85, clamp(accent.c, 0.07, 0.09), accent.h),
    "--dye-d": hexOf(0.8, clamp(accent.c, 0.07, 0.09), accent.h),
    "--light-l": hexOf(0.975, 0.026, between(main.h, 62, 0.6)),
    "--light-d": hexOf(0.86, 0.075, between(main.h, 62, 0.6)),
    "--shade-l": hexOf(0.4, 0.07, between(main.h, 350, 0.6)),
    "--shade-d": hexOf(0.13, 0.03, between(main.h, 340, 0.6)),
  };
}

const STORE = "ilov3u:palette:";
const known = new Map();
const remembered = (key) => {
  if (known.has(key)) return known.get(key);
  try {
    const kept = JSON.parse(globalThis.localStorage?.getItem(STORE + key) ?? "null");
    // Kept before the tone was read: read once more.
    if (kept?.main && Number.isFinite(kept.tone)) known.set(key, kept);
    return known.get(key) ?? null;
  } catch {
    return null;
  }
};
const remember = (key, palette) => {
  known.set(key, palette);
  try {
    globalThis.localStorage?.setItem(STORE + key, JSON.stringify(palette));
  } catch {
    // Full or refused: worked out again next time.
  }
};

/** A picture's palette: read from a 40 x 50 copy of it (null when it can't be read). */
export async function readPalette(src) {
  if (!src || typeof document === "undefined") return null;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";
  img.src = src;
  try {
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = 40;
    canvas.height = 50;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, 40, 50);
    return paletteFromPixels(ctx.getImageData(0, 0, 40, 50).data, 40, 50);
  } catch {
    return null;
  }
}

/**
 * The shrine's palette for its portrait and (their own photo) backdrop: `{ key, src }` each, the key
 * being the sealed file's reference (kept on this phone, so it's there at once next time).
 */
export function usePhotoPalette(photo, backdrop) {
  const pick = () => blendPalettes(photo?.key ? remembered(photo.key) : null, backdrop?.key ? remembered(backdrop.key) : null);
  const [palette, setPalette] = useState(pick);
  useEffect(() => {
    let live = true;
    setPalette(pick());
    const read = async (pic) => {
      if (!pic?.key || !pic.src) return null;
      const kept = remembered(pic.key);
      if (kept) return kept;
      const fresh = await readPalette(pic.src);
      if (fresh) remember(pic.key, fresh);
      return fresh;
    };
    Promise.all([read(photo), read(backdrop)]).then(([p, b]) => live && setPalette(blendPalettes(p, b)));
    return () => {
      live = false;
    };
  }, [photo?.key, photo?.src, backdrop?.key, backdrop?.src]); // eslint-disable-line react-hooks/exhaustive-deps
  return palette;
}

/** A backdrop photo's own tone (0 dark to 1 light), once it's been read; null before. */
export const toneOf = (key) => remembered(key)?.tone ?? null;
