import { ApiError } from "./api.js";
import { MediaUnavailable, canSendFiles, mediaUrl, sendFile } from "./media.js";
import { cleanImageFile } from "./imageMeta.js";

/**
 * Shrinks a photo on the phone before upload (max edge, WebP when supported): redrawn, so none of
 * its properties (EXIF, GPS) stay. Drawings (PNG) keep their pixels; their metadata chunks go
 * (lib/imageMeta.js, phase 4c).
 */
export async function shrinkImage(file, maxEdge = 1600, quality = 0.86) {
  if (file.type === "image/png") return cleanImageFile(file);
  if (!file.type.startsWith("image/")) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality),
  );
  if (!blob || blob.type !== "image/webp") {
    const jpeg = await new Promise((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    return new File([jpeg], file.name.replace(/\.\w+$/, ".jpg"), {
      type: "image/jpeg",
    });
  }
  return new File([blob], file.name.replace(/\.\w+$/, ".webp"), {
    type: "image/webp",
  });
}

/**
 * Seals and sends a file through the core (lib/media.js): the server only ever stores ciphertext,
 * and the feature keeps the returned `url`, the file's reference (shown through the app). `folder`
 * is what the file is for; the server no longer sorts files into folders, but the size limits
 * still follow it. Returns { url, pathname: null }.
 */
export async function uploadFile(file, { folder = "art", onProgress } = {}) {
  // Chat videos (and sealed chat files, which may be videos) may be bigger than anything else.
  const big = folder === "chat" && (file.type.startsWith("video/") || file.type === "application/octet-stream");
  const limit = big ? 200 * 1024 * 1024 : 25 * 1024 * 1024;
  if (file.size > limit) throw new ApiError(413, { message: big ? "Videos can be up to 200 MB." : "Files can be up to 25 MB." });
  if (!canSendFiles()) throw new ApiError(503, { error: "media_unavailable", message: new MediaUnavailable().message });
  // A PNG or GIF goes without its metadata (EXIF, text, comments), whichever feature sends it.
  file = await cleanImageFile(file);
  try {
    return { url: mediaUrl(await sendFile(file, { onProgress })), pathname: null };
  } catch (error) {
    if (error?.code === "too_big") throw new ApiError(413, { message: "Files can be up to 200 MB." });
    if (error?.code === "server") throw new ApiError(503, { message: "The file didn’t get through. Check your connection?" });
    throw error;
  }
}
