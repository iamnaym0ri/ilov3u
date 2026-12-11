// Sharing a part of the page as a picture (phase 5b: the shrine). The phone draws it: the app's
// `ShrineShare` plugin (ios/App/App/ShrineSharePlugin.swift) snapshots the part as it's shown, redraws
// the snapshot as a fresh PNG with no metadata at all (Ilov3uKit `ShareImage.clean`: no location, no
// camera, no dates) and hands only that picture to the share sheet. Nothing goes to the server, and
// there is no link to a public copy (publishing one waits for phase 11).
import { registerPlugin } from "@capacitor/core";
import { isNativeApp } from "./native.js";

let plugin = null;
const shareKit = () => {
  if (!isNativeApp()) return null;
  plugin ??= registerPlugin("ShrineShare");
  return plugin;
};

/** Sharing a picture works in the app only (the website can't redraw it without its metadata). */
export const canShareImage = () => isNativeApp();

/**
 * Shares `element` as it looks on screen, as a picture. The part is scrolled into view first, and
 * only what fits on screen is drawn. `{ shared }`: false when the person closed the sheet, or
 * outside the app.
 */
export async function shareAsImage(element, { title = "our shrine ♡" } = {}) {
  const kit = shareKit();
  if (!kit || !element) return { shared: false };
  element.scrollIntoView({ block: "start", behavior: "auto" });
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  const box = element.getBoundingClientRect();
  const top = Math.max(0, box.top);
  const left = Math.max(0, box.left);
  const width = Math.min(box.right, window.innerWidth) - left;
  const height = Math.min(box.bottom, window.innerHeight) - top;
  if (width < 8 || height < 8) return { shared: false };
  const { shared } = await kit.share({ x: left, y: top, width, height, title: String(title).slice(0, 80) });
  return { shared: Boolean(shared) };
}
