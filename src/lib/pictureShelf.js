// Where the question cards' pictures lie on this phone (round 15): each pack is fetched once, kept, opened when a card needs it and put
// away when none does. Pure: the server, the phone's storage and the clock are handed in (askPictures.js). scripts/test-picture-packs.mjs.
import { PACK_MAX, packOf, placeIn, readPack } from "../../shared/picturePack.js";

/** So many packs lie open at once: what ten cards need, and the last ones. */
const OPEN = 14;
const AGAIN_MS = [1500, 5000, 15_000];

/** `ask(pack)` gives the pack's bytes from the server, `kept.get(pack)` and `kept.put(pack, bytes)` the phone's own. */
export function createShelf({ ask, kept, link = (bytes, type) => URL.createObjectURL(new Blob([bytes], { type })), unlink = (url) => URL.revokeObjectURL(url), wait = (ms) => new Promise((go) => setTimeout(go, ms)) }) {
  const open = new Map(); // pack -> [url, ...], the one used last at the end
  const coming = new Map(); // pack -> Promise<[url] | null>
  const held = new Map(); // pack -> how many cards show it

  async function bytesOf(pack) {
    const here = await kept.get(pack).catch(() => null);
    const old = here && readPack(here);
    if (old) return old;
    for (let n = 0; ; n += 1) {
      const got = await ask(pack).catch(() => null);
      const pictures = got && got.byteLength <= PACK_MAX ? readPack(got) : null;
      if (pictures) {
        kept.put(pack, got).catch(() => {});
        return pictures;
      }
      if (n >= AGAIN_MS.length) return null;
      await wait(AGAIN_MS[n]);
    }
  }
  function tidy() {
    for (const [pack, urls] of open) {
      if (open.size <= OPEN) return;
      if (held.get(pack)) continue;
      open.delete(pack);
      urls.forEach(unlink);
    }
  }
  /** The pack's pictures as addresses, or null when it can't be had now. */
  function take(pack) {
    if (open.has(pack)) {
      const urls = open.get(pack);
      open.delete(pack);
      open.set(pack, urls);
      return Promise.resolve(urls);
    }
    if (!coming.has(pack)) {
      coming.set(pack, bytesOf(pack).then((pictures) => {
        coming.delete(pack);
        if (!pictures) return null;
        const urls = pictures.map(({ bytes, type }) => link(bytes, type));
        open.set(pack, urls);
        tidy();
        return urls;
      }));
    }
    return coming.get(pack);
  }
  const packsOf = (names) => [...new Set(names.map(packOf).filter(Boolean))];
  /** These pictures' addresses if all of them are open already, else null. */
  const now = (names) => {
    const urls = names.map((name) => open.get(packOf(name))?.[placeIn(name) - 1]);
    return urls.every(Boolean) ? urls : null;
  };
  return {
    now,
    async get(names) {
      await Promise.all(packsOf(names).map(take));
      return now(names);
    },
    /** What comes soon: one pack after another, so the card in front is never kept waiting. */
    async ahead(names) {
      for (const pack of packsOf(names)) await take(pack);
    },
    /** While a card shows them they aren't put away. Returns the way off. */
    hold(names) {
      const packs = packsOf(names);
      packs.forEach((pack) => held.set(pack, (held.get(pack) ?? 0) + 1));
      return () => packs.forEach((pack) => held.set(pack, held.get(pack) - 1));
    },
  };
}
