// After `vite build`: turns dist/ into the iPhone app's web bundle (docs/phase-0.md, "Signed
// web-bundle updates").
//  - dist/app-bundle/latest.json: this deploy's version and every app file with its SHA-256 and its
//    public URL on the site. The app (src/lib/appUpdates.js → Capgo's updater) downloads only the
//    files it doesn't have yet, so an update is usually a few hundred KB.
//  - dist-app/ (skipped on Vercel): the same files for `npx cap sync ios` to build into the app, plus
//    ota-builtin-hashes.json so the updater doesn't have to hash them on the phone.
// Left out of the app: the website's service worker and its manifest, the version stamp, the .woff
// fallbacks (WebKit reads the .woff2 next to each) and source maps.
import { createHash } from "node:crypto";
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BRAND } from "../shared/brand.js";
import { exportedCommit } from "../shared/appVersion.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const out = path.join(root, "dist-app");
const site = (process.env.SITE_URL || BRAND.siteUrl).replace(/\/+$/, "");

// The link preview and the PNG wordmarks are for other sites and crawlers (setup 2i): the app never shows them.
// yt.html only works from the site's own address (YouTube asks for one), so the app shows it from there.
export const EXCLUDE = [/^app-bundle\//, /^\.well-known\//, /^sw\.js$/, /^workbox-[\w-]+\.js$/, /^manifest\.webmanifest$/, /^app-version\.json$/, /\.woff$/, /\.map$/, /^og-image\.png$/, /^front-us\.webp$/, /^wordmark(-ink)?\.png$/, /^yt\.html$/];

async function walk(dir, base = "") {
  const files = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const relative = base ? `${base}/${entry.name}` : entry.name;
    if (entry.isDirectory()) files.push(...(await walk(path.join(dir, entry.name), relative)));
    else files.push(relative);
  }
  return files;
}

const { version } = JSON.parse(await readFile(path.join(dist, "app-version.json"), "utf8"));
// The native build numbers the updates check (src/lib/appUpdates.js): the oldest build this web code
// works with, and the newest store build (an older app shows a short note to update).
const native = JSON.parse(await readFile(path.join(root, "mobile/app-native.json"), "utf8"));
const minBuild = Number(native.minBuild) || null;
const appBuild = Number(native.appBuild) || null;
const files = (await walk(dist)).filter((file) => !EXCLUDE.some((pattern) => pattern.test(file))).sort();
if (!files.includes("index.html")) throw new Error("dist/index.html is missing: run vite build first");

const manifest = [];
const hashes = {};
let bytes = 0;
for (const file of files) {
  const data = await readFile(path.join(dist, file));
  const sha256 = createHash("sha256").update(data).digest("hex");
  bytes += data.length;
  hashes[file] = { sha256, size: data.length };
  manifest.push({ file_name: file, file_hash: sha256, download_url: `${site}/${file.split("/").map(encodeURIComponent).join("/")}` });
}

// The app takes this version only once the signing Mac has signed it (scripts/sign-app-bundle.mjs;
// the signature covers version, minBuild, appBuild and every file_name + file_hash). `commit` (the
// host's), `sourceCommit` (the commit an export was made from, mobile/app-commit.json: the one the
// signer signs) and `builtAt` are only for people and the signer reading the file.
const commit = process.env.RAILWAY_GIT_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA || null;
const sourceCommit = exportedCommit(await readFile(path.join(root, "mobile/app-commit.json"), "utf8").catch(() => ""))?.commit ?? null;
await mkdir(path.join(dist, "app-bundle"), { recursive: true });
await writeFile(path.join(dist, "app-bundle/latest.json"), JSON.stringify({ version, minBuild, appBuild, commit, sourceCommit, builtAt: new Date().toISOString(), files: files.length, bytes, manifest }));

if (!process.env.VERCEL) {
  await rm(out, { recursive: true, force: true });
  for (const file of files) {
    await mkdir(path.dirname(path.join(out, file)), { recursive: true });
    await cp(path.join(dist, file), path.join(out, file));
  }
  await writeFile(path.join(out, "ota-builtin-hashes.json"), JSON.stringify({ files: hashes }));
}
const size = (await stat(path.join(dist, "app-bundle/latest.json"))).size;
console.log(`[app-bundle] ${version}: ${files.length} files, ${(bytes / 1048576).toFixed(1)} MB${process.env.VERCEL ? "" : " → dist-app/"} (manifest ${(size / 1024).toFixed(0)} KB)`);
