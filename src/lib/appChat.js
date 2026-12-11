// The app's own small native piece for the chat (ios/App/App/ChatPlugin.swift, "AppChat"):
// - the privacy cover: with the chat lock on, the app switcher's snapshot shows a cover instead of
//   the messages, and notification previews stay "something new ♡"; with the app lock or locked
//   notifications on, the same cover for the whole app (phase 4c);
// - saving a photo or video to the Photos app, and Apple's emoji keyboard for reactions.
// Phase 5a: the old passphrase keyring's Keychain parts are gone (the chat is sealed items, whose
// keys the core keeps). Everything here is a no-op on the website and on builds without the plugin.
import { Capacitor, registerPlugin } from "@capacitor/core";

// Registered once and only ever called, never awaited itself (see the note in src/lib/native.js).
const plugin = registerPlugin("AppChat");
export const nativeChatAvailable = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("AppChat");

/** The chat lock's two native parts: the app switcher cover and hidden notification previews. */
export async function setNativePrivacy({ cover, hidePreviews }) {
  if (!nativeChatAvailable()) return;
  await plugin.setPrivacy({ cover: Boolean(cover), hidePreviews: Boolean(hidePreviews) }).catch(() => {});
}

/**
 * The app switcher's cover for the whole app: on while the app lock or locked notifications are.
 * The phone keeps it, so a launch is covered before this page has loaded. App builds without the
 * method ignore it.
 */
export async function setNativeCover(on) {
  if (!nativeChatAvailable()) return;
  await plugin.setCover({ on: Boolean(on) }).catch(() => {});
}

// ---------- saving a photo or video to the Photos app (app build 4 on) ----------

/** Whether this app build has the Photos save (ios/App/App/ChatPlugin.swift saveToPhotos). */
export function canSaveToPhotos() {
  if (!nativeChatAvailable()) return false;
  const header = globalThis.Capacitor?.PluginHeaders?.find?.((plugin) => plugin.name === "AppChat");
  return Boolean(header?.methods?.some?.((method) => method.name === "saveToPhotos"));
}

const toBase64 = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).slice(String(reader.result).indexOf(",") + 1));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** Saves opened bytes into Photos. Rejects with `code: "denied"` when Photos access is off. */
export async function nativeSaveToPhotos(blob, { type = "image", mime = blob.type } = {}) {
  await plugin.saveToPhotos({ data: await toBase64(blob), type, mime });
}

// ---------- Apple's emoji keyboard, for reacting with any emoji (app build 6 on) ----------

/** Whether this app build can open the emoji keyboard straight away (ChatPlugin.swift pickEmoji). */
export function canPickEmoji() {
  if (!nativeChatAvailable()) return false;
  const header = globalThis.Capacitor?.PluginHeaders?.find?.((plugin) => plugin.name === "AppChat");
  return Boolean(header?.methods?.some?.((method) => method.name === "pickEmoji"));
}

/** Opens the emoji keyboard and resolves to the emoji picked, or null if it was put away. */
export async function nativePickEmoji() {
  const { emoji } = await plugin.pickEmoji().catch(() => ({}));
  return typeof emoji === "string" && emoji ? emoji : null;
}
