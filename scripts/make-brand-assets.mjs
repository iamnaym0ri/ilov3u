// Pictures made from the logo kit (brand/logo, setup 2i), deterministic: re-running changes nothing.
//   node scripts/make-brand-assets.mjs
//
// - The iPhone splash: the kit's "<3" mark (brand/logo/png/mark-1024.png) on the palette's light
//   header-bg, at the three scales Capacitor's template names. The launch screen
//   (ios/App/App/Base.lproj/LaunchScreen.storyboard) fills the screen with it; the same picture serves
//   light and dark phones, because the app itself is light on both. The app's opening starts on this
//   very picture, so where the mark stands, its size and the ground come from the opening's own set
//   (src/shared/opening/stage.js, LAUNCH): change them there and run this again. Opaque RGB.
// - The app icon's preview in Settings → app icon (public/app-icons/original.png, 192 px): the kit's
//   full-bleed apple-touch-icon, scaled down. The alternates' previews are
//   scripts/make-placeholder-icons.mjs's.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { decodePng, encodePng, shrink } from "./lib/png.mjs";
import { LAUNCH } from "../src/shared/opening/stage.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SPLASH_COLOUR = LAUNCH.ground;
export const SPLASH_SIZE = LAUNCH.size;

/** The splash's RGBA pixels. */
export function splashPixels(markPng) {
  const { x: left, y: top, size } = LAUNCH.mark;
  const mark = shrink(decodePng(markPng), size);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(SPLASH_COLOUR.slice(i, i + 2), 16));
  const data = Buffer.alloc(SPLASH_SIZE * SPLASH_SIZE * 4);
  for (let i = 0; i < SPLASH_SIZE * SPLASH_SIZE; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const s = (y * size + x) * 4;
      const a = mark.data[s + 3] / 255;
      if (a === 0) continue;
      const o = ((y + top) * SPLASH_SIZE + x + left) * 4;
      for (let c = 0; c < 3; c++) data[o + c] = Math.round(mark.data[s + c] * a + data[o + c] * (1 - a));
    }
  }
  return { width: SPLASH_SIZE, height: SPLASH_SIZE, data };
}

const FILES = ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"];

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const png = encodePng(splashPixels(readFileSync(path.join(root, "brand/logo/png/mark-1024.png"))), { alpha: false });
  const dir = path.join(root, "ios/App/App/Assets.xcassets/Splash.imageset");
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const file of FILES) writeFileSync(path.join(dir, file), png);
  const contents = {
    images: [
      { idiom: "universal", filename: FILES[2], scale: "1x" },
      { idiom: "universal", filename: FILES[1], scale: "2x" },
      { idiom: "universal", filename: FILES[0], scale: "3x" },
    ],
    info: { version: 1, author: "xcode" },
  };
  writeFileSync(path.join(dir, "Contents.json"), JSON.stringify(contents, null, 2) + "\n");
  console.log(`wrote ${FILES.length} splash files, ${Math.round(png.length / 1024)} KB each`);
  const preview = shrink(decodePng(readFileSync(path.join(root, "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-1024.png"))), 192);
  writeFileSync(path.join(root, "public/app-icons/original.png"), encodePng(preview, { alpha: false }));
  console.log("wrote public/app-icons/original.png (192×192)");
}
