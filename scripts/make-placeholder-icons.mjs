// Placeholder icons until the real ones are drawn: a plain heart on a flat colour, the same shape as
// public/icons/placeholder.svg. Pure Node (zlib only), deterministic, so re-running changes nothing.
// Run: node scripts/make-placeholder-icons.mjs

import { mkdirSync, writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));

// The heart from placeholder.svg, as a point test in a 512-unit box: each half is the convex hull of
// a lobe (radius 70 at (186, 206) or (326, 206)) and the tip at (256, 380), so the sides are tangent.
const TIP = [256, 380];
function inLobeHull(x, y, cx, cy, r = 70) {
  // Inside the hull when the ray from the tip through the point, past the point, meets the lobe.
  const [px, py] = TIP;
  const dx = x - px;
  const dy = y - py;
  const len2 = dx * dx + dy * dy;
  if (len2 === 0) return true;
  const t = Math.max(1, ((cx - px) * dx + (cy - py) * dy) / len2);
  return (px + t * dx - cx) ** 2 + (py + t * dy - cy) ** 2 <= r * r;
}
const inHeart = (x, y) => inLobeHull(x, y, 186, 206) || inLobeHull(x, y, 326, 206);

/** RGBA pixels: `bg` (or transparent when null) with the heart in `fg`, scaled by `scale` around the centre. */
function draw(size, { bg, fg, scale = 1, rounded = false }) {
  const out = Buffer.alloc(size * size * 4);
  const [br, bgG, bb] = bg ? hex(bg) : [0, 0, 0];
  const [fr, fgG, fb] = hex(fg);
  const n = 4; // 4×4 supersampling
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      let heart = 0;
      let inside = 0;
      for (let sy = 0; sy < n; sy++) {
        for (let sx = 0; sx < n; sx++) {
          const u = ((px + (sx + 0.5) / n) / size) * 512;
          const v = ((py + (sy + 0.5) / n) / size) * 512;
          const hu = 256 + (u - 256) / scale;
          const hv = 256 + (v - 256) / scale;
          if (inHeart(hu, hv)) heart++;
          if (!rounded || inRoundRect(u, v)) inside++;
        }
      }
      const a = heart / (n * n);
      const shape = inside / (n * n);
      const o = (py * size + px) * 4;
      if (bg) {
        out[o] = Math.round(br + (fr - br) * a);
        out[o + 1] = Math.round(bgG + (fgG - bgG) * a);
        out[o + 2] = Math.round(bb + (fb - bb) * a);
        out[o + 3] = Math.round(255 * shape);
      } else {
        out[o] = fr;
        out[o + 1] = fgG;
        out[o + 2] = fb;
        out[o + 3] = Math.round(255 * a);
      }
    }
  }
  return out;
}

function inRoundRect(u, v, r = 96) {
  const dx = Math.max(r - u, 0, u - (512 - r));
  const dy = Math.max(r - v, 0, v - (512 - r));
  return dx * dx + dy * dy <= r * r;
}

const CRC = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});
function crc32(buf) {
  let c = -1;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function png(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) rgba.copy(rows, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const LILAC = { bg: "#efe7fb", fg: "#8a6bbf" };
const files = {
  "public/icons/icon-192.png": [192, { ...LILAC, rounded: true }],
  "public/icons/icon-512.png": [512, { ...LILAC, rounded: true }],
  // Maskable: full bleed, the heart inside the 80% safe zone.
  "public/icons/maskable-512.png": [512, { ...LILAC, scale: 0.8 }],
  // iOS rounds the corners itself.
  "public/icons/apple-touch-icon.png": [180, { ...LILAC }],
  // Notification badge: one colour on transparent.
  "public/icons/badge-96.png": [96, { bg: null, fg: "#ffffff", scale: 1.2 }],
  // The alternate icons' previews (Settings, iPhone app); the icon sets themselves come with ios/.
  "public/app-icons/lilac.png": [120, { ...LILAC }],
  "public/app-icons/night.png": [120, { bg: "#2b2350", fg: "#d9c8f5" }],
  "public/app-icons/blush.png": [120, { bg: "#fbe4ea", fg: "#c9607f" }],
  "public/app-icons/mint.png": [120, { bg: "#e2f4ec", fg: "#3f8f72" }],
  "public/app-icons/paper.png": [120, { bg: "#f6f0e6", fg: "#8a6bbf" }],
};

for (const [file, [size, opts]] of Object.entries(files)) {
  mkdirSync(file.slice(0, file.lastIndexOf("/")), { recursive: true });
  writeFileSync(file, png(size, draw(size, opts)));
  console.log(`✓ ${file} (${size}×${size})`);
}
