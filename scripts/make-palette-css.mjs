// The app's colour tokens (setup 2j, theme v3), written from brand/theme/palette.json into
// src/styles/palette.css. Re-run after changing the palette; scripts/test-theme.mjs checks the two
// agree.
//   node scripts/make-palette-css.mjs
//
// - `--base-<token>`: the palette's light values (the app has no dark mode, so only light is used).
// - `--<token>`: what the app paints with. The day's feeling (`--feeling`, set per feeling in
//   daily-style.css) is mixed in with color-mix(in oklch) the way the palette's "mood" rules say:
//   the full amount (`--mood`) on the backgrounds, half on the surfaces and the card tints, and
//   never on text, inks, reds, edges, focus, the tab colours, switches or status colours.
// - The six card tints (rose, peach, butter, mint, sky, lavender) with their inks and line art.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** The CSS for a palette (the parsed palette.json) and the app's mood amount. */
export function paletteCss(palette, { mood = "10%" } = {}) {
  const light = { ...palette.light, ...palette.tints.light };
  const full = new Set(palette.mood["tint-full"]);
  const half = new Set([...palette.mood["tint-half"], ...palette.tints.mood["tint-half"]]);
  const base = Object.entries(light).map(([name, value]) => `  --base-${name}: ${value};`);
  const live = Object.keys(light).map((name) => {
    const b = `var(--base-${name})`;
    if (full.has(name)) return `  --${name}: color-mix(in oklch, ${b}, var(--feeling, ${b}) var(--mood));`;
    if (half.has(name)) return `  --${name}: color-mix(in oklch, ${b}, var(--feeling, ${b}) calc(var(--mood) / 2));`;
    return `  --${name}: ${b};`;
  });
  return `/*
  ilov3u's colours (setup 2j): ${palette.name}. Written by scripts/make-palette-css.mjs from
  brand/theme/palette.json; don't edit by hand. Roles and never-use rules: brand/theme/README.md.
  The day's feeling tints the backgrounds by --mood and the surfaces and card tints by half of it;
  text, inks, reds, edges, focus, tabs, switches and status colours never move. --mood is lower
  than the palette's 14% because the app's feeling colours are deep (brand/theme/contrast.mjs
  --feeling <hex>: 10% is the most every one of them allows in light).
*/
:root {
  color-scheme: light;
  --mood: ${mood};
${base.join("\n")}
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
