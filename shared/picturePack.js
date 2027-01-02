// A pack of pictures for the question cards (round 15): about two dozen of them in one file, so nobody along the way can tell which one
// was wanted. Packs never change once they're out; new pictures come in new packs. Pure. scripts/test-picture-packs.mjs.
//
//   bytes 0-3   how long the list is (big endian)
//   the list    JSON: [[bytes, type], ...] in the pictures' order
//   the rest    the pictures, one after another
//
// A picture's name is its pack and its place there: "012.07" is the seventh of pack 012.

export const PACK = /^\d{3}$/;
const NAME = /^(\d{3})\.(\d{2})$/;
const TYPES = ["image/webp", "image/jpeg", "image/svg+xml"];
/** No pack is larger than this. */
export const PACK_MAX = 4 * 1024 * 1024;

export const packOf = (name) => NAME.exec(name ?? "")?.[1] ?? null;
export const placeIn = (name) => Number(NAME.exec(name ?? "")?.[2] ?? 0);
export const nameIn = (pack, place) => `${pack}.${String(place).padStart(2, "0")}`;

/** `pictures`: [{ bytes: Uint8Array, type }]. */
export function writePack(pictures) {
  const list = new TextEncoder().encode(JSON.stringify(pictures.map(({ bytes, type }) => [bytes.length, type])));
  const out = new Uint8Array(4 + list.length + pictures.reduce((sum, { bytes }) => sum + bytes.length, 0));
  new DataView(out.buffer).setUint32(0, list.length);
  out.set(list, 4);
  let at = 4 + list.length;
  for (const { bytes } of pictures) (out.set(bytes, at), (at += bytes.length));
  return out;
}

/** [{ bytes, type }], or null when it isn't a whole pack. */
export function readPack(buffer) {
  try {
    const all = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
    const length = new DataView(all.buffer, all.byteOffset, all.byteLength).getUint32(0);
    const list = JSON.parse(new TextDecoder().decode(all.subarray(4, 4 + length)));
    let at = 4 + length;
    const out = list.map(([size, type]) => {
      if (!Number.isInteger(size) || size <= 0 || !TYPES.includes(type)) throw new Error("not a picture");
      return { type, bytes: all.subarray(at, (at += size)) };
    });
    return at === all.length && out.length ? out : null;
  } catch {
    return null;
  }
}
