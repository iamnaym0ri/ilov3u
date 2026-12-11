// src/lib/videoMeta.js (phase 5a; ENCRYPTION.md 12.14): a video's metadata (where and when it was
// recorded, on what) comes out on the phone before it's sealed, and the picture and sound still
// play: every chunk offset still points at the same bytes.
import assert from "node:assert/strict";
import test from "node:test";
import { cleanVideoFile, stripVideoMeta } from "../src/lib/videoMeta.js";

const enc = new TextEncoder();
function box(type, ...parts) {
  const body = parts.map((p) => (typeof p === "string" ? enc.encode(p) : p));
  const size = 8 + body.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(size);
  new DataView(out.buffer).setUint32(0, size);
  out.set(enc.encode(type), 4);
  let at = 8;
  for (const p of body) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}
const u32 = (...values) => {
  const out = new Uint8Array(values.length * 4);
  values.forEach((v, i) => new DataView(out.buffer).setUint32(i * 4, v));
  return out;
};
const u64 = (...values) => {
  const out = new Uint8Array(values.length * 8);
  values.forEach((v, i) => new DataView(out.buffer).setBigUint64(i * 8, BigInt(v)));
  return out;
};
const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
};
const has = (bytes, text) => Buffer.from(bytes).includes(Buffer.from(text));
/** The boxes at the top of a file: [{ type, start, end }]. */
function top(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = [];
  for (let at = 0; at < bytes.length; ) {
    const size = view.getUint32(at);
    out.push({ type: Buffer.from(bytes.subarray(at + 4, at + 8)).toString("latin1"), start: at, end: at + size });
    at += size;
  }
  return out;
}
function find(bytes, type) {
  const i = Buffer.from(bytes).indexOf(Buffer.from(type));
  assert(i >= 4, `${type} is there`);
  return i - 4;
}

/**
 * A small iPhone-shaped movie: ftyp, an XMP uuid, moov (mvhd and a track's tkhd and mdhd with
 * times, the chunk table, the place it was recorded in udta and meta), then mdat with the frames.
 * `wide`: a co64 table and version-1 headers.
 */
function movie({ wide = false, moovFirst = true, timedMeta = false } = {}) {
  const ftyp = box("ftyp", "qt  ", u32(0), "qt  ");
  const xmp = box("uuid", "be7acfcb97a942e89c71999491e3afac", "<x:xmpmeta>made on a phone</x:xmpmeta>");
  const frames = [enc.encode("FRAME-ONE-BYTES!"), enc.encode("FRAME-TWO-BYTES!")];
  // An iPhone's timed metadata track: its samples (a place per moment) sit in mdat between frames.
  const samples = timedMeta ? [enc.encode("LOC+38.7223-009.1393/"), enc.encode("LOC+38.7224-009.1394/")] : [];
  const mdat = box("mdat", frames[0], ...samples, frames[1]);
  const header = (type, v1) => (v1 ? box(type, u32(0x01000000), u64(3_900_000_000, 3_900_000_100), u32(600), u64(1200)) : box(type, u32(0), u32(3_900_000_000, 3_900_000_100), u32(600, 1200)));
  const udta = box("udta", box("©xyz", "+38.7223-009.1393/"), box("©mak", "Apple"), box("©mod", "iPhone"));
  const meta = box("meta", u32(0), box("keys", "com.apple.quicktime.location.ISO6709"), box("ilst", "+38.7223-009.1393+010.000/"));
  const offsetTable = (offsets) => (wide ? box("co64", u32(0, offsets.length), u64(...offsets)) : box("stco", u32(0, offsets.length), u32(...offsets)));
  const build = (offsets, metaOffsets) => {
    const stbl = box("stbl", box("stsd", u32(0, 0)), offsetTable(offsets));
    const trak = box("trak", header("tkhd", wide), box("mdia", header("mdhd", wide), box("hdlr", u32(0, 0), "vide", u32(0, 0, 0), "\0"), box("minf", stbl)), box("udta", box("©xyz", "+38.7223-009.1393/")));
    const metaTrak = timedMeta
      ? [
          box(
            "trak",
            header("tkhd", wide),
            box(
              "mdia",
              header("mdhd", wide),
              box("hdlr", u32(0, 0), "meta", u32(0, 0, 0), "\0"),
              box(
                "minf",
                box(
                  "stbl",
                  box("stsd", u32(0, 1), box("mebx", u32(0, 1), box("keys", "mdta", "com.apple.quicktime.location.ISO6709"))),
                  box("stsc", u32(0, 1), u32(1, 1, 1)),
                  box("stsz", u32(0, 0, samples.length), u32(...samples.map((x) => x.length))),
                  offsetTable(metaOffsets),
                ),
              ),
            ),
          ),
        ]
      : [];
    return box("moov", header("mvhd", wide), trak, ...metaTrak, udta, meta);
  };
  // Lay it out once to learn where the frames land, then point the tables at them.
  const guess = build([0, 0], samples.map(() => 0));
  const before = moovFirst ? concat(ftyp, xmp, guess) : concat(ftyp, xmp);
  const first = before.length + 8;
  const sampleAt = (i) => first + frames[0].length + samples.slice(0, i).reduce((n, x) => n + x.length, 0);
  const offsets = [first, sampleAt(samples.length)];
  const moov = build(offsets, samples.map((_, i) => sampleAt(i)));
  const bytes = moovFirst ? concat(ftyp, xmp, moov, mdat) : concat(ftyp, xmp, mdat, moov);
  return { bytes, frames };
}

