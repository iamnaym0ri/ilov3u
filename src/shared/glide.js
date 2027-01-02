// From one section to the next, on every iPhone the same way (round 14; before it the browser's own view transitions, which hold
// the old picture still until the new page is worked out, and a small animation where there are none).
//
//   the finger     the bar shows where it goes, in the very next picture. The page that was there just stays: nothing half-way is ever
//                  seen, however long the new one takes
//   the new page   is put together meanwhile
//   it comes       all of it at once, over the old one, in a breath (round 15, the owner: "barely noticeable … like a background thing").
//                  Only a page that opens over its own section also comes a little from its side, so one knows the way back
//
// Both pages are the real ones, no pictures of them: the old one lies under the new one a moment longer (`handOver`, KeptTabs.jsx)
// and is put away when all stands. The tab bar, the pet on it and the strip at the top stay. Another tap in the middle is obeyed from wherever everything is by then, and of many quick ones only the last has to be
// worked out. Only `translate` and `opacity`, so the screen does it by itself.
import { still } from "./edit/motion.js";
import { isOut, keepUnder, putAway, takeOut } from "./shelf.js";

const ORDER = ["home", "mail", "chat", "play", "me"]; // left to right, as in the tab bar
const AWAY = 10; // px the old page gives way to one over it …
const FROM = 18; // … and how far off that one begins
const LEAVE = "cubic-bezier(.25, .6, .35, 1)";
const COME = "cubic-bezier(.22, .8, .24, 1)";
// (So short that two pages seen through each other are no muddle yet, and long enough that nothing jumps.)
const TIME = { leave: 260, seen: 150, come: 260, pet: 90 };

/**
 * What moves of a page, its ground (`over`: what of it lies elsewhere), and what comes up with the rest but stays in place (`front`).
 * A page not named here: whatever lies on it moves.
 */
const PARTS = [
  [".shrines", { move: ":scope > .shrine--stage:not([data-off]) > .shrine-page, :scope > .shrine-top", ground: ":scope > .shrine--stage:not([data-off]) > .shrine-back", over: ".scene-top", front: ":scope > .shrine--stage:not([data-off]) > .shrine-front" }],
  [".chat", { move: ":scope > :not(.chat__backdrop)", ground: ":scope > .chat__backdrop" }],
];

/** The page on screen. (The other tabs' pages lie there too, hidden, and for a moment the one that's just being left.) */
export const pageShown = () => [...(document.getElementById("world-main")?.children ?? [])].find(isOut) ?? null;

function partsOf(page) {
  const named = PARTS.find(([name]) => page.matches(name))?.[1];
  const all = (selector, root = page) => (selector ? [...root.querySelectorAll(selector)] : []);
  if (named) return { move: all(named.move), front: all(named.front), grounds: [...all(named.ground), ...all(named.over, document)].map((node) => [node]), bare: false };
  const own = getComputedStyle(page, "::before");
  const has = own.content !== "none" && own.position === "fixed";
  return { move: [...page.children], front: [], grounds: has ? [[page, "::before"]] : [], bare: !has };
}

// ---------- what's going on ----------
// { key, page, way, phase, outs, ins, slides, pet, held, top, grounds, rest, done }. `phase`: "leaves" (the finger was there), "works" (the address has
// changed), "comes" (the new page is there). `held`: the old page, under the new one. `grounds`: lent to pages that have none.
// `rest`: what still moves from the change before, and may: it ends with this one.
let now = null;
let go = null; // the frame's way of changing the section
let current = null; // the section that stands
let y = 0; // how far down the page is, known without asking (asking lays it out)
const tellers = new Set();
if (typeof window !== "undefined" && window.addEventListener) {
  window.addEventListener("scroll", () => {
    const by = window.scrollY - y;
    y += by;
    // (The new page found its place a little later: what's under it stays where it's seen.)
    if (by && now?.phase === "comes" && now.held) now.held.style.top = `${(now.top += by)}px`;
  }, { passive: true });
  // A page on its way out takes no more taps.
  window.addEventListener("click", (event) => {
    if (!now || !event.target?.closest) return;
    if (event.target.closest("[data-sx-old]") || (now.phase !== "comes" && now.key !== current && now.page.contains(event.target))) (event.preventDefault(), event.stopPropagation());
  }, true);
}

/** On its way right now. */
export const gliding = () => Boolean(now);
/** The bar hears where it goes before the page is there: `tell(key)`; null when it's called off. */
export const onGoing = (tell) => (tellers.add(tell), () => void tellers.delete(tell));
const tell = (key) => tellers.forEach((one) => one(key));
/** The frame says how a section is changed (AppFrame.jsx). */
export function setGo(way) {
  go = way;
  return () => void (go === way && (go = null));
}
/** An address that's only passed on the way to where the last tap goes: nobody needs to see that page. */
export const passing = (key) => now?.phase === "works" && key !== now.key && key !== current && now.says?.() === true;

