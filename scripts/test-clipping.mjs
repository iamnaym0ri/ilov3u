// #281 A1: no clipped letters. A box that hides its overflow (overflow hidden or clip, an ellipsis,
// a line clamp) clips at its padding box, so a line height smaller than the font's own ascent and
// descent cuts the tails off g, j, p, q and y ("cosy" read "cosv"). For every such rule in src/,
// the room under the baseline (half the leading, plus any bottom padding) must hold the font's
// deepest lowercase descender.
//
// The metrics were measured in WebKit (canvas measureText at 100 px on the bundled woff2 files,
// 13 Dec 2026): A and D are the font's ascent and descent, `tail` the deepest of g j p q y, in em.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";

const METRICS = {
  ui: { name: "M PLUS Rounded 1c", A: 1.07, D: 0.32, tail: 0.23 },
  hand: { name: "Gaegu", A: 0.76, D: 0.24, tail: 0.233 },
  script: { name: "Parisienne", A: 0.92, D: 0.45, tail: 0.446 },
  flourish: { name: "Allura", A: 0.8, D: 0.45, tail: 0.374 },
};
// A letter's own font may be any of the four (shared/letters.js LETTER_FONTS).
const LETTER = ["hand", "script", "flourish", "ui"];

const root = new URL("..", import.meta.url).pathname;
const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (path.endsWith(".css")) files.push(path);
  }
};
walk(join(root, "src"));

/** The fonts a rule may draw in: its own family, else the UI font (what nearly all text inherits). */
function fontsOf(body) {
  const family = body.match(/(?:^|[;\s])font\s*:[^;]*?\d(?:px|em|rem)(?:\s*\/\s*[0-9.]+)?\s+([^;]+)/)?.[1] ?? body.match(/font-family\s*:\s*([^;]+)/)?.[1] ?? "";
  if (/--letter-font/.test(family)) return LETTER;
  if (/Parisienne/.test(family)) return ["script"];
  if (/Allura/.test(family)) return ["flourish"];
  if (/--font-hand|--hand\b|Gaegu/.test(family)) return ["hand"];
  return ["ui"];
}

const px = (body, prop) => {
  const m = body.match(new RegExp(`(?:^|[;\\s])${prop}\\s*:\\s*([0-9.]+)px`));
  return m ? Number(m[1]) : null;
};

/** Every rule that clips and sets its own unitless line height: { where, lineHeight, size, padBottom, fonts }. */
function clippingRules() {
  const rules = [];
  for (const file of files) {
    const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
    for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const body = m[2];
      if (!/overflow(-y)?\s*:\s*(hidden|clip)|text-overflow\s*:\s*ellipsis|-webkit-line-clamp/.test(body)) continue;
      const shorthand = body.match(/(?:^|[;\s])font\s*:[^;]*?([0-9.]+)px\s*\/\s*([0-9.]+)(?![0-9.]*(?:px|em|%))/);
      const own = body.match(/line-height\s*:\s*([0-9.]+)\s*(?:;|$)/);
      const lineHeight = shorthand ? Number(shorthand[2]) : own ? Number(own[1]) : null;
      if (lineHeight === null) continue;
      const size = shorthand ? Number(shorthand[1]) : px(body, "font-size");
      // A box much taller than its text (a picture, a button) isn't a line: its padding box holds it.
      const tall = Math.max(px(body, "height") ?? 0, px(body, "min-height") ?? 0);
      if (size && tall >= 2 * size) continue;
      // padding: one or two values put the bottom first; three or four, third.
      const padding = body.match(/(?:^|[;\s])padding\s*:\s*([^;]+)/)?.[1]?.trim().split(/\s+/) ?? [];
      const padBottom = px(body, "padding-bottom") ?? (padding.length ? Number.parseFloat(padding[padding.length <= 2 ? 0 : 2]) || 0 : 0);
      const line = css.slice(0, m.index).split("\n").length + m[1].split("\n").length - 1;
      rules.push({ where: `${relative(root, file)}:${line} ${m[1].trim().replace(/\s+/g, " ")}`, lineHeight, size, padBottom, fonts: fontsOf(body) });
    }
  }
  return rules;
}

test("the measured metrics hold together (a font's tail sits inside its own descent)", () => {
  for (const [key, m] of Object.entries(METRICS)) assert.ok(m.tail <= m.D + 0.001, key);
});

test("no clipping box cuts a descender, in any font it may draw in", () => {
  const rules = clippingRules();
  assert.ok(rules.length >= 20, `${rules.length} clipping rules found`);
  const cut = [];
  for (const rule of rules) {
    for (const key of rule.fonts) {
      const { A, D, tail } = METRICS[key];
      // Under the baseline: the descent plus half the leading, plus the bottom padding (in em).
      const room = (rule.lineHeight - A + D) / 2 + (rule.size ? rule.padBottom / rule.size : 0);
      if (room + 0.005 < tail) cut.push(`${rule.where} (${METRICS[key].name}, line height ${rule.lineHeight}: ${room.toFixed(3)} em under the baseline, needs ${tail})`);
    }
  }
  assert.deepEqual(cut, []);
});

test("the cases the owner saw: the feeling tiles, the numbers, the names, the signal words", () => {
  const rules = clippingRules();
  for (const selector of [".us-tile__label", ".us-nums__label", ".us-half__name", ".signal__pick-word", ".sigrow--ours .sigtile__word", ".chat__name", ".chat-preview__name"])
    assert.ok(rules.some((rule) => rule.where.endsWith(` ${selector}`)), `${selector} is checked`);
});

test("#429: on a short screen (375 x 667, as on an iPad) the card with what was made shrinks so its gift button shows", () => {
  const css = readFileSync(new URL("../src/world/play/games/artsy/_kit/kit.css", import.meta.url), "utf8");
  // (every making game's card, Keep.jsx: a tall picture is never higher than a third of the screen)
  assert.match(css, /\.mk-keep__print\[data-shape="tall"\] \.mk-keep__picture \{ width: min\([^;]*\b25vh\); aspect-ratio: 3 \/ 4; \}/);
});
