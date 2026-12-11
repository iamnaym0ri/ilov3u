// Parisienne is the unmodified OFL release everywhere: the site loads @fontsource/parisienne's own
// files, and every copy in the iPhone extensions is the upstream google/fonts TTF at a pinned commit,
// byte for byte, with the upstream OFL.txt beside it (scripts/make-ios-fonts.mjs). No other
// Parisienne file is in the repository.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import * as fontkit from "fontkit";
import { COPIES, UPSTREAM, UPSTREAM_COMMIT, sha256 } from "./make-ios-fonts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const tracked = spawnSync("git", ["ls-files", "-z"], { cwd: root }).stdout.toString().split("\0").filter(Boolean);

test("The site loads Parisienne from @fontsource/parisienne, and Allura stays", () => {
  const css = fs.readFileSync(path.join(root, "src/styles/fonts.css"), "utf8");
  assert.match(css, /@import "@fontsource\/parisienne\/400\.css";/);
  assert.doesNotMatch(css, /url\([^)]*parisienne[^)]*\)/i, "no Parisienne @font-face of our own");
  assert.equal(tracked.filter((f) => f.startsWith("public/") && /parisienne/i.test(f)).length, 0, "no Parisienne file in public/");
  assert(tracked.includes("public/fonts/allura-400.woff2"));
});

test("The upstream files are pinned to one google/fonts commit", () => {
  assert.match(UPSTREAM_COMMIT, /^[0-9a-f]{40}$/);
  for (const [name, file] of Object.entries({ "Parisienne-Regular.ttf": UPSTREAM.font, "OFL.txt": UPSTREAM.licence })) {
    assert.equal(file.url, `https://raw.githubusercontent.com/google/fonts/${UPSTREAM_COMMIT}/ofl/parisienne/${name}`);
    assert.match(file.sha256, /^[0-9a-f]{64}$/);
  }
});

test("Every iPhone copy of Parisienne is the upstream font, byte for byte, with the upstream licence", () => {
  const fonts = COPIES.map((copy) => fs.readFileSync(path.join(root, copy.font)));
  for (const [i, copy] of COPIES.entries()) {
    assert.equal(sha256(fonts[i]), UPSTREAM.font.sha256, `${copy.font} is the pinned upstream file (npm run ios:fonts)`);
    assert.equal(sha256(fs.readFileSync(path.join(root, copy.licence))), UPSTREAM.licence.sha256, `${copy.licence} is the upstream OFL.txt`);
  }
  const parsed = fontkit.create(fonts[0]);
  assert.equal(parsed.postscriptName, "Parisienne-Regular", "the font's own name: unmodified");
  assert.equal(parsed.familyName, "Parisienne");
  assert.match(fs.readFileSync(path.join(root, COPIES[0].licence), "utf8"), /Reserved Font Names? "Parisienne"/);
  // Any other font file in the repository that says it is Parisienne must be one of these copies,
  // and no renamed copy is left.
  for (const file of tracked.filter((f) => /\.(ttf|otf)$/i.test(f))) {
    const face = fontkit.create(fs.readFileSync(path.join(root, file)));
    if (/parisienne/i.test(`${face.familyName} ${face.postscriptName}`)) assert(COPIES.some((c) => c.font === file), `${file}: a Parisienne copy that isn't the upstream file`);
    assert.doesNotMatch(`${face.familyName} ${face.postscriptName}`, /NotesWidget ?Script/i, `${file}: the renamed copy is gone`);
  }
});