/** Reads the chunk table back and returns the bytes each chunk points at. */
function chunks(bytes, wide, count = 2, length = 16) {
  const at = find(bytes, wide ? "co64" : "stco");
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const out = [];
  for (let i = 0; i < count; i++) {
    const offset = wide ? Number(view.getBigUint64(at + 16 + i * 8)) : view.getUint32(at + 16 + i * 4);
    out.push(Buffer.from(bytes.subarray(offset, offset + length)).toString());
  }
  return out;
}

for (const shape of [{ wide: false, moovFirst: true }, { wide: true, moovFirst: true }, { wide: false, moovFirst: false }]) {
  test(`the place, the device and the times go; the frames stay where the table says (${shape.wide ? "co64, version 1" : "stco"}, moov ${shape.moovFirst ? "first" : "last"})`, () => {
    const { bytes } = movie(shape);
    assert.deepEqual(chunks(bytes, shape.wide), ["FRAME-ONE-BYTES!", "FRAME-TWO-BYTES!"], "the test movie itself is right");
    for (const secret of ["+38.7223", "iPhone", "Apple", "xmpmeta", "com.apple.quicktime.location"]) assert(has(bytes, secret));

    const clean = stripVideoMeta(bytes);
    assert(clean, "it parsed");
    for (const secret of ["+38.7223", "iPhone", "Apple", "xmpmeta", "com.apple.quicktime.location", "udta", "©xyz"]) assert(!has(clean, secret), `${secret} is gone`);
    assert.deepEqual(chunks(clean, shape.wide), ["FRAME-ONE-BYTES!", "FRAME-TWO-BYTES!"], "every chunk offset still points at its frame");
    assert(clean.length < bytes.length);
    // The boxes still add up, all the way down.
    const types = top(clean).map((b) => b.type);
    assert.deepEqual(types, shape.moovFirst ? ["ftyp", "moov", "mdat"] : ["ftyp", "mdat", "moov"]);
    assert.equal(top(clean).at(-1).end, clean.length);
    // Creation and modification times are zero in every header.
    const view = new DataView(clean.buffer, clean.byteOffset, clean.byteLength);
    for (const header of ["mvhd", "tkhd", "mdhd"]) {
      const at = find(clean, header);
      if (shape.wide) {
        assert.equal(view.getBigUint64(at + 12), 0n, `${header} created`);
        assert.equal(view.getBigUint64(at + 20), 0n, `${header} modified`);
      } else {
        assert.equal(view.getUint32(at + 12), 0, `${header} created`);
        assert.equal(view.getUint32(at + 16), 0, `${header} modified`);
      }
    }
  });
}

