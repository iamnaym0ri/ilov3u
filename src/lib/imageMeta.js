// Picture metadata out before a file is sealed (phase 4c, the phase 4 QC's F6). JPEG, HEIC and
// WebP photos are redrawn on a canvas (lib/uploads.js shrinkImage), which keeps no properties; PNGs
// (drawings, stickers, screenshots) and GIFs go as they are, so their metadata is cut out here:
//   PNG: the eXIf chunk (EXIF, GPS included) and the text chunks tEXt, iTXt and zTXt;
//   GIF: comment extensions, and application extensions (XMP and the like). An animation's loop
//        count (NETSCAPE2.0 / ANIMEXTS1.0, a number of plays) is written back fresh on its own, so
//        a looping GIF still loops; nothing else of an application block is kept.
// Everything else (the pictures, palettes, timing, transparency) is copied byte for byte.

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** The PNG chunks that carry metadata. */
export const PNG_DROPPED = Object.freeze(["eXIf", "tEXt", "iTXt", "zTXt"]);

const isPng = (bytes) => bytes.length >= 8 && PNG_SIGNATURE.every((b, i) => bytes[i] === b);
const isGif = (bytes) => bytes.length >= 13 && String.fromCharCode(...bytes.subarray(0, 6)).match(/^GIF8[79]a$/);

class BadImage extends Error {
  constructor(what) {
    super(`That picture couldn't be read (${what}).`);
    this.code = "bad_image";
  }
}

const u32 = (bytes, at) => ((bytes[at] << 24) | (bytes[at + 1] << 16) | (bytes[at + 2] << 8) | bytes[at + 3]) >>> 0;

/** A PNG's bytes without its metadata chunks. Throws on a broken PNG (never sends it half-cleaned). */
export function stripPng(bytes) {
  if (!isPng(bytes)) throw new BadImage("not a PNG");
  const keep = [bytes.subarray(0, 8)];
  let at = 8;
  let ended = false;
  while (at < bytes.length) {
    if (at + 12 > bytes.length) throw new BadImage("a cut-off chunk");
    const length = u32(bytes, at);
    const type = String.fromCharCode(...bytes.subarray(at + 4, at + 8));
    const end = at + 12 + length;
    if (end > bytes.length) throw new BadImage("a cut-off chunk");
    if (!PNG_DROPPED.includes(type)) keep.push(bytes.subarray(at, end));
    at = end;
    if (type === "IEND") {
      ended = true;
      break;
    }
  }
  if (!ended) throw new BadImage("no end");
  return concat(keep);
}

/** The PNG chunk types in order (for the tests). */
export function pngChunks(bytes) {
  const types = [];
  for (let at = 8; at + 8 <= bytes.length; at += 12 + u32(bytes, at)) types.push(String.fromCharCode(...bytes.subarray(at + 4, at + 8)));
  return types;
}

const LOOPING = new Set(["NETSCAPE2.0", "ANIMEXTS1.0"]);

/** A GIF's bytes without comment and application extensions (a loop count is written back fresh). */
export function stripGif(bytes) {
  if (!isGif(bytes)) throw new BadImage("not a GIF");
  const keep = [];
  const flags = bytes[10];
  let at = 13 + (flags & 0x80 ? 3 * 2 ** ((flags & 0x07) + 1) : 0);
  if (at > bytes.length) throw new BadImage("a cut-off palette");
  keep.push(bytes.subarray(0, at));
  /** The end of a run of sub-blocks starting at `from` (after its 0 terminator). */
  const blocksEnd = (from) => {
    let p = from;
    while (true) {
      if (p >= bytes.length) throw new BadImage("cut-off data");
      const size = bytes[p];
      p += 1 + size;
      if (size === 0) return p;
    }
  };
  while (true) {
    if (at >= bytes.length) throw new BadImage("no trailer");
    const introducer = bytes[at];
    if (introducer === 0x3b) {
      keep.push(bytes.subarray(at, at + 1));
      break;
    }
    if (introducer === 0x2c) {
      // An image: its descriptor, local palette, LZW size and data, all kept.
      if (at + 10 > bytes.length) throw new BadImage("a cut-off image");
      const local = bytes[at + 9];
      const start = at;
      at += 10 + (local & 0x80 ? 3 * 2 ** ((local & 0x07) + 1) : 0) + 1;
      at = blocksEnd(at);
      keep.push(bytes.subarray(start, at));
      continue;
    }
    if (introducer !== 0x21 || at + 2 > bytes.length) throw new BadImage("an unknown block");
    const label = bytes[at + 1];
    const end = blocksEnd(at + 2);
    if (label === 0xfe) {
      // A comment: dropped.
    } else if (label === 0xff) {
      // An application extension: dropped, except a loop count, written back on its own.
      const header = bytes[at + 2] === 11 ? String.fromCharCode(...bytes.subarray(at + 3, at + 14)) : "";
      const sub = at + 14;
      if (LOOPING.has(header) && sub + 4 <= bytes.length && bytes[sub] === 3 && bytes[sub + 1] === 1) {
        const loops = bytes[sub + 2] | (bytes[sub + 3] << 8);
        keep.push(Uint8Array.from([0x21, 0xff, 11, ...[..."NETSCAPE2.0"].map((c) => c.charCodeAt(0)), 3, 1, loops & 0xff, loops >> 8, 0]));
      }
    } else {
      // Graphic control (timing, transparency) and plain text: kept.
      keep.push(bytes.subarray(at, end));
    }
    at = end;
  }
  return concat(keep);
}

function concat(parts) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/**
 * A picture `File`/`Blob` ready to seal: a PNG or GIF (by its bytes, whatever its type says)
 * without its metadata; anything else as it is.
 */
export async function cleanImageFile(file) {
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const png = isPng(head);
  const gif = !png && head.length >= 6 && /^GIF8[79]a$/.test(String.fromCharCode(...head.subarray(0, 6)));
  if (!png && !gif) return file;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const clean = png ? stripPng(bytes) : stripGif(bytes);
  const type = png ? "image/png" : "image/gif";
  const name = file.name ?? (png ? "picture.png" : "picture.gif");
  return typeof File === "function" ? new File([clean], name, { type }) : new Blob([clean], { type });
}
