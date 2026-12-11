// A video's own metadata, taken out on the phone before it's sealed (phase 5a, streamed since 5b;
// ENCRYPTION.md 12.14): an iPhone's MP4 or MOV carries where and when it was recorded, and on what,
// in `udta` and `meta` boxes (QuickTime's ©xyz location, Apple's com.apple.quicktime.location.ISO6709,
// the make and model, the software), sometimes an XMP `uuid` box, and timed metadata tracks (a
// `meta` handler, `mebx` samples: location and capture details per moment). Those boxes and tracks
// go, and a dropped track's samples are blanked where they sit in `mdat`; the creation and
// modification times in the movie, track and media headers become zero. The picture and sound are
// untouched: chunk offsets (stco/co64) move by however many bytes went before each `mdat`.
//
// Streaming (phase 5b): only the box headers and the `moov` box are read; the cleaned file is made
// of slices of the original (`File.slice`, nothing copied into memory) and the few new pieces (the
// rebuilt `moov`, the blanked samples). Anything that doesn't parse as ISO BMFF is returned as it is.

const CONTAINERS = new Set(["moov", "trak", "mdia", "minf", "stbl", "edts", "dinf"]);
const DROP_INSIDE = new Set(["udta", "meta", "uuid"]);
const DROP_TOP = new Set(["uuid", "meta"]);
const TIMED_HEADERS = new Set(["mvhd", "tkhd", "mdhd"]);
/** A `moov` past this is left alone (the file goes as it is): a long movie's tables are a few MB. */
const MOOV_MAX = 64 * 1024 * 1024;

const type4 = (bytes, at) => String.fromCharCode(bytes[at + 4], bytes[at + 5], bytes[at + 6], bytes[at + 7]);
const viewOf = (bytes) => new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

/** One box header at `at` in `head` (16 bytes or fewer at the end): `{ type, header, size }`; null if broken. */
function headerAt(head, rest) {
  if (head.length < 8) return null;
  const view = viewOf(head);
  let size = view.getUint32(0);
  let header = 8;
  if (size === 1) {
    if (head.length < 16) return null;
    const big = view.getBigUint64(8);
    if (big > BigInt(Number.MAX_SAFE_INTEGER)) return null;
    size = Number(big);
    header = 16;
  } else if (size === 0) {
    size = rest;
  }
  if (size < header || size > rest) return null;
  return { type: String.fromCharCode(head[4], head[5], head[6], head[7]), header, size };
}

/** The boxes in bytes[start, end): [{ type, start, header, end }]; null if they don't fit. */
function boxes(bytes, start, end) {
  const out = [];
  let at = start;
  while (at + 8 <= end) {
    const h = headerAt(bytes.subarray(at, Math.min(at + 16, end)), end - at);
    if (!h) return null;
    out.push({ type: h.type, start: at, header: h.header, end: at + h.size });
    at += h.size;
  }
  return at === end ? out : null;
}

function writeHeader(type, size) {
  const large = size > 0xffffffff;
  const out = new Uint8Array(large ? 16 : 8);
  const view = new DataView(out.buffer);
  view.setUint32(0, large ? 1 : size);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  if (large) view.setBigUint64(8, BigInt(size));
  return out;
}

/** A movie, track or media header with its creation and modification times set to zero. */
function zeroTimes(bytes, box) {
  const copy = bytes.slice(box.start, box.end);
  const view = new DataView(copy.buffer);
  const at = box.header;
  if (copy.length < at + 4) return copy;
  const version = copy[at];
  if (version === 1 && copy.length >= at + 20) {
    view.setBigUint64(at + 4, 0n);
    view.setBigUint64(at + 12, 0n);
  } else if (copy.length >= at + 12) {
    view.setUint32(at + 4, 0);
    view.setUint32(at + 8, 0);
  }
  return copy;
}

/** A chunk offset table (stco or co64) with every offset moved by `shift`. */
function shiftTable(bytes, box, shift) {
  const copy = bytes.slice(box.start, box.end);
  const view = new DataView(copy.buffer);
  const base = box.header + 4;
  if (copy.length < base + 4) return copy;
  const count = view.getUint32(base);
  const wide = box.type === "co64";
  for (let i = 0; i < count; i++) {
    const p = base + 4 + i * (wide ? 8 : 4);
    if (p + (wide ? 8 : 4) > copy.length) break;
    if (wide) view.setBigUint64(p, BigInt(shift(Number(view.getBigUint64(p)))));
    else view.setUint32(p, shift(view.getUint32(p)));
  }
  return copy;
}

