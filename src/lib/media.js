// Sealed files on the page (phase 4b; docs/design/ENCRYPTION.md section 3, "Media").
//
// Every file a person adds (a photo on the home stage, a song, a doodle, a quiz picture, a chat
// photo) is sealed on their phone by the core, uploaded as ciphertext, and named by a `media` item
// whose sealed body carries the file's key. A feature's own row on the server keeps only
// `media:<item id>`; the server can't open any of it.
//
// - Sending: `sendFile(file)` hands the file to the app in pieces (CorePlugin.mediaStage/Append),
//   then `sendMedia` seals it (and a thumbnail it makes itself), uploads both and sends the item.
//   Resolves with `media:<item id>`. The key never reaches this page.
// - Showing: `media:<item id>` becomes `ilov3u-media://item/<item id>/full` (or /thumb), an
//   address the app serves itself, opened on the phone (ios/App/App/MediaScheme.swift). lib/api.js
//   maps every response this way, and every request body back (`toPage`, `toServer`).
// - The website has no core yet (it comes with WebAssembly): files show a quiet "open the app"
//   picture there, and adding one says so.
import { coreAvailable, defaultCore } from "./core.js";

const UUID = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
export const MEDIA_REF = new RegExp(`^media:(${UUID})$`);
export const MEDIA_SCHEME = "ilov3u-media";
const PAGE_URL = new RegExp(`^${MEDIA_SCHEME}://item/(${UUID})(?:/(?:full|thumb)(?:/\\d{1,2})?)?$`);
// The website's stand-in picture: it names its item after the #, so a request body maps it back.
const PLACEHOLDER = `data:image/svg+xml;utf8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" rx="18" fill="#f7e3ed"/><text x="60" y="58" font-family="system-ui" font-size="12" text-anchor="middle" fill="#896677">sealed ♡</text><text x="60" y="76" font-family="system-ui" font-size="9" text-anchor="middle" fill="#896677">open the app</text></svg>',
)}`;

