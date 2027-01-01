// The app's opening: the logo's two characters, "<" and "3", in a short scene each time the app opens,
// before everything loads in. In the first chunk on purpose: main.jsx starts it before React renders
// anything, so its first frame is up as early as the page can paint.
//
// - Its first frame is the native launch image to the point (stage.js LAUNCH; the launch image is
//   drawn from the same numbers), and the native one is hidden only once that frame is painted: no
//   flash, no jump. The launch image is always the light pink: the app is light whatever the phone
//   is, unless someone chose dark (lib/scheme.js), and then the ground turns dark while they wake up.
// - HERO, the first time the app ever opens and the first open after signing in; otherwise one of the
//   everyday scenes (pick.js chooses, scenes.js plays), never the same one twice in a row. The
//   morning and the night have their own, first thing in their hours. Transform and opacity only, through the Web Animations API,
//   so it runs on the compositor while the app loads behind it, and no CSS rule can cut it short.
// - It leaves once its scene is done and the first screen is ready (home with its photo, the sign-in
//   screen, or wherever a notification asked to go); until then the pair wait with a small heartbeat
//   (ways.js). Face ID holds it while the prompt is up (holdOpening). Capped, so a slow network never
//   keeps anyone waiting: the app shows its own loaders. A tap hurries it.
// - Reduce Motion, or the "still" choice: the launch image, the word fading in under it, a soft fade.
// - The same run of the app, its page loaded again (lib/here.js): no scene, only the page's own ground until the page is there.
// - Inside the app only; in local development with ?opening=1 (or ?opening=<scene id>).
import { haptic, isNativeApp } from "../../lib/native.js";
import { pickScene } from "./pick.js";
import { playScene, sceneMarkup } from "./scenes.js";
import { fadeAway, leaveUp, wait } from "./ways.js";
import { pointOf } from "./stage.js";
import { lockKept } from "../lockKept.js";
import "../logo/duo.css";
import "./opening.css";

export { heroNextOpen } from "./pick.js";

const QUIET = "ilov3u:quiet-motion"; // PlayfulWorld's "still" choice, read before React is up
const SCREEN_CAP_MS = 1800; // after the scene: how long a slow first screen may keep it up
const HOLD_CAP_MS = 9000; // Face ID's own prompt: never longer than this from the start
const STILL_MS = 450; // the calm version: the word is in
const LOCK = "lock"; // what holds the quiet cover until the app's own lock is there
const HURRY = 3; // a tap plays the rest this much faster

let opening = null;
const beatWaiters = [];
const leaveWaiters = [];

function quietChosen() {
  try {
    return localStorage.getItem(QUIET) === "yes";
  } catch {
    return false;
  }
}

function devChoice() {
  if (!import.meta.env.DEV) return null;
  try {
    return new URLSearchParams(window.location.search).get("opening");
  } catch {
    return null;
  }
}

/** Is the first screen there yet? (Anything still loading marks itself with data-opening-wait.) */
function screenReady() {
  if (document.querySelector("[data-opening-wait]")) return false;
  const main = document.getElementById("world-main");
  if (main) return main.childElementCount > 0 && !main.querySelector(":scope > .page-loader");
  // (The blank pink stand-in isn't a screen: NativeApp is about to cover it.)
  return Boolean(document.querySelector("[data-opening-ready], .app-signin:not(.app-signin--blank), .onboard, .public-scene, .closed-page"));
}

/** Takes the native launch image away; resolves once iOS has been told. */
async function hideNativeSplash() {
  if (!isNativeApp()) return;
  try {
    const { SplashScreen } = await import("@capacitor/splash-screen");
    await SplashScreen.hide({ fadeOutDuration: 120 });
  } catch {
    /* it goes by itself after a few seconds (capacitor.config.json) */
  }
}

const later = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const matches = (query) => typeof matchMedia === "function" && matchMedia(query).matches;

/** Addresses that start on ink, with no opening scene: the canvas, and the sketchbook in play (requests 491, 531). */
export const opensOnInk = (path) => /^\/world\/(draw(\?|$)|play\?(sketchbook=1(&|$)|doodle=))/.test(path);

