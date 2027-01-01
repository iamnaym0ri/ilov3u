// A clock on a page that was away looks again when it's back (src/shared/useNow.js).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const ears = new Set();
globalThis.document = { hidden: false, addEventListener: (_, ear) => ears.add(ear), removeEventListener: (_, ear) => ears.delete(ear) };
const { followTime } = await import("../src/shared/useNow.js");
const read = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");

test("new on the page it has nothing to catch up on; back after minutes it looks at once", () => {
  const told = [];
  followTime((ms) => told.push(ms), 60_000, Date.now())();
  assert.equal(told.length, 0);
  followTime((ms) => told.push(ms), 60_000, Date.now() - 5 * 60_000)();
  assert.equal(told.length, 1);
  assert.ok(Math.abs(told[0] - Date.now()) < 1000);
});

test("it goes on by itself, not while the app is away, and nothing of it stays", async () => {
  const told = [];
  const stop = followTime((ms) => told.push(ms), 20, Date.now());
  await new Promise((go) => setTimeout(go, 90));
  assert.ok(told.length >= 2);
  document.hidden = true;
  const before = told.length;
  await new Promise((go) => setTimeout(go, 60));
  assert.equal(told.length, before);
  document.hidden = false;
  ears.forEach((ear) => ear());
  assert.equal(told.length, before + 1, "at once as the app is in front again");
  stop();
  assert.equal(ears.size, 0);
  const last = told.length;
  await new Promise((go) => setTimeout(go, 60));
  assert.equal(told.length, last);
});

test("whatever shows the time on a page that's kept uses it", () => {
  for (const path of ["world/me/us/ApartCard.jsx", "world/me/us/DaysCard.jsx", "world/me/us/UsHome.jsx", "world/pet/usePet.js"]) {
    const code = read(path);
    assert.match(code, /from "[./]+shared\/useNow\.js"/, path);
    assert.doesNotMatch(code, /setInterval\(/, path);
  }
});
