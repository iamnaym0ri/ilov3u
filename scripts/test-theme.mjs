// The app's colours follow the v5 logo (setup 2j, theme v3): the palette's tokens are what the app
// paints with, every pair the palette names passes WCAG with the app's own feeling tints, and no
// lilac or grape from the source app is left outside the listed exceptions.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { coloursIn, isLilac, oklch } from "./lib/colour.mjs";
import { paletteCss } from "./make-palette-css.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const text = (file) => readFileSync(path.join(root, file), "utf8");
const palette = JSON.parse(text("brand/theme/palette.json"));
const paletteFile = text("src/styles/palette.css");

/** The day's feeling colours, as daily-style.css sets them. */
const FEELINGS = Object.fromEntries([...text("src/styles/daily-style.css").matchAll(/:root\[data-feeling="([a-z]+)"\] \{\s*--feeling: (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
const MOOD = Number(paletteFile.match(/--mood: (\d+)%;/)[1]);

test("palette.css is written from brand/theme/palette.json, and main.jsx loads it right after tokens.css", () => {
  assert.equal(paletteFile, paletteCss(palette, { mood: `${MOOD}%` }), "re-run node scripts/make-palette-css.mjs");
  for (const [name, value] of Object.entries({ ...palette.light, ...palette.tints.light })) assert.ok(paletteFile.includes(`--base-${name}: ${value};`), name);
  const imports = [...text("src/main.jsx").matchAll(/^import "\.\/styles\/([a-z-]+)\.css";$/gm)].map((m) => m[1]);
  assert.equal(imports[imports.indexOf("tokens") + 1], "palette");
  // The README's mood rules: backgrounds by the full amount, surfaces and card tints by half, text never.
  assert.match(paletteFile, /--bg: color-mix\(in oklch, var\(--base-bg\), var\(--feeling, var\(--base-bg\)\) var\(--mood\)\);/);
  assert.match(paletteFile, /--surface: color-mix\(in oklch, var\(--base-surface\), var\(--feeling, var\(--base-surface\)\) calc\(var\(--mood\) \/ 2\)\);/);
  assert.match(paletteFile, /--tint-mint: color-mix\(in oklch, var\(--base-tint-mint\), var\(--feeling, var\(--base-tint-mint\)\) calc\(var\(--mood\) \/ 2\)\);/);
  for (const never of ["text", "text-muted", "primary-ink", "accent-red", "focus-ring", "tint-sky-ink", "tint-sky-line"]) {
    assert.match(paletteFile, new RegExp(`\\n  --${never}: var\\(--base-${never}\\);`), never);
  }
  for (const tint of palette.tints.names) for (const part of ["", "-ink", "-line"]) assert.ok(paletteFile.includes(`--tint-${tint}${part}:`), tint + part);
});

test("every pair the palette names passes contrast, with each of the app's eight feelings at the app's mood amount", () => {
  assert.deepEqual(Object.keys(FEELINGS).sort(), ["angry", "anxious", "content", "excited", "happy", "overwhelmed", "playful", "sad"]);
  const dir = mkdtempSync(path.join(os.tmpdir(), "ilov3u-theme-"));
  try {
    // The app is light only, at its own (lower) mood amount: contrast.mjs checks the pairs at it.
    const file = path.join(dir, "palette.json");
    writeFileSync(file, JSON.stringify({ ...palette, mood: { ...palette.mood, percent: { ...palette.mood.percent, light: MOOD } } }));
    const args = [path.join(root, "brand/theme/contrast.mjs"), file, ...Object.values(FEELINGS).flatMap((hex) => ["--feeling", hex])];
    const out = execFileSync(process.execPath, args, { encoding: "utf8" });
    assert.match(out, /all checks pass/);
    for (const hex of Object.values(FEELINGS)) assert.match(out, new RegExp(`${hex}\\s+light\\s+${MOOD}\\s.*pass`), hex);
    // The palette's own 14% would fail with these deep feeling colours: the reason --mood is lower.
    let failed = false;
    try {
      execFileSync(process.execPath, [path.join(root, "brand/theme/contrast.mjs"), path.join(root, "brand/theme/palette.json"), "--feeling", FEELINGS.happy], { encoding: "utf8" });
    } catch {
      failed = true;
    }
    assert.ok(failed && MOOD < 14);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// Where the old lilac may stay, and why. Everything else in the app, the site and the iPhone code
// is checked. A `lines` pattern limits an exception to the lines it matches.
const EXCEPTIONS = [
  { files: /^src\/world\/play\/(games|together\/games)\/.*\.jsx?$/, why: "game art and game data (2j: game art untouched; game chrome, the CSS, is recoloured)" },
  { files: /^src\/world\/play\/(GamePieces\.jsx|palette\.js)$/, why: "game pieces and the paint palette" },
  { files: /^shared\/duo\/drawing\.js$/, why: "the duo games' paint colours" },
  { files: /^src\/world\/(companions\/(characters\/|engine\/.*\.jsx?$)|mascot\/|me\/CharacterScreen\.jsx$)/, why: "character art" },
  { files: /^src\/shared\/stickers\/StickerArt\.jsx$/, why: "sticker art" },
  { files: /^src\/world\/studio\/drawingTools\.js$/, why: "paint colours people draw with" },
  { files: /^src\/world\/chat\/(signals|Composer|Message)\.jsx$/, why: "each signal's own colour (the iPhone's notification and widget code draw the same ones)" },
  { files: /^ios\/App\/(NotificationContent\/NoteCardView|Widgets\/Signals\/SignalsWidgetCatalog)\.swift$/, why: "each signal's own colour, as the app draws it" },
  { files: /^src\/world\/chat\/theme\/bubbles\.css$/, why: "bubble designs each person picks (kawaii, fairy dust, gothic, jelly…) keep their own look" },
  { files: /^src\/world\/chat\/theme\/backgrounds\.css$/, lines: /night|#6b3f8f|#2a1640/, why: "the night-sky chat background someone picks" },
  { files: /^src\/styles\/daily-style\.css$/, lines: /--feeling: #/, why: "the day's feeling colours (contrast-checked above)" },
  { files: /^src\/styles\/palette\.css$/, why: "the palette's own lilac whisper: focus ring, logo outline, switches, the chip pink, the gradient's foot, the lavender tint" },
  { files: /^scripts\/(make-ios-assets|make-placeholder-icons)\.mjs$/, lines: /Night|night|paper\.png|#8a6bbf|#3a2350|#1f1430|#d9c8f5|#2b2350/, why: "the alternate app icons (left as they are, 2i)" },
];

function* walk(dir, extensions) {
  for (const name of readdirSync(path.join(root, dir))) {
    const rel = `${dir}/${name}`;
    if (statSync(path.join(root, rel)).isDirectory()) yield* walk(rel, extensions);
    else if (extensions.test(name)) yield rel;
  }
}

// The palette's own values are the new theme, whatever their hue (its gradient's foot is a pink-lilac).
const PALETTE_VALUES = new Set(["light", "dark"].flatMap((m) => Object.values({ ...palette[m], ...palette.tints[m] })).filter((v) => /^#[0-9a-f]{6}$/i.test(v)).map((v) => v.toLowerCase()));

test("no lilac or grape from the source app is left outside the listed exceptions (app, site and iPhone code)", () => {
  const files = [
    ...walk("src", /\.(css|jsx?|mjs)$/),
    ...walk("shared", /\.(js|mjs)$/),
    ...walk("ios/App", /\.swift$/),
    "server/pages.js",
    "index.html",
    "public/icons/placeholder.svg",
    "scripts/make-ios-assets.mjs",
    "scripts/make-placeholder-icons.mjs",
  ];
  const found = [];
  for (const file of files) {
    const source = text(file);
    const rules = EXCEPTIONS.filter((e) => e.files.test(file));
    if (rules.some((e) => !e.lines)) continue;
    const lines = source.split("\n");
    for (const colour of coloursIn(source)) {
      if (!isLilac(colour.rgb) || PALETTE_VALUES.has(colour.text.toLowerCase())) continue;
      const line = source.slice(0, colour.at).split("\n").length;
      if (rules.some((e) => e.lines.test(lines[line - 1]))) continue;
      found.push(`${file}:${line} ${colour.text}`);
    }
  }
  assert.deepEqual(found, []);
});

test("the roles the README names are tokens: buttons, the tab bar, the badge, focus, the chat's default look, the page", () => {
  const base = text("src/styles/base.css");
  assert.match(base, /\.btn--primary \{\n  color: var\(--text-on-primary\);\n  background: var\(--primary\);/);
  assert.match(base, /:focus-visible \{\n  outline: 2\.5px solid var\(--focus-ring\);/);
  assert.match(base, /html \{[^}]*background: var\(--bg\);/);
  const daily = text("src/styles/daily-style.css");
  assert.match(daily, /:root \.button-plum, :root \.btn--primary \{ background: var\(--primary\); border-color: var\(--primary\); color: var\(--text-on-primary\);/);
  assert.match(daily, /--theme-accent: var\(--primary-ink\);/);
  assert.match(daily, /--theme-ink: var\(--text\);/);
  assert.match(daily, /--theme-page: var\(--bg\);/);
  assert.match(daily, /#root::before \{ z-index: -2; background: radial-gradient\(90% 32% at 100% 0%, var\(--bg-blush\), transparent 70%\), radial-gradient\(80% 30% at 0% 100%, var\(--bg-blush\), transparent 70%\), linear-gradient\(180deg, var\(--header-bg\) 0px, var\(--bg\) 260px, var\(--bg-gradient-bottom\) 100%\); \}/);
  const tabs = text("src/shared/AppTabBar.css");
  for (const token of ["--tab-bar-bg", "--tab-active", "--tab-inactive", "--divider", "--primary-soft", "--accent-red-fill", "--text-on-red", "--accent-red"]) assert.ok(tabs.includes(`var(${token})`), token);
  assert.doesNotMatch(tabs, /color: #fff;/, "no white number on a solid red pill");
  // Switches: the README's one lilac fill (toggle-on), on the pink-white off track.
  const me = text("src/world/me/MeSection.css");
  assert.match(me, /\.me-switch:checked \{ background: var\(--toggle-on\);/);
  assert.match(me, /\.me-switch \{[^}]*background: var\(--toggle-off\);/);
  const settings = text("src/world/settings/SettingsPage.css");
  assert.match(settings, /\.settings-toggle input:checked \{\n  background: var\(--toggle-on\);/);
  assert.match(settings, /\.settings-toggle input \{[^}]*background: var\(--toggle-off\);/);
  // The jar's pull button and the home ribbon were grape with white words: now pink with plum ink.
  assert.match(text("src/world/mail/Mail.css"), /\.mail-jar__pull \{[^}]*background: var\(--primary\);\n  color: var\(--text-on-primary\);/);
  assert.match(text("src/shared/play/PlayfulWorld.css"), /\.birthday-ribbon \{[^}]*background: var\(--primary-soft\);\n  color: var\(--on-primary-soft\);/);
  // The chat's default look (the first theme) is the palette.
  const lilacTheme = text("src/world/chat/theme/themes.css").match(/\.chat\[data-theme="lilac"\][^{]*\{([^}]*)\}/)[1];
  for (const [name, value] of Object.entries({ bg: "#fdf3f8", ink: "#4e1b38", mine: "#fce3ee", "mine-ink": "#4e1b38", theirs: "#ffffff", accent: "#943569", send: "#f4bedf", "send-ink": "#42162e" })) {
    assert.match(lilacTheme, new RegExp(`--chat-${name}: ${value};`), name);
  }
  assert.match(text("src/world/chat/Chat.css"), /\.composer__send \{[^}]*background: var\(--chat-send, var\(--chat-accent\)\);/);
  // The app has no dark mode, and doesn't gain one.
  for (const file of walk("src", /\.css$/)) assert.doesNotMatch(text(file), /prefers-color-scheme:\s*dark/, file);
});

test("the iPhone side: the page colour behind overscroll, dark status-bar text, the widgets' palette", () => {
  const capacitor = JSON.parse(text("capacitor.config.json"));
  assert.equal(capacitor.ios.backgroundColor, "#fdf3f8");
  assert.match(text("ios/App/App/Info.plist"), /<key>UIStatusBarStyle<\/key>\s*<string>UIStatusBarStyleDarkContent<\/string>/);
  const widgets = text("ios/App/Widgets/WidgetTheme.swift");
  assert.match(widgets, /static let plum = Color\(red: 0\.306, green: 0\.106, blue: 0\.220\)\s+\/\/ #4e1b38 text/);
  assert.match(widgets, /static let heart = Color\(red: 0\.890, green: 0\.220, blue: 0\.373\)\s+\/\/ #e3385f accent-red/);
  // The legal pages follow the phone's appearance, so they carry both of the palette's modes.
  const pages = text("server/pages.js");
  assert.match(pages, /--ink:#4e1b38;--soft:#6d4359;--line:#f1dae6;--bg:#fdf3f8;--link:#943569/);
  assert.match(pages, /prefers-color-scheme:dark\)\{:root\{--ink:#fcedf5;--soft:#dfc1d0;--line:#513645;--bg:#201019;--link:#f4bedf\}/);
});

test("no button is filled with a deep rose or plum (the README: buttons are pink with plum ink)", () => {
  // The base .button-plum rules (world-design.css, strawpage.css) are overridden by daily-style.css,
  // which loads after them and makes it the palette's primary button.
  const overridden = /^(src\/styles\/(world-design|strawpage)\.css): (:root )?\.button-plum(:hover)?$/;
  const deepVar = /var\(--(theme-accent|primary-ink|lead|theme-deep|text|colead|plum|reveal-accent)\b/;
  const found = [];
  for (const file of walk("src", /\.css$/)) {
    if (/play\/(games|together\/games)\/|companions|mascot|chat\/theme\/(bubbles|backgrounds|themes)\.css/.test(file)) continue;
    for (const m of text(file).matchAll(/([^{}]+)\{([^}]*)\}/g)) {
      const selector = m[1].trim().split("\n").pop();
      if (!/button|btn|__go\b|cta|pull|__send|__start|__use|__ask|__save|__done|__primary|__action/i.test(selector)) continue;
      const background = m[2].match(/background(?:-color|-image)?:\s*([^;]+);/)?.[1];
      if (!background) continue;
      const deep = deepVar.test(background) || coloursIn(background).some((c) => {
        if (/^#[0-9a-f]{8}$/i.test(c.text) && parseInt(c.text.slice(7), 16) < 0x80) return false; // a see-through wash, not a fill
        const { L, C, H } = oklch(c.rgb);
        return L < 0.62 && C > 0.05 && H > 300;
      });
      if (deep && !overridden.test(`${file}: ${selector}`)) found.push(`${file}: ${selector}`);
    }
  }
  assert.deepEqual(found, []);
  assert.match(text("src/styles/daily-style.css"), /:root \.button-plum:hover, :root \.btn--primary:hover, :root \.button-plum:active, :root \.btn--primary:active \{ background: var\(--primary-pressed\); \}/);
});

test("no custom property is defined as itself (that would blank it for the whole page)", () => {
  const found = [];
  for (const file of walk("src", /\.(css|jsx?)$/)) {
    for (const m of text(file).matchAll(/(--[a-z0-9-]+)\s*:\s*var\((--[a-z0-9-]+)[,)]/g)) if (m[1] === m[2]) found.push(`${file}: ${m[0]}`);
  }
  assert.deepEqual(found, []);
});
