// The logo kit in the app (setup 2i): the iPhone icon set, the splash, the web icons and favicons,
// the link-preview tags, and the policy that lets the pages load them.
import "./test-support/test-env.mjs";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { decodePng, encodePng, pngInfo } from "./lib/png.mjs";
import { SPLASH_COLOUR, SPLASH_SIZE, splashPixels } from "./make-brand-assets.mjs";
import { LAUNCH } from "../src/shared/opening/stage.js";
import { appContentPolicy } from "../shared/contentPolicy.js";

const { renderPage, pageResponse } = await import("../server/pages.js");

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file) => readFileSync(path.join(root, file));
const text = (file) => read(file).toString("utf8");
const assets = "ios/App/App/Assets.xcassets";

test("the app icon is the kit's single-size 1024 set: any, dark and tinted; the light one has no alpha", () => {
  const dir = `${assets}/AppIcon.appiconset`;
  const contents = JSON.parse(text(`${dir}/Contents.json`));
  const byLook = Object.fromEntries(contents.images.map((image) => [image.appearances?.[0]?.value ?? "any", image]));
  assert.deepEqual(Object.keys(byLook).sort(), ["any", "dark", "tinted"]);
  for (const [look, image] of Object.entries(byLook)) {
    assert.equal(image.idiom, "universal", look);
    assert.equal(image.platform, "ios", look);
    assert.equal(image.size, "1024x1024", look);
    if (look !== "any") assert.deepEqual(image.appearances, [{ appearance: "luminosity", value: look }]);
    const info = pngInfo(read(`${dir}/${image.filename}`));
    assert.deepEqual([info.width, info.height], [1024, 1024], look);
  }
  const light = pngInfo(read(`${dir}/${byLook.any.filename}`));
  assert.equal(light.colourType, 2, "the light icon is RGB (colour type 2)");
  assert.equal(light.hasAlpha, false, "no alpha channel and no tRNS");
  // Only the three listed files: the old placeholder sizes are gone.
  assert.deepEqual(readdirSync(path.join(root, dir)).sort(), ["Contents.json", ...contents.images.map((i) => i.filename)].sort());
});

test("AppIcon is the target's icon set, and each of the eleven alternates has its own", () => {
  const project = text("ios/App/App.xcodeproj/project.pbxproj");
  const names = [...project.matchAll(/ASSETCATALOG_COMPILER_APPICON_NAME = (\w+);/g)].map((m) => m[1]);
  assert.deepEqual(names, ["AppIcon", "AppIcon"], "Debug and Release");
  const alternates = [...project.matchAll(/ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = "([^"]+)";/g)].map((m) => m[1]);
  assert.deepEqual(alternates, Array(2).fill("Blush Ruby Sunset Sky Mint Paper Cookie Cosy Night Neon Gold"));
  for (const name of alternates[0].split(" ")) assert.ok(existsSync(path.join(root, `${assets}/${name}.appiconset/Contents.json`)), name);
});

test("the splash is the kit's mark on #fbeaf5 where the opening has it, opaque, as make-brand-assets makes it", () => {
  const dir = `${assets}/Splash.imageset`;
  const contents = JSON.parse(text(`${dir}/Contents.json`));
  assert.deepEqual(contents.images.map((i) => i.scale), ["1x", "2x", "3x"]);
  const expected = encodePng(splashPixels(read("brand/logo/png/mark-1024.png")), { alpha: false });
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(SPLASH_COLOUR.slice(i, i + 2), 16));
  for (const image of contents.images) {
    const file = read(`${dir}/${image.filename}`);
    const info = pngInfo(file);
    assert.deepEqual([info.width, info.height, info.colourType], [SPLASH_SIZE, SPLASH_SIZE, 2], image.filename);
    assert.ok(file.equals(expected), `${image.filename} is the generated splash`);
  }
  const { data } = decodePng(read(`${dir}/${contents.images[0].filename}`));
  assert.deepEqual([...data.subarray(0, 3)], [r, g, b], "the corner is the splash pink");
  // The 3's waist, inside the mark: where the opening's first frame has it too.
  const at = (Math.round(LAUNCH.mark.y + LAUNCH.mark.size * 0.48) * SPLASH_SIZE + Math.round(LAUNCH.mark.x + LAUNCH.mark.size * 0.67)) * 4;
  const [red, green, blue] = data.subarray(at, at + 3);
  assert.ok(red > 200 && green < 110 && blue < 140, "the 3 stands where stage.js says");
  // The launch screen and Capacitor's splash fade use the same pink, in light and dark alike.
  const storyboard = text("ios/App/App/Base.lproj/LaunchScreen.storyboard");
  assert.match(storyboard, /<color key="backgroundColor" red="0\.984313\d*" green="0\.917647\d*" blue="0\.960784\d*" alpha="1" colorSpace="custom" customColorSpace="sRGB"\/>/);
  assert.doesNotMatch(storyboard, /systemBackgroundColor/, "no system colour, which would turn black in dark mode");
  assert.equal(JSON.parse(text("capacitor.config.json")).plugins.SplashScreen.backgroundColor, SPLASH_COLOUR);
  // make-ios-assets no longer draws over the real icon or the splash.
  const maker = text("scripts/make-ios-assets.mjs");
  assert.doesNotMatch(maker, /AppIcon:|Splash\.imageset/);
});

/** The sizes inside a .ico (PNG or BMP entries). */
function icoSizes(buffer) {
  assert.equal(buffer.readUInt16LE(2), 1, "an icon file");
  return Array.from({ length: buffer.readUInt16LE(4) }, (_, i) => buffer[6 + i * 16] || 256);
}

