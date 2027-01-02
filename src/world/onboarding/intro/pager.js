// The slideshow's engine: one position (0 is the first page, DOOR the sign-in) that follows the finger
// and settles on a spring, and everything else read from it, every frame: the pages, the dots, what
// flies between two pages, and the two of them (cast.js). So it can be caught, turned back or thrown on
// at any moment, and nothing has to wait for anything.
//
// A page writes its line once, from the moment it's turned to: `data-state` on it is "ready" (nothing written
// yet), "active" (writing) or "done". What's in its window plays and rests by itself (Intro.jsx, `onRest`). The page after the last one is the
// sign-in, which is a screen of the first run's journey (../journey/journey.js: "the slideshow in front
// of the first step"). It has been waiting behind the pages and takes over from the last one; swiping
// back gives it back.
//
// Transform and opacity only. Reduce Motion: pages don't follow the finger; they cross-fade.
import { haptic } from "../../../lib/native.js";
import { afterOpeningLeft } from "../../../shared/opening/index.js";
import { behindFront, closeFront, leaveFront, openFront, seatStage, unseatStage } from "../journey/journey.js";
import { writeWords } from "../journey/words.js";
import { HELD_HEART, makeCast } from "./cast.js";
import { AHEAD, makeFlights } from "./flights.js";
import { DOOR, PAGES } from "./pages.js";
import { atRest, clamp, letGoSpeed, springAt, stretchy, turnedTo } from "./swipe.js";

const LAST = DOOR - 1;
/** The words move further than their page, and are gone sooner. */
const WORDS_AHEAD = 1.34;
/** A window, in points: what a show needs at least (show/index.js), and what it gets where there's room. Only a smaller phone draws it smaller. */
const LEAST = { wide: 343, tall: 372 }, MOST = { wide: 356, tall: 396 };
/** The edge the two of them stand on is this far down a picture (cast.js). */
const EDGE = 4;
const DECIDES = 8; // points before a finger means something
const AFTER_DRAG = 80; // ms: the click a drag ends with isn't one
const TAPPING = 350; // ms: closer together than this, taps are one run of taps
const LANDING = 0.05; // of a page: this close, they touch down
const FADE = 150;
const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Something in a window that's drawn on, pulled or pushed: that finger is its own. (Whatever says so itself, or takes its touches from the browser.) */
export function holds(on) {
  const win = on.closest?.(".in-win");
  if (!win) return false;
  if (on.closest("[data-holds]")) return true;
  for (let node = on; node && node !== win; node = node.parentElement) if (/none|pan-x|pan-y/.test(getComputedStyle(node).touchAction)) return true;
  return false;
}
const now = () => performance.now();
const along = (points) => `translate3d(${points.toFixed(2)}px, 0, 0)`;

/**
 * `root`: the slideshow's element (Intro.jsx). `onTurn(n)`: page n is the one now (DOOR: the sign-in).
 * `onRest(n)`: it has arrived there and stands. `onSeen`: they've reached the sign-in. `onDone`: it never began, and isn't needed any more.
 */