test("anything that isn't an MP4 or MOV is left to the caller", () => {
  assert.equal(stripVideoMeta(enc.encode("not a movie at all")), null);
  assert.equal(stripVideoMeta(box("ftyp", "isom")), null, "no moov and mdat");
  const broken = movie().bytes.slice(0, 120);
  assert.equal(stripVideoMeta(broken), null, "cut short");
});

test("a timed metadata track (mebx) goes, and its samples are blanked where they sat; the frames stay", () => {
  for (const shape of [{ moovFirst: true }, { moovFirst: false }, { wide: true }]) {
    const { bytes } = movie({ ...shape, timedMeta: true });
    assert.deepEqual(chunks(bytes, shape.wide), ["FRAME-ONE-BYTES!", "FRAME-TWO-BYTES!"], "the test movie itself is right");
    assert(has(bytes, "mebx") && has(bytes, "LOC+38.7223"));
    const clean = stripVideoMeta(bytes);
    assert(clean, "it parsed");
    for (const secret of ["mebx", "LOC+38", "+38.7224", "com.apple.quicktime.location"]) assert(!has(clean, secret), `${secret} is gone`);
    assert.equal(Buffer.from(clean).toString("latin1").split("trak").length - 1, 1, "one track left");
    assert.deepEqual(chunks(clean, shape.wide), ["FRAME-ONE-BYTES!", "FRAME-TWO-BYTES!"], "the frames still where the table says");
    assert.equal(top(clean).at(-1).end, clean.length);
  }
});

/** A File that counts the bytes read out of it (a slice's arrayBuffer), and refuses to be read whole. */
function countedFile(bytes) {
  const blob = new Blob([bytes]);
  const file = { size: bytes.length, name: "clip.mov", type: "video/quicktime", read: 0, slices: 0 };
  file.slice = (start, end) => {
    const part = blob.slice(start, end);
    file.slices++;
    part.arrayBuffer = async () => {
      file.read += part.size;
      return Blob.prototype.arrayBuffer.call(part);
    };
    return part;
  };
  file.arrayBuffer = () => {
    throw new Error("read whole");
  };
  return file;
}

test("streaming: only the box headers and the moov are read; the result is the same bytes", async () => {
  for (const shape of [{ moovFirst: true }, { moovFirst: false }]) {
    const { bytes } = movie({ ...shape, timedMeta: true });
    // A long video: a big mdat of frames that must never be read.
    const file = countedFile(bytes);
    const moov = top(bytes).find((b) => b.type === "moov");
    const clean = await cleanVideoFile(file);
    assert(clean instanceof File);
    assert.equal(clean.name, "clip.mov");
    assert.equal(clean.type, "video/quicktime");
    assert(file.read <= moov.end - moov.start + 16 * top(bytes).length, `read ${file.read} bytes`);
    assert.deepEqual(new Uint8Array(await clean.arrayBuffer()), stripVideoMeta(bytes));
  }
  // A big one: 8 MB of frames after the moov, read only as headers.
  const { bytes } = movie({ moovFirst: true });
  const pad = new Uint8Array(8 * 1024 * 1024).fill(7);
  const mdat = top(bytes).find((b) => b.type === "mdat");
  const big = concat(bytes.subarray(0, mdat.end), box("free", pad));
  const file = countedFile(big);
  const clean = await cleanVideoFile(file);
  assert(file.read < 4096, `read ${file.read} bytes of ${big.length}`);
  assert.equal(clean.size, stripVideoMeta(big).length);
  // Not a movie: the same file back, unread past its first header.
  const other = countedFile(enc.encode("not a movie at all, just words"));
  assert.equal(await cleanVideoFile(other), other);
});