/**
 * Starts the opening, once, if this launch should have one. Safe to call anywhere; it does nothing
 * on the website.
 */
export function startOpening({ back = false } = {}) {
  if (opening || typeof document === "undefined") return;
  const asked = devChoice();
  const native = isNativeApp();
  if (!native && !asked && !back) return;
  // Launched in the background (a notification action): nothing to show anyone.
  if (document.hidden && native) {
    hideNativeSplash();
    return;
  }
  // Opened on a love note's canvas (request 491): the canvas is the first screen; it lets the
  // native launch screen go once it's drawn (world/draw/DrawPage.jsx, world/sketchbook/useDesk.jsx), and this is the safety net.
  if (opensOnInk(location.pathname + location.search)) {
    window.addEventListener("ilov3u:ink-ready", () => hideNativeSplash(), { once: true });
    setTimeout(hideNativeSplash, 2500);
    return;
  }
  if (back) return coverQuietly();
  const quiet = matches("(prefers-reduced-motion: reduce)") || quietChosen();
  const scene = quiet ? null : pickScene({ asked });

  const look = document.documentElement.dataset.scheme === "dark" ? "dark" : "light";
  // (A web view can be asked before it has been laid out.)
  const screen = { width: window.innerWidth || window.screen.width, height: window.innerHeight || window.screen.height };
  const root = document.createElement("div");
  root.className = "opening";
  root.setAttribute("aria-hidden", "true");
  root.dataset.scene = scene?.id ?? "still";
  root.dataset.look = look;
  root.innerHTML = `<div class="opening__cover"><i class="opening__hem"></i>${look === "light" ? "" : `<i class="opening__launch"></i>`}<div class="opening__view">${sceneMarkup(scene, look === "light", screen)}</div></div>`;
  document.body.appendChild(root);
  document.documentElement.classList.add("opening-active");

  const u = pointOf(screen);
  const beat = scene ? scene.beat : STILL_MS;
  const animations = scene ? playScene(scene, root, u) : [root.querySelector(".duo__word").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 80, easing: "ease-out", fill: "both" })];
  const loops = scene ? wait(root, u, beat + 120, scene.idle) : [];
  const ground = root.querySelector(".opening__launch");
  if (ground) animations.push(ground.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, easing: "ease-out", fill: "both" }));
  const all = [...animations, ...loops];
  // Hold every animation on its first frame until that frame is on screen.
  all.forEach((animation) => animation.pause());
  opening = { root, scene, u, animations, loops, holds: new Set(), start: performance.now(), beat, beatDone: false, leaving: false, timers: [] };
  if (import.meta.env.DEV) window.__opening = opening;
  // Development: ?opening=<id>&opening-at=<ms> freezes that moment (for screenshots).
  const frozen = import.meta.env.DEV ? new URLSearchParams(window.location.search).get("opening-at") : null;
  if (frozen !== null) {
    all.forEach((animation) => (animation.currentTime = Number(frozen) || 0));
    opening.holds.add("frozen");
    opening.beatDone = true;
    return;
  }

  requestAnimationFrame(() =>
    requestAnimationFrame(async () => {
      // The launch image is this same frame, so a moment under it doesn't show; starting before it has
      // gone would lose the scene's first steps.
      await Promise.race([hideNativeSplash(), later(160)]);
      if (!opening || opening.leaving) return;
      all.forEach((animation) => animation.play());
      opening.playing = performance.now();
      beatIn(beat);
      for (const [at, kind] of (native && scene?.haptics) || []) opening.timers.push(setTimeout(() => opening && !opening.leaving && !opening.hurried && haptic(kind), at));
      root.addEventListener("pointerdown", hurry);
    }),
  );
  // Whatever happens, never longer than this.
  setTimeout(() => leave(), HOLD_CAP_MS);
}

