// A small PNG reader and writer (zlib only), for the build scripts and tests that make or check the
// app's pictures: the splash (scripts/make-splash.mjs) and the icon and favicon checks
// (scripts/test-brand-assets.mjs). It reads 8-bit greyscale, RGB, palette, greyscale+alpha and RGBA
// images without interlacing, which is every picture the logo kit ships.
import { deflateSync, inflateSync } from "node:zlib";

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

/** The chunks of a PNG, in order: [{ type, data }]. Throws on anything that isn't a PNG. */
export function pngChunks(buffer) {
  if (!buffer.subarray(0, 8).equals(SIGNATURE)) throw new Error("not a PNG");
  const chunks = [];
  for (let at = 8; at < buffer.length; ) {
    const length = buffer.readUInt32BE(at);
    const type = buffer.toString("latin1", at + 4, at + 8);
    chunks.push({ type, data: buffer.subarray(at + 8, at + 8 + length) });
    at += 12 + length;
    if (type === "IEND") break;
  }
  return chunks;
}

/** Width, height, bit depth, colour type (2 = RGB, 6 = RGBA…) and whether it has transparency at all. */
export function pngInfo(buffer) {
  const chunks = pngChunks(buffer);
  const head = chunks[0];
  if (head?.type !== "IHDR") throw new Error("PNG without IHDR first");
  const colourType = head.data[9];
  return {
    width: head.data.readUInt32BE(0),
    height: head.data.readUInt32BE(4),
    bitDepth: head.data[8],
    colourType,
    interlaced: head.data[12] === 1,
    hasAlpha: colourType === 4 || colourType === 6 || chunks.some((c) => c.type === "tRNS"),
    chunkTypes: chunks.map((c) => c.type),
  };
}

const paeth = (a, b, c) => {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

/** The pixels as RGBA, 8 bits each: { width, height, data }. */
export function decodePng(buffer) {
  const info = pngInfo(buffer);
  if (info.bitDepth !== 8 || info.interlaced) throw new Error("only 8-bit, non-interlaced PNGs");
  const chunks = pngChunks(buffer);
  const channels = CHANNELS[info.colourType];
  const palette = chunks.find((c) => c.type === "PLTE")?.data;
  const alphas = chunks.find((c) => c.type === "tRNS")?.data;
  const raw = inflateSync(Buffer.concat(chunks.filter((c) => c.type === "IDAT").map((c) => c.data)));
  const { width, height } = info;
  const stride = width * channels;
  const rows = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    const line = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1));
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? rows[y * stride + x - channels] : 0;
      const up = y > 0 ? rows[(y - 1) * stride + x] : 0;
      const corner = y > 0 && x >= channels ? rows[(y - 1) * stride + x - channels] : 0;
      const value = line[x];
      rows[y * stride + x] =
        filter === 0 ? value
          : filter === 1 ? value + left
            : filter === 2 ? value + up
              : filter === 3 ? value + ((left + up) >> 1)
                : value + paeth(left, up, corner);
    }
  }
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    const s = i * channels;
    if (info.colourType === 3) {
      const index = rows[s];
      palette.copy(data, o, index * 3, index * 3 + 3);
      data[o + 3] = alphas && index < alphas.length ? alphas[index] : 255;
    } else if (channels <= 2) {
      data[o] = data[o + 1] = data[o + 2] = rows[s];
      data[o + 3] = channels === 2 ? rows[s + 1] : 255;
    } else {
      data[o] = rows[s];
      data[o + 1] = rows[s + 1];
      data[o + 2] = rows[s + 2];
      data[o + 3] = channels === 4 ? rows[s + 3] : 255;
    }
  }
  return { width, height, data };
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
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "latin1");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

/**
 * A PNG of RGBA pixels. `alpha: false` writes RGB (colour type 2, no alpha channel), as an app icon or
 * an opaque splash must be. An sRGB chunk says how to read the colours.
 */
export function encodePng({ width, height, data }, { alpha = true } = {}) {
  const channels = alpha ? 4 : 3;
  const stride = width * channels;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    for (let x = 0; x < width; x++) {
      const s = (y * width + x) * 4;
      const o = y * (stride + 1) + 1 + x * channels;
      raw[o] = data[s];
      raw[o + 1] = data[s + 1];
      raw[o + 2] = data[s + 2];
      if (alpha) raw[o + 3] = data[s + 3];
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 8;
  head[9] = alpha ? 6 : 2;
  return Buffer.concat([
    SIGNATURE,
    chunk("IHDR", head),
    chunk("sRGB", Buffer.from([0])),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/** The picture scaled down to `size`×`size` by area averaging, with premultiplied alpha (no fringes). */
export function shrink({ width, height, data }, size) {
  const out = Buffer.alloc(size * size * 4);
  const fx = width / size;
  const fy = height / size;
  for (let y = 0; y < size; y++) {
    const y0 = y * fy;
    const y1 = y0 + fy;
    for (let x = 0; x < size; x++) {
      const x0 = x * fx;
      const x1 = x0 + fx;
      let r = 0, g = 0, b = 0, a = 0, area = 0;
      for (let sy = Math.floor(y0); sy < Math.ceil(y1); sy++) {
        const wy = Math.min(y1, sy + 1) - Math.max(y0, sy);
        for (let sx = Math.floor(x0); sx < Math.ceil(x1); sx++) {
          const w = wy * (Math.min(x1, sx + 1) - Math.max(x0, sx));
          const s = (sy * width + sx) * 4;
          const alpha = (data[s + 3] / 255) * w;
          r += data[s] * alpha;
          g += data[s + 1] * alpha;
          b += data[s + 2] * alpha;
          a += alpha;
          area += w;
        }
      }
      const o = (y * size + x) * 4;
      if (a > 0) {
        out[o] = Math.round(r / a);
        out[o + 1] = Math.round(g / a);
        out[o + 2] = Math.round(b / a);
      }
      out[o + 3] = Math.round((a / area) * 255);
    }
  }
  return { width: size, height: size, data: out };
}

/** The box around every pixel whose alpha is above `threshold`: { left, top, right, bottom } (inclusive). */
export function opaqueBox({ width, height, data }, threshold = 8) {
  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > threshold) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  return { left, top, right, bottom };
}
