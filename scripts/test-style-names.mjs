// Every stylesheet stays loaded once its page has been open, so a name two features share breaks one of them
// (1.0 28: the Us page's `.sc` pushed the shrine's backdrops behind the sky). An animation has one motion, and a class
// styled bare (".name {") belongs to one folder. OLD holds the pairs that were there before and do no harm.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const src = fileURLToPath(new URL("../src/", import.meta.url));
const OLD = new Set([".app-tabs", ".app-topbar", ".chat", ".decorate-count", ".doodle__again", ".doodle__choice", ".doodle__last", ".doodle__thumb-gone", ".doodle__tile", ".duo-lobby__show", ".home-board", ".home-board__hint", ".home-board__title", ".home-pin", ".ink-page__hint", ".intro-splash", ".intro-splash__enter", ".jy-asks", ".mail-hand", ".mem-viewer__stage", ".onboard__verdict", ".page__ground", ".public-footer", ".settings", ".shrine-board__add", ".shrine-pin__photo", ".stuck", ".studio", ".tile", ".us-link__win--l", ".us-link__win--r", ".us-nums__title", ".us-stat__caption", ".world-footer"]);
const files = readdirSync(src, { recursive: true }).filter((name) => String(name).endsWith(".css")).map((name) => join(src, String(name)));

test("No two features share the name of an animation or of a bare class", () => {
  const motions = new Map();
  const owners = new Map();
  for (const file of files) {
    const name = relative(src, file).split(sep).join("/");
    const css = readFileSync(file, "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const [, key, body] of css.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)/g)) {
      if (!motions.has(key)) motions.set(key, new Map());
      motions.get(key).set(name, body.replace(/\s+/g, ""));
    }
    // (What stands in brackets, `:is(.one, .two):has(…)`, only names somebody else's class.)
    const plain = css.replace(/\([^()]*\)/g, "").replace(/\([^()]*\)/g, "");
    for (const [, list] of plain.matchAll(/(?:^|[{};])\s*([^{};@]+)\{/g))
      for (const one of list.split(",")) {
        const key = /^\.([\w-]+)$/.exec(one.trim())?.[1];
        if (!key) continue;
        if (!owners.has(key)) owners.set(key, new Set());
        owners.get(key).add(dirname(name));
      }
  }
  assert.ok(files.length > 50 && motions.size > 50 && owners.size > 200, "the stylesheets were read");
  const shared = [
    ...[...motions].filter(([, places]) => new Set(places.values()).size > 1).map(([key]) => `@${key}`),
    ...[...owners].filter(([, places]) => places.size > 1).map(([key]) => `.${key}`),
  ];
  assert.deepEqual(shared.filter((key) => !OLD.has(key)).sort(), [], "give each its own feature's prefix");
});
