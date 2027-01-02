// A double tap anywhere calls it: two short taps, one after the other, in the same place. On the bare page that's all there is to
// it. What opens something (a card, a photo, a link) would be open before the second tap comes: so there the opening waits a
// moment, only while the pet is on this screen, and a double tap opens nothing. Many second taps come later than that moment: then what
// has just opened closes again at once (takeBack.js), and the pet comes. Only what can be opened for the first time once, a new letter,
// stays open, and the pet comes as soon as it's closed. Whatever has to answer at once (the bars, sending,
// text, switches) or has a double tap of its own never waits and never calls it: mark such a thing `data-pt-own`.
//
// VoiceOver's double tap is a click without a finger on the glass: it goes its way, untouched, and so does a key.
// Nothing in here asks the page for its layout. scripts/test-pet-call.mjs

/** From the first tap's end to the second one's beginning (ms), how far apart they may be (px), and how long a tap may last. */
export const AGAIN = 360;
export const NEAR = 30;
const SHORT = 260;
const STILL = 10;
/** An opening waits until so long after the finger came down (ms), but so long at least after it has gone, and so long at most. */
const WAITS = { down: 240, least: 110, most: 170 };
export const waitFor = (held) => Math.max(WAITS.least, Math.min(WAITS.most, WAITS.down - held));

/** Never waits, never calls it. A partner's message has the heart (the whole row of it), the thumb heart its own place. */
const OWN = [
  "[data-pt-own], .app-tabs, .app-topbar, .shrine-top, .us-bar, .chat__head, .composer, .msg:not([data-mine]), .tk-heart-at",
  "[role=dialog], [role=alertdialog], [role=menu], [aria-modal=true], dialog, .pt-layer, .game-sheet, .pswp",
  "input, textarea, select, label, [contenteditable]:not([contenteditable=false]), audio, video[controls]",
  "[role=switch], [role=tab], [role=radio], [role=checkbox], [role=slider], [role=option], [aria-pressed], [aria-checked]",
].join(", ");
const PRESSED = "a[href], button, summary, [role=button], [role=link], [role=menuitem]";
/** What opens something: a page, a sheet, a reader, a game. (Anything else that can be pressed does what it does at once.) */
const OPENS = [
  "a[href], [aria-haspopup]",
  ".ledge-pill, .ledge-thing__tap[aria-label*='with a note'], .frame-gift[aria-label*='with a note'], .shrine-song__more, .shrine-song__how, .shrine-pin__add-wish, .shrine-envelope",
  ".mail-jar__jar, .mail-jar__pull, .mail-write__one, .mail-letter, .nt-row__button",
  ".tile, .msg__lovenote",
  ".sketch__all, .sketch__draw, .sketch__phone, .sketch__mine, .book__sheet, .book__back, .sb-slip, .play-tile, .game-tile",
  ".us-half, .us-card, .profile-card, .apart__who, .apart__when, .mm-tile, .mm-film, .mm-voice__about, .paper",
].join(", ");
/** Opened once it isn't new any more, for both of them: that's never taken back. */
const STAYS = "[data-unread], .mail-jar__jar, .mail-jar__pull, .frame-gift, .ledge-thing__tap, .shrine-envelope, .msg__lovenote";
/** How far into the app this page is (the router counts). */
export const stepNow = () => globalThis.history?.state?.idx ?? null;
/** What has a little show of its own, right where it is: that begins with the first tap, and the second one calls the pet. */
const PLAYS = ".ledge-thing__tap, .frame-gift";

/** What a tap there means: "own", "opens", "plays", or "page" when nothing's there to be pressed. */
export function kindOf(target) {
  if (!target?.closest) return "page";
  if (target.closest(OWN)) return "own";
  const it = target.closest(PRESSED);
  if (!it) return target.closest("canvas") ? "own" : "page";
  return it.matches(OPENS) ? "opens" : it.matches(PLAYS) ? "plays" : "own";
}

/** One finger after the other: which of them were a call. Only numbers in here. */
export class Taps {
  constructor() {
    this.one = null; // the finger that's down
    this.last = null; // the tap before it
    this.called = null; // the last call: more taps right behind it are still the same one
  }
  /** True: it could be the second one. */
  down(id, x, y, t, kind) {
    const near = (was) => was && t - was.t <= AGAIN && Math.hypot(x - was.x, y - was.y) <= NEAR;
    if (this.one) return (this.one = this.last = this.called = null), false; // (two fingers at once: that's something else)
    const more = near(this.called);
    const again = !more && kind !== "own" && Boolean(near(this.last));
    this.last = null;
    this.one = { id, x, y, t, again, more, own: kind === "own" };
    return again || more;
  }
  /** True: now it's no tap any more (a scroll, a stroke, a hold). */
  move(id, x, y) {
    if (!this.one || this.one.id !== id || Math.hypot(x - this.one.x, y - this.one.y) <= STILL) return false;
    this.one = null;
    return true;
  }
  /** "call", "more" (taps behind a call), "tap", or null. */
  up(id, x, y, t) {
    const one = this.one;
    if (one?.id !== id) return null;
    this.one = null;
    if (t - one.t > SHORT || Math.hypot(x - one.x, y - one.y) > STILL) return null;
    if (one.more) return (this.called = { x, y, t }), "more";
    if (one.again) return (this.called = { x, y, t }), "call";
    if (!one.own) this.last = { x, y, t };
    return "tap";
  }
  cancel() {
    this.one = null;
  }
}

