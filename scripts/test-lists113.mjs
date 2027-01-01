// #359 part 3: what was left of lists/113 (seq 350), on the screens.
// 1. the sign-in (a paused phone's words too) is pink to the top edge: no paper strip behind the clock;
// 2. the legal pages' list items have their marker, in the theme's colour, and stay a list for VoiceOver;
// 3. "The short version" ends with its text, not the `---` before the contents;
// 4. the report's choices are drawn: an empty ring, the theme's colour with a dot once picked;
// and on a paused phone "check again" is the main button, the sign-in behind "use another account".
// The pictures are the simulator run's (ILOV3U_FLOW_113=1, scripts/ios-flow.mjs).
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { legalPage } from "../src/lib/legalText.js";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");

test("1: the paper strip behind the clock leaves the sign-in alone", () => {
  const css = read("src/styles/in-app.css");
  assert.match(css, /html\.in-app body::before \{[\s\S]*?z-index: 2147482000;/, "the strip the other screens keep");
  // lists/126: the slow start's stand-in too (app-signin--blank), so no white strip over its ground.
  assert.match(css, /html\.in-app\[data-clear-top\] body::before \{\s*display: none;\s*\}/);
  assert.match(read("src/shared/opening/AppEntry.jsx"), /function Blank\(\) \{\s*useClearTop\(\);/);
  assert.match(read("src/world/onboarding/journey/ui.jsx"), /const root = useRef\(null\);\s*useClearTop\(\);/);
  // The sign-in's own pink fills the whole screen, under the clock too, and scrolls when it's tall.
  const signIn = read("src/shared/opening/AppSignIn.css");
  assert.match(signIn, /\.app-signin \{\s*position: fixed;\s*inset: 0;/);
  assert.match(signIn, /overflow-y: auto;/);
});

test("2 and 3: the legal pages' lists have their dots; the short version ends with its text", () => {
  for (const name of ["terms", "privacy"]) {
    const page = legalPage(read(`server/content/pages/${name}.md`));
    if (page.short.length) assert.notEqual(page.short.at(-1).type, "hr", `${name}: no rule closing the card`);
  }
  const terms = legalPage(read("server/content/pages/terms.md"));
  assert.ok(terms.short.length > 0, "terms has a short version");
  // A short version that ends with the rule before the contents loses only that rule.
  const made = legalPage("# T\n\n## The short version\n\n- one\n- two\n\n---\n\n## 1. Who we are\n\nText.\n");
  assert.deepEqual(made.short.map((b) => b.type), ["ul"]);
  const css = read("src/world/legal/legal.css");
  assert.match(css, /\.legal__list \{[^}]*list-style: disc outside;/);
  assert.match(css, /ol\.legal__list \{ list-style-type: decimal; \}/);
  // The theme's ink, as the sheet's other accents: the light primary was too faint for the numbers (the run).
  assert.match(css, /\.legal__list > li::marker \{ color: var\(--primary-ink\);/);
  assert.match(read("src/world/legal/LegalSheet.jsx"), /<List className="legal__list" role="list">/);
});

test("4: the report's choices are an empty ring until picked", () => {
  const css = read("src/world/me/MeSection.css");
  assert.match(css, /\.me-row__switch-label > input\[type="radio"\] \{\s*-webkit-appearance: none;\s*appearance: none;[\s\S]*?border: 2px solid var\(--text-muted\);[\s\S]*?background: transparent;/);
  assert.match(css, /input\[type="radio"\]:checked \{\s*border-color: var\(--lead\);\s*background: radial-gradient\(circle, var\(--lead\) 0 5px, transparent 5\.5px\);/);
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b[^;]*;\s*\/\* ring/i, "theme tokens only");
});

test("a paused phone: check again is the main button; signing in as someone else waits behind use another account", () => {
  const jsx = read("src/shared/opening/AppSignIn.jsx");
  assert.match(jsx, /<button type="button" className="app-signin__go app-signin__check" onClick=\{checkAgain\}/);
  assert.match(jsx, /\{paused && !another && \(\s*<button type="button" className="app-signin__link" onClick=\{\(\) => setAnother\(true\)\}[^>]*>\s*use another account\s*<\/button>/);
  assert.match(jsx, /\{\(!paused \|\| another\) && <LegalLinks \/>\}/);
  assert.match(jsx, /\{native && !one && \(!paused \|\| another\) && \(/);
  assert.match(jsx, /\{dev && !one && \(!paused \|\| another\) && \(/);
  // The check comes first, the other account after it.
  assert.ok(jsx.indexOf("app-signin__check") < jsx.lastIndexOf("use another account"));
});

test("a paused phone (the lists/113 run): its words name help & contact once published, and the page opens from there", () => {
  const signIn = read("src/shared/opening/AppSignIn.jsx").replace(/\{\/\*[\s\S]*?\*\/\}|\/\/.*$/gm, "");
  assert.match(signIn, /const pages = usePagesPublished\(\);/);
  assert.match(signIn, /\{paused && pages\.support && \(\s*<>\s*<button type="button" className="app-signin__link" onClick=\{\(\) => setHelp\(true\)\}>\s*help &amp; contact\s*<\/button>\s*<LegalSheet name=\{help \? "support" : null\} onClose=\{\(\) => setHelp\(false\)\} \/>/);
  // Unpublished, the words leave the page out (server/lib/moderation.js), and so does the screen.
  const moderation = read("server/lib/moderation.js");
  assert.match(moderation, /the address is on the help & contact page\./);
});