/** No scene: the ground lies over the page while it comes, and behind Face ID's own question if the app is locked. */
function coverQuietly() {
  const root = document.createElement("div");
  root.className = "opening opening--quiet";
  root.setAttribute("aria-hidden", "true");
  root.innerHTML = `<div class="opening__cover"><div class="opening__view"></div></div>`;
  document.body.appendChild(root);
  document.documentElement.classList.add("opening-active");
  const now = performance.now();
  opening = { root, scene: null, u: 1, animations: [], loops: [], holds: new Set(), start: now, beat: 0, beatDone: true, beatAt: now, leaving: false, timers: [] };
  // (Nothing of theirs is seen before the lock has come in: it isn't in this first piece of the app.)
  if (isNativeApp() && lockKept()) opening.holds.add(LOCK);
  hideNativeSplash();
  setTimeout(watch, 70);
  setTimeout(() => leave(), HOLD_CAP_MS);
}

function beatIn(ms) {
  clearTimeout(opening.beatTimer);
  opening.beatTimer = setTimeout(() => {
    if (!opening || opening.leaving) return;
    opening.beatDone = true;
    opening.beatAt = performance.now();
    beatWaiters.splice(0).forEach((resolve) => resolve());
    watch();
  }, ms);
}

/** A tap: the rest of the scene plays faster, so nothing is cut off and nobody waits. */
function hurry() {
  if (!opening || opening.beatDone || opening.leaving || opening.hurried) return;
  opening.hurried = true;
  const left = Math.max(0, opening.beat - (performance.now() - opening.playing));
  opening.animations.forEach((animation) => animation.updatePlaybackRate(HURRY));
  opening.loops.forEach((animation) => (animation.currentTime += left - left / HURRY));
  beatIn(left / HURRY);
}

function watch() {
  if (!opening || opening.leaving) return;
  const now = performance.now();
  const held = opening.holds.size > 0;
  const screenCapped = now - opening.beatAt > SCREEN_CAP_MS;
  // Ready on two looks in a row, so a screen that's only passing through doesn't count.
  const ready = !held && screenReady();
  if ((ready && opening.readyOnce) || (!held && screenCapped)) {
    leave();
    return;
  }
  opening.readyOnce = ready;
  setTimeout(watch, 70);
}

function leave() {
  if (!opening || opening.leaving) return;
  opening.leaving = true;
  const { root, scene, u } = opening;
  opening.timers.forEach(clearTimeout);
  // The screen underneath is live from here on: taps reach it, not the scene.
  root.style.pointerEvents = "none";
  document.documentElement.classList.remove("opening-active");
  beatWaiters.splice(0).forEach((resolve) => resolve());
  leaveWaiters.splice(0).forEach((resolve) => resolve());
  const done = () => {
    root.remove();
    opening = null;
  };
  try {
    const way = scene ? leaveUp(root, u, root.offsetHeight) : fadeAway(root);
    Promise.all(way.map((animation) => animation.finished)).then(done, done);
  } catch {
    done();
  }
}

/**
 * Keeps the opening up while something people will see first is still being decided (Face ID). Returns
 * the release. Does nothing when there's no opening.
 */
export function holdOpening(reason = "hold") {
  if (!opening || opening.leaving) return () => {};
  const token = { reason };
  opening.holds.add(token);
  return () => opening?.holds.delete(token);
}

/** The app's own lock is mounted (shared/AppLock.jsx): it stands in front of everything, or there's nothing to ask. */
export const lockStands = () => void opening?.holds.delete(LOCK);

/** Resolves once the scene has played (straight away when there's no opening, or it's leaving). */
export function afterOpeningBeat() {
  if (!opening || opening.beatDone || opening.leaving) return Promise.resolve();
  return new Promise((resolve) => beatWaiters.push(resolve));
}

/** Resolves as the opening starts to leave; null when nothing is covering the screen. */
export function afterOpeningLeft() {
  return opening && !opening.leaving ? new Promise((resolve) => leaveWaiters.push(resolve)) : null;
}

/** Resolves once the app's own first screen is there, or after a moment too long to wait for it. */
export async function appReady() {
  const from = performance.now();
  for (;;) {
    const main = document.getElementById("world-main");
    if (main?.childElementCount && !main.querySelector(":scope > .page-loader") && !document.querySelector("[data-opening-wait]")) return;
    if (performance.now() - from > SCREEN_CAP_MS) return;
    await later(70);
  }
}

/** True while the opening covers the screen. */
export const openingShown = () => Boolean(opening && !opening.leaving);
