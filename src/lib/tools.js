// Small native tools (ios/App/App/ToolsPlugin.swift), so the app needs no QR or sharing library:
// a QR code as a picture, the camera scanner, and the share sheet. Off the phone each one says it
// isn't available (the website's versions come with the web, phase 11).
import { Capacitor, registerPlugin } from "@capacitor/core";
import { mayI } from "../shared/ask/index.js";

const native = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("AppTools");
let plugin = null;
// Never returned from an async function or awaited itself (a plugin object answers `then`).
const tools = () => (plugin ??= registerPlugin("AppTools"));

export const toolsAvailable = () => native();

/**
 * The APNs environment this build's push token belongs to (its aps-environment: Debug "development",
 * Release "production"; phase 6a). The page's own build mode says nothing about the app's: a Debug
 * app may carry a production web bundle. Off the phone, or on an app without the method: null.
 */
export async function pushEnvironment() {
  if (!native()) return null;
  try {
    const { env } = await tools().pushEnvironment();
    return env === "production" || env === "development" ? env : null;
  } catch {
    return null;
  }
}

/** A QR code (PNG data URL) for `text`, or for raw `bytes` (base64); null off the phone. */
export async function qrImage({ text, bytes, size = 240 }) {
  if (!native()) return null;
  const { image } = await tools().qrImage(text != null ? { text, size } : { bytes, size });
  return image ?? null;
}

/** Opens the camera until a QR code is seen: { text, bytes } (bytes base64), or null if cancelled, or if the camera may not (shared/ask says so). */
export async function scanQr(title) {
  if (!native() || (await mayI("camera")) === "off") return null;
  try {
    return await tools().scanQr({ title });
  } catch (error) {
    if (error?.code === "cancelled") return null;
    throw error;
  }
}

/** The share sheet: text and a link, or a file ({ name, text } or { name, base64 }). */
export async function share({ text, url, file } = {}) {
  if (!native()) {
    if (typeof navigator !== "undefined" && navigator.share && !file) {
      await navigator.share({ text, url }).catch(() => {});
      return true;
    }
    return false;
  }
  const { completed } = await tools().share({ ...(text ? { text } : {}), ...(url ? { url } : {}), ...(file ? { file } : {}) });
  return Boolean(completed);
}
