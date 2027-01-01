// The same run of the app, its page loaded again: back where they were, quietly (src/lib/here.js).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const kept = new Map();
const drawer = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
globalThis.sessionStorage = drawer;
const { addressOf, keepWords, keptWords, returning } = await import("../src/lib/here.js");
const { setDeviceUser } = await import("../src/lib/deviceUser.js");
const now = 1_800_000_000_000;

test("a real start is a real start: the opening scene plays", () => {
  assert.equal(returning({ type: "navigate", kept: null, now }), null);
  assert.equal(returning({ type: null, kept: null, now }), null);
});
test("loaded again in the same run: quiet, and where they were", () => {
  const was = { to: "/world/chat", y: 0, message: "m7" };
  for (const type of ["reload", "back_forward", "navigate", null]) assert.deepEqual(returning({ type, kept: was, now }), { quiet: true, to: "/world/chat", y: 0, message: "m7", times: 1 });
  // WebKit says it was loaded again, but nothing was written down: quiet all the same, at the address it has.
  assert.deepEqual(returning({ type: "back_forward", kept: null, now }), { quiet: true, to: null, y: 0, message: null, times: 1 });
});
test("a place that breaks again and again isn't gone back to", () => {
  let was = { to: "/world/me", y: 300 };
  const back = (at) => { const r = returning({ type: "reload", kept: was, now: at }); was = { ...was, back: at, times: r.times }; return r; };
  assert.equal(back(now).quiet, true);
  assert.equal(back(now + 9_000).quiet, true);
  assert.deepEqual([back(now + 20_000)].map(({ quiet, to }) => [quiet, to]), [[false, "/"]]);
  // Once a day is no reason.
  was = { to: "/world/me", y: 300, back: now, times: 2 };
  assert.equal(back(now + 86_400_000).quiet, true);
});
test("only the app's own pages, and nothing is done a second time", () => {
  assert.equal(addressOf({ pathname: "/world/me/settings", search: "" }), "/world/me/settings");
  assert.equal(addressOf({ pathname: "/world/play", search: "?game=hush" }), "/world/play?game=hush");
  assert.equal(addressOf({ pathname: "/world/mail", search: "?jar=pull" }), "/world/mail");
  assert.equal(addressOf({ pathname: "/world/mail", search: "?jar=1" }), "/world/mail?jar=1");
  assert.equal(addressOf({ pathname: "/world/chat", search: "?message=abc&look=1" }), "/world/chat?look=1");
  for (const pathname of ["/", "/pair", "/world/pair", "/worldly"]) assert.equal(addressOf({ pathname }), null);
});
test("what stood in the chat's field is the person's own, and goes with them", () => {
  setDeviceUser("juno");
  keepWords("so, about tonight");
  assert.equal(keptWords(), "so, about tonight");
  setDeviceUser("mochi");
  assert.equal(keptWords(), "");
  setDeviceUser("juno");
  keepWords("");
  assert.equal(keptWords(), "");
  assert.equal(kept.size, 0);
});
test("the start: a launch link counts once, and the quiet cover waits for the lock", () => {
  const source = (path) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
  const main = source("main.jsx");
  assert.ok(main.indexOf("comeBack()") < main.indexOf("__ILOV3U_LAUNCH__ ==="), "first where they were");
  assert.match(main, /if \(!back && typeof window !== "undefined" && typeof window\.__ILOV3U_LAUNCH__/);
  assert.match(source("shared/opening/index.js"), /if \(isNativeApp\(\) && lockKept\(\)\) opening\.holds\.add\(LOCK\)/);
  // The lock asks first (that holds the cover), and only then lets go of the start's own hold.
  const lock = source("shared/AppLock.jsx");
  assert.ok(lock.indexOf("if (locked && on && active) unlock()") < lock.indexOf("lockStands(), []"));
});
