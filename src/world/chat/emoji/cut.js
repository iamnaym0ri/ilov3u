// From a drawing or a photo to the picture that's sent: what's see-through around it goes, it fills its square as the
// iPhone's own emoji do, and it gets a white edge if they want one. Everything is worked out on a page of 800 (ink.js),
// so the big sticker on the screen and the small one that's sent are the same.
import { EMOJI_BYTES_MAX, EMOJI_SIZE } from "../../../../shared/emoji.js";
import { PAGE, paintInk } from "./ink.js";

const SEEN = 24; // less than this much ink isn't there

const sheet = (size) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  return canvas;
};

// ---------- the shapes a photo is cut in ----------
export const CUTS = ["trace", "square", "round", "heart"];
const HEART = "M400 730C330 672 70 512 70 300C70 170 166 84 272 84C330 84 376 112 400 160C424 112 470 84 528 84C634 84 730 170 730 300C730 512 470 672 400 730Z";
/** An SVG path on the page's 800, or null (`trace` with nothing traced yet). `trace`: points on the page. */
export function cutPath(cut, trace) {
  if (cut === "round") return `M400 20A380 380 0 0 1 400 780A380 380 0 0 1 400 20Z`;
  if (cut === "square") return "M170 20H630A150 150 0 0 1 780 170V630A150 150 0 0 1 630 780H170A150 150 0 0 1 20 630V170A150 150 0 0 1 170 20Z";
  if (cut === "heart") return HEART;
  return trace?.length > 2 ? smooth(trace) : null;
}
/** A finger's line as one soft closed loop. */
function smooth(points) {
  const n = points.length;
  const mid = (a, b) => `${((a[0] + b[0]) / 2).toFixed(1)} ${((a[1] + b[1]) / 2).toFixed(1)}`;
  let d = `M${mid(points[n - 1], points[0])}`;
  for (let i = 0; i < n; i++) d += `Q${points[i][0].toFixed(1)} ${points[i][1].toFixed(1)} ${mid(points[i], points[(i + 1) % n])}`;
  return `${d}Z`;
}

/**
 * Paints `source` on a context set to the page's 800: { strokes } or { image, box: { x, y, w, h }, path } (where the
 * photo lies on the page, and the shape it's cut in).
 */
function paint(ctx, source) {
  if (source.strokes) return paintInk(ctx, source.strokes);
  ctx.save();
  ctx.clip(new Path2D(source.path));
  ctx.drawImage(source.image, source.box.x, source.box.y, source.box.w, source.box.h);
  ctx.restore();
  return undefined;
}

/** The smallest box around what's there, on the page's 800; null when there's nothing. */
export function boundsOf(source) {
  const size = 200;
  const canvas = sheet(size);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.setTransform(size / PAGE, 0, 0, size / PAGE, 0, 0);
  paint(ctx, source);
  const { data } = ctx.getImageData(0, 0, size, size);
  let [left, top, right, bottom] = [size, size, -1, -1];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      if (data[(y * size + x) * 4 + 3] < SEEN) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  if (right < 0) return null;
  const k = PAGE / size;
  return { x: left * k, y: top * k, w: (right - left + 1) * k, h: (bottom - top + 1) * k };
}

/** How much of the square is left free around it: next to nothing, or the white edge's width. */
const marginOf = (edge) => (edge ? 0.062 : 0.012);
/** How big a point of the page is in a square of 1. */
export const scaleOf = (bounds, edge) => (1 - 2 * marginOf(edge)) / Math.max(bounds.w, bounds.h);

/** White under it all: its outline grown by `by`, with no holes left inside. */
function backing(art, by) {
  const size = art.width;
  const white = sheet(size);
  const ctx = white.getContext("2d", { willReadFrequently: true });
  const steps = 40;
  for (let i = 0; i < steps; i++) ctx.drawImage(art, Math.cos((i / steps) * Math.PI * 2) * by, Math.sin((i / steps) * Math.PI * 2) * by);
  const picture = ctx.getImageData(0, 0, size, size);
  const { data } = picture;
  // From the square's rim inwards: what can be reached is outside; everything else belongs to the sticker.
  const out = new Uint8Array(size * size);
  const next = [];
  const see = (i) => {
    if (out[i] || data[i * 4 + 3] > 128) return;
    out[i] = 1;
    next.push(i);
  };
  for (let i = 0; i < size; i++) [i, (size - 1) * size + i, i * size, i * size + size - 1].forEach(see);
  while (next.length) {
    const i = next.pop();
    const x = i % size;
    if (x) see(i - 1);
    if (x < size - 1) see(i + 1);
    if (i >= size) see(i - size);
    if (i < size * (size - 1)) see(i + size);
  }
  for (let i = 0; i < out.length; i++) {
    const at = i * 4;
    if (!out[i] && data[at + 3] <= 128) data[at + 3] = 255;
    data[at] = data[at + 1] = data[at + 2] = 255;
  }
  ctx.putImageData(picture, 0, 0);
  return white;
}

/** It in a square of `size` pixels. */
export function drawSticker(source, bounds, { size, edge = false }) {
  const art = sheet(size);
  const ctx = art.getContext("2d");
  const k = scaleOf(bounds, edge) * size;
  ctx.imageSmoothingQuality = "high";
  ctx.setTransform(k, 0, 0, k, size / 2 - (bounds.x + bounds.w / 2) * k, size / 2 - (bounds.y + bounds.h / 2) * k);
  paint(ctx, source);
  if (!edge) return art;
  const done = sheet(size);
  const page = done.getContext("2d");
  page.drawImage(backing(art, marginOf(true) * size * 0.86), 0, 0);
  page.drawImage(art, 0, 0);
  return done;
}

const toBlob = (canvas) => new Promise((resolve) => canvas.toBlob(resolve, "image/png"));

/** The file that's sent: as big as fits what an emoji may weigh. */
export async function stickerFile(source, bounds, edge) {
  for (const size of [EMOJI_SIZE, 168, 144, 128, 112, 96]) {
    const blob = await toBlob(drawSticker(source, bounds, { size, edge }));
    if (blob && blob.size <= EMOJI_BYTES_MAX) return { file: new File([blob], "emoji.png", { type: "image/png" }), size };
  }
  throw new Error("that picture is a little too busy for an emoji. try cutting it closer?");
}