// Which way they came: by the tab bar (or back), or by a link, a notification for instance. The chat keeps its place for the one and
// shows its newest for the other.
let tapped = null;
let linked = false;
/** KeptTabs.jsx says what stands now, and whether it was a way back. */
export function landed(key, back) {
  linked = !back && tapped === null;
  if (tapped === key) tapped = null;
}
export const cameByLink = () => linked;

const sideOf = (from, to) => (ORDER.indexOf(to) < ORDER.indexOf(from) ? -1 : 1);
const run = (name, [node, pseudo], frames, duration, more) => node.animate(frames, { id: `sx-${name}`, duration, fill: "both", ...more, ...(pseudo ? { pseudoElement: pseudo } : {}) });
const slide = (name, node, from, to, duration, easing, more) => run(name, [node], [{ translate: `${from}px 0`, easing }, { translate: `${to}px 0` }], duration, more);
/** Where it's drawn this moment, mid-way or not. */
function drawn(node) {
  const css = getComputedStyle(node);
  return { x: parseFloat(css.translate) || 0, seen: Number(css.opacity) };
}
// (Not from 0: what can't be seen at all, WebKit doesn't draw, and then it would move an empty sheet.)
const UP = [{ opacity: 0.01, easing: "cubic-bezier(.2, .5, .4, 1)" }, { opacity: 1 }];
const stop = (list) => list?.forEach((one) => one.cancel());
/** What waits for its first picture sets off. (What was called off meanwhile stays off.) */
const setOff = (list) => list?.forEach((one) => one.playState === "paused" && one.play());

/** When the next picture has gone to the screen. (What the screen moves by itself goes on then, however long the page thinks.) */
function afterPicture(then) {
  let done = false;
  const once = () => void (done || ((done = true), then()));
  requestAnimationFrame(() => {
    const bell = new MessageChannel();
    bell.port1.onmessage = () => (bell.port1.close(), once());
    bell.port2.postMessage(0);
  });
  setTimeout(once, 100); // (nobody draws: the app is on its way to the background)
}

/** What a change takes over from the one before it. */
const kept = (before) => ({ ins: before?.ins, slides: before?.slides, held: before?.held, grounds: before?.grounds ?? [], rest: before?.rest ?? [] });
/** The page on screen begins to give way, from wherever it is. */
function leave(one, before) {
  const home = one.key === current && !one.inside;
  // (To another section nothing moves, so nothing is asked either: the finger is answered in the same picture. What was on its way goes on.)
  const nodes = one.inside || before?.slides?.length || before?.outs?.length ? partsOf(one.page).move : [];
  const from = before ? nodes.map(drawn) : nodes.map(() => ({ x: 0, seen: 1 }));
  const to = home || !one.inside ? 0 : -AWAY * one.way;
  // (The same page, called elsewhere. Or the one that was just coming: it turns round where it is.)
  if (before?.page === one.page) stop(before.outs);
  else if (before) (one.rest = [...one.rest, ...(before.outs ?? [])]), stop(before.slides);
  one.outs = nodes.map((node, i) => slide("out", node, from[i].x, to, to ? TIME.leave : 200, LEAVE));
  const pet = document.querySelector(".pt-layer[data-page]"); // (on a card it goes with its page; on the bar it stays)
  stop(before?.pet);
  one.pet = pet && !home ? [run("out", [pet], [{ opacity: 1 }, { opacity: 0 }], TIME.pet)] : [];
}

/**
 * To another section, just as a tap on the tab bar does it, from code too: `goToTab("mail")`. Keys: home, mail, chat, play, me.
 * Resolves when that section stands (true), or when another tap took its place (false).
 */
export function goToTab(key) {
  if (!go || !ORDER.includes(key)) return Promise.resolve(false);
  if (now?.key === key) return now.done ?? Promise.resolve(true);
  if (!now && key === current) return Promise.resolve(true);
  const page = pageShown();
  const before = now;
  if (still() || document.hidden || !page?.animate) {
    end();
    tell(key);
    tapped = key;
    go(key);
    return Promise.resolve(true);
  }
  before?.say(false);
  const one = { key, page, way: sideOf(current, key), phase: "leaves", ...kept(before), says: null };
  one.done = new Promise((say) => (one.say = say));
  now = one;
  tell(key === current ? null : key);
  leave(one, before);
  const change = () => {
    if (now !== one) return;
    one.phase = "works";
    tapped = key;
    const address = go(key);
    one.says = () => location.pathname === address;
  };
  // (Nothing has changed yet, and now nothing needs to: it only comes home. On the way already: no more waiting.)
  if (key === current && before?.phase === "leaves") Promise.allSettled(one.outs.map((each) => each.finished)).then(() => now === one && end(true));
  else if (before?.phase === "works") change();
  else afterPicture(change);
  watch(one);
  return one.done;
}
/** Whatever happens, nothing of it stays. */
const watch = (one) => setTimeout(() => now === one && end(), 5000);

