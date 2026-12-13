// The chat's themes and bubble designs (src/world/chat/theme): every theme × bubble
// combination keeps message text readable (WCAG AA, 4.5:1) on every colour its bubbles use,
// including each stop of a gradient, and every theme's header, composer, menus and quotes pass too.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { formatHex, interpolate, parse, wcagContrast } from "culori";

const read = (name) => readFileSync(new URL(`../src/world/chat/theme/${name}`, import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const rules = (css) =>
  css
    .split("}")
    .map((chunk) => chunk.split("{"))
    .filter((parts) => parts.length === 2)
    .map(([selector, body]) => ({
      selector: selector.trim(),
      decls: Object.fromEntries(
        body
          .split(";")
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => [line.slice(0, line.indexOf(":")).trim(), line.slice(line.indexOf(":") + 1).trim()]),
      ),
    }));

const themesCss = rules(read("themes.css"));
const bubblesCss = rules(read("bubbles.css"));
const { THEMES, BUBBLES } = await import("../src/world/chat/theme/list.js");

const themeVars = {};
// #259 U2: a day's look (iris, night, cloud) re-balances the first theme inside the chat; each is
// checked as its own theme ("lilac@iris"), over the first theme's other values. #289 B2: on a day
// without a feeling only, and rose has none (it's the palette: every Us check-in carries it).
const MOOD_LOOKS = ["iris", "night", "cloud"];
for (const { selector, decls } of themesCss) {
  const match = /\.chat\[data-theme="(\w+)"\]/.exec(selector);
  // #268 fix 1: the default look's dark values (":root[data-scheme=dark]") are a look of their own too.
  const mood = /:root\[data-mood="(\w+)"\]/.exec(selector)?.[1] ?? (/:root\[data-scheme="dark"\]/.test(selector) ? "dark" : undefined);
  const key = match && mood ? `${match[1]}@${mood}` : match?.[1];
  if (match) themeVars[key] = { ...(themeVars[key] ?? {}), ...decls };
}
for (const mood of [...MOOD_LOOKS, "dark"]) themeVars[`lilac@${mood}`] = { ...themeVars.lilac, ...themeVars[`lilac@${mood}`] };
const LOOKED = [...THEMES.map(({ key }) => key), ...MOOD_LOOKS.map((mood) => `lilac@${mood}`), "lilac@dark"];
const bubbleVars = {};
const comboVars = {};
const paint = {};
// Bubble designs are keyed on the message row (.msg[data-design="…"]): a row's own block
// sets its colours; a ":is(.chat, .chat-preview) … .bubble" rule may paint a gradient over them.
for (const { selector, decls } of bubblesCss) {
  const bubble = /\[data-design="(\w+)"\]/.exec(selector)?.[1];
  if (!bubble) continue;
  const theme = /\[data-theme="(\w+)"\]/.exec(selector)?.[1];
  const tail = selector.replace(/:is\((?:[^()]|\([^()]*\))*\)/g, "").trim();
  if (!/\.bubble/.test(tail)) {
    const vars = Object.fromEntries(Object.entries(decls).filter(([name]) => name.startsWith("--chat-")));
    if (theme) comboVars[`${theme}/${bubble}`] = { ...(comboVars[`${theme}/${bubble}`] ?? {}), ...vars };
    else bubbleVars[bubble] = { ...(bubbleVars[bubble] ?? {}), ...vars };
  } else if (/ \.bubble$/.test(tail) && decls["background-image"]) {
    const side = tail.includes("[data-mine]") ? "mine" : "theirs";
    paint[`${theme ?? "*"}/${bubble}/${side}`] = decls["background-image"].match(/#[0-9a-f]{3,8}\b/gi) ?? [];
  }
}

// The parser really found what it checks (a guard against a test that passes on nothing).
assert.equal(Object.keys(themeVars).length, THEMES.length + MOOD_LOOKS.length + 1);
assert.equal(themeVars["lilac@dark"]?.["--chat-bg"], "#201019", "the default look's dark values were read");
assert.equal(themeVars.lilac["--chat-bg"], "#fdf3f8", "and kept apart from its light ones");
for (const key of ["*/kawaii/mine", "*/kawaii/theirs", "*/fairy/mine", "*/lovey/mine", "*/melody/mine", "*/jelly/mine"]) assert(paint[key]?.length >= 2, key);
assert.equal(bubbleVars.ribbon?.["--chat-mine-ink"], "#561b3a");
assert(BUBBLES.length >= 14, "five new bubble designs");
assert.equal(comboVars["dark/paper"]?.["--chat-theirs"], "#2c2620");

const solid = (value) => {
  const color = parse(value);
  assert(color, `not a colour: ${value}`);
  return color;
};
/** A see-through colour as it shows over `under` (the bar and menus sit over the chat). */
const over = (value, under) => {
  const color = solid(value);
  if (color.alpha === undefined || color.alpha >= 1) return formatHex(color);
  return formatHex(interpolate([solid(under), { ...color, alpha: 1 }], "rgb")(color.alpha));
};
/** `amount` of a colour mixed into another (CSS color-mix in srgb). */
const mix = (value, amount, into) => formatHex(interpolate([solid(into), solid(value)], "rgb")(amount));
const ratio = (a, b) => wcagContrast(solid(a), solid(b));

test("Every theme defines the whole palette the chat takes", () => {
  const contract = ["--chat-active", "--chat-sleep", "--chat-active-ink", "--chat-sleep-ink", "--chat-danger", "--chat-bg", "--chat-ink", "--chat-meta", "--chat-line", "--chat-accent", "--chat-accent-ink", "--chat-mine", "--chat-mine-ink", "--chat-theirs", "--chat-theirs-ink", "--chat-bar", "--chat-bar-ink", "--chat-field", "--chat-field-ink", "--chat-menu", "--chat-menu-ink", "--chat-reply"];
  assert(THEMES.length >= 6);
  for (const key of ["white", "cream", "dark", "love", "lilac"]) assert(THEMES.some((theme) => theme.key === key), key);
  for (const { key } of THEMES) for (const name of contract) assert(themeVars[key]?.[name], `${key} is missing ${name}`);
});

test("Header, composer, menus, quotes and the background's own words pass WCAG AA in every theme", () => {
  const failures = [];
  for (const key of LOOKED) {
    const raw = themeVars[key];
    const v = { ...raw, "--chat-bar": over(raw["--chat-bar"], raw["--chat-bg"]), "--chat-menu": over(raw["--chat-menu"], raw["--chat-bg"]) };
    // A quote in the composer: a little of the reply colour behind the words.
    v["--chat-quote"] = mix(v["--chat-reply"], 0.14, v["--chat-bar"]);
    const pairs = [
      ["bg", "ink", 4.5],
      ["bg", "meta", 4.5],
      ["bar", "bar-ink", 4.5],
      ["bar", "meta", 4.5],
      ["bar", "accent", 3],
      ["bar", "active", 3],
      ["bar", "sleep", 3],
      ["bar", "active-ink", 4.5],
      ["bar", "sleep-ink", 4.5],
      ["field", "field-ink", 4.5],
      ["field", "meta", 3],
      ["menu", "menu-ink", 4.5],
      ["menu", "meta", 4.5],
      ["accent", "accent-ink", 4.5],
      ["quote", "meta", 4.5],
      ["quote", "ink", 4.5],
      ["menu", "danger", 4.5],
      ["ink", "bg", 4.5],
      ["mine", "mine-ink", 4.5],
      ["theirs", "theirs-ink", 4.5],
    ];
    for (const [back, front, need] of pairs) {
      const got = ratio(v[`--chat-${back}`], v[`--chat-${front}`]);
      if (got < need) failures.push(`${key}: ${front} on ${back} is ${got.toFixed(2)}:1 (needs ${need})`);
    }
  }
  assert.deepEqual(failures, []);
});

test("Every theme × bubble design keeps message text at WCAG AA on every colour its bubbles use", () => {
  const failures = [];
  let checked = 0;
  // In dark, the default look meets every bubble design too (#268 fix 1).
  for (const theme of [...THEMES.map(({ key }) => key), "lilac@dark"])
    for (const { key: bubble } of BUBBLES) {
      const v = { ...themeVars[theme], ...(bubbleVars[bubble] ?? {}), ...(comboVars[`${theme}/${bubble}`] ?? {}) };
      for (const side of ["mine", "theirs"]) v[`--chat-${side}`] = over(v[`--chat-${side}`], v["--chat-bg"]);
      for (const side of ["mine", "theirs"]) {
        const ink = v[`--chat-${side}-ink`];
        const backs = [v[`--chat-${side}`], ...(paint[`${theme}/${bubble}/${side}`] ?? paint[`*/${bubble}/${side}`] ?? [])];
        for (const back of backs) {
          checked++;
          const got = ratio(back, ink);
          if (got < 4.5) failures.push(`${theme} × ${bubble} (${side}): ${ink} on ${back} is ${got.toFixed(2)}:1`);
        }
      }
    }
  assert.deepEqual(failures, []);
  assert(checked >= THEMES.length * BUBBLES.length * 2);
});

test("A look's attributes: partner A's photo, a wallpaper, and anything unknown falls back to the theme's own", async () => {
  const { chatLook } = await import("../src/world/chat/theme/list.js");
  const photo = chatLook({ theme: "dark", bubble: "gothic", background: "photo", backgroundUrl: "media:0e7e0000-0000-4000-8000-000000000001", photo: { x: 20, y: 80, zoom: 9, dim: 0.5, blur: 4 } });
  assert.deepEqual([photo["data-theme"], photo["data-bubble"], photo["data-background"]], ["dark", "gothic", "photo"]);
  assert.equal(photo.style["--photo-zoom"], "3", "zoom is clamped");
  assert.equal(photo.style["--photo-x"], "20%");
  assert.equal(chatLook({ background: "photo" })["data-background"], "theme", "no photo yet");
  assert.deepEqual([chatLook({ theme: "neon", bubble: "x", background: "lava" })["data-theme"], chatLook({ background: "lava" })["data-background"]], ["lilac", "theme"]);
});

test("Each keeps one look item (phase 5b): the newest of each person's wins, and the partner's says how their messages are drawn", async () => {
  const { foldLooks, lookFrom, prefsFrom } = await import("../src/lib/chatLook.js");
  const { chatLook, customStyle, inkOn } = await import("../src/world/chat/theme/list.js");
  const { soundNotes } = await import("../src/world/chat/theme/sounds.js");
  const look = (id, mine, body, state = "open") => ({ id, kind: "look", mine, state, body, updatedAt: 1 });
  const items = [
    look("old", true, { theme: "dark", setAt: 1 }),
    look("mine", true, { theme: "cream", bubble: "cloud", font: "handwritten", sound: "chime", background: "photo", wallpaper: "media:0e7e0000-0000-4000-8000-000000000002", setAt: 5 }),
    look("theirs", false, { theme: "dark", bubble: "gothic", typing: "paws", font: "pixel", sound: "bell", setAt: 3 }),
    look("gone", false, { theme: "white", setAt: 9 }, "deleted"),
    { id: "x", kind: "pin", mine: false, state: "open", body: { setAt: 99 } },
  ];
  const both = foldLooks(items);
  assert.deepEqual([both.mine.id, both.theirs.id], ["mine", "theirs"]);
  const prefs = prefsFrom(both, { pin: "x" });
  assert.deepEqual([prefs.theme, prefs.bubble, prefs.font, prefs.sound, prefs.background, prefs.backgroundUrl], ["cream", "cloud", "handwritten", "chime", "photo", "media:0e7e0000-0000-4000-8000-000000000002"]);
  assert.deepEqual(prefs.theirs, { bubble: "gothic", typing: "paws", font: "pixel" }, "their sound stays theirs; with no shared change on either side, the theme is mine");
  assert.deepEqual(prefs.lock, { pin: "x" }, "the lock comes from this phone");
  assert.equal(lookFrom({ background: "photo", wallpaper: "https://example.invalid/x.jpg" }).background, "theme", "a wallpaper is only ever their own sealed photo");
  assert.equal(lookFrom(null).theme, "lilac");
  const drawn = chatLook(prefs);
  assert.deepEqual([drawn["data-font"], drawn["data-font-theirs"], drawn["data-bubble-theirs"]], ["handwritten", "pixel", "gothic"]);
  assert.equal(chatLook({ font: "comic-sans" })["data-font"], "default");
  // A theme of their own colours: kept to hex, ink chosen to read on each.
  const custom = chatLook({ theme: "custom", custom: { paper: "#101820", mine: "#FFD1E8", theirs: "url(x)" } });
  assert.equal(custom["data-theme"], "lilac");
  assert.equal(custom["data-custom"], "");
  // (Setup 2j: the inks and the starting colours are the v3 palette's: plum, its pink-white, the page.)
  assert.deepEqual([custom.style["--chat-bg"], custom.style["--chat-ink"], custom.style["--chat-mine"], custom.style["--chat-mine-ink"], custom.style["--chat-theirs"]], ["#101820", "#fff2f8", "#ffd1e8", "#4e1b38", "#ffffff"]);
  assert.equal(customStyle(undefined)["--chat-bg"], "#fdf3f8");
  for (const hex of ["#000000", "#ffffff", "#8a4f9e", "#f6eefa", "#fdf3f8", "#fce3ee", "#943569"]) assert.ok(wcagContrast(hex, inkOn(hex)) >= 4.5, `ink on ${hex}`);
  // The sounds are notes, drawn on the phone: none of them a file.
  assert.ok(soundNotes("chime").length > 0);
  assert.deepEqual(soundNotes("none"), []);
  assert.deepEqual(soundNotes("unknown"), soundNotes("default"));
});

test("Saving a look sends this person's first look item, then edits it forward; the preview's stand-in is never edited", async () => {
  const { saveLook, previewLook, LOCAL_LOOK, lookKey } = await import("../src/lib/chatLook.js");
  const store = [{ id: "theirs", kind: "look", mine: false, state: "open", body: { theme: "dark", setAt: 1 } }];
  const calls = [];
  const core = {
    items: async () => store.map((item) => ({ ...item, body: { ...item.body } })),
    send: async (kind, body) => (calls.push(["send", kind]), store.push({ id: `mine-${store.length}`, kind, mine: true, state: "open", body }), `mine-${store.length - 1}`),
    edit: async (id, body) => {
      calls.push(["edit", id]);
      const item = store.find((i) => i.id === id);
      if (!item) throw new Error("Not found");
      item.body = body;
    },
    delete: async (id) => calls.push(["delete", id]),
  };
  // The sheet previews first: a stand-in in the cache, which the save must not edit.
  const cache = new Map([[JSON.stringify(lookKey), await core.items()]]);
  const queryClient = { setQueryData: (key, update) => cache.set(JSON.stringify(key), typeof update === "function" ? update(cache.get(JSON.stringify(key))) : update) };
  previewLook(queryClient, { theme: "cream" });
  assert.ok(cache.get(JSON.stringify(lookKey)).some((item) => item.id === LOCAL_LOOK));
  const first = await saveLook(core, { theme: "cream" });
  assert.deepEqual(calls, [["send", "look"]], "the first look is sent, not an edit of the stand-in");
  assert.equal(first.items.find((item) => item.id === first.id).body.theme, "cream");
  const second = await saveLook(core, { bubble: "paper", backgroundUrl: "media:0e7e0000-0000-4000-8000-000000000003" });
  assert.deepEqual(calls.at(-1), ["edit", first.id], "then edited forward");
  assert.equal(second.id, first.id);
  const body = store.find((item) => item.id === first.id).body;
  assert.deepEqual([body.theme, body.bubble, body.wallpaper, "backgroundUrl" in body], ["cream", "paper", "media:0e7e0000-0000-4000-8000-000000000003", false]);
  assert.equal(store.find((item) => item.id === "theirs").body.theme, "dark", "the partner's look is never touched");
  // A new wallpaper: the old photo's item goes.
  await saveLook(core, { backgroundUrl: null, background: "theme" });
  assert.deepEqual(calls.at(-1), ["delete", "0e7e0000-0000-4000-8000-000000000003"]);
});

test("lists/68: either of them changes the theme or background for both; bubbles, typing, font and sound stay each their own", async () => {
  const { foldLooks, prefsFrom, saveLook, previewLook, lookKey, sharedOf } = await import("../src/lib/chatLook.js");
  const look = (id, mine, body) => ({ id, kind: "look", mine, state: "open", body, updatedAt: 1 });
  const theirPhoto = "media:0e7e0000-0000-4000-8000-0000000000aa";
  // They picked the theme and their photo last; I picked my bubbles after that (no shared change).
  const store = [
    look("theirs", false, { theme: "quilt", background: "photo", wallpaper: theirPhoto, bubble: "lace", typing: "yarn", setAt: 5, sharedAt: 5 }),
    look("mine", true, { theme: "cream", background: "hearts", bubble: "gingham", typing: "dots", font: "rounded", sound: "chime", setAt: 9, sharedAt: 2 }),
  ];
  const prefs = prefsFrom(foldLooks(store));
  assert.deepEqual([prefs.theme, prefs.background, prefs.backgroundUrl], ["quilt", "photo", theirPhoto], "the newer shared change is both phones' theme and background");
  assert.deepEqual([prefs.bubble, prefs.typing, prefs.font, prefs.sound], ["gingham", "dots", "rounded", "chime"], "mine stay mine");
  assert.deepEqual(prefs.theirs, { bubble: "lace", typing: "yarn", font: "default" });
  assert.equal(sharedOf(foldLooks(store)).id, "theirs");

  const calls = [];
  const core = {
    items: async () => store.map((item) => ({ ...item, body: { ...item.body } })),
    send: async () => assert.fail("mine exists"),
    edit: async (id, body) => (calls.push(["edit", id]), (store.find((i) => i.id === id).body = body)),
    delete: async (id) => calls.push(["delete", id]),
  };
  // A bubble change of mine leaves the shared set where it is.
  await saveLook(core, { bubble: "airmail" });
  assert.equal(prefsFrom(foldLooks(store)).theme, "quilt");
  // A theme change of mine carries their background along and becomes the shared one; their photo is never deleted by me.
  await saveLook(core, { theme: "linen" });
  const now = prefsFrom(foldLooks(store));
  assert.deepEqual([now.theme, now.background, now.backgroundUrl, now.bubble], ["linen", "photo", theirPhoto, "airmail"]);
  await saveLook(core, { background: "theme", backgroundUrl: null });
  assert.ok(!calls.some(([what, id]) => what === "delete" && theirPhoto.endsWith(id)), "their photo is theirs to remove");
  assert.equal(prefsFrom(foldLooks(store)).background, "theme");
  assert.equal(store.find((i) => i.id === "theirs").body.theme, "quilt", "their item is never edited");

  // The sheet's preview of a shared change redraws with the whole shared set.
  const cache = new Map([[JSON.stringify(lookKey), store.map((item) => ({ ...item, body: { ...item.body } }))]]);
  previewLook({ setQueryData: (key, update) => cache.set(JSON.stringify(key), update(cache.get(JSON.stringify(key)))) }, { theme: "denim" });
  const shown = prefsFrom(foldLooks(cache.get(JSON.stringify(lookKey))));
  assert.deepEqual([shown.theme, shown.background], ["denim", "theme"]);
});

test("#259 U2: chosen looks keep their own palettes; only the first theme is the app's palette", () => {
  // White and dark are back on their own accents (2j had moved them onto the palette's plum-rose).
  assert.equal(themeVars.white["--chat-accent"], "#6e46a0");
  assert.equal(themeVars.dark["--chat-mine"], "#6a478c");
  assert.deepEqual(THEMES.find((t) => t.key === "white").swatch, ["#ffffff", "#6e46a0", "#f1f0f4"]);
  // The day's looks each have their own accent and paper inside the chat, white bubbles for theirs.
  const accents = new Set(MOOD_LOOKS.map((mood) => themeVars[`lilac@${mood}`]["--chat-accent"]));
  assert.equal(accents.size, 3);
  assert.doesNotMatch(read("themes.css"), /data-mood="rose"/, "rose is the palette itself (#289 B2)");
  for (const mood of MOOD_LOOKS) {
    assert.notEqual(themeVars[`lilac@${mood}`]["--chat-bg"], themeVars.lilac["--chat-bg"], mood);
    assert.equal(themeVars[`lilac@${mood}`]["--chat-theirs"], "#ffffff", mood);
  }
});

test("The default look (#268 fixes 1, 2; #270): a flat bg, the header on that same bg, and a dark set that follows the app", () => {
  for (const key of ["lilac", "lilac@dark"]) {
    const v = themeVars[key];
    assert.match(v["--chat-backdrop"], /^#[0-9a-f]{6}$/i, `${key}: a flat background, no gradient`);
    assert.equal(v["--chat-backdrop"], v["--chat-bg"], `${key}: the background is the bg`);
    assert.equal(v["--chat-bar"], v["--chat-bg"], `${key}: the header sits on the same clean bg`);
  }
  const dark = themeVars["lilac@dark"];
  for (const name of ["--chat-bg", "--chat-ink", "--chat-mine", "--chat-theirs", "--chat-field", "--chat-menu"]) assert.notEqual(dark[name], themeVars.lilac[name], `${name} changes in dark`);
  const css = read("themes.css");
  assert.ok(css.lastIndexOf(':root[data-scheme="dark"] .chat[data-theme="lilac"]') > css.lastIndexOf(':root[data-mood="cloud"]'), "dark comes after the day's looks");
  // and the day's looks never match in dark (#289 B2: their :not() made them one step more specific).
  for (const mood of MOOD_LOOKS) assert.ok(css.includes(`:root[data-mood="${mood}"]:not([data-feeling], [data-scheme="dark"]) .chat[data-theme="lilac"]`), mood);
});