const child = (bytes, box, type) => (boxes(bytes, box.start + box.header, box.end) ?? []).find((b) => b.type === type) ?? null;
const path = (bytes, box, ...types) => types.reduce((at, type) => (at ? child(bytes, at, type) : null), box);

/**
 * A timed metadata track: its media handler is `meta`, or its first sample description is `mebx`
 * (Apple's boxed metadata: location and capture details moment by moment).
 */
function isMetadataTrack(bytes, trak) {
  const hdlr = path(bytes, trak, "mdia", "hdlr");
  // hdlr: version and flags (4), pre_defined (4), then the handler type.
  if (hdlr && hdlr.end - hdlr.start >= hdlr.header + 12 && type4(bytes, hdlr.start + hdlr.header + 4) === "meta") return true;
  const stsd = path(bytes, trak, "mdia", "minf", "stbl", "stsd");
  // stsd: version and flags (4), entry count (4), then the first entry (size and type).
  return Boolean(stsd && stsd.end - stsd.start >= stsd.header + 16 && type4(bytes, stsd.start + stsd.header + 8) === "mebx");
}

/** Where a track's samples sit in the file: [[start, end]] from its stsc, stsz and stco/co64 tables. */
function sampleRanges(bytes, trak) {
  const stbl = path(bytes, trak, "mdia", "minf", "stbl");
  if (!stbl) return [];
  const stsc = child(bytes, stbl, "stsc");
  const stsz = child(bytes, stbl, "stsz");
  const table = child(bytes, stbl, "stco") ?? child(bytes, stbl, "co64");
  if (!stsc || !stsz || !table) return [];
  const view = viewOf(bytes);
  const wide = table.type === "co64";
  const chunkCount = view.getUint32(table.start + table.header + 4);
  const offsets = [];
  for (let i = 0; i < chunkCount; i++) {
    const p = table.start + table.header + 8 + i * (wide ? 8 : 4);
    if (p + (wide ? 8 : 4) > table.end) break;
    offsets.push(wide ? Number(view.getBigUint64(p)) : view.getUint32(p));
  }
  const runs = [];
  const runCount = view.getUint32(stsc.start + stsc.header + 4);
  for (let i = 0; i < runCount; i++) {
    const p = stsc.start + stsc.header + 8 + i * 12;
    if (p + 12 > stsc.end) break;
    runs.push({ first: view.getUint32(p), perChunk: view.getUint32(p + 4) });
  }
  const fixed = view.getUint32(stsz.start + stsz.header + 4);
  const sampleCount = view.getUint32(stsz.start + stsz.header + 8);
  const sizeOf = (n) => {
    if (fixed) return fixed;
    const p = stsz.start + stsz.header + 12 + n * 4;
    return p + 4 <= stsz.end ? view.getUint32(p) : 0;
  };
  const out = [];
  let sample = 0;
  for (let chunk = 0; chunk < offsets.length && sample < sampleCount; chunk++) {
    const run = runs.filter((r) => r.first <= chunk + 1).at(-1);
    const n = run ? run.perChunk : 0;
    let length = 0;
    for (let k = 0; k < n && sample < sampleCount; k++, sample++) length += sizeOf(sample);
    if (length) out.push([offsets[chunk], offsets[chunk] + length]);
  }
  return out;
}

/** The `moov` rebuilt without its metadata boxes and tracks, its chunk offsets moved by `shift`; null if it doesn't parse. */
function rebuild(bytes, box, shift) {
  const children = boxes(bytes, box.start + box.header, box.end);
  if (!children) return null;
  const parts = [];
  let size = 0;
  for (const c of children) {
    if (DROP_INSIDE.has(c.type)) continue;
    if (c.type === "trak" && isMetadataTrack(bytes, c)) continue;
    let piece;
    if (CONTAINERS.has(c.type)) {
      piece = rebuild(bytes, c, shift);
      if (!piece) return null;
    } else if (TIMED_HEADERS.has(c.type)) {
      piece = zeroTimes(bytes, c);
    } else if (c.type === "stco" || c.type === "co64") {
      piece = shiftTable(bytes, c, shift);
    } else {
      piece = bytes.subarray(c.start, c.end);
    }
    parts.push(piece);
    size += piece.length;
  }
  const header = writeHeader(box.type, size + 8 > 0xffffffff ? size + 16 : size + 8);
  const out = new Uint8Array(header.length + size);
  out.set(header, 0);
  let at = header.length;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}

