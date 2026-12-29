// The first run as one journey instead of a row of screens: sign-in, the steps before pairing, the
// invite, and into the app. Every step is an ordinary React screen (ui.jsx Step), and this joins them:
//
// - one stage (stage.js) travels from screen to screen, so "<" and its things carry on from where they
//   were. It walks to the next step; it never blinks out and back;
// - the screen that leaves stays for a moment and steps aside (its words up, its fields down) while the
//   next one writes itself in. The big button keeps its place: only its words change;
// - a wait shorter than SHORT_WAIT never gets a screen of its own: the last step holds still, its button
//   showing the three hearts, and goes straight to the next one;
// - whatever moves the layout (the keyboard, an error, a new field) is eased, not jumped;
// - the last step lifts away over the app like the opening does (shared/opening/ways.js).
//
// Nothing waits for an animation: fields and buttons work from the first frame, and the next step can
// come at any moment. Reduce Motion: the same steps, cross-faded.
import { afterOpeningLeft, appReady } from "../../../shared/opening/index.js";
import { bake, outQ, track } from "../../../shared/logo/rig.js";
import { makeStage, SET } from "./stage.js";
import { ACTS } from "./acts.js";
import { rise, writeWords } from "./words.js";
import "./journey.css";

const OUT = "cubic-bezier(.22, 1, .36, 1)";
const SPRING = "cubic-bezier(.34, 1.3, .64, 1)";
/** A wait shorter than this isn't a screen... */
export const SHORT_WAIT = 1500;
/** ...and one that was shown stays long enough to be read (a tap moves it on). */
const LEAST = 1100;
const CARRY_CAP = 4000; // signed in, and the next screen is still loading: never longer than this
const GOING = 160;
const TWICE = 300; // the second half of a double tap isn't an answer to the screen it landed on
const BIGGEST = 1.22; // how much a roomy slot may enlarge the set

const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

let stage = null;
let shown = null; // the step on screen: { el, step, box }
let left = null; // a step that has just been taken down, its picture still whole
let waiting = null; // { before, node, timer }: a short wait, with the step before it still showing
let next = null; // { node, before, timer }: a step that's ready while a wait is still being read
let back = false;
let carrying = false;
let acting = null; // the act that starts with the next frame
let travelled = false; // someone has been through a step (not only the moment while the app opens)
let front = null; // the slideshow in front of the first step (below): { node, open, been }

const part = (node, name) => node?.el.querySelector(`.jy-${name}`);
/**
 * React still has this step's node: it's on the page, and the journey never took it over (appended it
 * to <body> once React let go). React runs a step's layout cleanup without removing its node when a
 * Suspense boundary hides it for a moment (a lazy page loading under it) and in its development double
 * run; then the node is React's, to show again or remove itself, and the journey mustn't touch it.
 * Removing it under React made React's own removal throw and the whole app go blank (lists/125).
 */
const reactHas = (node) => Boolean(node?.el?.isConnected) && !node.ours;
/** The journey keeps a step's picture up after React let go of it: from here the node is the journey's. */
function takeOver(node) {
  document.body.append(node.el);
  node.ours = true;
}
/** The button that keeps its place from step to step. */
const mainButton = (node) => part(node, "foot")?.querySelector(".app-signin__go, .app-signin__apple");

