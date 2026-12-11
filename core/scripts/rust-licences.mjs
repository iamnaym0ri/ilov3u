#!/usr/bin/env node
// The Rust crates the iPhone app ships inside Ilov3uCore.framework, with their licences:
// core/licences.json, which scripts/build-licences.mjs turns into a section of licences.txt (so the
// web build needs no cargo).
//
// The list is every normal, non-proc-macro dependency of the crates the framework links
// (ilov3u-ffi, and ilov3u-mls and ilov3u-store, which it links once the Core object opens the
// store), resolved for the iPhone
// (aarch64-apple-ios). Build tools (uniffi's bindings generator, proc-macros) are not shipped and
// not listed. Each licence or notice file is stored once, by its SHA-256. A crate published without
// a licence file gets its upstream one from core/licence-texts/ (see SOURCES.json there).
//
//   node core/scripts/rust-licences.mjs           rewrite core/licences.json
//   node core/scripts/rust-licences.mjs --check   fail if core/licences.json is stale
//
// Needs cargo (core/rust-toolchain.toml).
import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CORE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(CORE, "licences.json");
const SHIPPED = ["ilov3u-ffi", "ilov3u-mls", "ilov3u-store"];
const TARGET = "aarch64-apple-ios";
const LICENCE_FILE = /^(licen[cs]e|copying|notice|copyright)/i;

const FALLBACKS = JSON.parse(fs.readFileSync(path.join(CORE, "licence-texts", "SOURCES.json"), "utf8"));

const cargo = (args) => execFileSync("cargo", args, { cwd: CORE, encoding: "utf8", maxBuffer: 64 << 20 });

export function rustLicences() {
  const tree = cargo([
    "tree", "--locked", "--target", TARGET, "-e", "normal,no-proc-macro", "--prefix", "none", "--format", "{p}",
    ...SHIPPED.flatMap((p) => ["-p", p]),
  ]);
  const wanted = new Set();
  for (const line of tree.split("\n")) {
    const m = line.match(/^(\S+) v(\S+)(?: \(([^)]*)\))?/);
    if (m && !(m[3] ?? "").startsWith("/")) wanted.add(`${m[1]} ${m[2]}`); // ilov3u's own crates are paths
  }
  const meta = JSON.parse(cargo(["metadata", "--locked", "--format-version", "1", "--filter-platform", TARGET]));
  const texts = {};
  const crates = meta.packages
    .filter((p) => wanted.has(`${p.name} ${p.version}`) && p.source?.startsWith("registry+"))
    .map((p) => {
      const dir = path.dirname(p.manifest_path);
      let files = fs.readdirSync(dir).filter((f) => LICENCE_FILE.test(f) && fs.statSync(path.join(dir, f)).isFile()).sort()
        .map((f) => ({ file: f, from: path.join(dir, f) }));
      if (files.length === 0) {
        // The published crate has no licence file: use its upstream one (core/licence-texts/).
        const [fallback] = Object.entries(FALLBACKS.files).find(([, v]) => v.for.includes(p.name)) ?? [];
        if (!fallback) throw new Error(`${p.name} ${p.version} ships no licence file and has no fallback in core/licence-texts/SOURCES.json`);
        files = [{ file: `upstream ${fallback}`, from: path.join(CORE, "licence-texts", fallback) }];
      }
      const licence_files = files.map(({ file, from }) => {
        const text = fs.readFileSync(from, "utf8").replace(/\r\n/g, "\n").trim();
        const sha256 = crypto.createHash("sha256").update(text).digest("hex");
        texts[sha256] = text;
        return { file, sha256 };
      });
      return {
        name: p.name,
        version: p.version,
        licence: p.license ?? (p.license_file ? `see ${p.license_file}` : null),
        authors: p.authors ?? [],
        repository: p.repository ?? null,
        licence_files,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));
  const missing = [...wanted].filter((w) => !crates.some((c) => `${c.name} ${c.version}` === w));
  if (missing.length) throw new Error(`no registry metadata for: ${missing.join(", ")}`);
  const used = new Set(crates.flatMap((c) => c.licence_files.map((f) => f.sha256)));
  const sortedTexts = Object.fromEntries(Object.keys(texts).filter((k) => used.has(k)).sort().map((k) => [k, texts[k]]));
  return {
    description: "Rust crates shipped in Ilov3uCore.framework (normal, non-proc-macro dependencies of ilov3u-ffi and ilov3u-mls for aarch64-apple-ios), from core/Cargo.lock. Written by core/scripts/rust-licences.mjs; read by scripts/build-licences.mjs.",
    target: TARGET,
    crates,
    texts: sortedTexts,
  };
}

function main() {
  const text = `${JSON.stringify(rustLicences(), null, 2)}\n`;
  if (process.argv.includes("--check")) {
    if (!fs.existsSync(OUT) || fs.readFileSync(OUT, "utf8") !== text) {
      console.error("rust-licences: core/licences.json is stale; run node core/scripts/rust-licences.mjs");
      process.exit(1);
    }
    console.log("rust-licences: core/licences.json is current");
  } else {
    fs.writeFileSync(OUT, text);
    const data = JSON.parse(text);
    console.log(`rust-licences: ${data.crates.length} crates, ${Object.keys(data.texts).length} distinct licence files`);
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
