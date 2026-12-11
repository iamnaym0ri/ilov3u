import assert from "node:assert/strict";
import { test } from "node:test";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Phase 6a (5d Unresolved 2): the web build warned that a dynamic import was ineffective. A module
// loaded with `import("./x.js")` that some other module also imports statically ends up in the same
// chunk anyway, so the lazy load does nothing (Vite: INEFFECTIVE_DYNAMIC_IMPORT; it was lib/core.js
// loading lib/api.js). Here: no dynamic import of one of the app's own files names a file the entry
// (src/main.jsx) already loads through static imports alone, i.e. one in the first chunk.
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SOURCES = ["src", "shared"];
const EXT = [".js", ".jsx", ".mjs"];

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (EXT.includes(path.extname(name))) out.push(full);
  }
  return out;
}

function resolve(from, spec) {
  if (!spec.startsWith(".")) return null;
  const base = path.resolve(path.dirname(from), spec);
  for (const candidate of [base, ...EXT.map((e) => base + e), ...EXT.map((e) => path.join(base, `index${e}`))]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

// Comments out, strings kept: good enough for import statements.
const strip = (code) => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");

test("No dynamic import of the app's own files names one the entry already loads statically", () => {
  const files = SOURCES.flatMap((dir) => walk(path.join(root, dir)));
  const staticOf = new Map();
  const dynamic = [];
  for (const file of files) {
    const code = strip(readFileSync(file, "utf8"));
    for (const match of code.matchAll(/(?:^|[\n;])\s*(?:import|export)\s+(?:[^"'`;]*?\sfrom\s+)?["']([^"']+)["']/g)) {
      const target = resolve(file, match[1]);
      if (target) staticOf.set(target, [...(staticOf.get(target) ?? []), file]);
    }
    for (const match of code.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g)) {
      const target = resolve(file, match[1]);
      if (target) dynamic.push({ file, target });
    }
  }
  assert.ok(dynamic.length >= 10, `the lazy pages are found (${dynamic.length})`);
  // What the entry loads through static imports alone (the first chunk).
  const importsOf = new Map();
  for (const [target, importers] of staticOf) for (const importer of importers) importsOf.set(importer, [...(importsOf.get(importer) ?? []), target]);
  const first = new Set([path.join(root, "src", "main.jsx")]);
  for (const queue = [...first]; queue.length; ) for (const next of importsOf.get(queue.pop()) ?? []) if (!first.has(next)) first.add(next) && queue.push(next);
  assert.ok(first.size > 5, `the entry's static imports are found (${first.size})`);
  const ineffective = dynamic
    .filter(({ target }) => first.has(target))
    .map(({ file, target }) => `${path.relative(root, file)} loads ${path.relative(root, target)} lazily, but the entry already loads it statically`);
  assert.deepEqual(ineffective, []);
});