export function makePager(root, { onTurn, onRest, onSeen, onDone }) {
  const $ = (selector) => root.querySelector(selector);
  const pages = [...root.querySelectorAll(".intro-page")];
  const layers = pages.map((page) => ({ picture: page.querySelector(".intro-page__picture"), words: page.querySelector(".intro-page__words"), copy: page.querySelector(".intro-copy") }));
  const field = $(".intro-pages"), foot = $(".intro-foot"), nav = $(".intro-nav");
  const dots = [...root.querySelectorAll(".intro-dots > i:not(.jy-dots__pill)")];
  const pill = $(".jy-dots__pill"), outline = $(".intro-dots__heart"), full = $(".intro-dots__full");
  const cast = makeCast($(".intro-cast"));
  const flights = makeFlights($(".intro-flights"));

  let room = null; // { width, k, top, x }: where the pictures are on the glass
  let pos = 0; // where the pages are
  let mark = null; // where the dots are, while that's somewhere else (a long way goes without the pages)
  let target = 0; // the page that's turned to
  let spring = null; // { to, away, speed, since }
  let frame = 0, drawn = 0; // the last frame's time
  let drag = null;
  let door = null; // the sign-in, once it's there: { el, box }
  let opened = false; // it's out from behind the pages
  let started = false;
  let standing = true; // the two of them stand still somewhere, and do what they do
  let touched = null; // the page they've touched down on, on this turn
  let acted = null; // the page whose act is on (cast.js)
  let pulled = false; // let go where it was: what they did there goes on
  let swallow = 0; // until then, a click is the end of a drag
  let lastTap = 0, openedAt = 0;
  let stoodSince = now(), lastTouch = 0; // (quiet)
  const turned = pages.map(() => -1e9); // when each page was turned to
  const measured = new Set();
  const timers = new Set();
  const later = (ms, fn) => {
    const id = setTimeout(() => {
      timers.delete(id);
      fn();
    }, ms);
    timers.add(id);
  };

  // ---------- a page's picture and words ----------
  const stateOf = (n) => pages[n].dataset.state;
  function finish(n) {
    pages[n].dataset.state = "done";
    layers[n].words.getAnimations({ subtree: true }).forEach((animation) => animation.finish());
  }
  function build(n) {
    if (stateOf(n) !== "ready") return;
    if (calm()) return finish(n);
    const { at, done, how } = PAGES[n];
    const { copy } = layers[n];
    pages[n].dataset.state = "active";
    turned[n] = now();
    writeWords(copy.querySelector(".jy-title"), how, at.words, at.mark);
    later(done + 60, () => stateOf(n) === "active" && finish(n));
  }
  const built = (n) => n === DOOR || stateOf(n) === "done";
  /** What it shares with the next page is where it was measured: not built yet, built, or only just turned to. */
  const steady = (n) => n === DOOR || stateOf(n) !== "active" || now() - turned[n] < 240;

  // ---------- the room there is ----------
  /** The pictures' size and place: the words take what they need, all pages alike. True: it changed. */
  function size() {
    const width = root.clientWidth, wide = field.clientWidth, tall = field.clientHeight;
    const words = Math.ceil(Math.max(...layers.map(({ copy }) => copy.offsetHeight)));
    const spare = tall - words - 8 - EDGE;
    const w = clamp(wide, LEAST.wide, MOST.wide), h = clamp(spare, LEAST.tall, MOST.tall);
    const k = Math.round(Math.min(1, wide / w, spare / h) * 1000) / 1000;
    // What's left over goes above the picture (the two of them stand on it), between, and under the words.
    const free = Math.max(0, spare - h * k);
    const top = Math.round(free * 0.56);
    root.style.setProperty("--under", `${Math.round(Math.min(12, free * 0.2))}px`);
    root.style.setProperty("--wide", `${w}px`);
    root.style.setProperty("--tall", `${Math.round(h)}px`);
    const next = { width, k, top: field.offsetTop + top, x: field.offsetLeft + wide / 2 };
    if (room && Object.keys(next).every((key) => room[key] === next[key])) return false;
    room = next;
    root.style.setProperty("--k", k);
    root.style.setProperty("--top", `${top}px`);
    root.style.setProperty("--words", `${words}px`);
    cast.size(room);
    return true;
  }
  /** What page `n` shares with the pages beside it, where it is in its first frame and in the end. */
  function ready(n) {
    const state = stateOf(n);
    if (state === "active" || !root.clientWidth) return;
    measured.add(n);
    for (const share of flights.measure(pages[n], (as) => (pages[n].dataset.state = as))) flights.set(share.n, share.n === n ? 0 : 1, share);
    pages[n].dataset.state = state;
  }
  /** The sign-in behind the pages, and where they'll stand on it. */
  function findDoor() {
    const found = behindFront();
    if (!found?.box) return;
    const same = door && ["x", "y", "k"].every((key) => door.box[key] === found.box[key]);
    // How far up its dots are from these: they go there as the last page turns.
    const theirs = found.el.querySelector(".jy-nav");
    const up = theirs ? Math.round(theirs.getBoundingClientRect().top - root.getBoundingClientRect().top) - nav.offsetTop : 0;
    door = { ...found, up };
    if (same) return;
    const heart = cast.heartAt(door.box);
    flights.set(LAST, 1, { html: HELD_HEART, first: heart, last: heart });
  }

  const doorPieces = () => ["words", "asks", "foot"].map((name) => door.el.querySelector(`.jy-${name}`)).filter(Boolean);

  // ---------- every frame ----------
  function placePages() {
    pages.forEach((page, n) => {
      const off = n - pos, away = Math.abs(off);
      page.dataset.away = away >= 1;
      const { picture, words } = layers[n], to = clamp(off, -1, 1);
      picture.style.transform = off ? along(to * room.width * AHEAD) : "";
      picture.style.opacity = off ? (1 - clamp((away - 0.2) / 0.8) * 0.45).toFixed(3) : "";
      words.style.transform = off ? along(to * room.width * WORDS_AHEAD) : "";
      words.style.opacity = off ? (1 - clamp((away - 0.05) / 0.6)).toFixed(3) : "";
    });
    if (!opened) return;
    // The sign-in's own words come and go like a page's.
    const off = DOOR - pos;
    for (const piece of doorPieces()) {
      piece.style.transform = off ? along(off * room.width * WORDS_AHEAD) : "";
      piece.style.opacity = off ? (1 - clamp((off - 0.05) / 0.6)).toFixed(3) : "";
    }
  }
  /**
   * The next two pages are drawn before anyone turns to them, beside the glass (and the sign-in, under
   * the pages): a big picture's first paint is a held frame on a slow phone. One more each time they
   * arrive somewhere, so "next" twice in a row has its page as well.
   */
  function drawAhead() {
    const near = (n) => n >= target - 1 && n <= target + 2;
    pages.forEach((page, n) => (page.dataset.near = near(n)));
    findDoor();
    if (door) door.el.dataset.near = near(DOOR);
  }
  /** A pill that goes from dot to dot, the others standing aside for it. At the sign-in they're all full, its heart too. */
  function placeDots() {
    const at = clamp(mark ?? pos, 0, DOOR), end = clamp(at - LAST);
    const stretch = calm() ? 0 : 0.75 * Math.sin(Math.PI * (Math.min(at, LAST) % 1));
    pill.style.transform = `translateX(${(at * 16).toFixed(2)}px) scaleX(${(1 + stretch - end * 0.4).toFixed(3)})`;
    pill.style.opacity = (1 - clamp(end * 1.6)).toFixed(3);
    dots.forEach((dot, n) => {
      dot.style.transform = `translateX(${(12 * clamp(n - at) + 6 * end).toFixed(2)}px)`;
      dot.classList.toggle("is-done", at > n + 0.5);
    });
    const heart = `translateX(${(12 - 6 * end).toFixed(2)}px)`;
    outline.style.transform = heart;
    full.style.transform = `${heart} scale(${(0.6 + 0.4 * end).toFixed(3)})`;
    full.style.opacity = end.toFixed(3);
    nav.style.transform = end && door?.up ? `translate3d(0, ${(end * door.up).toFixed(2)}px, 0)` : "";
    // The sign-in has its own buttons: this one steps aside as it comes.
    foot.style.transform = end ? `translate3d(0, ${(end * 18).toFixed(2)}px, 0)` : "";
    foot.style.opacity = end ? (1 - clamp(end * 1.5)).toFixed(3) : "";
    foot.style.visibility = end > 0.66 || pos === DOOR ? "hidden" : "";
  }
  /** The flying heart, on the glass, if there's one between these two pages now. */
  function flying() {
    const n = flights.follow(clamp(pos, 0, DOOR), room.width, steady, built);
    return n === null ? null : flights.at(n, pos - n, room.width, built(n + 1));
  }
  function render() {
    placePages();
    placeDots();
    if (mark !== null || !cast.mine) return void flights.follow(target, room.width, steady, built);
    const heart = flying();
    if (!standing) cast.follow(pos, door?.box ?? null, heart, flights.past(pos - LAST));
  }
  function tick(time) {
    frame = 0;
    drawn = time;
    if (spring) {
      const at = springAt(spring, time - spring.since);
      if (atRest(at)) {
        spring = null;
        mark = null;
        pos = target;
        arrive();
        return;
      }
      if (mark !== null) mark = spring.to + at.away;
      else {
        pos = spring.to + at.away;
        if (!standing && Math.abs(at.away) < LANDING) land(Math.abs(at.away));
      }
    } else if (standing || !cast.drifting) return;
    render();
    frame ||= requestAnimationFrame(tick);
  }
  const run = () => (frame ||= requestAnimationFrame(tick));
  function settleTo(n, speed = 0, since = now()) {
    spring = { to: n, away: (mark ?? pos) - n, speed, since };
    run();
  }

  // ---------- they land, and it's a page again ----------
  function act(n, { rest = 0, walk = false } = {}) {
    const since = now() - turned[n];
    acted = n;
    pulled = false;
    cast.play(n, { since, rest, again: calm() || since > PAGES[n].done }, walk);
  }
  function land(away) {
    if (touched === target) return;
    touched = target;
    // (The spring's last bit still carries them: whoever means to walk waits for it.)
    if (target < DOOR && acted !== target) act(target, { rest: 120 + away * 3600 });
    else cast.landed();
  }
  function arrive() {
    stoodSince = now();
    render();
    pages.forEach((_, n) => n !== target && stateOf(n) === "active" && finish(n));
    if (target === DOOR) {
      if (cast.mine) cast.give();
      seatStage(door.box);
      standing = true;
      acted = null;
      root.dataset.at = "door";
      onRest(DOOR);
      return;
    }
    if (opened) {
      closeFront();
      opened = false;
    }
    root.dataset.at = target;
    drawAhead();
    if (started) onRest(target);
    if (standing) return;
    standing = true;
    if (acted !== target) act(target);
    else if (pulled) cast.carryOn();
    pulled = false;
  }

  // ---------- turning ----------
  /** The stage is in the pages' hands from here: they go along. */
  function pickUp(way) {
    const { done } = PAGES[acted ?? 0];
    // Pulled away before they were finished here: they do it again when they're back.
    if (acted !== null && now() - turned[acted] < done + 200) acted = null;
    cast.grab(pos, door?.box ?? null, flying(), way);
    standing = false;
    touched = null;
  }
  /** Back from the sign-in: they come off its stage. */
  function takeBack() {
    const box = unseatStage();
    if (!box) return false;
    door = { ...door, box };
    root.dataset.at = "turning";
    cast.take(box);
    return true;
  }
  /** The last page turns: the sign-in comes. `from`: they're on their way by themselves. False: it isn't there. */
  function openDoor(from = null) {
    if (opened) return true;
    findDoor();
    if (!door || !openFront({ from, detail: { heart: true } })) return false;
    root.dataset.at = "turning";
    opened = true;
    openedAt = now();
    return true;
  }
  function commit(n) {
    const was = target;
    target = n;
    if (n < DOOR) build(n);
    else onSeen();
    if (opened) door.el.inert = n < DOOR;
    pages.forEach((page, i) => {
      page.inert = i !== n;
      page.setAttribute("aria-hidden", String(i !== n));
    });
    if (n === was) return;
    haptic("selection");
    onTurn(n);
    // VoiceOver starts at its title. (The sign-in's, journey.js does.)
    if (n < DOOR) pages[n].querySelector(".jy-title").focus({ preventScroll: true });
  }

  function go(n) {
    if (!started || n === target || n < 0 || n > DOOR) return;
    drag = null;
    if (calm() || mark !== null || Math.abs(n - target) > 1) return jump(n);
    // Still sliding: on from the frame that's on the glass, or "next" twice in a row stops them for one.
    const from = spring && Math.max(drawn, spring.since);
    const speed = spring ? springAt(spring, from - spring.since).speed : 0;
    if (!cast.mine && !takeBack()) return;
    if (n === DOOR && !openDoor()) return onDone();
    pickUp(Math.sign(n - target));
    commit(n);
    settleTo(n, speed, from ? Math.max(from, now() - 20) : now());
  }
  /**
   * A long way (skip, a dot further on), or Reduce Motion: the pages dissolve instead of all sliding
   * past, and the two of them go there by themselves.
   */
  function jump(n) {
    const still = calm();
    if (n === DOOR) {
      findDoor();
      if (!door) return onDone();
      if (cast.mine) {
        cast.give(door.box);
        // (It's still open from a moment ago: they only have to go there.)
        if (opened) seatStage(door.box);
      }
      openDoor(door.box);
    } else if (!cast.mine) takeBack();
    const again = n === DOOR && now() - openedAt > 20;
    mark ??= pos;
    spring = null;
    standing = true;
    acted = touched = null;
    commit(n);
    // They set off at once; the pages follow.
    if (n < DOOR && !still) act(n, { walk: true });
    const pieces = [field, $(".intro-flights"), ...(n === DOOR ? [...foot.children] : []), ...(still ? [$(".intro-cast")] : []), ...(opened && n < DOOR ? [door.el] : [])];
    const fades = pieces.map((piece) => piece.animate([{ opacity: 1 }, { opacity: 0 }], { duration: still ? 100 : FADE, easing: "ease-in", fill: "forwards" }));
    later(still ? 100 : FADE, () => {
      fades.forEach((fade) => fade.cancel());
      // (Somewhere else again by now: that one's on its way.)
      if (target !== n) return;
      pos = n;
      if (n < DOOR) {
        if (opened) closeFront();
        opened = false;
        if (still) act(n, { walk: true });
        [field, ...(still ? [$(".intro-cast")] : [])].forEach((piece) => piece.animate(still ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: "translateY(8px)" }, { opacity: 1, transform: "none" }], { duration: still ? 160 : 340, easing: "cubic-bezier(.22, 1, .36, 1)" }));
      }
      if (again) doorPieces().forEach((piece) => piece.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, easing: "ease-out" }));
      if (!still) return render();
      mark = null;
      arrive();
    });
    if (!still) settleTo(n);
  }

  // ---------- the finger ----------
  /** On the sign-in, when a finger there may turn back to the last page. */
  const onDoor = ({ target: on }) => opened && target === DOOR && door.el.contains(on) && door.el.getAttribute("aria-busy") !== "true" && !on.closest("[role=dialog], dialog");
  const last = () => (door ? DOOR : LAST);
  function down(event) {
    lastTouch = now();
    // (Not while the pages dissolve. After that only the dots are still on their way.)
    if (event.button || !event.isPrimary || !started || (mark !== null && pos !== target)) return;
    if (!root.contains(event.target) && !onDoor(event)) return;
    if (holds(event.target)) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, on: false, trail: [[event.timeStamp, event.clientX]] };
  }
  function move(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const mx = event.clientX - drag.x, my = event.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(mx) < DECIDES && Math.abs(my) < DECIDES) return;
      // Up or down, or on past the sign-in: that isn't turning a page.
      const ours = Math.abs(mx) > Math.abs(my) * 1.15 && !(pos >= DOOR && mx < 0);
      if (ours && mark !== null) {
        if (pos !== target) return void (drag = null);
        spring = mark = null;
        arrive();
      }
      if (!ours || (!calm() && !cast.mine && !takeBack())) return void (drag = null);
      drag.on = true;
      drag.from = pos + mx / room.width;
      if (!calm()) {
        spring = null;
        if (!opened) findDoor();
        pickUp(-Math.sign(mx));
      }
    }
    drag.trail.push([event.timeStamp, event.clientX]);
    while (drag.trail.length > 2 && event.timeStamp - drag.trail[0][0] > 90) drag.trail.shift();
    if (calm()) return;
    pos = Math.min(DOOR, stretchy(drag.from - mx / room.width, last()));
    render();
    run();
  }
  function up(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const was = drag;
    drag = null;
    if (!was.on) return;
    swallow = now() + AFTER_DRAG;
    const speed = event.type === "pointercancel" ? 0 : (-letGoSpeed(was.trail, event.timeStamp) * 1000) / room.width;
    const moved = (was.x - event.clientX) / room.width;
    if (calm()) {
      const to = turnedTo({ from: target, position: target + moved, speed, last: last() });
      if (to !== target) jump(to);
      return;
    }
    const to = turnedTo({ from: target, position: pos, moved, speed, last: last() });
    if (to !== target && (to < DOOR || openDoor())) commit(to);
    else pulled = true;
    settleTo(target, pos < 0 || pos > DOOR ? 0 : speed);
  }
  /** A click that's only a drag's end, or one more of a run of taps on "next" that's over a sign-in button by now. */
  function click(event) {
    const quick = now() - lastTap < TAPPING;
    lastTap = now();
    const early = quick && opened && now() - openedAt < 2000 && door.el.contains(event.target) && !event.target.closest(".jy-back");
    if (lastTap > swallow && !early) return;
    event.stopPropagation();
    event.preventDefault();
  }
  const dot = (event) => {
    const on = event.target.closest("[data-dot]");
    if (on) go(Number(on.dataset.dot));
  };

  // ---------- from the first frame to the last ----------
  for (const page of pages) page.dataset.state = "ready";
  const listeners = [["pointerdown", down], ["pointermove", move], ["pointerup", up], ["pointercancel", up]];
  let watcher = null;
  let late = false; // to be started, once it's on the page
  /** It's on the page (again). */
  function wake() {
    listeners.forEach(([name, fn]) => window.addEventListener(name, fn, { passive: true }));
    window.addEventListener("click", click, true);
    root.addEventListener("click", dot);
    size();
    if (target < DOOR && !cast.mine) cast.take();
    if (late) start();
    if (typeof ResizeObserver !== "function") return;
    watcher = new ResizeObserver(() => {
      if (!root.clientWidth || !size() || !started) return;
      pages.forEach((_, n) => ready(n));
      if (!opened) findDoor();
      render();
    });
    watcher.observe(field);
    layers.forEach(({ copy }) => watcher.observe(copy));
  }
  /** It's off the page: gone, or hidden for a moment (a Suspense boundary, React's development double run). */
  function sleep() {
    listeners.forEach(([name, fn]) => window.removeEventListener(name, fn));
    window.removeEventListener("click", click, true);
    root.removeEventListener("click", dot);
    watcher?.disconnect();
    drag = null;
    if (spring || !standing) {
      spring = null;
      mark = null;
      pos = target;
      arrive();
    }
    queueMicrotask(() => {
      if (root.isConnected) return;
      cancelAnimationFrame(frame);
      timers.forEach(clearTimeout);
      leaveFront();
    });
  }
  /** Page `n` has its picture: measured, and what flies to it from the page before made. */
  function prepare(n) {
    if (size()) measured.clear();
    ready(n);
    if (n) flights.prepare(n - 1);
    render();
    pages[n].dataset.near = n < 3;
  }
  /** Every picture is there, and the sign-in behind them. The first page starts as the opening goes. */
  function start() {
    if (started) return;
    // (Hidden by React just now: when it's back.)
    late = !root.clientWidth;
    if (late) return;
    if (size()) measured.clear();
    pages.forEach((_, n) => measured.has(n) || ready(n));
    for (let n = 0; n < LAST; n++) flights.prepare(n);
    render();
    const begin = () => {
      if (started || !root.isConnected) return;
      started = true;
      root.dataset.at = 0;
      findDoor();
      commit(0);
      later(calm() ? 0 : 700, () => target === 0 && !drag?.on && !spring && onRest(0));
      if (calm()) act(0, { walk: true });
      else {
        acted = 0;
        cast.first();
      }
    };
    const cover = afterOpeningLeft();
    if (cover) cover.then(begin);
    else begin();
  }

  return {
    wake,
    sleep,
    prepare,
    start,
    next() {
      haptic("light");
      go(target + 1);
    },
    back: () => go(target - 1),
    skip: () => go(DOOR),
    /** Nothing has moved for `ms`: something may be put up that costs a frame or two. */
    quiet: (ms) => started && !drag?.on && !spring && mark === null && now() - Math.max(stoodSince, lastTouch) > ms,
    /** They did what a page is for: the two of them are glad. */
    cheer: () => standing && target < DOOR && !calm() && cast.cheer(),
    /** An invite has come: on to the sign-in, now. */
    leave: () => (started ? go(DOOR) : onDone()),
  };
}
