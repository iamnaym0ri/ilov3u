// #289 part B: the fixes after build 3's sheets. B1 every one of the 16 feelings tints from its own
// feel-X-glow (grumpy tinted nothing: the tint read the corner's 8 older feelings); B2 the looks
// preview and the header lab take the chat's own tokens, and mine stays pale; B3 the page runs behind
// the clock on every tab; B4 a paper that stays light in dark keeps the paper's inks; the signals in
// the shrine's glance card and in the widgets screen are drawn, never emoji.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { US_FEELINGS, OLD_FEELING, feelingTint } from "../shared/feelings.js";
import { describeCheckin, todayBody } from "../shared/checkin.js";
import { contrast, distance, mix, luminance } from "./lib/oklch.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (path) => readFileSync(join(root, path), "utf8");
const noComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, "");

// The palette's base values, light and dark (src/styles/palette.css, made from brand/theme).
const palette = noComments(read("src/styles/palette.css"));
const darkAt = palette.indexOf(':root[data-scheme="dark"]');
const baseOf = (text) => Object.fromEntries([...text.matchAll(/--base-([\w-]+):\s*(#[0-9a-f]{6})\b/gi)].map((m) => [m[1], m[2].toLowerCase()]));
const BASE = { light: baseOf(palette.slice(0, darkAt)), dark: { ...baseOf(palette.slice(0, darkAt)), ...baseOf(palette.slice(darkAt, palette.indexOf("}", darkAt))) } };
const MOOD = Number(/--mood:\s*(\d+)%/.exec(palette)[1]);

// The chat's default look, light and dark (themes.css: plain hex), whose inks sit on the tinted tokens.
const themes = noComments(read("src/world/chat/theme/themes.css"));
const blockAfter = (text, selector) => {
  const at = text.indexOf(selector);
  assert.ok(at >= 0, selector);
  const open = text.indexOf("{", at);
  return Object.fromEntries([...text.slice(open + 1, text.indexOf("}", open)).matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
};
const LOOK = {
  light: blockAfter(themes, '\n.chat[data-theme="lilac"],'),
  dark: blockAfter(themes, ':root[data-scheme="dark"] .chat[data-theme="lilac"],'),
};

test("B1 the tint key is one of the 16 for every feeling, and an older corner key takes its nearest", () => {
  assert.equal(US_FEELINGS.length, 16);
  for (const { key } of US_FEELINGS) assert.equal(feelingTint(key), key, key);
  for (const [old, now] of Object.entries(OLD_FEELING)) assert.equal(feelingTint(old), now, old);
  for (const old of ["happy", "excited", "sad", "anxious"]) assert.equal(feelingTint(old), old);
  assert.equal(feelingTint(null), null);
  assert.equal(feelingTint("nope"), null);
});

test("B1 a feeling set from the Us tab reaches <html data-feeling> (grumpy did not: the old 8 had no grumpy)", () => {
  for (const { key } of US_FEELINGS) {
    const body = todayBody({ feeling: key }, { day: "2026-12-13", zone: "UTC", now: Date.UTC(2026, 11, 13, 9) });
    const current = describeCheckin("2026-12-13", { mood: body }).current;
    assert.equal(feelingTint(current.usFeeling), key, key);
  }
  // Before #289 the attribute was current.feeling?.key: the corner's 8, so 12 of the 16 set nothing.
  const grumpy = describeCheckin("2026-12-13", { mood: todayBody({ feeling: "grumpy" }, { day: "2026-12-13", zone: "UTC" }) }).current;
  assert.equal(grumpy.feeling, null);
  const style = read("src/shared/DailyStyle.jsx");
  assert.match(style, /const feelingKey = feelingTint\(editing && preview \? preview\.feeling : current\?\.usFeeling\);/);
  assert.match(style, /apply\("feeling", feelingKey\);/);
});

test("B1 each of the 16 sets its own glow, once, and has a glow in light and in dark", () => {
  const daily = noComments(read("src/styles/daily-style.css"));
  for (const { key } of US_FEELINGS) {
    const blocks = [...daily.matchAll(new RegExp(`:root\\[data-feeling="${key}"\\]\\s*\\{([^}]*)\\}`, "g"))];
    assert.equal(blocks.length, 1, `one block for ${key}`);
    assert.match(blocks[0][1], new RegExp(`--feeling: var\\(--base-feel-${key}-glow\\);`), key);
    for (const scheme of ["light", "dark"]) assert.ok(BASE[scheme][`feel-${key}-glow`], `${key} glow in ${scheme}`);
  }
  // No block is left on a key the attribute can no longer have.
  for (const old of Object.keys(OLD_FEELING)) assert.doesNotMatch(daily, new RegExp(`data-feeling="${old}"`));
  assert.doesNotMatch(read("src/shared/play/PlayfulWorld.css"), /data-feeling="(content|angry|overwhelmed|playful)"/);
});

test("B1 every feeling tints the chat in light and in dark, each its own way, and the chat's inks stay readable", () => {
  for (const scheme of ["light", "dark"]) {
    const base = BASE[scheme];
    const seen = new Map();
    for (const { key } of US_FEELINGS) {
      const glow = base[`feel-${key}-glow`];
      const bg = mix(base.bg, glow, MOOD);
      const mine = mix(base["bubble-mine"], glow, MOOD);
      const theirs = mix(base["bubble-theirs"], glow, MOOD / 2);
      const field = mix(base["input-bg"], glow, MOOD / 2);
      // A tint you can see (grumpy's sheet: #fdf4f9 against the default #fef3f9, nothing).
      assert.ok(distance(bg, base.bg) > 0.012, `${scheme} ${key}: bg ${bg} vs ${base.bg} (${distance(bg, base.bg).toFixed(4)})`);
      assert.ok(distance(mine, base["bubble-mine"]) > 0.012, `${scheme} ${key}: mine`);
      assert.ok(!seen.has(bg), `${scheme} ${key} tints like ${seen.get(bg)}`);
      seen.set(bg, key);
      // Mine stays pale in light (#289 B2: never the old dark plum with white words).
      if (scheme === "light") assert.ok(luminance(mine) > 0.6, `${key}: mine ${mine} is pale`);
      const ink = LOOK[scheme];
      for (const [fg, on] of [
        [ink["--chat-ink"], bg],
        [ink["--chat-meta"], bg],
        [ink["--chat-mine-ink"], mine],
        [ink["--chat-theirs-ink"], theirs],
        [ink["--chat-field-ink"], field],
        [ink["--chat-bar-ink"], bg],
      ]) {
        assert.ok(contrast(fg, on) >= 4.5, `${scheme} ${key}: ${fg} on ${on} = ${contrast(fg, on).toFixed(2)}`);
      }
    }
  }
});

test("B2 the chat, the looks preview and the header lab take the same tinted tokens", () => {
  const tint = noComments(read("src/world/chat/theme/tint.css"));
  const rule = /:root:is\(\[data-mood\], \[data-feeling\]\) :is\(\.chat, \.chat-preview, \.chat-themed\)\[data-theme="lilac"\] \{([^}]*)\}/.exec(tint);
  assert.ok(rule, "one rule for all three");
  const want = { "--chat-bg": "var(--bg)", "--chat-backdrop": "var(--bg)", "--chat-bar": "var(--bg)", "--chat-mine": "var(--bubble-mine)", "--chat-theirs": "var(--bubble-theirs)", "--chat-field": "var(--input-bg)" };
  for (const [name, value] of Object.entries(want)) assert.match(rule[1], new RegExp(`${name}: ${value.replace(/[()]/g, "\\$&")};`), name);
  // The palette mixes those three from the feeling (mine at the full 14%, theirs and the field at half).
  assert.match(palette, /--bubble-mine: color-mix\(in oklch, var\(--base-bubble-mine\), var\(--feeling, var\(--base-bubble-mine\)\) var\(--mood\)\);/);
  // The header lab's frames are .chat-themed; the looks sheet's preview is .chat-preview.
  assert.match(read("src/world/chat/HeaderLab.jsx"), /className="chat-themed header-lab__chat" data-theme=\{theme\}/);
  // No rose block: rose is the colour every Us check-in carries, and its plum bubbles were the
  // "old mood mapping". The other day's looks apply only without a feeling, and never in dark.
  assert.doesNotMatch(themes, /data-mood="rose"/);
  for (const mood of ["iris", "night", "cloud"]) {
    assert.match(themes, new RegExp(`:root\\[data-mood="${mood}"\\]:not\\(\\[data-feeling\\], \\[data-scheme="dark"\\]\\) \\.chat\\[data-theme="lilac"\\],\\n:root\\[data-mood="${mood}"\\]:not\\(\\[data-feeling\\], \\[data-scheme="dark"\\]\\) :is\\(\\.chat-preview, \\.chat-themed\\)\\[data-theme="lilac"\\] \\{`), mood);
  }
});

test("B3 the strip behind the clock is clear at the top of every page and frosts in the page's colour once scrolled", () => {
  const shell = noComments(read("src/styles/app-shell.css"));
  const strip = /\n\.app-topbar-strip \{([^}]*)\}/.exec(shell)?.[1] ?? "";
  assert.match(strip, /background: transparent;/);
  assert.doesNotMatch(strip, /backdrop-filter/);
  assert.match(shell, /\.app-topbar-strip\[data-scrolled\] \{\s*background: color-mix\(in srgb, var\(--header-bg\) 92%, transparent\);/);
  // No page colours a strip to match any more (Us and the labs had their own).
  assert.doesNotMatch(shell, /body:has\([^)]*\) \.app-topbar-strip/);
  const frame = read("src/shared/AppFrame.jsx");
  assert.match(frame, /const scrolled = window\.scrollY > 0;/);
  assert.match(frame, /<div className="app-topbar-strip" data-scrolled=\{state\.scrolled \|\| undefined\} aria-hidden="true" \/>/);
  // The page's own background runs up behind the clock: #root's layer and Us's are fixed at inset 0.
  assert.match(noComments(read("src/styles/daily-style.css")), /#root::before, #root::after \{ content: ""; position: fixed; inset: 0;/);
  assert.match(read("src/world/me/us/us.css"), /\.us-home::before \{\s*content: "";\s*position: fixed;\s*inset: 0;/);
});

// ---- B4: a scan of every stylesheet for a surface and its own ink that read badly in dark ----
const css = [];
(function walk(dir) {
  for (const name of readdirSync(join(root, dir))) {
    const path = join(dir, name);
    if (statSync(join(root, path)).isDirectory()) walk(path);
    else if (path.endsWith(".css") && !path.endsWith("palette.css")) css.push(path);
  }
})("src");
const rules = (text) => [...noComments(text).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim().replace(/\s+/g, " "), body: m[2] }));
const declsOf = (body) => Object.fromEntries([...body.matchAll(/(-{0,2}[a-zA-Z][\w-]*)\s*:\s*([^;]+);?/g)].map((m) => [m[1], m[2].trim()]));
const tokens = { light: {}, dark: {} };
for (const file of ["src/styles/palette.css", "src/styles/tokens.css", "src/styles/daily-style.css", "src/styles/world-design.css", "src/styles/app-shell.css"]) {
  for (const { selector, body } of rules(read(file))) {
    const vars = Object.fromEntries(Object.entries(declsOf(body)).filter(([name]) => name.startsWith("--")));
    if (/^(:root|html|html\.app-shell|:root, :root\[data-mood\])$/.test(selector)) Object.assign(tokens.light, vars);
    else if (selector === ':root[data-scheme="dark"]') Object.assign(tokens.dark, vars);
  }
}
tokens.dark = { ...tokens.light, ...tokens.dark };
const splitTop = (text) => {
  const out = [];
  let depth = 0;
  let cur = "";
  for (const ch of text) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      out.push(cur.trim());
      cur = "";
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
};
// A value's colour: var() followed, a color-mix's first colour, a gradient's first colour (a guard,
// not a renderer: it decides which surfaces count as light).
function colourOf(value, map, depth = 0) {
  if (!value || depth > 24) return null;
  value = value.trim();
  let m = /^var\((--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(value);
  if (m) return map[m[1]] != null ? colourOf(map[m[1]], map, depth + 1) : colourOf(m[2], map, depth + 1);
  m = /^color-mix\(in \w+,\s*(.+)\)$/.exec(value);
  if (m) return colourOf(splitTop(m[1])[0].replace(/\s+[\d.]+%$/, ""), map, depth + 1);
  if (/^#[0-9a-f]{3,8}$/i.test(value)) return value.length > 7 ? value.slice(0, 7) : value.length === 4 || value.length === 5 ? `#${[...value.slice(1, 4)].map((x) => x + x).join("")}` : value;
  m = /^rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(value);
  if (m) return `#${[m[1], m[2], m[3]].map((x) => Number(x).toString(16).padStart(2, "0")).join("")}`;
  if (value === "white" || value === "#fff") return "#ffffff";
  if (/gradient\(|,/.test(value)) {
    for (const part of splitTop(value.replace(/^(?:repeating-)?(?:linear|radial)-gradient\(/, "").replace(/\)$/, ""))) {
      const found = colourOf(part.replace(/\s+[\d.]+(px|%)?(\s+[\d.]+(px|%)?)?$/, ""), map, depth + 1);
      if (found) return found;
    }
  }
  const inner = /var\((--[\w-]+)/.exec(value);
  return inner ? colourOf(`var(${inner[1]})`, map, depth + 1) : null;
}
// The dark-only blocks in daily-style.css that give surfaces their inks back (#289 B4).
const fixes = [];
for (const { selector, body } of rules(read("src/styles/daily-style.css"))) {
  const m = /^:root\[data-scheme="dark"\] (?::is\((.*)\)|(.*))$/.exec(selector);
  if (m) fixes.push({ list: splitTop(m[1] ?? m[2]).map((s) => s.replace(/\s+/g, " ")), decls: declsOf(body) });
}
function scanDark({ withFixes }) {
  const found = [];
  for (const file of css) {
    for (const { selector, body } of rules(read(file))) {
      if (/^@|data-scheme=|\[data-theme=|\[data-look=|\[data-design=/.test(selector)) continue; // chosen chat looks keep their own palettes
      const own = declsOf(body);
      let bgValue = own["background-color"] ?? own.background;
      let fgValue = own.color;
      if (!bgValue || !fgValue) continue;
      const local = Object.fromEntries(Object.entries(own).filter(([name]) => name.startsWith("--")));
      let darkMap = { ...tokens.dark, ...local };
      if (withFixes) {
        for (const fix of fixes) {
          if (!splitTop(selector).some((one) => fix.list.includes(one))) continue;
          darkMap = { ...darkMap, ...Object.fromEntries(Object.entries(fix.decls).filter(([name]) => name.startsWith("--"))) };
          if (fix.decls.color) fgValue = fix.decls.color;
          if (fix.decls.background) bgValue = fix.decls.background;
        }
      }
      const lightMap = { ...tokens.light, ...local };
      const [lb, lf, db, df] = [colourOf(bgValue, lightMap), colourOf(own.color, lightMap), colourOf(bgValue, darkMap), colourOf(fgValue, darkMap)];
      if (!lb || !lf || !db || !df) continue;
      // Readable in light, unreadable in dark, for one of the two reasons below.
      if (contrast(lb, lf) < 4.5 || contrast(db, df) >= 4.5) continue;
      const paper = lb === db && luminance(db) > 0.45 && colourOf(own.color, tokens.light) !== colourOf(own.color, tokens.dark); // stays light, ink flips
      const fixedInk = lb !== db && luminance(db) < 0.2 && lf === colourOf(own.color, { ...tokens.dark, ...local }); // goes dark, ink doesn't
      if (paper || fixedInk) found.push(`${file} ${selector} ${db}/${df} ${contrast(db, df).toFixed(2)}`);
    }
  }
  return found;
}

test("B4 the scan really finds the doodle card's kind of surface (before the fixes)", () => {
  const before = scanDark({ withFixes: false });
  assert.ok(before.some((line) => line.includes("src/world/play/PlaySection.css .play-doodle__open ")), "the doodle card");
  assert.ok(before.length >= 30, `${before.length} surfaces`);
});

test("B4 in dark, every paper that stays light keeps the paper's inks, and no surface that goes dark keeps a dark ink", () => {
  assert.deepEqual(scanDark({ withFixes: true }), []);
  // The paper inks are the light scheme's own, fixed.
  const daily = noComments(read("src/styles/daily-style.css"));
  assert.equal(/--paper-ink: (#\w+);/.exec(daily)[1], BASE.light.text);
  assert.equal(/--paper-ink-muted: (#\w+);/.exec(daily)[1], BASE.light["text-muted"]);
  assert.equal(/--paper-ink-accent: (#\w+);/.exec(daily)[1], BASE.light["primary-ink"]);
});

test("the signals in the shrine's glance card and the widgets screen are drawn, never emoji", () => {
  const glance = read("src/world/home/GlanceCard.jsx");
  assert.match(glance, /<SignalGlyph tap=\{tap\} size=\{15\} \/>/);
  assert.doesNotMatch(glance, /\.emoji/);
  assert.doesNotMatch(glance, /📷|🎙️|🎵|①|✦/u);
  const widgets = read("src/world/me/WidgetsScreen.jsx");
  assert.doesNotMatch(widgets, /tap\.emoji/);
  assert.equal((widgets.match(/<SignalIcon signal=\{tap\.key\}/g) ?? []).length, 2);
});
