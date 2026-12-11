// Phase 4c (the phase 4 QC's F6): PNGs and GIFs lose their metadata before they're sealed
// (src/lib/imageMeta.js): a PNG's eXIf (GPS included), tEXt, iTXt and zTXt chunks; a GIF's comment
// and application extensions (an animation's loop count is written back alone). The pictures
// themselves are copied byte for byte. Every path that sends a file goes through it (uploadFile,
// shrinkImage for PNGs, the chat's attachments for GIFs).
import assert from "node:assert/strict";
import { test } from "node:test";
import { crc32, deflateSync } from "node:zlib";
import { readFileSync } from "node:fs";
import { PNG_DROPPED, cleanImageFile, pngChunks, stripGif, stripPng } from "../src/lib/imageMeta.js";

const ascii = (text) => Buffer.from(text, "latin1");
function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "latin1");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([ascii(type), data])) >>> 0, 0);
  return Buffer.concat([head, data, crc]);
}
// A 2×1 RGB picture: IHDR, the metadata the QC named, IDAT, IEND.
const ihdr = Buffer.from([0, 0, 0, 2, 0, 0, 0, 1, 8, 2, 0, 0, 0]);
const idat = deflateSync(Buffer.from([0, 255, 0, 0, 0, 0, 255]));
const GPS = "GPSLatitude 38 43 N GPSLongitude 9 8 W";
const exif = Buffer.concat([ascii("MM\0*\0\0\0\x08"), ascii(GPS)]);
const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("eXIf", exif),
  chunk("tEXt", ascii("Author\0someone's name")),
  chunk("iTXt", ascii("XML:com.adobe.xmp\0\0\0\0\0<x:xmpmeta>a place</x:xmpmeta>")),
  chunk("zTXt", Buffer.concat([ascii("Comment\0\0"), deflateSync(ascii("taken at home"))])),
  chunk("IDAT", idat),
  chunk("IEND", Buffer.alloc(0)),
]);

test("A PNG that carries eXIf (with GPS) and text chunks: they go, the picture stays byte for byte", () => {
  assert.deepEqual(pngChunks(PNG), ["IHDR", "eXIf", "tEXt", "iTXt", "zTXt", "IDAT", "IEND"]);
  const clean = Buffer.from(stripPng(new Uint8Array(PNG)));
  assert.deepEqual(pngChunks(clean), ["IHDR", "IDAT", "IEND"]);
  for (const words of [GPS, "someone's name", "a place", "xmpmeta"]) assert.equal(clean.includes(ascii(words)), false, words);
  assert.ok(clean.includes(chunk("IDAT", idat)), "the pixels, untouched");
  assert.ok(clean.includes(chunk("IHDR", ihdr)));
  assert.deepEqual(PNG_DROPPED, ["eXIf", "tEXt", "iTXt", "zTXt"]);
  // Already clean: the same bytes.
  assert.deepEqual(Buffer.from(stripPng(new Uint8Array(clean))), clean);
  // A broken PNG is refused rather than sent half-cleaned.
  assert.throws(() => stripPng(new Uint8Array(PNG.subarray(0, PNG.length - 20))), /couldn't be read/);
});

test("Through cleanImageFile (what uploadFile and shrinkImage call): a PNG File, by its bytes, whatever it's called", async () => {
  const file = new File([PNG], "drawing.png", { type: "image/png" });
  const clean = await cleanImageFile(file);
  assert.equal(clean.type, "image/png");
  assert.equal(clean.name, "drawing.png");
  const bytes = Buffer.from(await clean.arrayBuffer());
  assert.deepEqual(pngChunks(bytes), ["IHDR", "IDAT", "IEND"]);
  // Labelled as something else, still found by its bytes.
  const mislabelled = await cleanImageFile(new File([PNG], "x.bin", { type: "application/octet-stream" }));
  assert.equal(Buffer.from(await mislabelled.arrayBuffer()).includes(ascii(GPS)), false);
  // Not a PNG or GIF (a sealed blob, a JPEG the canvas redraws): left as it is.
  const other = new File([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4])], "a.jpg", { type: "image/jpeg" });
  assert.equal(await cleanImageFile(other), other);
});

// A 1×1 GIF89a with a comment, an XMP application block, a NETSCAPE loop count and one frame.
function gif({ loops = 0 } = {}) {
  const header = Buffer.concat([ascii("GIF89a"), Buffer.from([1, 0, 1, 0, 0x80, 0, 0]), Buffer.from([0, 0, 0, 255, 255, 255])]);
  const comment = Buffer.concat([Buffer.from([0x21, 0xfe, 13]), ascii("taken at home"), Buffer.from([0])]);
  const xmp = Buffer.concat([Buffer.from([0x21, 0xff, 11]), ascii("XMP DataXMP"), Buffer.from([9]), ascii("<x>place</x>".slice(0, 9)), Buffer.from([0])]);
  const loop = Buffer.concat([Buffer.from([0x21, 0xff, 11]), ascii("NETSCAPE2.0"), Buffer.from([3, 1, loops & 0xff, loops >> 8, 0])]);
  const control = Buffer.from([0x21, 0xf9, 4, 0, 10, 0, 0, 0]);
  const frame = Buffer.from([0x2c, 0, 0, 0, 0, 1, 0, 1, 0, 0, 2, 2, 0x44, 0x01, 0]);
  return { bytes: Buffer.concat([header, comment, xmp, loop, control, frame, Buffer.from([0x3b])]), header, loop, control, frame };
}

test("A GIF loses its comment and application data; its frames, timing and loop count stay", async () => {
  const { bytes, header, loop, control, frame } = gif({ loops: 0 });
  const clean = Buffer.from(stripGif(new Uint8Array(bytes)));
  assert.deepEqual(clean, Buffer.concat([header, loop, control, frame, Buffer.from([0x3b])]));
  assert.equal(clean.includes(ascii("taken at home")), false);
  assert.equal(clean.includes(ascii("XMP")), false);
  const file = await cleanImageFile(new File([gif({ loops: 3 }).bytes], "funny.gif", { type: "image/gif" }));
  const three = Buffer.from(await file.arrayBuffer());
  assert.ok(three.includes(Buffer.from([3, 1, 3, 0, 0])), "plays three times, as before");
  assert.throws(() => stripGif(new Uint8Array(bytes.subarray(0, bytes.length - 5))), /couldn't be read/);
});

test("Every way a file is sent goes through the cleaning", () => {
  const uploads = readFileSync(new URL("../src/lib/uploads.js", import.meta.url), "utf8");
  assert.match(uploads, /file = await cleanImageFile\(file\);\s*try \{\s*return \{ url: mediaUrl\(await sendFile/);
  assert.match(uploads, /if \(file\.type === "image\/png"\) return cleanImageFile\(file\);/);
  const chat = readFileSync(new URL("../src/world/chat/attachments.js", import.meta.url), "utf8");
  assert.match(chat, /file\.type === "image\/gif" \? await cleanImageFile\(file\)/);
});
