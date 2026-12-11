// Who is signed in on this device, for what the device keeps for them. Everything personal it keeps
// carries their user id: localStorage and sessionStorage keys (through `localStore` and
// `sessionStore` below). The chat, its files and every key live in the core's own store (phase 5a:
// wiped by lib/account.js wipeThisPhone), so a phone or browser two people use never shows one of
// them the other's, and signing out wipes what was kept for that person (wipeDeviceUser, from
// lib/session.js useLock).
//
// Kept for the device itself, not a person: the app's sign-in token and Face ID enrollment
// (lib/api.js, lib/native.js), verified app updates (lib/appUpdates.js), and display choices
// (motion, sounds, the opening).

let current = null;
const listeners = new Set();

/** The signed-in person's user id on this device, or null. */
export const deviceUser = () => current;

/** Called whenever the session changes (lib/session.js). */
export function setDeviceUser(id) {
  const next = typeof id === "string" && id ? id : null;
  if (next === current) return;
  current = next;
  listeners.forEach((listener) => listener(current));
}

export function onDeviceUser(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const prefixFor = (user) => `ilov3u@${user ?? "-"}/`;

function scoped(storageOf) {
  const storage = () => {
    try {
      return storageOf() ?? null;
    } catch {
      return null;
    }
  };
  return {
    getItem: (key) => storage()?.getItem(prefixFor(current) + key) ?? null,
    setItem: (key, value) => storage()?.setItem(prefixFor(current) + key, value),
    removeItem: (key) => storage()?.removeItem(prefixFor(current) + key),
    /** This person's keys, without the prefix. */
    keys: () => {
      const store = storage();
      if (!store) return [];
      const prefix = prefixFor(current);
      return Object.keys(store).filter((key) => key.startsWith(prefix)).map((key) => key.slice(prefix.length));
    },
  };
}

/** localStorage for the signed-in person (the same calls as localStorage; may throw like it). */
export const localStore = scoped(() => globalThis.localStorage);
/** sessionStorage for the signed-in person. */
export const sessionStore = scoped(() => globalThis.sessionStorage);

function dropKeys(storageOf, user) {
  try {
    const store = storageOf();
    if (!store) return;
    for (const prefix of [prefixFor(user), prefixFor(null)])
      for (const key of Object.keys(store)) if (key.startsWith(prefix)) store.removeItem(key);
  } catch {
    // Storage refused (private mode): nothing was kept there either.
  }
}

const deleteDatabase = (name) =>
  new Promise((resolve) => {
    try {
      const request = indexedDB.deleteDatabase(name);
      request.onsuccess = request.onerror = request.onblocked = () => resolve();
    } catch {
      resolve();
    }
  });

/**
 * Everything this device kept for `user` in web storage. Never throws. The old chat's own stores
 * (its cached pages, sealed files and passphrase keys, before phase 5a) go too, wherever an
 * earlier build left them.
 */
export async function wipeDeviceUser(user = current) {
  if (!user) return;
  dropKeys(() => globalThis.localStorage, user);
  dropKeys(() => globalThis.sessionStorage, user);
  if (typeof indexedDB !== "undefined") {
    await deleteDatabase("ilov3u-gallery-thumbs");
    for (const name of LEGACY_DATABASES(user)) await deleteDatabase(name);
  }
}

/** The pre-5a chat's IndexedDB stores (its cached pages, its sealed files, its passphrase keys). */
const LEGACY_DATABASES = (user) => ["ilov3u-chat", `ilov3u-media:${user}`, "ilov3u-chat-keys"];
