// lists/125: notifications turned off in settings stay off after a restart. Build 8's launch called
// registerForPush({ ask: true }) every time, which cleared the person's own "off" (PUSH_OFF in
// src/lib/native.js) whenever iOS's permission was granted. Now the launch (lib/pushQuestion.js
// pushAtLaunch, from shared/NativeApp.jsx) registers without asking, so "off" stands; iOS's question
// comes once, and "Don't Allow" is final. The real native.js and pushQuestion.js run here, with a
// stand-in iOS (test-support/push-question-*.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { register } from "node:module";

register("./test-support/push-question-hooks.mjs", import.meta.url);
const store = new Map();
globalThis.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
// No step of the first run on screen (pushQuestion.js stepsDone looks for `.jy`).
globalThis.document = { querySelector: () => null };
const native = await import("../src/lib/native.js");
const { LOOK_FIRST, pushAtLaunch } = await import("../src/lib/pushQuestion.js");

const phone = (receive, answer = receive) => {
  globalThis.__push = { receive, answer, asked: 0, registered: 0, device: "device-1" };
  return globalThis.__push;
};
// (The moment someone sees their new home before iOS asks is its own test, below.)
const restart = (paired = true) => pushAtLaunch({ paired, lookFirst: 0 });

test("turned off in settings, then the app restarts (in a space, iOS permission granted): it stays off", async () => {
  store.clear();
  const ios = phone("granted");
  assert.equal(await native.registerForPush({ ask: true }), "on");
  assert.equal(await native.nativePushState(), "on");
  assert.equal(await native.turnOffNativePush(), "off");
  ios.registered = 0;
  for (const paired of [true, true, false]) assert.equal(await restart(paired), "off");
  assert.equal(await native.nativePushState(), "off", "settings still say off");
  assert.equal(ios.registered, 0, "not registered with Apple again");
  assert.equal(ios.asked, 0);
});

test("on, and the app restarts: registered again every launch (the token can change), never asked", async () => {
  store.clear();
  const ios = phone("granted");
  for (const paired of [true, false]) assert.equal(await restart(paired), "on");
  assert.equal(ios.registered, 2);
  assert.equal(ios.asked, 0);
});

test("never asked: no question while waiting for a partner; once in a space, iOS asks once", async () => {
  store.clear();
  const ios = phone("prompt", "granted");
  assert.equal(await restart(false), "off", "waiting for their person: nothing asks");
  assert.equal(ios.asked, 0);
  assert.equal(await restart(true), "on");
  assert.equal(await restart(true), "on");
  assert.equal(ios.asked, 1, "the question comes once");
});

test("\"Don't Allow\" is final: nothing asks again", async () => {
  store.clear();
  const ios = phone("prompt", "denied");
  assert.equal(await restart(true), "denied");
  assert.equal(await restart(true), "denied");
  assert.equal(ios.asked, 1);
  assert.equal(ios.registered, 0);
});

test("the app's launch goes through pushAtLaunch, and NativeApp asks iOS nothing by itself", () => {
  const app = readFileSync(new URL("../src/shared/NativeApp.jsx", import.meta.url), "utf8");
  assert.match(app, /await pushAtLaunch\(\{ paired \}\)/);
  assert.doesNotMatch(app, /registerForPush\(/, "NativeApp registers only through pushAtLaunch");
});

test("the badge before notifications are answered (the joiner, just paired): iOS isn't asked over the safety code", async () => {
  store.clear();
  const ios = phone("prompt", "granted");
  await native.setBadge(3);
  await native.setBadge(0);
  assert.equal(ios.asked, 0, "no question from the badge");
  assert.equal(ios.badge, undefined, "nothing to set without the permission");
});

test("the badge once notifications are allowed: it follows what's unread", async () => {
  store.clear();
  const ios = phone("granted");
  await native.setBadge(3);
  assert.equal(ios.badge, 3);
  await native.setBadge(0);
  assert.equal(ios.badge, 0);
  assert.equal(ios.asked, 0);
});

test("the badge after “Don’t Allow”: nothing set, nothing asked", async () => {
  store.clear();
  const ios = phone("denied");
  await native.setBadge(2);
  assert.equal(ios.badge, undefined);
  assert.equal(ios.asked, 0);
});

test("#403: the one who joins sees their new home first: iOS asks about 3 s after the last step has gone", async (t) => {
  store.clear();
  const ios = phone("prompt", "granted");
  let step = { className: "jy" }; // "you're both here!" and the safety code, still on screen
  globalThis.document = { querySelector: () => step };
  t.after(() => {
    globalThis.document = { querySelector: () => null };
  });
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const settle = async () => {
    for (let i = 0; i < 20; i += 1) await new Promise((resolve) => setImmediate(resolve));
  };
  const asked = pushAtLaunch({ paired: true });
  await settle();
  t.mock.timers.tick(2000);
  await settle();
  assert.equal(ios.asked, 0, "not over a step");
  step = null; // the last step has gone: the app is there
  t.mock.timers.tick(500);
  await settle();
  t.mock.timers.tick(LOOK_FIRST - 100);
  await settle();
  assert.equal(ios.asked, 0, "not yet: they're looking at their new home");
  t.mock.timers.tick(100);
  await settle();
  assert.equal(await asked, "on");
  assert.equal(ios.asked, 1, "then iOS asks, once");
  assert.equal(LOOK_FIRST, 3000);

  // Where iOS wouldn't ask (answered already), nothing waits: registered at once.
  const answered = phone("granted");
  step = null;
  assert.equal(await pushAtLaunch({ paired: true }), "on");
  assert.equal(answered.registered, 1);
  assert.equal(answered.asked, 0);
});
