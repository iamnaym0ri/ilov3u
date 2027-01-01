// Going from one section to another stays smooth: what once made the way to the shrine stall may not come back.
// The browser goes through every element below the one a handed-down property is written on, and a shrine has thousands.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";

const src = new URL("../src/", import.meta.url);
const read = (path) => readFileSync(new URL(path, src), "utf8").replaceAll("\r\n", "\n");
const bare = (css) => css.replace(/\/\*[\s\S]*?\*\//g, "");
const sheets = (dir = "") =>
  readdirSync(new URL(dir || ".", src)).flatMap((name) => (statSync(new URL(dir + name, src)).isDirectory() ? sheets(`${dir}${name}/`) : name.endsWith(".css") ? [dir + name] : []));

test("the song's beat is written on the few things that move with it, never on the whole shrine", () => {
  const scene = read("shrine/stage/useScene.js");
  const movers = scene.match(/const MOVERS = "([^"]+)"/)[1].split(", ").map((one) => one.match(/\.([\w-]+)[^.]*$/)[1]);
  assert.match(scene, /for \(const one of movers\) one\.style\.setProperty\("--pulse", next\)/);
  assert.doesNotMatch(scene, /\bel\.style\.setProperty/);
  assert.match(read("shrine/stage/scene.css"), /@property --pulse \{[^}]*inherits: false/);
  // Whoever reads it is written to.
  for (const sheet of sheets("shrine/")) {
    for (const [, selector] of bare(read(sheet)).matchAll(/([^{}]+)\{[^{}]*var\(--pulse/g)) {
      assert.ok(movers.some((name) => selector.includes(name)) || selector.includes(".fp[data-beat]"), `${sheet}: ${selector.trim()} reads --pulse, but nobody writes it there (MOVERS, useScene.js)`);
    }
  }
});

test("the way from one section to the next is moved by the screen, and nothing about it is written on the whole page", () => {
  const glide = read("shared/glide.js");
  assert.doesNotMatch(glide, /startViewTransition|documentElement|setProperty\("--/);
  // Only what the screen can move by itself while the page is thinking.
  for (const [, frames] of glide.matchAll(/\[\{([^\]]*)\}\]/g)) assert.match(frames, /^ ?(translate|opacity)/);
  assert.doesNotMatch(read("shared/AppFrame.jsx"), /--way|dataset\.way/);
  assert.doesNotMatch(bare(read("styles/app-shell.css")), /view-transition|data-glide|data-nav="tab"/);
});

test("the shrine that isn't seen sleeps until the glide is over, and a finger wakes it", () => {
  assert.match(read("shrine/ProfilePage.jsx"), /removeAttribute\("data-asleep"\)/);
  assert.match(read("shrine/stage/stage.css"), /\.shrines\[data-asleep\]:not\(\[data-near\], \[data-moving\]\) > \.shrine--stage\[data-off\] \{ display: none; \}/);
});

test("no rule asks the whole page about itself for the sake of things that have no name", () => {
  // `body:has(x) > :not(#root)`: any little thing that comes or goes makes the browser look at everything again.
  for (const sheet of sheets()) assert.doesNotMatch(bare(read(sheet)), /body:has\([^{,]*\)\s*>?\s*:not\([^{]*\{/, sheet);
});
