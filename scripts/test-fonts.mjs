// #417: Parisienne is nobody's default in ilov3u. The site still loads @fontsource/parisienne's own
// files, for a shrine whose name font was saved as "script"; everywhere else a name is written in
// Allura, and words that were in a script are in our rounded font. The iPhone widgets carry Allura
// and M PLUS Rounded 1c Bold (scripts/make-ios-fonts.mjs), and no Parisienne file is in the
// repository. No name's font stack falls back to the system's cursive.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";
import { COPIES, SOURCES, expected, sha256, woffToSfnt } from "./make-ios-fonts.mjs";
import { FONTS, SHRINE_DEFAULTS } from "../shared/shrine.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tracked = spawnSync("git", ["ls-files", "-z"], { cwd: root }).stdout.toString().split("\0").filter(Boolean);
const read = (file) => fs.readFileSync(path.join(root, file));

test("The site loads Parisienne from @fontsource/parisienne, and Allura stays", () => {
  const css = read("src/styles/fonts.css").toString();
  assert.match(css, /@import "@fontsource\/parisienne\/400\.css";/);
  assert.doesNotMatch(css, /url\([^)]*parisienne[^)]*\)/i, "no Parisienne @font-face of our own");
  assert.equal(tracked.filter((f) => f.startsWith("public/") && /parisienne/i.test(f)).length, 0, "no Parisienne file in public/");
  assert(tracked.includes("public/fonts/allura-400.woff2"));
});

test("The shrine's name is in Allura unless a shrine saved the script", () => {
  assert.equal(SHRINE_DEFAULTS.font, "flourish");
  assert.equal(FONTS[0].key, "flourish");
  assert.equal(FONTS.find((f) => f.key === "flourish").free, true);
  assert.equal(FONTS.filter((f) => f.free).length, 3, "three free, as lists/71 has it");
  assert(FONTS.some((f) => f.key === "script"), "Parisienne stays in the list");
  const stage = read("src/shrine/stage/nameArt.css").toString();
  assert.match(stage, /\[data-font="script"\] \{ --shrine-names: "Parisienne"/);
  assert.match(read("src/shrine/shrine.css").toString(), /--shrine-names: "Allura"/);
});

test("Parisienne is only a script somebody chose: the shrine's name, the chat's messages and names (round 6)", () => {
  const css = tracked.filter((f) => f.startsWith("src/") && f.endsWith(".css"));
  const uses = [];
  for (const file of css) {
    const text = read(file).toString().replace(/\/\*[\s\S]*?\*\//g, "");
    for (const line of text.split("\n")) if (/"Parisienne"/.test(line)) uses.push(`${file}: ${line.trim()}`);
  }
  const chosen = (u) => u.startsWith("src/world/chat/theme/fonts.css: ") && /data-(font|header)="(script|party)"/.test(u);
  assert.equal(uses.filter(chosen).length, 3, "a message in script, one in party, their name in script");
  assert.deepEqual(uses.filter((u) => !chosen(u)).map((u) => u.replace(/^src\/shrine\/stage\/nameArt\.css: .*data-font="(\w+)".*$/, "$1")), ["script", "party"], "party falls back to it where iOS lacks its own");
});

test("No name's font falls back to the system's cursive", () => {
  for (const file of tracked.filter((f) => f.startsWith("src/") && f.endsWith(".css"))) {
    const text = read(file).toString().replace(/\/\*[\s\S]*?\*\//g, "");
    for (const line of text.split("\n")) {
      if (/"(Allura|Parisienne)"|--shrine-names/.test(line)) assert.doesNotMatch(line, /\bcursive\b/, `${file}: ${line.trim()}`);
    }
  }
});

test("The widgets' fonts are made from files in the repository, byte for byte", () => {
  for (const { file, bytes } of expected()) assert.equal(sha256(read(file)), sha256(bytes), `${file} (npm run ios:fonts)`);
  const plist = read("ios/App/Widgets/Widgets-Info.plist").toString();
  assert.match(plist, /<string>SignalsWidget-Allura-Regular\.ttf<\/string>/);
  assert.match(plist, /<string>SignalsWidget-Rounded-Bold\.ttf<\/string>/);
  assert.doesNotMatch(plist, /Parisienne/);
});

test("The rounded copy is the web font's own TrueType: every glyph and name kept", () => {
  const woff = fontkit.create(read(SOURCES.rounded.woff));
  const copy = fontkit.create(woffToSfnt(read(SOURCES.rounded.woff)));
  assert.equal(copy.postscriptName, woff.postscriptName);
  assert.equal(copy.numGlyphs, woff.numGlyphs);
  assert.equal(copy.layout("for you, always").advanceWidth, woff.layout("for you, always").advanceWidth);
  assert.match(read(COPIES.find((c) => c.face === "rounded").licence).toString(), /SIL Open Font License/);
  const allura = fontkit.create(read(COPIES.find((c) => c.face === "allura").font));
  assert.match(allura.familyName, /Allura/);
});

test("No Parisienne font file is left in the repository", () => {
  for (const file of tracked.filter((f) => /\.(ttf|otf)$/i.test(f))) {
    assert.doesNotMatch(file, /parisienne/i, file);
    const face = fontkit.create(read(file));
    assert.doesNotMatch(`${face.familyName} ${face.postscriptName}`, /parisienne/i, `${file} is a Parisienne`);
  }
});
