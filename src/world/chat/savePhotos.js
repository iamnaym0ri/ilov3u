// Holding a photo or video in the chat: "save to photos". The picture is opened on
// the phone first (src/lib/chatMedia.js mediaBlob), so what's saved is the real photo, never the
// sealed bytes. In the app it goes straight into the Photos app (app build 4 on: AppChatPlugin
// saveToPhotos); on the website, the share sheet ("Save Image") or a download.
import { mediaItems } from "../../lib/chat.js";
import { mediaBlob } from "../../lib/chatMedia.js";
import { canSaveToPhotos, nativeSaveToPhotos } from "../../lib/appChat.js";
import { isNativeApp } from "../../lib/native.js";

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/gif": "gif", "video/mp4": "mp4", "video/quicktime": "mov" };

/** The photos and videos of a message that can be saved. */
export function savableItems(message) {
  if (!message || message.kind !== "image" || message.locked || message.pending) return [];
  return mediaItems(message).filter((item) => typeof item?.url === "string" && item.url.length > 0);
}

/** Whether "save" belongs in the hold menu here: the app needs build 4; the website can always. */
export const canSave = (message) => savableItems(message).length > 0 && (isNativeApp() ? canSaveToPhotos() : true);

/** "save photo", "save video", "save 3 photos"… */
export function saveLabel(message) {
  const items = savableItems(message);
  const videos = items.filter((item) => item.type === "video").length;
  if (items.length === 1) return videos ? "save video" : "save photo";
  return videos === items.length ? `save ${items.length} videos` : videos ? `save all ${items.length}` : `save ${items.length} photos`;
}

async function saveOnWeb(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
      return;
    }
  } catch (error) {
    if (error?.name === "AbortError") throw Object.assign(new Error("cancelled"), { code: "cancelled" });
    // No share sheet after all: download it instead.
  }
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 15_000);
}

/** Whether one picture out of the viewer can be saved here. */
export const canSaveItem = (item) => Boolean(item) && !item.missing && !["gif", "sticker"].includes(item.type) && typeof item.url === "string" && (isNativeApp() ? canSaveToPhotos() : true);

/** Saves one photo or video. */
export async function saveItem(item, { at = null, n = 0 } = {}) {
  const day = (at ?? new Date().toISOString()).slice(0, 10);
  const blob = await mediaBlob(item);
  const mime = (item.sealed?.mime ?? item.mime ?? blob.type ?? "").split(";")[0];
  const type = item.type === "video" || mime.startsWith("video/") ? "video" : "image";
  if (isNativeApp()) await nativeSaveToPhotos(blob, { type, mime });
  else await saveOnWeb(blob, `ilov3u-${day}-${n + 1}.${EXT[mime] ?? (type === "video" ? "mp4" : "jpg")}`);
}

/** Saves every photo and video of `message`; resolves to how many. */
export async function savePhotos(message) {
  const items = savableItems(message);
  for (const [n, item] of items.entries()) await saveItem(item, { at: message.createdAt, n });
  return items.length;
}