// ---------- the stage's place on a screen ----------
/** Where a step's stage stands: in its slot, and on the glass. */
function placeOf(node) {
  const slot = part(node, "slot");
  if (!slot) return null;
  const width = slot.clientWidth, height = slot.clientHeight;
  const { tall = 200, wide = SET.w, under = 24, peeping = false } = ACTS[node.step.act] ?? {};
  const k = Math.min(BIGGEST, width / wide, height / ((node.step.tall ?? tall) + under));
  const spare = Math.max(0, height - (tall + under) * k);
  const floor = peeping ? height : Math.round(height - under * k - spare * 0.42);
  const at = slot.getBoundingClientRect();
  return { x: at.left + width / 2, y: at.top + floor, k, left: Math.round(width / 2), floor };
}
function fit(node) {
  const box = stage && placeOf(node);
  if (box) stage.place(box.left, box.floor, Math.round(box.k * 1000) / 1000);
  return box || null;
}
/** Eases the stage from where it was on the glass to where it is now. */
function glide(from, to, ms = 420) {
  if (!from || !to || calm()) return;
  const dx = from.x - to.x, dy = from.y - to.y, k = from.k / to.k;
  if (Math.abs(dx) + Math.abs(dy) < 0.6 && Math.abs(k - 1) < 0.004) return;
  const lens = stage.lens;
  const now = new DOMMatrix(getComputedStyle(lens).transform);
  lens.getAnimations().forEach((animation) => animation.cancel());
  lens.animate([{ transform: `translate(${dx + now.e}px, ${dy + now.f}px) scale(${k * now.a})` }, { transform: "none" }], { duration: ms, easing: OUT });
}

// ---------- one step to the next ----------
/** The act starts a frame after the words: laying out a step and setting its stage is too much for one. */
function play(act, detail, how) {
  acting?.stop();
  const go = () => {
    acting.stop();
    stage?.play(act, detail, how);
  };
  const frame = requestAnimationFrame(go);
  const timer = setTimeout(go, 80); // (no frames come while the app is in the background)
  acting = {
    go,
    stop() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
      acting = null;
    },
  };
}

/** "not now" under the button on both of two steps: it stays where it is. */
const sameWay = (way, node) => part(node, "foot")?.querySelector(".fr-way")?.textContent === way.textContent;

const measure = (node) => {
  const button = mainButton(node);
  const label = button?.textContent ?? "";
  const { top = 0, height = 0 } = button?.getBoundingClientRect() ?? {};
  node.button = button && { top, height, label };
  node.scroll = node.el.scrollTop;
  node.under = node.el.querySelector(".onboard__under")?.getBoundingClientRect().top;
  // (After the slideshow the dots are full: the pill of the next ones sets off from their heart.)
  node.dots = node.el.querySelector(".jy-dots__pill, .jy-dots svg.is-done")?.getBoundingClientRect().left;
  node.nav = part(node, "nav")?.getBoundingClientRect().top;
};

function goAway(node) {
  if (!node || reactHas(node)) return;
  const { el } = node;
  if (calm()) {
    el.remove();
    return;
  }
  el.classList.add("jy--going");
  el.setAttribute("aria-hidden", "true");
  el.inert = true;
  if (!el.isConnected) {
    takeOver(node);
    el.scrollTop = node.scroll ?? 0;
  }
  const off = (piece, y, ms = GOING) => piece?.animate([{ transform: "none", opacity: 1 }, { transform: `translateY(${y * 0.6}px)`, opacity: 0, offset: 0.7 }, { transform: `translateY(${y}px)`, opacity: 0 }], { duration: ms, easing: "ease-out", fill: "forwards" });
  off(part(node, "words"), back ? 8 : -10);
  off(part(node, "asks"), back ? -6 : 8, GOING - 30);
  // The next screen's big button and quiet links are already in these ones' place.
  const button = mainButton(node);
  for (const child of part(node, "foot")?.children ?? []) {
    const same = (child === button && child.matches(".app-signin__go") && mainButton(shown)) || (child.matches(".onboard__under") && part(shown, "foot")?.querySelector(".onboard__under")) || (child.matches(".fr-way") && sameWay(child, shown));
    if (same) child.style.visibility = "hidden";
    else off(child, 0, GOING - 30);
  }
  setTimeout(() => el.remove(), GOING + 20);
}

