// One part that breaks never takes the whole app down (src/shared/guard). node --test scripts/test-guard.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import { isMissingCode, mayRetry, reopening } from "../src/shared/guard/guard.js";

const read = (file) => fs.readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8");
const store = (start = {}) => {
  const kept = new Map(Object.entries(start));
  return { kept, getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
};

test("open it again: the same page first, then the first page without the kept copy", () => {
  const phone = store();
  const at = 1_800_000_000_000;
  assert.deepEqual(reopening(phone, at), { to: null, dropCopy: false });
  assert.deepEqual(reopening(phone, at + 60_000), { to: "/", dropCopy: true });
  assert.deepEqual(reopening(phone, at + 60_000 + 6 * 60_000), { to: null, dropCopy: false }, "long after, it's a first time again");
  assert.deepEqual([...phone.kept.keys()], ["ilov3u:wobbly"], "nothing else on the phone is touched");
});

test("a clock set back, or no storage, is a first time", () => {
  assert.equal(reopening(store({ "ilov3u:wobbly": "2000" }), 1000).to, null);
  assert.equal(reopening({ getItem() { throw new Error("no"); }, setItem() {} }).to, null);
});

test("a broken part gets a fresh chance only when what it shows has changed", () => {
  assert.equal(mayRetry(true, "/world/me", "/world/chat"), true);
  assert.equal(mayRetry(true, "/world/me", "/world/me"), false);
  assert.equal(mayRetry(false, "/world/me", "/world/chat"), false);
});

test("code that couldn't be fetched is told from a part that broke", () => {
  assert.equal(isMissingCode(new TypeError("Importing a module script failed.")), true);
  assert.equal(isMissingCode(new TypeError("null is not an object (evaluating 'a.b')")), false);
  assert.equal(isMissingCode(null), false);
});

test("every page, card and message has its guard, and the whole app one around it", () => {
  assert.match(read("main.jsx"), /<Guard kind="app">\s*<PersistQueryClientProvider/);
  assert.match(read("world/KeptTabs.jsx"), /<Guard kind="page"[^>]*>\s*<Routes>\{pages\}<\/Routes>/);
  assert.match(read("world/chat/ChatPage.jsx"), /<Guard kind="row"[^>]*>\s*<Message\b/);
  for (const card of ["ApartCard", "DaysCard", "PetCard", "QuestionCard", "MemoryGrid"]) assert.match(read("world/me/us/UsHome.jsx"), new RegExp(`<Guard kind="card" name="${card}">\\s*<${card}\\b`));
});

test("without the lock nothing may show: the lock has no quiet guard of its own", () => {
  const main = read("main.jsx");
  assert.equal(main.match(/<Guard /g).length, 1, "main.jsx: the app's own guard only, so a broken lock takes everything off the screen");
  assert.doesNotMatch(read("shared/NativeApp.jsx"), /<Guard /);
  assert.doesNotMatch(read("shared/AppLock.jsx"), /<Guard /);
  const shell = read("world/WorldShell.jsx");
  for (const needed of ["AppTabBar", "AppTopBar"]) assert.match(shell, new RegExp(`(?<!<Guard[^\\n]*\\n\\s*)<${needed} />`), `${needed}: not guarded quietly`);
});

test("a guard never writes an error's words, which may hold theirs", () => {
  const guard = read("shared/guard/Guard.jsx");
  assert.doesNotMatch(guard, /console\.\w+\([^)]*error/);
  assert.match(guard, /componentDidCatch\(\)/);
});

test("the app's own guard hides what stands outside React too: a photo in the viewer would stay in front of it", () => {
  assert.match(read("shared/guard/Guard.css"), /body\[data-guarded\] > :not\(#root\):not\(\.opening\) \{\s*display: none !important;/);
  // The mark comes with the page itself: broken from the start, or later, in the same step and before anything is painted.
  const guard = read("shared/guard/Guard.jsx");
  assert.match(guard, /componentDidMount\(\) \{\s*this\.cover\(this\.state\.broken\);/);
  assert.match(guard, /componentDidUpdate\(\) \{\s*this\.cover\(this\.state\.broken\);/);
  assert.match(guard, /cover\(on\) \{\s*if \(this\.props\.kind !== "app"[\s\S]{0,120}document\.body\.toggleAttribute\("data-guarded", on\);/);
  assert.match(read("main.jsx"), /<Guard kind="app">/);
});

test("the pet that stepped aside gets its fresh chance on the next page", () => {
  assert.match(read("world/companions/CompanionHost.jsx"), /name="pet layer" at=\{pathname\}/);
});

test("a warning never goes missing without a word: the changed safety code, the space that closes", () => {
  const shell = read("world/WorldShell.jsx");
  assert.match(shell, /name="safety"[^>]*instead=\{SafetyUnshown\}>\s*<SafetyBanner \/>/);
  assert.match(shell, /name="closing"[^>]*instead=\{ClosingUnshown\}>\s*<ClosingBanner \/>/);
  assert.match(read("shared/guard/Guard.jsx"), /return instead;/);
  // Plain words and a link, no component of ours that could break as well.
  const said = read("world/me/AccountScreens.jsx").match(/export const SafetyUnshown = \(([\s\S]*?)\n\);/)[1];
  assert.match(said, /to="\/world\/me\/safety"/);
  assert.doesNotMatch(said, /\{/);
});
