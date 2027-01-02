// The app's colours follow the v5 logo (setup 2j; theme v5 since 2l): the palette's tokens are what the app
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
import { paletteCss, tokensOf } from "./make-palette-css.mjs";
import { OLD_FEELING } from "../shared/feelings.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const text = (file) => readFileSync(path.join(root, file), "utf8");
const palette = JSON.parse(text("brand/theme/palette.json"));
const paletteFile = text("src/styles/palette.css");

/** The day's feeling colours, as daily-style.css sets them. */
// The day's feeling colour of each feeling the app sets (daily-style.css): a v5 glow (#259).
const FEELINGS = Object.fromEntries([...text("src/styles/daily-style.css").matchAll(/:root\[data-feeling="([a-z_]+)"\] \{\s*--feeling: var\(--base-feel-([a-z_]+)-glow\);/g)].map((m) => [m[1], palette.feelings.light[`feel-${m[2]}-glow`]]));
const MOOD = Number(paletteFile.match(/--mood: (\d+)%;/)[1]);

test("palette.css is written from brand/theme/palette.json, and main.jsx loads it right after tokens.css", () => {
  assert.equal(paletteFile, paletteCss(palette, { mood: `${MOOD}%` }), "re-run node scripts/make-palette-css.mjs");
  for (const mode of ["light", "dark"]) {
    for (const [name, value] of Object.entries(tokensOf(palette, mode))) assert.ok(paletteFile.includes(`--base-${name}: ${value};`), `${mode} ${name}`);
  }
  const imports = [...text("src/main.jsx").matchAll(/^import "\.\/styles\/([a-z-]+)\.css";$/gm)].map((m) => m[1]);
  assert.deepEqual(imports.slice(imports.indexOf("tokens"), imports.indexOf("tokens") + 3), ["tokens", "motion", "palette"]);
  // The README's mood rules: backgrounds by the full amount, surfaces by half, text never.
  assert.match(paletteFile, /--bg: color-mix\(in oklab, var\(--base-bg\), var\(--feeling, var\(--base-bg\)\) var\(--mood\)\);/);
  assert.match(paletteFile, /--surface: color-mix\(in oklab, var\(--base-surface\), var\(--feeling, var\(--base-surface\)\) calc\(var\(--mood\) \/ 2\)\);/);
  assert.match(paletteFile, /--fill-disabled: color-mix\(in oklab, var\(--base-fill-disabled\), var\(--feeling, var\(--base-fill-disabled\)\) var\(--mood\)\);/);
  // Never tinted: text, inks, reds, focus, and (v4/v5) every material, chat look and feeling.
  const never = ["text", "text-muted", "text-disabled", "primary-ink", "accent-red", "focus-ring"];
  for (const family of [palette.materials, palette.looks, palette.feelings]) never.push(...Object.keys(family.light));
  for (const name of never) assert.match(paletteFile, new RegExp(`\\n  --${name}: var\\(--base-${name}\\);`), name);
  // The v3 card tints are gone (v4: colour only from real things).
  assert.equal(palette.tints, undefined);
  assert.doesNotMatch(paletteFile, /--(base-)?tint-/);
  // Dark is opt-in: its values sit under data-scheme, and the light ones stay the default.
  assert.match(paletteFile, /:root\[data-scheme="dark"\] \{\n  color-scheme: dark;\n  --mood: 7%;\n  --base-bg: #/);
  for (const name of ["mat-cream", "mat-ruby", "mat-butter", "mat-kraft", "mat-glass", "mat-satin"]) assert.ok(paletteFile.includes(`--base-${name}: ${palette.materials.dark[name]};`), name);
});

test("theme v5's feelings: every feeling's glow is its mood colour, and every pair passes at the day's amount (4 % light, 7 % dark)", () => {
  const keys = palette.feelings.labels ? Object.keys(palette.feelings.labels) : [...new Set(Object.keys(palette.feelings.light).map((k) => k.replace(/^feel-/, "").replace(/-(ink|ring|face|line|glow)$/, "")))];
  assert.equal(keys.length, 16);
  for (const key of keys) assert.ok(FEELINGS[key], `${key} sets --feeling`);
  // The 8 older keys take the nearest v5 feeling (shared/feelings.js feelingTint, #289 B1): the
  // attribute is always one of the 16, so the four renamed ones have no block of their own.
  for (const old of ["content", "angry", "overwhelmed", "playful"]) {
    assert.equal(FEELINGS[old], undefined, old);
    assert.ok(FEELINGS[OLD_FEELING[old]], `${old} -> ${OLD_FEELING[old]}`);
  }
  assert.equal(Object.keys(FEELINGS).length, 16);
  assert.ok(Object.values(FEELINGS).every((hex) => /^#[0-9a-f]{6}$/.test(hex)), "each a palette glow");
  assert.equal(MOOD, 4, "the palette's own amount, since every glow passes at it");
  assert.equal(palette.mood.percent.dark, 7);
  assert.equal(MOOD, palette.mood.percent.light);
  const out = execFileSync(process.execPath, [path.join(root, "brand/theme/contrast.mjs"), path.join(root, "brand/theme/palette.json"), ...[...new Set(Object.values(FEELINGS))].flatMap((hex) => ["--feeling", hex])], { encoding: "utf8" });
  assert.match(out, /all checks pass/);
  for (const hex of new Set(Object.values(FEELINGS))) for (const mode of ["light", "dark"]) assert.match(out, new RegExp(`${hex}\\s+${mode}\\s+${palette.mood.percent[mode]}\\s.*pass`), `${hex} ${mode}`);
  // The old deep feeling colours are gone from the app.
  for (const hex of ["#a2316d", "#5f6274", "#ab285c", "#5b5f8b", "#b4144e", "#535f96", "#656265", "#b40069"]) assert.ok(!text("src/styles/daily-style.css").includes(hex), hex);
});

// Where the old lilac may stay, and why. Everything else in the app, the site and the iPhone code
// is checked. A `lines` pattern limits an exception to the lines it matches.
const EXCEPTIONS = [
  { files: /^src\/shrine\/editor\/editor\.css$/, lines: /linear-gradient\(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00\)/, why: "request 445 B1: the full colour picker's hue strip is every hue, by definition" },
  { files: /^src\/world\/play\/(games|together\/games)\/.*\.jsx?$/, why: "game art and game data (2j: game art untouched; game chrome, the CSS, is recoloured)" },
  { files: /^src\/world\/play\/(GamePieces\.jsx|palette\.js)$/, why: "game pieces and the paint palette" },
  { files: /^shared\/duo\/(drawing|colour-club)\.js$/, why: "the duo games' paint colours (colour club's six paints, 7b)" },
  { files: /^src\/world\/(companions\/(characters\/|engine\/.*\.jsx?$)|mascot\/|me\/CharacterScreen\.jsx$)/, why: "character art" },
  { files: /^src\/shrine\/stage\/backdrops\.css$/, why: "lists/152: the shrine's backdrops are drawings (night sky, moon, lilac paper), each with its own colours" },
  { files: /^src\/shrine\/stage\/scene\.css$/, lines: /#c3aebf|rgb\(20 10 18/, why: "lists/152: the scene's twinkles and the night's shade, part of the same drawings" },
  { files: /^src\/shrine\/stage\/(frameArt\.js|scenes\/\w+\.js|Air\.jsx|NameArt\.jsx|nameArt\.css|items\.css)$|^src\/shrine\/editor\/(BackdropTools|ColourPicker)\.jsx$/, why: "round 2: the shrine's drawings (frames, places, what drifts, lettering, gifts) and the inks one can pick" },
  { files: /^src\/shrine\/editor\/editor\.css$/, lines: /conic-gradient|linear-gradient/, why: "round 2: the colour wheel's own hues" },
  { files: /^src\/world\/mail\/(Jar\.jsx|jar\.css|stationery\.css)$/, why: "round 2: the jar's logo sticker and the eight papers are drawings (lavender paper among them)" },
  { files: /^src\/world\/me\/us\/(ApartCard|ThreadSheet|charms|critters)\.jsx$|^src\/world\/me\/us\/(art|sky)\.js$|^src\/world\/me\/us\/days\.css$/, why: "round 2: Us's drawings: the night sky, the charms, the two little ones" },
  { files: /^src\/shrine\/stage\/pins\.css$|^src\/shrine\/editor\/editor\.css$/, why: "round 3: the pins are drawn things (the coupon book, the booth's strip, evening papers)" },
  { files: /^(src\/world\/me\/widgets\/(widgetArt\.js|StepArt\.jsx)|ios\/App\/Widgets\/Jar\/NoteJarViews\.swift)$/, why: "the lilac bird, the signals' own colours and the jar's lilac paper" },
  { files: /^src\/world\/me\/us\/(cast(Novel|Tales|Parts|Woods|Sea|Sweet|Beasts|Folk)?\.jsx|critterSheet\.css|moods\.(jsx|css)|road\.(jsx|css)|UsTitle\.jsx)$/, why: "round 3: the little ones, the moods and the land they walk through are drawings; lavender is one of the title's inks" },
  { files: /^src\/world\/play\/games\/(_solo\/solo|brain\/(lantern-puzzle\/lantern-puzzle|three-in-a-row\/three-in-a-row)|pastime\/charm-(drop|merge)\/Game)\.css$/, why: "round 5: drawn grounds: the lantern street at dusk, the charm boards and jar, the violet of a quiet piece" },
  { files: /^src\/world\/play\/together\/together\.css$/, lines: /--duo-b/, why: "round 5: lavender is the second of the two, on every board" },
  { files: /^src\/world\/play\/together\/games\/(hush\/hush|one-in-common\/common|paper-boats\/boats|doodle-post\/doodle)\.css$/, why: "round 5: drawn tables: hush's night, the backs of the cards, the sea at dusk, a pencil's lines" },
  { files: /^src\/world\/play\/(games\/brain\/(charm-grid\/charm-grid|picture-stitch\/picture-stitch)|together\/games\/(four-in-a-row\/four|letter-garden\/garden|whisper-grid\/whisper|one-in-common\/place))\.css$/, why: "round 9: each game has a drawn place: the jewel box's velvet, blue thread, the fair at dusk, the terrace at night, a lavender field, the wall behind the cards" },
  { files: /^src\/world\/play\/(games\/(artsy|luck|pastime\/slide-us)|together\/games\/(_made|colour-club|quizzes|teacup-shuffle|us-in-pieces))\/.*\.css$/, why: "round 5: what you make and its wrapping are drawings (plum outline, lavender paper, the dusk sky)" },
  { files: /^src\/world\/me\/us\/((sides|air|wear|walk|landmarks|garden|heavens|passing|country|places|roadLand|blend|yearPlaces|hundredPlaces|littlePlaces|feastPlaces|celebrate|VictoryShelf|moodLand|roadHill|roadStands|KeptHill|roadLife)\.jsx|(air|walk|roadPage|roadStands|stops)\.css|(sky|roadLight)\.js|rings\/art\/\w+\.(js|css)|scenes\/((Scene|more)\.jsx|(scenes|more)\.css))$/, why: "round 4 and 5: the skies, the land, the road's places, the scenes and the rings round a picture are drawings" },
  { files: /^src\/shared\/music\/(driveIn\.jsx|cinema\.css|HowSheet\.jsx|how\.css)$/, why: "round 4: the drive-in and the three ways to listen are drawings" },
  { files: /^src\/world\/mail\/(Envelope\.jsx|(papers|stickers|home)\/.*)$/, why: "round 3: letters' and notes' papers, stickers, stamps and the small scenes are drawings" },
  { files: /^src\/world\/mail\/envelopes\/(notes|letters)(\.css|\/\w+\.jsx)$/, why: "round 12: the drawn envelopes, in the violet and night blue of the papers they hold" },
  { files: /^src\/world\/sketchbook\/(art|bookArt|seasonArt|marks|Phone|tools|Leaf)\.jsx$|^src\/world\/sketchbook\/\w+\.css$/, why: "round 3: the sketchbook and the drawn iPhone; round 11: the drawn tools, and the ribbon in the book" },
  { files: /^src\/shared\/ask\/art\.jsx$|^src\/world\/draw\/(PhoneScreen\.jsx|screen\.css|arrive\.css|setup\/(Setup|scenes)\.jsx|setup\/\w+\.css)$/, why: "round 4: the little phone of the setup film, the paper in a phone's shape, the things the iPhone looks after are drawings" },
  { files: /^src\/world\/me\/MeSection\.css$/, lines: /#ebe3fb|#6b4aa3|#413557/, why: "round 2: lavender is half of our logo, and one of the settings icons' tones" },
  { files: /^src\/shared\/stickers\/\w+\.jsx$/, why: "sticker art" },
  { files: /^src\/world\/studio\/drawingTools\.js$/, why: "paint colours people draw with" },
  { files: /^ios\/App\/Shared\/LoveNote\.swift$/, lines: /static let inks/, why: "request 491: the love note's inks (src/world/draw/ink.js, the duo's paints), mirrored for the widget" },
  { files: /^src\/world\/chat\/(signals|signalArt|Composer|Message)\.jsx$/, why: "each signal's own colour (the iPhone's notification and widget code draw the same ones)" },
  { files: /^src\/world\/onboarding\/intro\/intro\.css$/, lines: /\[data-signal="eat"\]/, why: "the intro's \"eat something\" tile, in that signal's own lilac" },
  { files: /^ios\/App\/(NotificationContent\/Cards\/(CardPages|SignalCard)|Widgets\/Signals\/SignalsWidgetCatalog)\.swift$/, why: "each signal's own colour and the jar's eight papers, as the app draws them" },
  { files: /^src\/world\/chat\/theme\/worlds\/[ab]\.(css|js)$/, why: "round 6: the chat's twelve worlds (night skies, a potion shelf, a fairy forest) are drawings with a whole palette each" },
  { files: /^src\/world\/chat\/(SignalMaker\.jsx|signalMaker\.css)$/, lines: /COLOURS|gradient/, why: "round 7: the colours a signal of one's own can take, and the rainbow they are picked from" },
  { files: /^src\/world\/pet\/(body\/.*\.js|home\/.*|needs\.jsx|live\/things\.js|Reunion\.jsx|reunion\.css|Room\.jsx)$|^src\/lib\/petWear\.js$/, why: "round 7 and 8: the pet is a drawing: dark fur, its collars, its things, its beds and its room, and the road home at dusk" },
  { files: /^src\/world\/pet\/petCard\.css$/, lines: /--pt-|pt-sky/, why: "round 8: the evening sky in the window of its room" },
  { files: /^src\/world\/me\/us\/roadPath\.jsx$/, why: "round 8: the bridges on the road, and the snow's blue shadow on it" },
  { files: /^src\/world\/me\/us\/sheets\.css$/, lines: /us-do/, why: "round 8: the two thumbs on the button that opens the thumb kiss: the red one and the lavender one" },
  { files: /^src\/world\/me\/us\/thumb\/thumb\.css$/, why: "round 7: the two thumbs of the thumb kiss, one in each half of our logo (the red and the lavender)" },
  { files: /^src\/world\/me\/widgets\/(latestFace\.css|LatestFace\.jsx)$/, why: "round 7: the widget as it is drawn on the phone: the partner's drawing and their little face" },
  { files: /^src\/world\/onboarding\/intro\/intro\.css$/, lines: /#38233a/, why: "round 7: the first run's pictures in the evening" },
  { files: /^src\/world\/plus\/rows\.jsx$/, why: "round 7: the small drawings beside what plus holds" },
  { files: /^src\/world\/me\/us\/lights\.jsx$/, why: "round 7: the lanterns on the road at night are drawings" },
  { files: /^src\/world\/me\/us\/counts\/(Count\.jsx|counts\.css)$/, why: "round 6: the countdown's designs are drawings (the train at dusk, two snails, the moon)" },
  { files: /^src\/world\/chat\/theme\/bubbles\.css$/, why: "bubble designs each person picks (kawaii, fairy dust, gothic, jelly…) keep their own look" },
  { files: /^src\/world\/chat\/theme\/backgrounds\.css$/, lines: /night|#6b3f8f|#2a1640/, why: "the night-sky chat background someone picks" },
  { files: /^src\/styles\/daily-style\.css$/, lines: /--feeling: #/, why: "the day's feeling colours (contrast-checked above)" },
  { files: /^src\/shared\/opening\/(AppSignIn\.css|scenes\.js)$|^src\/world\/chat\/theme\/themes\.css$/, lines: /#f8ebf8/, why: "the launch image's backdrop as 2i drew it (theme v3's gradient foot), which the opening and the chat's own default backdrop match until 2k redraws them" },
  { files: /^src\/world\/chat\/theme\/themes\.css$/, why: "#259 U2: the chosen chat looks (every theme but the first, and the day's looks inside the chat) keep their own full palettes; the first theme is held to the palette by the test below" },
  { files: /^src\/world\/chat\/theme\/list\.js$/, lines: /key: "(white|dark)"/, why: "the chosen looks' chips (#259 U2)" },
  { files: /^src\/shared\/logo\/art\.js$/, why: "the logo's own pieces, copied from the kit (brand/logo/svg; the test below holds every colour to it)" },
  { files: /^src\/world\/me\/(drawn\/(icons|looks|pieces|workshop)|friend\/art|news\/art|Hours)\.jsx$/, why: "round 10: the settings' little chest and its pictures, the card to a friend, the theatre of what's new, the quiet hours' sky: drawings" },
  { files: /^src\/world\/me\/(settings|widgets\/widgetsPage)\.css$/, lines: /set-who|wg-demos/, why: "round 10: the lavender half of the pair, and the evening sky behind the small widgets" },
  { files: /^src\/world\/first\/(things\.jsx|first\.css)$/, why: "round 14: the little room of \"moving in\" is a drawing: its lavender sofa, and the evening in its window" },
  { files: /^src\/world\/play\/ask\/(deckArt\.jsx|(ask|kept|page|sitting)\.css|sets\.js)$/, why: "round 14: the question game's cards, box and cloth are drawings, and lavender, one half of our logo, is \"you\" on them" },
  { files: /^src\/shared\/party\.js$/, why: "round 15: the confetti, in both halves of our logo, the red and the lavender" },
  { files: /^src\/world\/first\/(float\.css|list\.css|Room\.jsx|Scene\.jsx)$|^src\/world\/me\/us\/(trophies|WonHill)\.jsx$/, why: "round 15: the floating box, the room in the evening, the steps' small scenes and the road's lanterns are drawings" },
  { files: /^src\/world\/show\/(\w+\.css|(phones|Signals)\.jsx)$|^src\/world\/plus\/(nightday\.css|table\.css|tableArt\.jsx)$/, why: "round 15: the little shows of the intro and the tour, and the evening in the comparison, are drawings" },
  { files: /^src\/world\/pet\/(caller\.css|hearts\.js)$/, why: "round 15: the pet's hearts, and the lavender ring of the one who calls it" },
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
const PALETTE_VALUES = new Set(["light", "dark"].flatMap((m) => Object.values(tokensOf(palette, m))).filter((v) => /^#[0-9a-f]{6}$/i.test(v)).map((v) => v.toLowerCase()));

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

test("the logo's pieces use only the kit's own colours (src/shared/logo/art.js against brand/logo/svg)", () => {
  const kit = readdirSync(path.join(root, "brand/logo/svg")).filter((name) => name.endsWith(".svg")).map((name) => text(`brand/logo/svg/${name}`).toLowerCase()).join("\n");
  const art = text("src/shared/logo/art.js");
  const strange = [...new Set([...art.matchAll(/#[0-9a-f]{6}\b/gi)].map((m) => m[0].toLowerCase()))].filter((hex) => !kit.includes(hex) && !PALETTE_VALUES.has(hex));
  assert.deepEqual(strange, []);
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
  // The jar's pull button and the home ribbon were grape with white words: now pink with plum ink (the jar's is quiet: it never calls).
  assert.match(text("src/world/mail/home/home.css"), /\.mail-jar__pull \{[^}]*background: var\(--primary-soft\);\n  color: var\(--on-primary-soft\);/);
  assert.match(text("src/shared/play/PlayfulWorld.css"), /\.birthday-ribbon \{[^}]*background: var\(--primary-soft\);\n  color: var\(--on-primary-soft\);/);
  // The chat's default look (the first theme) is the palette.
  const lilacTheme = text("src/world/chat/theme/themes.css").match(/\.chat\[data-theme="lilac"\][^{]*\{([^}]*)\}/)[1];
  for (const [name, value] of Object.entries({ bg: "#fff8f3", ink: "#46152a", mine: "#ffe1e1", "mine-ink": "#46152a", theirs: "#ffffff", accent: "#b3213f", send: "#c32344", "send-ink": "#fffaf7" })) {
    assert.match(lilacTheme, new RegExp(`--chat-${name}: ${value};`), name);
  }
  assert.match(text("src/world/chat/Chat.css"), /\.composer__send \{[^}]*background: var\(--chat-send, var\(--chat-accent\)\);/);
  // The app has no dark mode, and doesn't gain one.
  for (const file of walk("src", /\.css$/)) assert.doesNotMatch(text(file), /prefers-color-scheme:\s*dark/, file);
});

test("the iPhone side: the page colour behind overscroll, dark status-bar text, the widgets' palette", () => {
  const capacitor = JSON.parse(text("capacitor.config.json"));
  assert.equal(capacitor.ios.backgroundColor, "#fff8f3");
  assert.match(text("ios/App/App/Info.plist"), /<key>UIStatusBarStyle<\/key>\s*<string>UIStatusBarStyleDarkContent<\/string>/);
  const widgets = text("ios/App/Widgets/WidgetTheme.swift");
  const hex = (value) => value.slice(1).toUpperCase();
  for (const [name, light, dark] of [["paper", "bg", "bg"], ["plum", "text", "text"], ["soft", "text-muted", "text-muted"], ["heart", "primary", "accent-red"]])
    assert.ok(widgets.includes(`static let ${name} = both(0x${hex(palette.light[light])}, 0x${hex(palette.dark[dark])})`), name);
  // The legal pages follow the phone's appearance, so they carry both of the palette's modes.
  const pages = text("server/pages.js");
  assert.match(pages, /--ink:#46152a;--soft:#6a4150;--line:#ecdad4;--bg:#fff8f3;--link:#b3213f/);
  assert.match(pages, /prefers-color-scheme:dark\)\{:root\{--ink:#fdeeed;--soft:#e0c3c6;--line:#583b42;--bg:#1d0f14;--link:#ffa3b0\}/);
});

test("no button is filled with a deep rose or plum (the README: buttons are the love red with cream words)", () => {
  // The base .button-plum rules (world-design.css, strawpage.css) are overridden by daily-style.css,
  // which loads after them and makes it the palette's primary button.
  // lists/152: the editor's little switch in the dark: card paper with 17 % of the words' light colour in it.
  const paper = /^src\/shrine\/editor\/editor\.css: :root\[data-scheme="dark"\] \.tool-switch button/;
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
      if (deep && !overridden.test(`${file}: ${selector}`) && !paper.test(`${file}: ${selector}`)) found.push(`${file}: ${selector}`);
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

test("#259 U3 (theme v4): toasts are a neutral raised surface with ink; stamps are ruby; chips aren't deep fills", () => {
  const block = (file, selector) => {
    const css = text(file);
    const at = css.indexOf(selector);
    assert.ok(at >= 0, `${file} ${selector}`);
    return css.slice(at, css.indexOf("}", at));
  };
  for (const [file, selector] of [["src/world/play/together/together.css", ".duo-toast {"]]) {
    const body = block(file, selector);
    assert.match(body, /background: var\(--surface-raised\);/, selector);
    assert.match(body, /color: var\(--text\);/, selector);
    assert.match(body, /border: 1px solid var\(--border\);/, selector);
  }
  // Round 2: notes & letters' toast is a wine pill with cream words by day, the raised surface at night.
  assert.match(block("src/world/mail/Mail.css", ".mail-toast {"), /background: var\(--text\);\s*color: var\(--base-bg\);/);
  assert.match(text("src/world/mail/Mail.css"), /:root\[data-scheme="dark"\] \.mail-toast \{ background: var\(--surface-raised\); color: var\(--text\); \}/);
  assert.match(block("src/world/chat/Chat.css", ".chat__toast {"), /background: var\(--chat-menu\);[\s\S]*color: var\(--chat-menu-ink\);/, "the chat's toast: its look's raised menu colour");
  assert.match(block("src/world/chat/theme/sheet.css", ".look-toast {"), /background: var\(--sheet-bg\);/);
  assert.match(block("src/styles/strawpage.css", ":root .birthday-stamps > span {"), /background: var\(--mat-ruby\);[\s\S]*color: var\(--mat-ruby-ink\);/);
  assert.match(text("src/shrine/ProfilePage.css"), /\.profile-stamps span \{[^}]*background: var\(--mat-ruby\);/);
});