function come(node, before, seated = true) {
  const { el, step } = node;
  // On screen from here. (It may have been kept unseen while the step before was read, then taken
  // down and shown again by React, a Suspense boundary's moment, without that wait finishing.)
  el.classList.remove("jy--unseen");
  stage ??= makeStage();
  const from = before?.box ?? null;
  if (seated) {
    part(node, "slot")?.append(stage.node);
    node.box = fit(node);
  }
  shown = node;
  node.came = performance.now();
  if (from) glide(from, node.box);
  if (before || !seated)
    el.addEventListener(
      "click",
      (event) => {
        if (performance.now() - node.came > TWICE || (front && event.target.closest(".jy-back"))) return;
        event.stopPropagation();
        event.preventDefault();
      },
      true,
    );
  const quiet = calm();
  const { act, detail = {}, how = "pop" } = step;
  travelled ||= !step.wait;
  const words = part(node, "words"), title = el.querySelector(".jy-title"), asks = part(node, "asks"), foot = part(node, "foot");
  const begin = (soon, falls = false) => {
    if (before && !quiet) play(act, detail, { soon, falls });
    else if (seated) stage.play(act, detail, { soon, falls });
    if (quiet) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out", fill: "backwards" });
      return;
    }
    const first = soon + (before ? 110 : 160);
    // Going back shows the words at once: they've been written already.
    if (back) rise(words, 60, { y: -8, ms: 260 });
    else {
      if (title) writeWords(title, how, first);
      words.querySelectorAll(":scope > :not(.jy-title)").forEach((line, i) => rise(line, first + 130 + i * 50));
    }
    [...(asks?.children ?? [])].filter((child) => !child.hidden).forEach((child, i) => rise(child, (back ? 60 : first + 180) + i * 55, { y: back ? -8 : 12 }));
    const button = mainButton(node);
    measure(node);
    const was = before?.button, now = node.button;
    [...(foot?.children ?? [])].forEach((child, i) => {
      if (was && now && child === button) {
        slide(child, was.top - now.top);
        const label = child.querySelector(".jy-go__label");
        if (label && was.label !== now.label) label.animate([{ transform: "translateY(9px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 320, delay: 40, easing: SPRING, fill: "backwards" });
      } else if (child.matches(".onboard__under") && before?.under !== undefined) slide(child, before.under - node.under);
      else if (child.matches(".fr-way") && before?.el && sameWay(child, before)) return;
      else rise(child, (back ? 60 : first + 220) + i * 50, { y: 16, ms: 400 });
    });
    // The row they're in goes along with the button under it.
    if (before?.nav !== undefined && node.nav !== undefined) slide(part(node, "nav"), before.nav - node.nav);
    const pill = el.querySelector(".jy-dots__pill");
    if (pill && before?.dots !== undefined && node.dots !== undefined && Math.abs(before.dots - node.dots) > 1) {
      const dx = before.dots - node.dots;
      pill.animate([{ transform: `translateX(${dx}px)` }, { transform: `translateX(${dx / 2}px) scaleX(1.7)`, offset: 0.45 }, { transform: "none" }], { duration: 460, delay: 80, easing: OUT, fill: "backwards" });
    } else if (pill && !before?.dots) rise(pill.parentElement, first, { y: -6 });
  };
  // Under the opening: it plays as the opening's cover goes up, so the pair hop from one to the other.
  const cover = afterOpeningLeft();
  if (cover && !quiet) {
    node.covered = true;
    cover.then(() => node === shown && begin(120, true));
  } else begin(0);
  if (before || !seated) {
    // VoiceOver starts the new step at its title. (Not on the first screen: the page opens there.)
    const inField = document.activeElement && document.activeElement !== document.body && el.contains(document.activeElement);
    if (title && !inField) title.focus({ preventScroll: true });
  }
  measure(node);
  back = false;
  if (seated) watch(node);
}

const slide = (piece, from) => Math.abs(from) > 0.5 && piece.animate([{ transform: `translateY(${from}px)` }, { transform: "none" }], { duration: 340, easing: OUT });

/** Layout that moves by itself: the keyboard, an error line, a field more. Eased from where it was. */
function watch(node) {
  node.tops = tops(node);
  if (typeof ResizeObserver !== "function") return;
  node.watcher?.disconnect();
  const lines = [...node.el.querySelectorAll(".app-signin__line, .onboard__under, .app-signin__fine")];
  let put = lines.map((line) => line.offsetHeight > 0);
  node.watcher = new ResizeObserver(() => {
    if (shown !== node) return;
    // The lines the keyboard hid come back once there's room for them.
    const now = lines.map((line) => line.offsetHeight > 0);
    if (!calm()) lines.forEach((line, i) => now[i] && !put[i] && rise(line, 150, { y: 0, ms: 220 }));
    put = now;
    const from = node.box, was = node.tops;
    node.box = fit(node);
    node.tops = tops(node);
    if (!from || !node.box) return;
    glide(from, node.box, 280);
    if (calm()) return;
    for (const [piece, top] of was) {
      const at = node.tops.get(piece);
      if (at === undefined || Math.abs(at - top) < 1) continue;
      piece.getAnimations().forEach((animation) => animation.id === "shift" && animation.cancel());
      piece.animate([{ transform: `translateY(${top - at}px)` }, { transform: "none" }], { duration: 280, easing: OUT, id: "shift" });
    }
  });
  const slot = part(node, "slot");
  if (slot) node.watcher.observe(slot);
}
const tops = (node) => new Map(["words", "asks", "nav", "foot"].map((name) => part(node, name)).filter(Boolean).map((piece) => [piece, piece.offsetTop - (node.el.scrollTop || 0)]));

/**
 * A step is on the page (ui.jsx, in a layout effect). Returns what to do when React takes it down.
 * step: { act, detail, how, wait, tall }. `wait`: nothing to do here, it passes by itself; a number:
 * it's a moment of its own, shown at once and for at least that long.
 */
export function enterStep(el, step) {
  const node = { el, step };
  if (shown?.el === el && shown.el.isConnected) {
    // The same screen again (React's development double run): nothing left, nothing arrived.
    shown.step = step;
    left = null;
    watch(shown);
    return () => leaveStep(shown);
  }
  if (front && !front.open) {
    // The slideshow is still in front: this step waits behind it, ready, and isn't a step yet.
    front.node = node;
    hide(node);
    return () => {
      if (front && !front.open && front.node === node) front.node = null;
      else leaveStep(node);
    };
  }
  // (The sign-in again, after "five devices": it's the one the slideshow is behind.)
  if (front?.open && el.classList.contains("jy--signin")) front.node = node;
  let before = left;
  left = null;
  carrying = false;
  if (waiting) {
    clearTimeout(waiting.timer);
    before = waiting.before;
    waiting = null;
  }
  // Only hidden for a moment, not taken down: nothing is leaving (React shows it again or removes it).
  if (reactHas(before)) before = null;
  clearTimeout(before?.timer);
  const least = Number(before?.step.wait) > 1 ? Number(before.step.wait) : LEAST;
  const read = before?.step.wait && before.came ? least - (performance.now() - before.came) : 0;
  if (read > 60 && !before.held && !step.wait && !calm()) {
    // The wait has only just said what it is: let it be read before it goes.
    hold(before);
    el.classList.add("jy--unseen");
    const go = () => {
      clearTimeout(next?.timer);
      window.removeEventListener("pointerdown", go);
      if (next?.node !== node) return;
      next = null;
      el.classList.remove("jy--unseen");
      come(node, before);
      goAway(before);
    };
    next = { node, before, go, timer: setTimeout(go, read) };
    window.addEventListener("pointerdown", go);
  } else if (step.wait === true && before && !calm()) {
    // Hold the step before for a moment: most waits are over by then.
    hold(before);
    el.classList.add("jy--unseen");
    waiting = {
      before,
      node,
      timer: setTimeout(() => {
        waiting = null;
        el.classList.remove("jy--unseen");
        come(node, before);
        goAway(before);
      }, SHORT_WAIT),
    };
  } else {
    come(node, before);
    goAway(before);
  }
  return () => leaveStep(node);
}

/** Keeps a step's picture up, whole, after React has let go of it. False when React still has it. */
function hold(node) {
  if (reactHas(node)) return false;
  node.el.inert = true;
  node.el.setAttribute("aria-hidden", "true");
  node.el.classList.add("jy--held");
  if (!node.el.isConnected) {
    takeOver(node);
    node.el.scrollTop = node.scroll ?? 0;
    node.box = fit(node);
  }
  return true;
}

function leaveStep(node) {
  node.watcher?.disconnect();
  if (next?.node === node) {
    // Gone again before it was seen: the wait is still up.
    const { before } = next;
    clearTimeout(next.timer);
    window.removeEventListener("pointerdown", next.go);
    next = null;
    node = before;
  }
  if (waiting?.node === node) {
    // A wait that was over before it showed: the step before it is still up.
    clearTimeout(waiting.timer);
    left = waiting.before;
    waiting = null;
  } else {
    measure(node);
    node.box = fit(node) ?? node.box;
    left = node;
  }
  const mine = left;
  // Whatever comes next is there in this same commit, or nothing is.
  queueMicrotask(() => {
    if (left !== mine) return;
    // React kept the node (a Suspense boundary hid it, or its development double run): it isn't gone.
    if (reactHas(mine)) {
      left = null;
      return;
    }
    if (carrying) {
      hold(mine);
      mine.timer = setTimeout(() => {
        if (left !== mine) return;
        left = null;
        shown = null;
        end();
        const gone = mine.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
        gone.finished.then(() => mine.el.remove(), () => mine.el.remove());
      }, CARRY_CAP);
      return;
    }
    left = null;
    if (shown === mine) shown = null;
    mine.el.remove();
    if (!shown) end();
  });
}
/** Nothing of the journey is on screen: the stage goes too. */
function end() {
  acting?.stop();
  stage?.stop();
  stage = null;
  travelled = false;
}

// ---------- the slideshow in front of the first step (../intro) ----------
// Its pages borrow this same stage, so the pair who hop from page to page are the pair of every step
// after it, and nobody is swapped at the sign-in. The sign-in is mounted early and waits behind the
// last page (`hide`). Then, in this order: `openFront` (it writes itself in, the pair still in the
// slideshow's hands), `seatStage` (they're on their little world: the stage is this step's from here).
// Swiping back undoes it: `unseatStage`, `closeFront`. `leaveFront`: the slideshow is over.
function hide(node) {
  node.el.classList.add("jy--behind");
  node.el.inert = true;
}
function unhide(node) {
  node.el.classList.remove("jy--behind");
  node.el.inert = false;
}
/** The stage, for the slideshow's pages. */
export function borrowStage() {
  front ??= { node: null, open: false, been: false };
  stage ??= makeStage();
  return stage;
}
/** The step waiting behind the slideshow: { el, box } (box: where its stage will stand on the glass). */
export function behindFront() {
  const node = front?.node;
  return node ? { el: node.el, box: placeOf(node) } : null;
}
/**
 * The last page turns: the step behind it comes. `from`: where the stage is on the glass, to hop
 * straight there (skip, Reduce Motion); without it the slideshow brings them (seatStage). `detail`: more for its act.
 */
export function openFront({ from = null, detail } = {}) {
  const node = front?.node;
  if (!node || front.open) return false;
  node.step = { ...node.step, detail: { ...node.step.detail, ...detail } };
  front.open = true;
  // Been there already: its words are written.
  back = front.been;
  front.been = true;
  unhide(node);
  node.el.classList.add("jy--front");
  come(node, from && { step: {}, box: from }, Boolean(from));
  return true;
}
/** They've landed: the stage is the step's own from here. `from`: where the slideshow had it. */
export function seatStage(from) {
  const node = front?.node;
  if (!node || !front.open || !stage) return;
  node.el.classList.remove("jy--front");
  if (shown !== node || node.el.contains(stage.node)) return;
  part(node, "slot")?.append(stage.node);
  node.box = fit(node);
  // (The sign-in's lines may have changed on the way.)
  glide(from, node.box, 280);
  // (Only held for a moment, on the way back that wasn't: they're still at it.)
  if (stage.act === node.step.act) stage.carryOn();
  else stage.play(node.step.act, node.step.detail ?? {});
  watch(node);
}
/** Swiping back: the slideshow takes them in its hands again. Where the stage was on the glass. */
export function unseatStage() {
  const node = front?.node;
  if (!node || !front.open || shown !== node) return null;
  node.watcher?.disconnect();
  acting?.go();
  back = false;
  node.el.classList.add("jy--front");
  return placeOf(node);
}
export function closeFront() {
  const node = front?.node;
  if (!node || !front.open) return;
  front.open = false;
  back = false;
  if (shown === node) shown = null;
  node.el.classList.remove("jy--front");
  hide(node);
}
/** The slideshow has gone. A step still behind it comes by itself, the ordinary way. */
export function leaveFront() {
  const was = front;
  front = null;
  if (!was) return;
  if (was.node) was.node.el.classList.remove("jy--front");
  if (was.open) return;
  if (was.node?.el.isConnected) {
    unhide(was.node);
    come(was.node, null);
  } else if (!shown) end();
}

// ---------- for the screens ----------
/** Something happened: "type", "focus", "tap", "error", "busy", "picked", "day", "made", "time", "back". */
export function tellStage(event, value) {
  acting?.go();
  stage?.tell(event, value);
}
/** Words that are on things: { name, picture, month, day, says }. */
export function writeOnThings(words) {
  stage ??= makeStage();
  stage.write(words);
}
/**
 * Lets a moment on the stage finish before the next step: resolves `ms` after `started`, or at once on
 * a tap, so it never holds anyone up.
 */
export function beat(started, ms) {
  const rest = ms - (performance.now() - started);
  if (rest <= 0 || calm()) return Promise.resolve();
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", done);
      resolve();
    };
    const timer = setTimeout(done, rest);
    window.addEventListener("pointerdown", done);
  });
}
/** The next step is the one before: it comes back the way it went. */
export function goingBack() {
  back = true;
}
/** True on the way from a step into the app (false when the app just opens). */
export const onTheWay = () => travelled && Boolean(shown || left || waiting);
/** Signed in: this screen stays up until the first step of what follows is there. */
export function carryOn() {
  carrying = true;
}
/** ...or it didn't work out after all. */
export function stayHere() {
  carrying = false;
}

