// Over-the-air updates for the bundled iPhone app (docs/phase-0.md, "Signed web-bundle updates"),
// with Capgo's open-source updater (@capgo/capacitor-updater, MPL-2.0) in manual mode and no Capgo
// cloud: every deploy publishes /app-bundle/latest.json (scripts/build-app-bundle.mjs) listing each
// file of the site with its SHA-256. The app downloads only the files it doesn't already have and
// switches to the new version the next time it goes to the background, so the switch is never seen.
// If a new version fails to start, the updater rolls back by itself (notifyAppReady never came).
//
// Signed updates: a version is taken only when the signing Mac has signed its manifest
// (scripts/sign-app-bundle.mjs) with the key in BRAND.updates.publicKey (shared/brand.js). The
// signature covers the version, minBuild, appBuild and every file's name and SHA-256, and the
// updater checks each downloaded file against that SHA-256 natively before it is used. Missing,
// wrong or unreadable signature: nothing is downloaded or switched, the phone keeps the version it
// has, and the next check tries again. While no key is configured, no check is made at all.
//
// Updates carry web code only. Anything native (plugins, widgets, notification cards, sounds, the
// icon) needs a store build; `minBuild` holds a web bundle back from older native builds.
import { Capacitor } from "@capacitor/core";
import { isBundledApp } from "./api.js";
import { BRAND } from "../../shared/brand.js";
import { isNewerVersion, needsReinstall } from "../../shared/appVersion.js";
import { updatesConfigured, verifyBundle } from "../../shared/appBundleSignature.js";

/* global __APP_BUNDLE_VERSION__ */
export const BUNDLE_VERSION = typeof __APP_BUNDLE_VERSION__ === "string" ? __APP_BUNDLE_VERSION__ : "dev";
const CHECK_EVERY_MS = 10 * 60 * 1000;
let lastCheck = 0;
let running = null;

// Changes to the app's own native parts need a store build. latest.json carries the newest store
// build's number (`appBuild`); when this phone's app is older, or the web bundle needs newer native
// code (`minBuild`), the app shows a short note to update from the App Store (NativeApp.jsx).
let newerBuild = null;
const buildListeners = new Set();
/** Calls `listener(build | null)` now and whenever a newer store build is found. */
export function onNewerBuild(listener) {
  buildListeners.add(listener);
  listener(newerBuild);
  return () => buildListeners.delete(listener);
}

// Never return or await the plugin object itself (see src/lib/native.js, the note above pushModule).
const updaterModule = () => import("@capgo/capacitor-updater");
const hasUpdater = () => isBundledApp && Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("CapacitorUpdater");

/** Call once, as early as possible on every launch: this version started fine. */
export async function markAppReady() {
  if (!hasUpdater()) return;
  const { CapacitorUpdater } = await updaterModule();
  await CapacitorUpdater.notifyAppReady().catch(() => {});
}

export function checkForUpdate({ force = false } = {}) {
  if (!hasUpdater() || !updatesConfigured() || running || (!force && Date.now() - lastCheck < CHECK_EVERY_MS)) return running;
  lastCheck = Date.now();
  running = update()
    .catch(() => null)
    .finally(() => {
      running = null;
    });
  return running;
}

// Bundles this app downloaded itself after checking the signature: bundle id → manifest digest. A
// downloaded bundle is reused only if it is listed here, never because of its version alone (an
// iframe can reach the native updater too). Kept in memory and, so a relaunch doesn't download
// again, in this origin's localStorage.
const VERIFIED_KEY = "ilov3u:verified-bundles";
const verifiedBundles = new Map();
function readVerified() {
  try {
    const saved = JSON.parse(localStorage.getItem(VERIFIED_KEY) || "{}");
    for (const [id, digest] of Object.entries(saved)) if (typeof digest === "string" && !verifiedBundles.has(id)) verifiedBundles.set(id, digest);
  } catch {
    // Storage unavailable: memory only.
  }
  return verifiedBundles;
}
function rememberVerified(id, digest) {
  verifiedBundles.set(id, digest);
  try {
    localStorage.setItem(VERIFIED_KEY, JSON.stringify(Object.fromEntries([...verifiedBundles].slice(-8))));
  } catch {
    // Memory only.
  }
}

/** The signature record the server keeps for `version`, or null (not signed yet, offline, junk). */
async function fetchSignature(version) {
  const url = `${BRAND.updates.signatureUrl}?version=${encodeURIComponent(version)}`;
  return fetch(url, { cache: "no-store" })
    .then((response) => (response.ok ? response.json() : null))
    .catch(() => null);
}

async function update() {
  const url = BRAND.updates.manifestUrl;
  const latest = await fetch(url, { cache: "no-store" }).then((response) => (response.ok ? response.json() : null));
  if (!latest?.version || !Array.isArray(latest.manifest)) return null;
  // Nothing in latest.json counts until the signing Mac's signature over it checks out.
  const verified = await verifyBundle(latest, await fetchSignature(latest.version));
  if (!verified.ok) return null;
  const { App } = await import("@capacitor/app");
  const { build } = await App.getInfo();
  const storeBuild = needsReinstall(latest, build);
  if (storeBuild !== newerBuild) {
    newerBuild = storeBuild;
    buildListeners.forEach((listener) => listener(newerBuild));
  }
  if (!isNewerVersion(latest.version, BUNDLE_VERSION)) return null;
  // A version that needs newer native code waits until the new store build is installed.
  if (Number(build) < Number(latest.minBuild ?? 0)) return null;
  const { CapacitorUpdater } = await updaterModule();
  const { bundles } = await CapacitorUpdater.list();
  const known = readVerified();
  let bundle = bundles.find(
    (item) => item.version === latest.version && (item.status === "pending" || item.status === "success") && known.get(item.id) === verified.digest,
  );
  if (!bundle) {
    // Exactly the signed files (name and SHA-256 are what the signature covers; the updater refuses
    // any downloaded file whose SHA-256 differs), with nothing else the server might have added.
    const manifest = latest.manifest.map(({ file_name, file_hash, download_url }) => ({ file_name, file_hash, download_url }));
    bundle = await CapacitorUpdater.download({ url, version: latest.version, manifest });
    if (!bundle?.id) return null;
    rememberVerified(bundle.id, verified.digest);
  }
  await CapacitorUpdater.next({ id: bundle.id });
  return bundle.version;
}
