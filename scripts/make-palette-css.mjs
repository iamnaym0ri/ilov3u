// The app's colour tokens (setup 2j; theme v5 since 2l), written from brand/theme/palette.json into
// src/styles/palette.css. Re-run after changing the palette; scripts/test-theme.mjs checks the two
// agree.
//   node scripts/make-palette-css.mjs
//
// - `--base-<token>`: the palette's values: the base tokens, the materials (`mat-*`, the colours of
//   real things: a letter's cream, a wax seal's ruby), the chat looks (`look-*`) and the feelings
//   (`feel-*`). Light on :root; dark under :root[data-scheme="dark"] (2l). The app stays light
//   unless something sets data-scheme (src/lib/scheme.js: only a test or preview switch, until every
//   screen reads its colours from here).
// - `--<token>`: what the app paints with. The day's feeling (`--feeling`, set per feeling in
//   daily-style.css) is mixed in with color-mix(in oklab) the way the palette's "mood" rules say:
//   the full amount (`--mood`) on the backgrounds, half on the surfaces, and never on text, inks,
//   reds, edges, focus, the tab colours, switches, status colours, materials, looks or feelings.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** Every token of one mode: the base, then the materials, looks and feelings. */
export function tokensOf(palette, mode) {
  return { ...palette[mode], ...(palette.materials?.[mode] ?? {}), ...(palette.looks?.[mode] ?? {}), ...(palette.feelings?.[mode] ?? {}) };
}

/** The CSS for a palette (the parsed palette.json) and the app's mood amount. */
export function paletteCss(palette, { mood = `${palette.mood.percent.light}%`, dark: moodDark = `${palette.mood.percent.dark}%` } = {}) {
  const light = tokensOf(palette, "light");
  const dark = tokensOf(palette, "dark");
  const full = new Set(palette.mood["tint-full"]);
  const half = new Set(palette.mood["tint-half"]);
  const base = (values) => Object.entries(values).map(([name, value]) => `  --base-${name}: ${value};`);
  const live = Object.keys(light).map((name) => {
    const b = `var(--base-${name})`;
    if (full.has(name)) return `  --${name}: color-mix(in oklab, ${b}, var(--feeling, ${b}) var(--mood));`;
    if (half.has(name)) return `  --${name}: color-mix(in oklab, ${b}, var(--feeling, ${b}) calc(var(--mood) / 2));`;
    return `  --${name}: ${b};`;
  });
  return `/*
  ilov3u's colours (setup 2j; theme v5 since 2l): ${palette.name}. Written by
  scripts/make-palette-css.mjs from brand/theme/palette.json; don't edit by hand. Roles and
  never-use rules: brand/theme/README.md; materials are the colours of real things only
  (brand/theme/README.md "Materials"). The day's feeling tints the backgrounds by --mood and the
  surfaces by half of it; text, inks, reds, edges, focus, tabs, switches, status colours, materials,
  looks and feelings never move. --mood is the palette's own amount (4 % light, 7 % dark): the
  day's feeling is its feel-X-glow (daily-style.css), and brand/theme/contrast.mjs passes all 16 at it. Dark: :root[data-scheme="dark"] (src/lib/scheme.js).
*/
:root {
  color-scheme: light;
  --mood: ${mood};
${base(light).join("\n")}
}
:root[data-scheme="dark"] {
  color-scheme: dark;
  --mood: ${moodDark};
${base(dark).join("\n")}
}
:root {
${live.join("\n")}
}
`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const palette = JSON.parse(readFileSync(path.join(root, "brand/theme/palette.json"), "utf8"));
  writeFileSync(path.join(root, "src/styles/palette.css"), paletteCss(palette));
  console.log("wrote src/styles/palette.css");
}
