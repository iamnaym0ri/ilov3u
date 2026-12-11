// After `vite build`: dist/licences.txt, every licence and notice the site and the iPhone app ship
// with. Credits links to it (src/shared/WorldPrimitives.jsx), and scripts/build-app-bundle.mjs copies
// it into dist-app/, so the app has it offline. It holds:
//  1. THIRD_PARTY_NOTICES.md: the fonts, stickers, sounds, word lists and ported code, kept by hand.
//  2. The npm packages in the web bundle, each with its licence text: vite's own list of what it
//     bundled (build.license → dist/.vite/licenses.json, removed once read).
//  3. The iPhone app's native packages (Swift Package Manager): Capacitor and Cordova from
//     capacitor-swift-pm, and every plugin in ios/App/CapApp-SPM/Package.swift, each with its
//     licence text from node_modules.
//  4. The Rust core in the iPhone app (Ilov3uCore.framework): every crate it ships, from
//     core/licences.json (core/scripts/rust-licences.mjs writes it from core/Cargo.lock, so this
//     build needs no cargo), then each licence file once.
//  5. The fonts' licence (SIL Open Font License 1.1) in full.
//  6. Where to get the source of the MPL-2.0 code (MPL-2.0 §3.2), npm and Rust.
//
// `--check` (the last step of `npm run build`) fails unless dist/licences.txt, and dist-app/
// licences.txt where dist-app is built, exist and list React, Capacitor, Capgo, OpenMLS, RustCrypto
// and uniffi.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const FILE = "licences.txt";
const VITE_LIST = ".vite/licenses.json";
const LICENCE_FILES = [/^licen[cs]e/i, /^copying/i];
const RULE = "=".repeat(78);

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

/** A package's name, version, licence and licence text, read from node_modules. */
export function packageInfo(name, { base = root } = {}) {
  const dir = path.join(base, "node_modules", name);
  const pkg = readJson(path.join(dir, "package.json"));
  const file = fs.readdirSync(dir).find((f) => LICENCE_FILES.some((re) => re.test(f)));
  const repository = typeof pkg.repository === "string" ? pkg.repository : pkg.repository?.url;
  return {
    name: pkg.name,
    version: pkg.version,
    identifier: typeof pkg.license === "string" ? pkg.license : pkg.license?.type,
    text: file ? fs.readFileSync(path.join(dir, file), "utf8").trim() : null,
    repository: repository?.replace(/^git\+/, "").replace(/\.git$/, "") ?? null,
  };
}

/** The iPhone app's Swift packages: [{ name, version, identifier, text, from }]. */
export function nativePackages({ base = root } = {}) {
  const manifest = fs.readFileSync(path.join(base, "ios/App/CapApp-SPM/Package.swift"), "utf8");
  const resolved = path.join(base, "ios/App/App.xcodeproj/project.xcworkspace/xcshareddata/swiftpm/Package.resolved");
  const pins = fs.existsSync(resolved) ? readJson(resolved).pins ?? [] : [];
  const out = [];
  // Capacitor and Cordova come prebuilt from capacitor-swift-pm: the same code, and the same MIT
  // licence, as @capacitor/ios.
  const swiftPm = /\.package\(url: "https:\/\/github\.com\/ionic-team\/capacitor-swift-pm\.git", exact: "([^"]+)"\)/.exec(manifest);
  if (swiftPm) {
    const capacitor = packageInfo("@capacitor/ios", { base });
    const pin = pins.find((p) => p.identity === "capacitor-swift-pm");
    out.push({ ...capacitor, name: "capacitor-swift-pm (Capacitor, Cordova)", version: pin?.state?.version ?? swiftPm[1], from: "https://github.com/ionic-team/capacitor-swift-pm" });
  }
  for (const [, name] of manifest.matchAll(/\.package\(name: "[^"]+", path: "\.\.\/\.\.\/\.\.\/node_modules\/([^"]+)"\)/g)) {
    out.push({ ...packageInfo(name, { base }), from: `npm ${name}` });
  }
  return out;
}

const isMpl = (pkg) => /MPL/i.test(pkg.identifier ?? "");
const heading = (title) => `\n${RULE}\n${title}\n${RULE}\n`;
const entry = (pkg, extra = "") => `\n--- ${pkg.name} ${pkg.version}${pkg.identifier ? ` (${pkg.identifier})` : ""}${extra} ---\n\n${pkg.text ?? `Licence: ${pkg.identifier ?? "see the package"}`}\n`;

/**
 * What the build ships that vite's list can't see: the web fonts (imported as CSS) and the
 * website's service worker (src/sw.js, built on its own by vite-plugin-pwa).
 */
export function unlistedPackages({ base = root } = {}) {
  const deps = Object.keys(readJson(path.join(base, "package.json")).dependencies ?? {});
  const worker = fs.readFileSync(path.join(base, "src/sw.js"), "utf8");
  const names = [...deps.filter((name) => name.startsWith("@fontsource/")), ...new Set([...worker.matchAll(/from "(workbox-[\w-]+)"/g)].map((m) => m[1]))];
  return names.map((name) => packageInfo(name, { base }));
}

/** The Rust crates shipped in Ilov3uCore.framework, from core/licences.json. */
export function rustCrates({ base = root } = {}) {
  return readJson(path.join(base, "core/licences.json"));
}

