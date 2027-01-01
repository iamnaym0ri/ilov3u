// Holding a photo or video in the chat, or the arrow in the viewer: "save to photos". What's saved is the real photo, never
// the sealed bytes. In the app (round 13) the phone does it from the opened file itself, so no film passes through the page
// (ios/App/App/ViewerPlugin.swift save); an older app takes the bytes (AppChatPlugin saveToPhotos, app build 4 on); on the
// website it's the share sheet ("Save Image") or a download.
import { mediaItems } from "../../lib/chat.js";
import { mediaBlob, mediaSrc } from "../../lib/chatMedia.js";
import { canSaveToPhotos, nativeSaveToPhotos } from "../../lib/appChat.js";
import { isNativeApp } from "../../lib/native.js";
import { said } from "../../lib/said.js";
import { refused } from "../../shared/ask/index.js";
import { closeViewer } from "./viewer.js";
import { nativeSave, nativeShare, nativeViewer } from "./viewerNative.js";
import { isOurs } from "./viewerRules.js";

const phoneSaves = () => nativeViewer() || canSaveToPhotos();

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/gif": "gif", "video/mp4": "mp4", "video/quicktime": "mov" };

/** The photos and videos of a message that can be saved. */
export function savableItems(message) {
  if (!message || message.kind !== "image" || message.locked || message.pending) return [];
  return mediaItems(message).filter((item) => typeof item?.url === "string" && item.url.length > 0);
}

/** Whether "save" belongs in the hold menu here: the app needs build 4; the website can always. */
export const canSave = (message) => savableItems(message).length > 0 && (isNativeApp() ? phoneSaves() : true);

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
export const canSaveItem = (item) => Boolean(item) && !item.missing && !["gif", "sticker"].includes(item.type) && typeof item.url === "string" && (isNativeApp() ? phoneSaves() : true);
/** Whether the phone's own sheet can share it. (On the website saving is that sheet already.) */
export const canShareItem = (item) => Boolean(item) && !item.missing && !["gif", "sticker"].includes(item.type) && nativeViewer() && isOurs(mediaSrc(item));

/** Saves one photo or video. */
export async function saveItem(item, { at = null, n = 0 } = {}) {
  const day = (at ?? new Date().toISOString()).slice(0, 10);
  const src = mediaSrc(item);
  if (nativeViewer() && isOurs(src)) return void (await nativeSave({ src, type: item.type === "video" ? "video" : "image" }));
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

/** Out of the viewer: saves the one on screen and says so. Photos are closed: the viewer goes, and the sheet that opens them comes. */
export async function saveSlide(item, how = {}) {
  const small = mediaSrc(item.type === "video" ? item.poster : { ...item, localUrl: null, url: item.thumb ?? item.url });
  const done = () => said({ title: isNativeApp() ? "saved to your photos" : "saved", text: "on this phone", thumbs: [small], mark: "photos" });
  try {
    await saveItem(item, how);
    done();
  } catch (error) {
    if (error?.code === "cancelled") return;
    if (error?.code !== "denied") return void said({ title: "that didn’t save", text: "try it again in a moment", mark: "out" });
    closeViewer({ smooth: true });
    if ((await refused("photos")) !== "on") return;
    await saveItem(item, how).then(done, () => said({ title: "that didn’t save", text: "try it again in a moment", mark: "out" }));
  }
}
/** … or hands it to the phone's own share sheet. */
export async function shareSlide(item, { at = null, n = 0 } = {}) {
  const day = (at ?? new Date().toISOString()).slice(0, 10);
  try {
    await nativeShare({ src: mediaSrc(item), type: item.type, name: `ilov3u-${day}-${n + 1}` });
  } catch (error) {
    if (error?.code !== "cancelled") said({ title: "that can’t be shared just now", text: "try it again in a moment", mark: "out" });
  }
}
