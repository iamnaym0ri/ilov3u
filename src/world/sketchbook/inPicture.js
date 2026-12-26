// A kept page's own strokes, inside its picture (round 3). A drawing in our book is a sealed PNG; its strokes ride
// in a small private part of that same file (a chunk named inKs, which every PNG reader skips), so a page kept today
// can be watched being drawn again, or put on the other's phone, whenever they like. Nothing about the item changes,
// and a phone that doesn't know the part shows the picture as always.
//
// The part's words: { v: 1, h, paper, strokes, plain }: compact strokes on a page 1000 wide and `h` high (strokes.js)
// on one of the sketchbook's papers; `plain`: they paint exactly what the picture shows (no crayon, no paint of one's own).
const NAME = "inKs";
const HEAD = [137, 80, 78, 71, 13, 10, 26, 10];
const MOST = 88_000;

const table = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (bytes) => {
  let c = 0xffffffff;
  for (const byte of bytes) c = table[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const isPng = (bytes) => HEAD.every((byte, i) => bytes[i] === byte);
/** Each part of the file: [name, where it starts, how long its words are]. */
function* parts(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  for (let at = 8; at + 12 <= bytes.length; ) {
    const long = view.getUint32(at);
    yield [String.fromCharCode(...bytes.subarray(at + 4, at + 8)), at, long];
    at += long + 12;
  }
}

/** The PNG's bytes with the strokes in them (or as they were, if there's nothing to add or it isn't a PNG). */
export function withInk(bytes, ink) {
  if (!ink?.strokes?.length || !isPng(bytes)) return bytes;
  const words = new TextEncoder().encode(JSON.stringify({ v: 1, h: ink.h, ...(ink.paper ? { paper: ink.paper } : {}), strokes: ink.strokes, plain: Boolean(ink.plain) }));
  if (words.length > MOST) return bytes;
  const last = [...parts(bytes)].find(([name]) => name === "IEND");
  if (!last) return bytes;
  const named = new Uint8Array(4 + words.length);
  named.set([...NAME].map((c) => c.charCodeAt(0)));
  named.set(words, 4);
  const out = new Uint8Array(bytes.length + words.length + 12);
  out.set(bytes.subarray(0, last[1]));
  const view = new DataView(out.buffer);
  view.setUint32(last[1], words.length);
  out.set(named, last[1] + 4);
  view.setUint32(last[1] + 8 + words.length, crc(named));
  out.set(bytes.subarray(last[1]), last[1] + words.length + 12);
  return out;
}

/** The strokes in a picture's bytes: { h, paper, strokes, plain }, or null. */
export function inkIn(bytes) {
  if (bytes.length < 20 || !isPng(bytes)) return null;
  for (const [name, at, long] of parts(bytes)) {
    if (name !== NAME || long > MOST) continue;
    try {
      const { v, h, paper, strokes, plain } = JSON.parse(new TextDecoder().decode(bytes.subarray(at + 8, at + 8 + long)));
      const good = Array.isArray(strokes) ? strokes.filter((s) => Array.isArray(s) && s.length >= 4 && (s.length - 4) % 3 === 0 && s.every(Number.isFinite)) : [];
      return v === 1 && good.length && Number.isFinite(h) ? { h: Math.min(3000, Math.max(500, h)), strokes: good, plain: plain === true, ...(typeof paper === "string" ? { paper } : {}) } : null;
    } catch {
      return null;
    }
  }
  return null;
}

export async function fileWithInk(file, ink) {
  if (file.type !== "image/png") return file;
  const bytes = withInk(new Uint8Array(await file.arrayBuffer()), ink);
  return new File([bytes], file.name ?? "drawing.png", { type: "image/png" });
}
export const inkOfPicture = async (url) => {
  const response = await fetch(url);
  return response.ok ? inkIn(new Uint8Array(await response.arrayBuffer())) : null;
};