/** The whole file, from the bundled list vite wrote and the repository's own files. */
export function licencesText({ bundled, base = root }) {
  const notices = fs.readFileSync(path.join(base, "THIRD_PARTY_NOTICES.md"), "utf8").trim();
  const ofl = fs.readFileSync(path.join(base, "public/fonts/OFL.txt"), "utf8").trim();
  const listed = new Set(bundled.map((pkg) => `${pkg.name}@${pkg.version}`));
  const extra = unlistedPackages({ base }).filter((pkg) => !listed.has(`${pkg.name}@${pkg.version}`));
  const web = [...bundled, ...extra].sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
  const native = nativePackages({ base });
  const rust = rustCrates({ base });
  // Each MPL-2.0 package once, by its npm name (the web bundle carries a plugin's JavaScript, the
  // app its Swift), with its repository from node_modules.
  const mpl = new Map();
  for (const pkg of [...web, ...native].filter(isMpl)) {
    const name = pkg.from?.startsWith("npm ") ? pkg.from.slice(4) : pkg.name;
    if (!mpl.has(`${name}@${pkg.version}`)) mpl.set(`${name}@${pkg.version}`, { ...packageInfo(name, { base }), version: pkg.version });
  }

  let text = "Open-source licences: ilov3u (the website and the iPhone app)\n";
  text += "\nilov3u is built with the work of many people. Thank you. This file lists what the site and the\n";
  text += "app ship with, and the licence each comes under.\n";
  text += heading("1. Notices: fonts, stickers, sounds, word lists and ported code");
  text += `\n${notices}\n`;
  text += heading(`2. npm packages in the web bundle, its fonts and the site's service worker (${web.length})`);
  for (const pkg of web) text += entry(pkg);
  text += heading(`3. The iPhone app's native packages, Swift Package Manager (${native.length})`);
  for (const pkg of native) text += entry(pkg, `, from ${pkg.from}`);
  text += heading(`4. The iPhone app's Rust core, Ilov3uCore.framework (${rust.crates.length} crates from crates.io)`);
  text += "\nEach crate's licence files are named by number; the files follow the list, each once.\n";
  const numbers = new Map();
  for (const c of rust.crates) for (const f of c.licence_files) if (!numbers.has(f.sha256)) numbers.set(f.sha256, numbers.size + 1);
  for (const c of rust.crates) {
    const files = c.licence_files.map((f) => `${f.file} [${numbers.get(f.sha256)}]`).join(", ");
    text += `\n--- ${c.name} ${c.version} (${c.licence}), from https://crates.io/crates/${c.name}/${c.version} ---\n`;
    if (c.authors.length) text += `Authors: ${c.authors.join(", ")}\n`;
    if (c.repository) text += `Source: ${c.repository}\n`;
    text += `Licence files: ${files}\n`;
  }
  for (const [sha256, n] of numbers) text += `\n--- [${n}] ---\n\n${rust.texts[sha256]}\n`;
  text += heading("5. The fonts' licence: SIL Open Font License 1.1");
  text += `\n${ofl}\n`;
  text += heading("6. Source code of the MPL-2.0 components");
  text += "\nThese components are under the Mozilla Public License 2.0 (https://mozilla.org/MPL/2.0/). ilov3u\n";
  text += "uses them unmodified. Their source code is available from:\n\n";
  for (const pkg of [...mpl.values()].sort((a, b) => a.name.localeCompare(b.name))) {
    text += `- ${pkg.name} ${pkg.version}: ${pkg.repository ?? "see npm"} and https://www.npmjs.com/package/${pkg.name}/v/${pkg.version}\n`;
  }
  for (const c of rust.crates.filter((c) => /MPL/.test(c.licence ?? ""))) {
    text += `- ${c.name} ${c.version} (Rust): ${c.repository ?? "see crates.io"} and https://crates.io/crates/${c.name}/${c.version}\n`;
  }
  return text;
}

/** Writes dist/licences.txt from dist/.vite/licenses.json, then removes vite's list. */
export function writeLicences({ base = root, dist = path.join(base, "dist") } = {}) {
  const list = path.join(dist, VITE_LIST);
  if (!fs.existsSync(list)) throw new Error(`dist/${VITE_LIST} is missing: vite build (build.license) runs first`);
  const bundled = readJson(list);
  fs.writeFileSync(path.join(dist, FILE), licencesText({ bundled, base }));
  fs.rmSync(path.join(dist, ".vite"), { recursive: true, force: true });
  return bundled.length;
}

/** Problems with the built licence files ([] when fine). */
export function checkLicences({ base = root, app = !process.env.VERCEL, dirs = app ? ["dist", "dist-app"] : ["dist"] } = {}) {
  const problems = [];
  for (const dir of dirs) {
    const file = path.join(base, dir, FILE);
    if (!fs.existsSync(file)) {
      problems.push(`${dir}/${FILE} is missing`);
      continue;
    }
    const text = fs.readFileSync(file, "utf8");
    for (const [what, re] of [
      ["React", /^--- react \d/m],
      ["Capacitor", /^--- @capacitor\/core \d/m],
      ["Capacitor's iOS runtime", /^--- capacitor-swift-pm \(Capacitor, Cordova\) \d/m],
      ["Capgo", /^--- @capgo\/capacitor-updater \d/m],
      ["OpenMLS", /^--- openmls \d+\.\d+\.\d+ \(MIT\), from https:\/\/crates\.io/m],
      ["RustCrypto", /^--- aes-gcm \d/m],
      ["uniffi", /^--- uniffi_core \d+\.\d+\.\d+ \(MPL-2\.0\)/m],
    ]) {
      if (!re.test(text)) problems.push(`${dir}/${FILE} doesn't list ${what}`);
    }
  }
  return problems;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes("--check")) {
    const problems = checkLicences();
    for (const problem of problems) console.error(`build-licences: ${problem}`);
    if (problems.length) process.exit(1);
    console.log(`build-licences: ${FILE} present and complete`);
  } else {
    const count = writeLicences();
    console.log(`build-licences: dist/${FILE} (${count} bundled npm packages)`);
  }
}
