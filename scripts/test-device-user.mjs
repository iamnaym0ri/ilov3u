// src/lib/deviceUser.js: what a phone or browser keeps is kept per person (their user id), and
// signing out wipes that person's things only.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

const memoryStorage = () => {
  const map = new Map();
  return new Proxy(
    { getItem: (k) => (map.has(k) ? map.get(k) : null), setItem: (k, v) => map.set(k, String(v)), removeItem: (k) => map.delete(k), clear: () => map.clear() },
    { ownKeys: () => [...map.keys()], getOwnPropertyDescriptor: (_t, k) => (map.has(k) ? { enumerable: true, configurable: true, value: map.get(k) } : undefined) },
  );
};
const local = memoryStorage();
const session = memoryStorage();
Object.defineProperty(globalThis, "localStorage", { configurable: true, get: () => local });
Object.defineProperty(globalThis, "sessionStorage", { configurable: true, get: () => session });

const { deviceUser, localStore, sessionStore, setDeviceUser, wipeDeviceUser } = await import("../src/lib/deviceUser.js");
const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";

test("Each person's keys are their own on a shared device", () => {
  setDeviceUser(A);
  localStore.setItem("ilov3u-duo-draft:1", "a's drawing");
  sessionStore.setItem("boats", "a's boats");
  setDeviceUser(B);
  assert.equal(localStore.getItem("ilov3u-duo-draft:1"), null);
  assert.equal(sessionStore.getItem("boats"), null);
  localStore.setItem("ilov3u-duo-draft:1", "b's drawing");
  assert.deepEqual(localStore.keys(), ["ilov3u-duo-draft:1"]);
  setDeviceUser(A);
  assert.equal(localStore.getItem("ilov3u-duo-draft:1"), "a's drawing");
  assert.ok(Object.keys(localStorage).every((key) => key.startsWith("ilov3u@")), "nothing personal is kept under a bare key");
});

test("Signing out wipes that person's keys and leaves the other's", async () => {
  setDeviceUser(A);
  await wipeDeviceUser(A);
  assert.equal(localStore.getItem("ilov3u-duo-draft:1"), null);
  assert.equal(sessionStore.getItem("boats"), null);
  setDeviceUser(B);
  assert.equal(localStore.getItem("ilov3u-duo-draft:1"), "b's drawing", "the other person's stay");
  setDeviceUser(null);
  assert.equal(deviceUser(), null);
});

test("The session names the device's person, an explicit sign-out wipes, and the stores are keyed by user", async () => {
  const sessionSource = await readFile(new URL("../src/lib/session.js", import.meta.url), "utf8");
  assert.match(sessionSource, /setDeviceUser\(me\?\.id \?\? null\)/, "sessionOnly names the person");
  assert.match(sessionSource, /await signOutHere\(\)/, "useLock signs out through lib/account.js");
  const accountSource = await readFile(new URL("../src/lib/account.js", import.meta.url), "utf8");
  assert.match(accountSource, /export async function signOutHere\(\)[\s\S]*?await wipeThisPhone\(user\)/, "signing out wipes this phone");
  assert.match(accountSource, /export async function wipeThisPhone\([\s\S]*?await wipeDeviceUser\(user\)/, "the wipe takes what was kept for them");
  // Phase 5a: the chat's own stores are gone (the core keeps the chat); a wipe still drops what
  // an earlier build left behind, and the old modules are gone from the page.
  const deviceUserSource = await readFile(new URL("../src/lib/deviceUser.js", import.meta.url), "utf8");
  assert.match(deviceUserSource, /"ilov3u-chat", `ilov3u-media:\$\{user\}`, "ilov3u-chat-keys"/);
  for (const gone of ["../src/lib/chatCache.js", "../src/lib/mediaCache.js", "../src/lib/chatCrypto.js", "../src/lib/chatCrypto/keyring.js"])
    await assert.rejects(readFile(new URL(gone, import.meta.url)), { code: "ENOENT" }, gone);
  // No personal page reaches web storage except through the per-person stores.
  for (const file of ["src/world/chat/lock/lockState.js", "src/world/play/together/games/_draw/draft.js", "src/world/play/together/games/quizzes/Game.jsx", "src/world/play/together/DuoStage.jsx"]) {
    const text = await readFile(new URL(`../${file}`, import.meta.url), "utf8");
    assert.doesNotMatch(text, /\blocalStorage\.(getItem|setItem|removeItem)|\bsessionStorage\.(getItem|setItem|removeItem)/, file);
  }
});