/** `value` when the page may load it without asking anyone else (a bundled path, data:, blob:), else null. */
export function pageSafeSrc(value) {
  if (typeof value !== "string" || !value) return null;
  if (/^\/(?!\/)/.test(value) || /^data:image\//.test(value) || value.startsWith("blob:")) return value;
  return null;
}

/** True for `media:<item id>`. */
export const isMediaRef = (value) => typeof value === "string" && MEDIA_REF.test(value);
/** A film just chosen on this phone (lib/ownFilm.js), by the address its picker gave it. Nobody else's page can know one. */
const STAGE_URL = new RegExp(`^${MEDIA_SCHEME}://stage/(${UUID})/full$`, "i");
export const stageUrl = (pick) => `${MEDIA_SCHEME}://stage/${pick}/full`;
export const pickOf = (value) => (typeof value === "string" ? (STAGE_URL.exec(value)?.[1] ?? null) : null);

/** The item id in a reference or a page address, or null. */
export function itemOf(value) {
  if (typeof value !== "string") return null;
  return MEDIA_REF.exec(value)?.[1] ?? PAGE_URL.exec(value)?.[1] ?? null;
}
/** True for an address this page shows a sealed file by. */
export const isPageMediaUrl = (value) => typeof value === "string" && (PAGE_URL.test(value) || value.startsWith(`${PLACEHOLDER}#media=`));

/** Where the page shows a file: the app's own address for it, or the website's stand-in. */
export function mediaUrl(ref, role = "full") {
  const id = itemOf(ref);
  // Not a sealed file's reference: only what the page may show as it is (QC6 F3): the app's own
  // files, a picture made on this phone (data:, blob:). Never an address from sealed content.
  if (!id) return pickOf(ref) ? ref : pageSafeSrc(ref);
  return coreAvailable() ? `${MEDIA_SCHEME}://item/${id}/${role === "thumb" ? "thumb" : "full"}` : `${PLACEHOLDER}#media=${id}`;
}

/**
 * One file of an item that carries its own (phase 5a: a chat photo, an album's video, a voice
 * note): `ilov3u-media://item/<item id>/<role>/<part>`. The website's stand-in without a core.
 */
export function itemFileUrl(itemId, role = "full", part = 0) {
  if (!coreAvailable()) return `${PLACEHOLDER}#item=${itemId}`;
  return `${MEDIA_SCHEME}://item/${itemId}/${role === "thumb" ? "thumb" : "full"}/${Math.max(0, Math.floor(Number(part) || 0))}`;
}

/**
 * Hands a file to the app in pieces and seals and uploads it there, outside the core's queue: the
 * upload's id and its files (lib/core.js `upload`). An item names it when it's sent.
 */
export async function uploadFile(file, { mime, width, height, duration, part = 0, role = "full", thumbEdge, onProgress, core = defaultCore() } = {}) {
  if (!coreAvailable() && !core.__test) throw new MediaUnavailable();
  const stage = await core.mediaStage();
  try {
    for (let at = 0; at < file.size; at += PIECE) {
      const piece = new Uint8Array(await file.slice(at, at + PIECE).arrayBuffer());
      await core.mediaAppend(stage, base64(piece));
      onProgress?.(Math.min(90, Math.round(((at + piece.length) / Math.max(1, file.size)) * 90)));
    }
    const done = await core.upload(stage, { mime: mime ?? (file.type || "application/octet-stream"), width, height, duration, part, role, ...(thumbEdge ? { thumbEdge } : {}) });
    onProgress?.(100);
    return done;
  } catch (error) {
    await core.mediaDiscard(stage).catch(() => {});
    throw error;
  }
}

/** Back to the reference a feature stores. */
export function mediaRefOf(url) {
  if (typeof url !== "string") return url;
  const id = PAGE_URL.exec(url)?.[1] ?? (url.startsWith(`${PLACEHOLDER}#media=`) ? url.slice(PLACEHOLDER.length + 7) : null);
  return id ? `media:${id}` : url;
}

// A JSON value with every string mapped (objects and arrays rebuilt; anything else as it is).
function mapStrings(value, fn) {
  if (typeof value === "string") return fn(value);
  if (Array.isArray(value)) return value.map((v) => mapStrings(v, fn));
  if (value && typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype) {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = mapStrings(v, fn);
    return out;
  }
  return value;
}

/** A response's references (whole values: a file's field), as the page shows them. */
export const toPage = (value) => mapStrings(value, (s) => (MEDIA_REF.test(s) ? mediaUrl(s) : s));

/** A request body's page addresses (whole values), back to references. */
export const toServer = (value) => mapStrings(value, (s) => (isPageMediaUrl(s) ? mediaRefOf(s) : s));

export class MediaUnavailable extends Error {
  constructor() {
    super("Photos and files are sealed on your phone: add them from the ilov3u app.");
    this.status = 503;
    this.code = "media_unavailable";
  }
}

/** Whether this page can add files (the iPhone app; the website once its core lands). */
export const canSendFiles = () => coreAvailable();

export const PIECE = 384 * 1024;
export function base64(bytes) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

/**
 * Seals and sends a file (a File or Blob). `body`: the item's own words (a caption); `mime`,
 * `width`, `height`, `duration` describe it; `viewOnce` for a photo meant to be seen once.
 * `onProgress(0–100)` follows the hand-over to the app. Resolves with `media:<item id>`.
 */
export async function sendFile(file, { body = {}, kind = "media", mime, width, height, duration, viewOnce = false, onProgress, core = defaultCore() } = {}) {
  if (!coreAvailable() && !core.__test) throw new MediaUnavailable();
  const stage = await core.mediaStage();
  try {
    for (let at = 0; at < file.size; at += PIECE) {
      const piece = new Uint8Array(await file.slice(at, at + PIECE).arrayBuffer());
      await core.mediaAppend(stage, base64(piece));
      onProgress?.(Math.min(99, Math.round(((at + piece.length) / Math.max(1, file.size)) * 100)));
    }
    const id = await core.sendMedia(stage, {
      kind,
      body,
      mime: mime ?? (file.type || "application/octet-stream"),
      ...(width ? { width: Math.round(width) } : {}),
      ...(height ? { height: Math.round(height) } : {}),
      ...(duration ? { duration } : {}),
      viewOnce,
    });
    onProgress?.(100);
    return `media:${id}`;
  } catch (error) {
    await core.mediaDiscard(stage).catch(() => {});
    throw error;
  }
}

/** The bytes of a file the page shows (a sealed chat file's player needs a Blob). */
export async function fileBytes(url) {
  const address = isMediaRef(url) ? mediaUrl(url) : url;
  if (!PAGE_URL.test(address)) throw new MediaUnavailable();
  const response = await fetch(address);
  if (!response.ok) throw new Error(`media ${response.status}`);
  return { bytes: await response.arrayBuffer(), type: response.headers.get("content-type") };
}
