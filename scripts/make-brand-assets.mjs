// Pictures made from the logo kit (brand/logo, setup 2i), deterministic: re-running changes nothing.
//   node scripts/make-brand-assets.mjs
//
// - The iPhone splash: the kit's "<3" mark (brand/logo/png/mark-1024.png) centred on the whitish
//   pink #fbeaf5, at the three scales Capacitor's template names. The launch screen
// (ios/App/App/Base.lproj/LaunchScreen.storyboard) fills the screen with it, so the mark shows at
// about 150 pt on an iPhone; the same picture serves light and dark (the splash stays pink, and the
// first screen fades in). Opaque RGB.
// - The app icon's preview in Settings → app icon (public/app-icons/original.png, 120 px): the kit's
//   full-bleed apple-touch-icon, scaled down. The alternates' previews are
//   scripts/make-placeholder-icons.mjs's.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { decodePng, encodePng, shrink } from "./lib/png.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SPLASH_COLOUR = "#fbeaf5";
export const SPLASH_SIZE = 2732;
export const MARK_SIZE = 640; // the mark's 1024 box at 640 px: its glyphs span ~480 of 2732 px

/** The splash's RGBA pixels. */
export function splashPixels(markPng) {
  const mark = shrink(decodePng(markPng), MARK_SIZE);
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(SPLASH_COLOUR.slice(i, i + 2), 16));
  const data = Buffer.alloc(SPLASH_SIZE * SPLASH_SIZE * 4);
  for (let i = 0; i < SPLASH_SIZE * SPLASH_SIZE; i++) {
    data[i * 4] = r;
    data[i * 4 + 1] = g;
    data[i * 4 + 2] = b;
    data[i * 4 + 3] = 255;
  }
  const at = Math.round((SPLASH_SIZE - MARK_SIZE) / 2);
  for (let y = 0; y < MARK_SIZE; y++) {
    for (let x = 0; x < MARK_SIZE; x++) {
      const s = (y * MARK_SIZE + x) * 4;
      const a = mark.data[s + 3] / 255;
      if (a === 0) continue;
      const o = ((y + at) * SPLASH_SIZE + x + at) * 4;
      for (let c = 0; c < 3; c++) data[o + c] = Math.round(mark.data[s + c] * a + data[o + c] * (1 - a));
    }
  }
  return { width: SPLASH_SIZE, height: SPLASH_SIZE, data };
}

const FILES = ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"];

if (import.meta.url === `file://${process.argv[1]}`) {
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
  const preview = shrink(decodePng(readFileSync(path.join(root, "public/apple-touch-icon.png"))), 120);
  writeFileSync(path.join(root, "public/app-icons/original.png"), encodePng(preview, { alpha: false }));
  console.log("wrote public/app-icons/original.png (120×120)");
}
