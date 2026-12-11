#!/usr/bin/env node
// The development GIF fixture (scripts/fixtures/klipy-search.json, phase 6c): what a development or
// test server with no KLIPY_APP_KEY hands the picker instead of KLIPY (server/routes/klipy.js), shaped
// like KLIPY's search response (`{ result, data: { data, current_page, per_page, has_next } }`, each
// item `{ id, slug, title, type, file: { hd, md, sm, xs } }`). Every GIF is drawn here (a pulsing
// heart on a pastel card, 64x48, a few hundred bytes) and carried as a data: URL, so the fixture
// holds no third-party media, needs no network and nothing is fetched from KLIPY. The titles are
// plain made-up words for searching.
//
//   node scripts/fixtures/make-klipy-fixture.mjs           writes the fixture
//   node scripts/fixtures/make-klipy-fixture.mjs --check   fails if the committed file differs
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("./klipy-search.json", import.meta.url));
const W = 64;
const H = 48;

export const TITLES = [
  "hug", "big hug", "love you", "cute cat", "miss you", "sleepy", "happy dance", "kiss", "good morning", "good night",
  "rainy day", "sunshine", "high five", "wave hello", "sparkles", "heart eyes", "cheers", "yay", "aww", "thank you",
  "on my way", "lol", "sorry", "proud of you", "coffee time", "snack time", "dance party", "cosy blanket", "fireworks", "flowers for you",
];
const CARDS = [[0xfd, 0xe2, 0xe4], [0xe2, 0xec, 0xe9], [0xfa, 0xf0, 0xd7], [0xdf, 0xe7, 0xfd], [0xf1, 0xe4, 0xf3], [0xfe, 0xf3, 0xc7]];
const HEARTS = [[0xe0, 0x56, 0x7a], [0xc0, 0x6c, 0xd4], [0xf0, 0x80, 0x50], [0x5a, 0x8d, 0xe0]];
const SCALES = [1, 1.08, 1.16, 1.08];

/** GIF's variable-width LZW (the encoder side of the GIF89a spec, appendix F). */
function lzw(indices, minSize) {
  const clear = 1 << minSize;
  const eoi = clear + 1;
  let size = minSize + 1;
  let next = eoi + 1;
  let table = new Map();
  const out = [];
  let acc = 0;
  let bits = 0;
  const emit = (code) => {
    acc |= code << bits;
    bits += size;
    while (bits >= 8) {
      out.push(acc & 0xff);
      acc >>>= 8;
      bits -= 8;
    }
  };
  emit(clear);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    const known = table.get(key);
    if (known !== undefined) {
      prefix = known;
      continue;
    }
    emit(prefix);
    if (next === 4096) {
      emit(clear);
      table = new Map();
      next = eoi + 1;
      size = minSize + 1;
    } else {
      if (next >= 1 << size) size++;
      table.set(key, next++);
    }
    prefix = k;
  }
  emit(prefix);
  emit(eoi);
  if (bits > 0) out.push(acc & 0xff);
  return out;
}

const u16 = (n) => [n & 0xff, n >> 8];

/** A looping GIF89a of 4-colour frames: [card, heart, shine, outline]. */
export function encodeGif(frames, palette, delay = 12) {
  const bytes = [...Buffer.from("GIF89a"), ...u16(W), ...u16(H), 0xf1, 0, 0, ...palette.flat()];
  if (frames.length > 1) bytes.push(0x21, 0xff, 0x0b, ...Buffer.from("NETSCAPE2.0"), 0x03, 0x01, 0, 0, 0);
  for (const frame of frames) {
    bytes.push(0x21, 0xf9, 0x04, 0x04, ...u16(delay), 0, 0);
    bytes.push(0x2c, 0, 0, 0, 0, ...u16(W), ...u16(H), 0, 2);
    const data = lzw(frame, 2);
    for (let i = 0; i < data.length; i += 255) {
      const block = data.slice(i, i + 255);
      bytes.push(block.length, ...block);
    }
    bytes.push(0);
  }
  bytes.push(0x3b);
  return Buffer.from(bytes);
}

/** One frame: a heart (x² + y² − 1)³ − x²y³ ≤ 0, its outline and a little shine. */
function heartFrame(scale) {
  const inside = (px, py) => {
    const x = ((px - W / 2) / (H * 0.3)) / scale;
    const y = (-(py - H * 0.47) / (H * 0.3)) / scale;
    return (x * x + y * y - 1) ** 3 - x * x * y ** 3 <= 0;
  };
  const pixels = new Array(W * H).fill(0);
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      if (!inside(px, py)) continue;
      const edge = !inside(px - 1, py) || !inside(px + 1, py) || !inside(px, py - 1) || !inside(px, py + 1);
      pixels[py * W + px] = edge ? 3 : 1;
    }
  }
  const sx = Math.round(W / 2 - H * 0.3 * scale * 0.55);
  const sy = Math.round(H * 0.47 - H * 0.3 * scale * 0.55);
  for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1], [2, 1]]) {
    const at = (sy + dy) * W + sx + dx;
    if (pixels[at] === 1) pixels[at] = 2;
  }
  return pixels;
}

const dataUrl = (buf) => `data:image/gif;base64,${buf.toString("base64")}`;

export function fixture() {
  const frames = SCALES.map(heartFrame);
  const data = TITLES.map((title, i) => {
    const heart = HEARTS[i % HEARTS.length];
    const palette = [CARDS[i % CARDS.length], heart, [0xff, 0xff, 0xff], heart.map((c) => Math.round(c * 0.6))];
    const moving = dataUrl(encodeGif(frames, palette, 10 + (i % 3) * 2));
    const still = dataUrl(encodeGif([frames[0]], palette));
    const size = { width: W, height: H };
    // The two sizes the app uses (md in a message, sm in the picker), with no mp4 or webp: the
    // bubble shows the GIF itself. The still sits where KLIPY's jpg does.
    const rendition = { gif: { url: moving, ...size, size: moving.length }, jpg: { url: still, ...size, size: still.length } };
    return {
      id: 9000 + i + 1,
      slug: `dev-${title.replace(/\s+/g, "-")}-${String(i + 1).padStart(2, "0")}`,
      title,
      type: "gif",
      file: { md: rendition, sm: rendition },
    };
  });
  return { result: true, data: { data, current_page: 1, per_page: data.length, has_next: false } };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const text = JSON.stringify(fixture(), null, 1) + "\n";
  if (process.argv.includes("--check")) {
    const same = fs.existsSync(OUT) && fs.readFileSync(OUT, "utf8") === text;
    console.log(same ? "klipy-search.json is current" : "klipy-search.json differs: run node scripts/fixtures/make-klipy-fixture.mjs");
    process.exit(same ? 0 : 1);
  }
  fs.writeFileSync(OUT, text);
  console.log(`wrote ${OUT.split("/").slice(-3).join("/")} (${TITLES.length} GIFs, ${text.length} bytes)`);
}