/**
 * The last step is done and the app is under it: the two of them jump, and the pink goes up with them,
 * the way every opening ends. Called as the app's first screen mounts, in the same commit.
 */
export function arrive() {
  const node = left ?? waiting?.before;
  clearTimeout(waiting?.timer);
  waiting = null;
  left = null;
  shown = null;
  if (!node || !stage || reactHas(node)) return;
  const { el } = node;
  const done = () => {
    el.remove();
    end();
  };
  if (!travelled) return done(); // the app only opened: the opening is doing this
  hold(node);
  el.classList.add("jy--arriving");
  if (calm()) {
    appReady().then(() => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: "forwards" }).finished.then(done, done));
    return;
  }
  for (const name of ["words", "asks", "foot", "top"]) part(node, name)?.animate([{ transform: "none", opacity: 1 }, { transform: "translateY(10px)", opacity: 0 }], { duration: 180, easing: "ease-in", fill: "forwards" });
  const tall = window.innerHeight;
  const middle = node.box ? tall * 0.5 - node.box.y + 40 : 0;
  acting?.stop();
  stage.play("together", {});
  stage.lens.animate([{ transform: "none" }, { transform: `translateY(${middle}px)` }], { duration: 520, easing: "cubic-bezier(.65, 0, .35, 1)", fill: "forwards" });
  Promise.all([new Promise((resolve) => setTimeout(resolve, 1250)), appReady()]).then(() => {
    el.style.pointerEvents = "none";
    const up = track([0, 0], [90, 4, outQ], [460, -(tall + 40), (p) => p * p * (1.35 - 0.35 * p)]);
    const lift = bake(el, { y: up }, { to: 460, u: 1 });
    stage?.tell("leave");
    lift.finished.then(done, done);
  });
}
