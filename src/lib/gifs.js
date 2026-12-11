// GIFs in the chat come from KLIPY, in direct mode (phase 6c).
// - Search: the phone asks KLIPY itself with the app's key (GET /api/me/klipy hands it over), so the
//   words never reach our server. It asks for KLIPY's pg-13 level (`content_filter=low`) and never
//   sends a customer_id: KLIPY learns nothing about who searched beyond this device's network address,
//   which the picker says (src/world/chat/GifPicker.jsx).
// - A GIF message holds the item's slug and its KLIPY address (with its size, still and words). The
//   partner's phone loads the GIF from KLIPY when it shows it; only KLIPY's media host is ever loaded
//   (src/lib/chatItems.js).
// - Private mode (GIF_PRIVATE_MODE, off until KLIPY's written OK to keep copies): the sending phone
//   fetches the chosen GIF and seals it into the message as its own file (the 4b path), so the
//   partner's phone never contacts KLIPY.
// - A development or test server with no key hands out our own drawn fixture instead
//   (scripts/fixtures/klipy-search.json, data: URLs), and only when this app talks to a server that
//   isn't the production site.
import { Capacitor, CapacitorHttp } from "@capacitor/core";
import { isFixtureUrl, isGifSlug, isGifSource, isKlipyUrl } from "./gifUrls.js";

export const KLIPY_API = "https://api.klipy.com/api/v1";
export const KLIPY_MEDIA = "https://static.klipy.com/";
/** A page of the picker. */
export const GIF_PAGE = 24;
/** The largest GIF file a sealed (private mode) message takes. */
export const GIF_MAX_BYTES = 8 * 1024 * 1024;

export { isFixtureUrl, isGifSlug, isGifSource, isKlipyUrl } from "./gifUrls.js";

const MIME = { mp4: "video/mp4", webp: "image/webp", gif: "image/gif" };
const num = (value) => (Number.isFinite(Number(value)) && Number(value) > 0 ? Math.round(Number(value)) : null);

/**
 * One KLIPY item as the picker and a message use it: the md size as the message's GIF (its mp4 played
 * as a muted loop, else webp, else gif) with its jpg as the still, and the sm size as the preview.
 * Null for anything that isn't a GIF on KLIPY's media host (or, with `fixture`, our own drawn ones).
 */
export function klipyShape(item, { fixture = false } = {}) {
  if (!item || item.type !== "gif" || !isGifSlug(item.slug)) return null;
  const ok = (url) => isKlipyUrl(url) || (fixture && isFixtureUrl(url));
  const files = item.file ?? {};
  const size = files.md ?? files.hd ?? files.sm ?? {};
  const small = files.sm ?? files.xs ?? size;
  const format = ["mp4", "webp", "gif"].find((f) => ok(size[f]?.url));
  if (!format) return null;
  const main = size[format];
  const previewFormat = ["webp", "gif"].find((f) => ok(small[f]?.url));
  const preview = previewFormat ? small[previewFormat] : format === "mp4" ? null : main;
  const still = ok(size.jpg?.url) ? size.jpg.url : null;
  if (!preview && !still) return null; // nothing the picker could show
  const title = typeof item.title === "string" ? item.title.slice(0, 200) : "";
  return {
    id: item.slug,
    slug: item.slug,
    title,
    url: main.url,
    mime: MIME[format],
    ...(still ? { still } : {}),
    width: num(main.width),
    height: num(main.height),
    preview: preview ? { url: preview.url, width: num(preview.width), height: num(preview.height) } : still ? { url: still, width: num(main.width), height: num(main.height) } : null,
  };
}

/** KLIPY's address for a page: trending without words, else a search. No customer_id, ever. */
export function klipyUrl(key, { q = "", page = 1 } = {}) {
  const url = new URL(`${KLIPY_API}/${encodeURIComponent(key)}/gifs/${q ? "search" : "trending"}`);
  url.searchParams.set("page", String(page));
  url.searchParams.set("per_page", String(GIF_PAGE));
  // KLIPY's filter levels follow Tenor's: `low` lets through what's rated up to pg-13. `rating` names
  // the same for anything that reads it.
  url.searchParams.set("content_filter", "low");
  url.searchParams.set("rating", "pg-13");
  if (q) url.searchParams.set("q", q);
  return url.href;
}

/** Whether this app talks to the production site (where the fixture is never used). */
export const talksToProduction = (origin, site) => Boolean(origin && site) && new URL(origin).origin === new URL(site).origin;

/**
 * A page of GIFs: `{ gifs, next }`. Directly from KLIPY with the app's key (natively through the
 * app, so no browser CORS), or from the development server's fixture.
 */
