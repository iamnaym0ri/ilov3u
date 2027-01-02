// Lets a test import a .jsx file of the app as it is (node --test knows no JSX): `register("./test-support/jsx-hooks.mjs", import.meta.url)`,
// then `await import(…)`. The same compiler as the build's.
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { transformWithOxc } from "vite";

export async function load(url, context, next) {
  if (url.endsWith(".css")) return { format: "module", source: "", shortCircuit: true }; // a picture brings its styles along
  if (!url.endsWith(".jsx")) return next(url, context);
  const file = fileURLToPath(url);
  const { code } = await transformWithOxc(await readFile(file, "utf8"), file, { jsx: { runtime: "automatic" }, sourcemap: false });
  return { format: "module", source: code, shortCircuit: true };
}