test("the favicons, the touch icon and the manifest icons exist at their sizes", () => {
  assert.deepEqual(icoSizes(read("public/favicon.ico")).sort((a, b) => a - b), [16, 32, 48]);
  const sizes = {
    "public/favicon-16.png": 16,
    "public/favicon-32.png": 32,
    "public/apple-touch-icon.png": 180,
    "public/icon-192.png": 192,
    "public/icon-512.png": 512,
    "public/icon-maskable-512.png": 512,
  };
  for (const [file, size] of Object.entries(sizes)) {
    const info = pngInfo(read(file));
    assert.deepEqual([info.width, info.height], [size, size], file);
  }
  assert.equal(pngInfo(read("public/apple-touch-icon.png")).hasAlpha, false, "iOS rounds a full-bleed, opaque touch icon");
  assert.equal(pngInfo(read("public/icon-maskable-512.png")).hasAlpha, false, "maskable is full-bleed");
  const og = pngInfo(read("public/og-image.png"));
  assert.deepEqual([og.width, og.height], [1200, 630]);
  assert.match(text("public/favicon.svg"), /^<svg[^>]*viewBox/);
  for (const file of ["wordmark.svg", "wordmark-ink.svg"]) assert.doesNotMatch(text(`public/${file}`), /<text|font-family|href=/, file);

  // The manifest (vite-plugin-pwa writes it from vite.config.js): every icon exists at its stated size.
  const config = text("vite.config.js");
  const icons = [...config.matchAll(/\{\s*src: "(\/[^"]+\.png)",\s*sizes: "(\d+)x(\d+)",\s*type: "image\/png",?\s*(?:purpose: "(\w+)",?\s*)?\}/g)];
  assert.deepEqual(icons.map((m) => [m[1], m[4] ?? "any"]), [["/icon-192.png", "any"], ["/icon-512.png", "any"], ["/icon-maskable-512.png", "maskable"]]);
  for (const [, src, w, h] of icons) {
    const info = pngInfo(read(`public${src}`));
    assert.deepEqual([info.width, info.height], [Number(w), Number(h)], src);
  }
  // The link preview and the PNG wordmarks stay on the site: not in the iPhone app's bundle.
  // (build-app-bundle.mjs builds when imported, so its list is read from the source.)
  const EXCLUDE = new Function(`return ${text("scripts/build-app-bundle.mjs").match(/^export const EXCLUDE = (\[.*\]);$/m)[1]}`)();
  const bundled = (file) => !EXCLUDE.some((pattern) => pattern.test(file));
  assert.deepEqual(["og-image.png", "front-us.webp", "wordmark.png", "wordmark-ink.png"].filter(bundled), []);
  assert.deepEqual(["wordmark.svg", "favicon.svg", "icon-192.png", "apple-touch-icon.png"].filter(bundled).length, 4);
  assert.match(config, /theme_color: "#fbeaf5"/);
  assert.match(config, /background_color: "#fef8fd"/);

  // The old placeholder icons are gone, and nothing points at them.
  for (const old of ["icons/icon-192.png", "icons/icon-512.png", "icons/maskable-512.png", "icons/apple-touch-icon.png", "app-icons/lilac.png"]) {
    assert.equal(existsSync(path.join(root, "public", old)), false, old);
  }
  for (const file of ["index.html", "vite.config.js", "src/sw.js", "src/world/settings/SettingsPage.jsx", "src/lib/native.js", "scripts/ios-flow.mjs"]) {
    assert.doesNotMatch(text(file), /\/icons\/(icon-192|icon-512|maskable-512|apple-touch-icon)\.png|lilac\.png/, file);
  }
});

test("the page's head links the icons and the link preview, the way the kit's README says", () => {
  const html = text("index.html");
  for (const tag of [
    '<link rel="icon" href="/favicon.ico" sizes="32x32" />',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml" />',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png" />',
    '<meta name="theme-color" content="#fbeaf5" />',
    '<meta property="og:image" content="https://ilov3u.love/og-image.png" />',
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    '<meta name="twitter:image" content="https://ilov3u.love/og-image.png" />',
    '<meta property="og:url" content="https://ilov3u.love/" />',
  ]) assert.ok(html.includes(tag), tag);
  assert.equal(html.match(/rel="icon"/g).length, 2, "the old favicon link was replaced, not added to");
});

test("the policies allow the icons: the app page's img-src has 'self', the legal pages show the wordmark", async () => {
  const imgSrc = appContentPolicy({ apiOrigin: "https://ilov3u.love" }).split("; ").find((d) => d.startsWith("img-src "));
  assert.ok(imgSrc.split(" ").includes("'self'"), "favicons, the touch icon and the wordmark are same-origin");
  const page = renderPage("support");
  assert.match(page, /<a href="\/" class="brand"><img src="\/wordmark\.svg" alt="ilov3u" height="28"><\/a>/);
  assert.match(page, /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/);
  const policy = pageResponse("/support").headers.get("content-security-policy");
  assert.ok(policy.split("; ").includes("img-src 'self'"), policy);
  assert.ok(policy.startsWith("default-src 'none';"), "everything else stays shut");
});

test("Settings → app icon: the original's preview is the logo, and every preview exists", async () => {
  const source = text("src/lib/native.js");
  const previews = [...source.matchAll(/preview: "(\/app-icons\/[a-z]+\.png)"/g)].map((m) => m[1]);
  assert.equal(previews[0], "/app-icons/original.png");
  for (const preview of previews) assert.ok(existsSync(path.join(root, "public", preview)), preview);
  const info = pngInfo(read("public/app-icons/original.png"));
  assert.deepEqual([info.width, info.height, info.hasAlpha], [192, 192, false]);
});