/**
 * In the moment the new page takes the old one's place, before anything is measured (KeptTabs.jsx): the old one stays a moment
 * longer, under it. `page`: the one that was shown; `comes`: the one that's back, if it was kept; `from`, `to`: the sections.
 * A link that lands in another section glides too. So does a page that opens over its own section, and the way back: then `way` says
 * from which side (1 right, -1 left, 0: it simply stands there, as after the iPhone's own edge swipe).
 */
export function handOver(page, comes, from, to, way = null) {
  if (now?.phase !== "works" || now.page !== page) {
    if (!page?.isConnected || still() || document.hidden || way === 0) {
      end();
      if (page) putAway(page);
      if (comes) takeOut(comes);
      return;
    }
    // (First of all: asked for anything while it's hidden, it would forget what it was doing, and begin anew.)
    keepUnder(page);
    now?.say?.(false);
    const before = now;
    now = { key: to, page, way: way ?? sideOf(from, to), inside: way !== null, phase: "works", ...kept(before), say() {} };
    leave(now, before);
    watch(now);
  }
  const one = now;
  // What lay under it is done for. (If it's the one that comes back now, it only gets up.) What's still coming up on the page that
  // lies down now goes on: nothing of it jumps.
  setOff(one.ins);
  one.rest.push(...(one.ins ?? []));
  one.ins = null;
  one.grounds.forEach((ground) => (ground.style.zIndex = -3));
  away(one.held);
  // (First of all the page that's left, here too: React has just hidden it, and whoever asks the browser for anything before it's held
  // has all of it thrown away and worked out again.)
  keepUnder((one.held = page));
  if (comes) takeOut(comes);
  // (A field on the page that's left: the keyboard goes with it.)
  if (page.contains(document.activeElement)) document.activeElement.blur();
}

/** The new page is in its place, and as far down as it was (AppFrame.jsx). */
export function arrived(key) {
  const from = current;
  current = key;
  const was = y;
  y = window.scrollY;
  const one = now;
  if (!one || one.phase !== "works") return;
  stop(one.pet);
  const page = pageShown();
  if (!one.held || !page) return end(true); // (it never left)
  // (Or it's one that was only to be passed, and was put up after all: it comes as well, and the next one over it.)
  if (key === one.key) one.phase = "comes";
  else (one.page = page), (one.way = sideOf(from, key));
  one.held.style.top = `${(one.top = y - was)}px`;
  const { move, front, grounds, bare } = partsOf(page);
  if (bare) {
    // (It has no ground of its own: for the moment it gets the app's.)
    const ground = document.createElement("div");
    ground.className = "sx-ground";
    page.before(ground);
    one.grounds.push(ground);
    grounds.push([ground]);
  }
  one.slides = one.inside ? move.map((node) => slide("in", node, FROM * one.way, 0, TIME.come, COME)) : [];
  one.ins = [...one.slides, ...[...grounds, ...[...move, ...front].map((node) => [node])].map((each) => run("in", each, UP, TIME.seen))];
  // The first picture of a page may take as long as the whole breath, and then all that's seen of it is a cut. So it's drawn first, and
  // comes up from there.
  const coming = one.ins;
  coming.forEach((each) => each.pause());
  afterPicture(() => setOff(coming));
  if (key === one.key) Promise.allSettled(one.ins.map((each) => each.finished)).then(() => now === one && end(true));
  else one.way = sideOf(key, one.key);
}

function away(page) {
  if (!page) return;
  page.style.removeProperty("top");
  putAway(page);
}
const standing = new Set();
/** Calls `then` whenever all stands again, for what can wait until then. */
export const onStands = (then) => (standing.add(then), () => void standing.delete(then));
function end(arrivedWell = false) {
  const one = now;
  now = null;
  if (!one) return;
  away(one.held);
  for (const list of [one.outs, one.pet, one.ins, one.rest]) stop(list);
  one.grounds.forEach((ground) => ground.remove());
  tell(null);
  one.say(arrivedWell);
  if (arrivedWell) tapped = null; // (away and straight back: nothing landed)
  standing.forEach((then) => then());
}
