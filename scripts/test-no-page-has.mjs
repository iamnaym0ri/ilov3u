// No rule may ask what's somewhere in the whole page (`body:has(…)`): the browser then goes through all of it each time anything
// comes or goes, anywhere in the app (round 13: half of all style work). An attribute on <html> says the same for nothing.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";

const src = new URL("../src/", import.meta.url);
test("no stylesheet looks through the whole page with :has()", () => {
  const found = [];
  for (const file of readdirSync(src, { recursive: true })) {
    if (!String(file).endsWith(".css")) continue;
    const css = readFileSync(new URL(String(file).replaceAll("\\", "/"), src), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const rule of css.match(/[^{}]*:has\([^{}]*\{/g) ?? [])
      for (const one of rule.slice(0, -1).split(/,(?![^(]*\))/)) if (/(^|\s)(html|body|:root|#root|\.world|\.app-shell)[^\s>+~]*:has\(/.test(one.trim())) found.push(`${file}: ${one.trim()}`);
  }
  assert.deepEqual(found, []);
});
