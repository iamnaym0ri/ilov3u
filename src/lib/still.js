// The UI tests' still mode (lists/66 U8). The two-phone flow starts the app with `--ui-test-still`
// (Debug builds only, MainViewController.swift), which sets `window.__ILOV3U_STILL__` before the
// page's scripts run. Then:
// - the app takes its Reduce Motion path everywhere it asks (`matchMedia("(prefers-reduced-motion…)")`,
//   motion's `MotionConfig reducedMotion="user"`), so there are no springs, and every CSS animation
//   and transition runs in 1 ms, once (their end events still fire, so nothing waits forever);
// - `<html data-still="1">` for the few styles that know the mode;
// - a "scene settled" flag in the accessibility tree: one visually hidden line that reads
//   "scene settled" once the page has stopped changing (no DOM change for SETTLE_MS and no CSS
//   animation running) and "scene busy" otherwise. XCUITest waits on it instead of on time.
// Browsers and Release builds never set the switch, and nothing here runs without it.

export const SETTLE_MS = 250;
export const SETTLED = "scene settled";
export const BUSY = "scene busy";

export const STILL_CSS = [
  "*,*::before,*::after{",
  "animation-duration:1ms!important;animation-delay:0ms!important;animation-iteration-count:1!important;",
  "transition-duration:1ms!important;transition-delay:0ms!important;scroll-behavior:auto!important}",
  ".still-flag{position:fixed;left:0;bottom:0;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;pointer-events:none}",
].join("");

export const isStill = (win = globalThis) => win?.__ILOV3U_STILL__ === true;

/** A MediaQueryList for `query` that always answers `matches`. */
function fixedQuery(query, matches) {
  return {
    matches,
    media: query,
    onchange: null,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent: () => false,
  };
}

/** matchMedia that answers "reduce" to every reduced-motion question and passes the rest on. */
export function stillMatchMedia(original) {
  return (query) => {
    const text = String(query);
    if (/prefers-reduced-motion/i.test(text)) return fixedQuery(text, !/no-preference/i.test(text));
    return original(query);
  };
}

/**
 * Whether the page counts as settled: nothing changed for SETTLE_MS (`quietFor`), no CSS
 * animation or transition is still running (`animations`, from document.getAnimations()), and the
 * opening's cover isn't over the first screen (`opening`, lists/123: its waiting heartbeat loops
 * forever, so only its own mark says it's still there).
 */
export function isSettled({ quietFor, animations = [], opening = false }) {
  if (opening || quietFor < SETTLE_MS) return false;
  return !animations.some((animation) => animation.playState === "running" && animation.effect?.getTiming?.().iterations !== Infinity);
}

/**
 * Turns the mode on when the app asked for it; returns whether it did. `now` and timers are
 * passed in for the tests.
 */
export function startStill(win = globalThis.window, doc = globalThis.document, { now = () => Date.now(), every = (fn, ms) => win.setInterval(fn, ms) } = {}) {
  if (!win || !doc || !isStill(win)) return false;
  doc.documentElement.dataset.still = "1";
  if (typeof win.matchMedia === "function") win.matchMedia = stillMatchMedia(win.matchMedia.bind(win));
  const style = doc.createElement("style");
  style.textContent = STILL_CSS;
  (doc.head ?? doc.documentElement).append(style);

  const flag = doc.createElement("span");
  flag.className = "still-flag";
  flag.textContent = BUSY;
  let changedAt = now();
  const place = () => {
    if (!flag.isConnected && doc.body) doc.body.append(flag);
  };
  // The flag's own changes (its words, its first placing) aren't the page changing.
  const ours = (record) =>
    record.target === flag ||
    Boolean(flag.contains?.(record.target)) ||
    (record.type === "childList" && [...(record.addedNodes ?? []), ...(record.removedNodes ?? [])].every((node) => node === flag));
  if (typeof win.MutationObserver === "function") {
    new win.MutationObserver((records) => {
      if (records.some((record) => !ours(record))) changedAt = now();
    }).observe(doc.documentElement, { subtree: true, childList: true, attributes: true, characterData: true });
  }
  const check = () => {
    place();
    const animations = typeof doc.getAnimations === "function" ? doc.getAnimations() : [];
    const opening = Boolean(doc.documentElement.classList?.contains("opening-active"));
    const text = isSettled({ quietFor: now() - changedAt, animations, opening }) ? SETTLED : BUSY;
    if (flag.textContent !== text) flag.textContent = text;
  };
  every(check, 100);
  check();
  return true;
}
