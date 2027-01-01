// Selectors written out for the browser say the very same (shared/plainSelectors.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { plain, plainCss, weightOf } from "../shared/plainSelectors.js";

test("what weighs the same is written out", () => {
  assert.equal(plain(".x :is(.a, .b)"), ".x .a, .x .b");
  assert.equal(plain(":is(.a, .b)[data-on]::after"), ".a[data-on]::after, .b[data-on]::after");
  assert.equal(plain('html[data-l="off"] :is(.a, .b) *'), 'html[data-l="off"] .a *, html[data-l="off"] .b *');
  assert.equal(plain(".q > :is(.a, .b), i"), ".q > .a, .q > .b, i");
  assert.equal(plain('.a :is([c="1,2"], .d)'), '.a [c="1,2"], .a .d');
});
test("what weighs less is made as heavy: the same elements, the same weight", () => {
  assert.equal(plain(":is(.a.b, .c)"), ".a.b, .c.c");
  assert.equal(plain(".x :is(.a > i, .b)"), ".x :is(.a > i, .b)"); // (something could stand between .x and .a)
  assert.equal(plain(":is(.a > i, .b)"), ".a > i, .b:not(_)");
  assert.deepEqual([".c.c", ".b"].map(weightOf), [[0, 2, 0], [0, 1, 0]]);
  assert.deepEqual(weightOf("#a .b > i[c]"), [1, 2, 1]);
});
test("what can't be said exactly stays as it is", () => {
  for (const one of [".x :is(.a .b, .c)", ".a:is(.b, .c)", ".a :is(#b, .c)", ".a :is(.b:not(.c), .d)", ":where(.a, .b) .c", ".a:not(:is(.b, .c))"]) assert.equal(plain(one), one);
});
test("a whole stylesheet: only what stands before a brace, never in a movement or a comment", () => {
  const css = '/* :is(.a, .b) { */ @media (x) { .p :is(.a, .b) { background: url("a{b}.svg"); content: ":is(.a, .b) {"; } } @keyframes m { 0%, 50% { x: 0 } } :is(.a, .b) { --n: 1; }';
  assert.equal(plainCss(css), css.replace(".p :is(.a, .b) {", ".p .a, .p .b {").replace(/:is\(\.a, \.b\) \{ --n/, ".a, .b { --n"));
});
test("no stylesheet of the app loses a brace or a declaration", () => {
  const root = new URL("../src/", import.meta.url);
  const all = readdirSync(root, { recursive: true }).filter((name) => name.endsWith(".css"));
  assert.ok(all.length > 200);
  const bodies = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "").match(/\{[^{}]*\}/g);
  let written = 0;
  for (const name of all) {
    const css = readFileSync(new URL(name.replaceAll("\\", "/"), root), "utf8");
    const out = plainCss(css);
    written += out !== css;
    assert.deepEqual(bodies(out), bodies(css), name);
  }
  assert.ok(written > 50);
});
