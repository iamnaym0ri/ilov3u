// The chat's pictures, videos and voice notes on the page (phase 5a). Each message carries its own
// sealed files (src/lib/chatItems.js): the page shows them at `ilov3u-media://item/<id>/<role>/<part>`,
// which the app opens itself (ios/App/App/MediaScheme.swift); GIFs and built-in stickers are links
// as they are. No key ever reaches the page, so there's nothing to open here: the old keyring's
// object URLs are gone.
import { fileBytes, isMediaRef, isPageMediaUrl, mediaUrl } from "./media.js";

/** A link an <img>, <video> or <audio> can use for one media entry: the phone's own preview first. */
export function mediaSrc(entry) {
  if (!entry) return null;
  if (entry.localUrl) return entry.localUrl;
  const url = entry.url;
  if (typeof url !== "string" || !url) return null;
  return isMediaRef(url) ? mediaUrl(url) : url;
}

/** React-shaped (the screens call it as a hook): the entry's link, or null. */
export const useMediaUrl = (entry) => mediaSrc(entry);

/** The bytes of one entry as a Blob (saving to Photos, a voice note's player). */
export async function mediaBlob(entry) {
  const url = mediaSrc(entry);
  if (!url) throw new Error("media");
  if (isPageMediaUrl(url) || isMediaRef(url)) {
    const { bytes, type } = await fileBytes(url);
    return new Blob([bytes], { type: entry.mime ?? type ?? "application/octet-stream" });
  }
  const response = await fetch(url);
  if (!response.ok) throw new Error(`media ${response.status}`);
  return new Blob([await response.arrayBuffer()], { type: entry.mime ?? response.headers.get("content-type") ?? "application/octet-stream" });
}