/** The metadata tracks' samples, as [start, end) ranges of the original file, sorted and merged. */
function blankRanges(moov, header) {
  const tracks = (boxes(moov, header, moov.length) ?? []).filter((b) => b.type === "trak" && isMetadataTrack(moov, b));
  const ranges = tracks.flatMap((t) => sampleRanges(moov, t)).sort((x, y) => x[0] - y[0]);
  const merged = [];
  for (const r of ranges) {
    const last = merged.at(-1);
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  return merged;
}

/**
 * How the cleaned file is laid out, from the top-level boxes (`top`, positions in the original) and
 * the `moov` box's bytes: `{ pieces, size }`, each piece `{ start, end }` (a slice of the original)
 * or a Uint8Array (new bytes). Null when it doesn't parse.
 */
function plan(top, moovBox, moovBytes) {
  const local = { type: "moov", start: 0, header: moovBox.header, end: moovBytes.length };
  const blanks = blankRanges(moovBytes, moovBox.header);
  const layout = (shift) => {
    const pieces = [];
    const moves = [];
    let at = 0;
    for (const box of top) {
      if (DROP_TOP.has(box.type)) continue;
      if (box.type === "moov") {
        const piece = rebuild(moovBytes, local, shift);
        if (!piece) return null;
        pieces.push(piece);
        at += piece.length;
        continue;
      }
      if (box.type === "mdat") moves.push({ from: box.start, to: box.end, delta: at - box.start });
      // A dropped track's samples are blanked in place (same length, so nothing else moves).
      let from = box.start;
      for (const [s, e] of box.type === "mdat" ? blanks : []) {
        const start = Math.max(s, box.start + box.header);
        const end = Math.min(e, box.end);
        if (start >= end) continue;
        if (start > from) pieces.push({ start: from, end: start });
        pieces.push(new Uint8Array(end - start));
        from = end;
      }
      if (box.end > from) pieces.push({ start: from, end: box.end });
      at += box.end - box.start;
    }
    return { pieces, moves, size: at };
  };
  // First pass: the new sizes (a table's size doesn't depend on its offsets); second: the offsets
  // moved, each by however far its mdat moved.
  const first = layout((offset) => offset);
  if (!first) return null;
  const shift = (offset) => {
    const move = first.moves.find((m) => offset >= m.from && offset < m.to);
    return move ? offset + move.delta : offset;
  };
  return layout(shift);
}

/** The top-level boxes, reading only headers through `read(start, length)` (sync or async). */
async function topBoxes(read, size) {
  const out = [];
  let at = 0;
  while (at + 8 <= size) {
    const h = headerAt(await read(at, Math.min(16, size - at)), size - at);
    if (!h) return null;
    out.push({ type: h.type, start: at, header: h.header, end: at + h.size });
    at += h.size;
  }
  return at === size ? out : null;
}

const parsable = (top) => top && top.some((b) => b.type === "moov") && top.some((b) => b.type === "mdat");

/**
 * The video's bytes without its metadata (a Uint8Array), or null when they don't parse as an
 * MP4/MOV (left to the caller: sent as it is, the old way, rather than broken). In memory: for
 * small files and tests; the app streams with `cleanVideoFile`.
 */
export function stripVideoMeta(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const top = boxes(bytes, 0, bytes.length);
  if (!parsable(top)) return null;
  const moov = top.find((b) => b.type === "moov");
  const laid = plan(top, moov, bytes.subarray(moov.start, moov.end));
  if (!laid) return null;
  const out = new Uint8Array(laid.size);
  let w = 0;
  for (const piece of laid.pieces) {
    const part = piece instanceof Uint8Array ? piece : bytes.subarray(piece.start, piece.end);
    out.set(part, w);
    w += part.length;
  }
  return out;
}

/**
 * A File without its metadata (same name and type), or the file as it is if it isn't an MP4/MOV.
 * Reads only the box headers and the `moov` box; the result is slices of `file` and the few new
 * pieces, so a long video never sits in memory.
 */
export async function cleanVideoFile(file) {
  const read = async (start, length) => new Uint8Array(await file.slice(start, start + length).arrayBuffer());
  const top = await topBoxes(read, file.size);
  if (!parsable(top)) return file;
  const moov = top.find((b) => b.type === "moov");
  if (moov.end - moov.start > MOOV_MAX) return file;
  const laid = plan(top, moov, await read(moov.start, moov.end - moov.start));
  if (!laid) return file;
  const parts = laid.pieces.map((piece) => (piece instanceof Uint8Array ? piece : file.slice(piece.start, piece.end)));
  return new File(parts, file.name || "video.mp4", { type: file.type || "video/mp4" });
}