/**
 * Listens on the whole page. `here()`: it's on this screen, and could come: only then does an opening wait. (Is it with the other
 * one, a card opens at the first tap as it always does, and only two taps on the bare page call it over.) `call({ x, y }, { card, opened,
 * stays, step })`: somebody has called it; `card`: on something that opens, `opened`: and the first tap has opened it already, `stays`: and
 * it stays open, `step`: where the app was before. Returns { stop, again } (`again`: the finger that's down now could be the second of two).
 */
export function listenForCalls({ here, call, on = window, clock = () => performance.now() }) {
  const taps = new Taps();
  let tapped = null; // the tap that has just ended: its click comes right behind it
  let waits = null; // an opening: { target, init, timer }
  let deaf = null; // the clicks of a call open nothing
  let replays = false;
  let opened = null; // what has just opened, by the first of perhaps two taps: { x, y, t, stays }
  let late = null; // the finger that's down could be the second one on it
  const open = () => {
    const one = waits;
    waits = null;
    if (!one) return;
    clearTimeout(one.timer);
    if (!one.target.isConnected) return;
    opened = { ...one.at, stays: Boolean(one.target.closest?.(STAYS)), step: stepNow() };
    replays = true;
    try {
      one.target.dispatchEvent(new MouseEvent("click", one.init));
    } finally {
      replays = false;
    }
  };
  const stops = (event) => (event.preventDefault(), event.stopImmediatePropagation());
  const close = (a, b) => Math.hypot(a.clientX - b.x, a.clientY - b.y) <= NEAR;
  // (When the finger was there, not when a busy page gets round to it.)
  const when = ({ timeStamp: t }) => (t > 0 && Math.abs(clock() - t) < 3000 ? t : clock());
  const does = {
    pointerdown(event) {
      tapped = null;
      late = opened && when(event) - opened.t <= AGAIN && Math.hypot(event.clientX - opened.x, event.clientY - opened.y) <= NEAR ? opened : null;
      opened = null;
      // (Whatever lies under the finger by now wasn't meant.)
      if (late) event.stopImmediatePropagation();
      const kind = late ? "page" : kindOf(event.target);
      const again = (event.button ?? 0) === 0 && taps.down(event.pointerId, event.clientX, event.clientY, when(event), kind === "opens" && !here() ? "own" : kind);
      if (!waits) return;
      if (again) clearTimeout(waits.timer);
      else open(); // (somewhere else already: what was pressed first is meant)
    },
    pointermove(event) {
      if (taps.move(event.pointerId, event.clientX, event.clientY)) (late = null), open();
    },
    pointerup(event) {
      const at = { x: event.clientX, y: event.clientY };
      const held = taps.one ? when(event) - taps.one.t : 0;
      const what = taps.up(event.pointerId, at.x, at.y, when(event));
      if (what === "tap") tapped = { ...at, t: when(event), held };
      else if (what) {
        const card = Boolean(waits || late);
        if (waits) clearTimeout(waits.timer);
        waits = null;
        deaf = { ...at, t: when(event) };
        if (late) event.stopImmediatePropagation();
        if (what === "call") call(at, { card, opened: Boolean(late), stays: Boolean(late?.stays), step: late?.step ?? null });
      } else open();
    },
    pointercancel() {
      taps.cancel();
      open();
    },
    click(event) {
      if (replays || !event.isTrusted) return;
      if (deaf && when(event) - deaf.t < 400 && close(event, deaf)) return stops(event);
      const was = tapped;
      tapped = null;
      if (!was || when(event) - was.t > 400 || !close(event, was) || waits || kindOf(event.target) !== "opens" || !here()) return;
      stops(event);
      const { clientX, clientY } = event;
      waits = { target: event.target, at: { x: was.x, y: was.y, t: was.t }, init: { bubbles: true, cancelable: true, composed: true, view: event.view, detail: 1, clientX, clientY }, timer: setTimeout(open, waitFor(was.held)) };
    },
  };
  for (const [name, fn] of Object.entries(does)) on.addEventListener(name, fn, { capture: true, passive: name !== "click" });
  return {
    get again() {
      return Boolean(taps.one?.again || taps.one?.more);
    },
    stop() {
      for (const [name, fn] of Object.entries(does)) on.removeEventListener(name, fn, { capture: true });
      open();
    },
  };
}