export async function searchGifs({ q = "", page = 1 } = {}, { config, api, production = false, native = Capacitor.isNativePlatform(), http = CapacitorHttp, fetcher = (u, o) => fetch(u, o) } = {}) {
  let answer;
  const fixture = Boolean(config?.fixture) && !config?.key;
  if (fixture) {
    if (production) throw Object.assign(new Error("GIFs aren’t switched on yet."), { status: 503 });
    answer = await api("/me/klipy/fixture", { method: "POST", body: { q, page } });
  } else if (config?.key) {
    const url = klipyUrl(config.key, { q, page });
    if (native) {
      const response = await http.get({ url, responseType: "json", connectTimeout: 8000, readTimeout: 15000 });
      if (response.status < 200 || response.status >= 300) throw Object.assign(new Error("GIFs couldn’t load just now."), { status: response.status });
      answer = typeof response.data === "string" ? JSON.parse(response.data) : response.data;
    } else {
      const response = await fetcher(url, { referrerPolicy: "no-referrer", credentials: "omit" });
      if (!response.ok) throw Object.assign(new Error("GIFs couldn’t load just now."), { status: response.status });
      answer = await response.json();
    }
  } else {
    throw Object.assign(new Error("GIFs aren’t switched on yet."), { status: 503 });
  }
  const items = Array.isArray(answer?.data?.data) ? answer.data.data : [];
  const gifs = items.map((item) => klipyShape(item, { fixture })).filter(Boolean);
  return { gifs, next: answer?.data?.has_next ? page + 1 : null };
}

/**
 * The picked GIF as a message's media. Direct mode: its slug and KLIPY address (the partner's phone
 * loads it there). Private mode: marked `sealed`, so the sending phone fetches and seals it first.
 */
export function gifMedia(gif, { privateMode = false } = {}) {
  return {
    slug: gif.slug,
    url: gif.url,
    mime: gif.mime,
    ...(gif.still ? { still: gif.still } : {}),
    ...(gif.width && gif.height ? { width: gif.width, height: gif.height } : {}),
    ...(gif.title ? { alt: gif.title.slice(0, 200) } : {}),
    ...(privateMode ? { sealed: true } : {}),
  };
}

// ---------- private mode: the sealed copy ----------

/** The rendition a sealed message keeps: the picked GIF's own file. */
export function gifSource(gif) {
  if (!isGifSource(gif?.url)) return null;
  const mime = Object.values(MIME).includes(gif.mime) ? gif.mime : /\.mp4$/.test(gif.url) ? "video/mp4" : /\.webp$|^data:image\/webp/.test(gif.url) ? "image/webp" : "image/gif";
  return { url: gif.url, mime };
}

function bytesOf(base64) {
  const text = atob(base64);
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
  return out;
}

/** A GIF's bytes as a Blob: natively in the app (no browser CORS), else fetch (and data: URLs). */
export async function gifBlob(url, mime, { native = Capacitor.isNativePlatform(), http = CapacitorHttp, fetcher = (u) => fetch(u) } = {}) {
  if (!isGifSource(url)) throw new Error("That GIF can’t be sent.");
  let blob;
  if (native && !url.startsWith("data:")) {
    const response = await http.get({ url, responseType: "blob", connectTimeout: 8000, readTimeout: 20000 });
    if (response.status < 200 || response.status >= 300) throw new Error("That GIF couldn’t load. Try another?");
    blob = new Blob([typeof response.data === "string" ? bytesOf(response.data) : response.data], { type: mime });
  } else {
    const response = await fetcher(url);
    if (!response.ok) throw new Error("That GIF couldn’t load. Try another?");
    blob = new Blob([await response.arrayBuffer()], { type: mime });
  }
  if (!blob.size || blob.size > GIF_MAX_BYTES) throw new Error("That GIF is too big to send. Try another?");
  return blob;
}

/**
 * Private mode: the picked GIF as the file a message seals, `{ file, mime, width, height, alt }`
 * (the 4b path takes it from there; the core makes its still, a video's first frame).
 */
export async function gifFile(gif, deps) {
  const source = gifSource(gif);
  if (!source) throw new Error("That GIF can’t be sent.");
  const file = await gifBlob(source.url, source.mime, deps);
  return {
    file,
    mime: source.mime,
    ...(gif.width && gif.height ? { width: Math.round(gif.width), height: Math.round(gif.height) } : {}),
    ...(gif.title || gif.alt ? { alt: String(gif.title || gif.alt).slice(0, 200) } : {}),
  };
}
