import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useNavigationType } from "react-router";
import { Capacitor } from "@capacitor/core";
import { appPath, previousEntry, tabOf, tabRoot } from "../lib/appLinks.js";
import { arrived, gliding, pageShown, passing, setGo } from "./glide.js";
import { firstPlace, noteHere } from "../lib/here.js";
import { holdOpening } from "./opening/index.js";
import LogoWord from "./LogoWord.jsx";

// The iPhone app's frame behaviour, shared by the shell
// (WorldShell), the tab bar (AppTabBar) and any pushed screen (useAppBack).
//
// Like any iPhone app:
// - each tab remembers where it was (its page, a pushed screen in it, and how far down partner A had scrolled);
// - switching tabs doesn't pile up history, so the edge swipe only ever goes back inside a tab;
// - tapping the tab you're on pops back to its first screen, then scrolls to the top;
// - a section's large title hands over to a small frosted bar once it scrolls away.

let currentOver = false; // what's showing lies over the page before it (its state says `over`)
const scrolls = new Map(); // history entry key → scrollY when partner A left it
const tabs = new Map(); // tab → { path, key } of the last place partner A was in it
let stack = []; // history keys of the screens pushed inside the current tab (root first)
const pathByKey = new Map(); // history key → the pathname it showed (for a back link's name, #299 A3)
let currentKey = null;
let currentTab = null;
let byButton = false; // a back button was tapped: the page beneath comes back with a move (the edge swipe brings its own)
export const backAsked = () => byButton;
let pendingRestore = null; // { key, y } set by the tab bar for the switch it starts

const pathOf = (location) => `${location.pathname}${location.search}${location.hash}`;

/** Called by the tab bar. Returns where to go for a tap on `key`, and remembers the scroll to restore. */
export function tabTarget(key) {
  if (currentKey) scrolls.set(currentKey, window.scrollY);
  const memory = tabs.get(key);
  if (!memory) return { to: tabRoot(key), y: 0 };
  return { to: memory.path, y: scrolls.get(memory.key) ?? 0 };
}

/** How many screens deep the current tab is (0 = its first screen). */
export const tabDepth = () => Math.max(0, stack.length - 1);

export function setPendingRestore(y) {
  pendingRestore = { y };
}

/**
 * For a pushed screen's back button (`.app-screen__back`): goes back if partner A came from inside the same
 * tab (so the iPhone's edge swipe and the button agree), otherwise replaces this screen with
 * `fallback` (the tab's first screen by default), e.g. when a notification opened it directly.
 */
/**
 * Where a pushed screen's back button goes: the screen before it in this tab (the one `useAppBack`
 * returns to), or `fallback` when it opened on its own. Read while rendering, before the frame's
 * layout effect files this entry, so a fresh push already knows the screen it came from (#299 A3).
 */
export function useBackPath(fallback) {
  const location = useLocation();
  const type = useNavigationType();
  const previous = previousEntry(stack, location.key, type, tabOf(location.pathname) === currentTab);
  return (previous && pathByKey.get(previous)) || fallback;
}

export function useAppBack(fallback) {
  const navigate = useNavigate();
  const location = useLocation();
  return useCallback(() => {
    byButton = true;
    if (stack.length > 1) navigate(-1);
    else navigate(fallback ?? tabRoot(tabOf(location.pathname)), { replace: true });
  }, [navigate, fallback, location.pathname]);
}

/** Loaded again in the same run (lib/here.js): down to where it was, under the start's cover, unless a finger is there first. */
function placeAgain(y) {
  const release = holdOpening("place");
  const touched = ["touchstart", "wheel", "pointerdown", "keydown"];
  const until = performance.now() + 1600;
  let [frame, tall, since] = [0, 0, performance.now()];
  const stop = () => {
    cancelAnimationFrame(frame);
    release();
    for (const name of touched) window.removeEventListener(name, stop);
  };
  const attempt = () => {
    const [room, now] = [document.documentElement.scrollHeight - window.innerHeight, performance.now()];
    if (room !== tall) [tall, since] = [room, now];
    const to = Math.min(y, Math.max(0, room));
    if (Math.abs(window.scrollY - to) > 1) window.scrollTo(0, to);
    if ((to === y && now - since > 90) || now > until - 900) release(); // (the page can be seen; its place is still kept)
    // (Something may still come in above it: it's there once the page has kept its length for a moment.)
    if ((to === y && now - since > 240) || now > until) stop();
    else frame = requestAnimationFrame(attempt);
  };
  for (const name of touched) window.addEventListener(name, stop, { passive: true });
  attempt();
  return stop;
}

// Scrolls to `y` once the page is tall enough (content may still be arriving from the cache).
function restoreScroll(y) {
  if (!y) {
    window.scrollTo(0, 0);
    return () => {};
  }
  let frame = 0;
  const started = performance.now();
  const attempt = () => {
    const room = document.documentElement.scrollHeight - window.innerHeight;
    if (room >= y - 2 || performance.now() - started > 900) {
      window.scrollTo(0, Math.min(y, Math.max(0, room)));
      return;
    }
    window.scrollTo(0, room);
    frame = requestAnimationFrame(attempt);
  };
  attempt();
  return () => cancelAnimationFrame(frame);
}

// Scrolls to #anchor once it exists.
function scrollToAnchor(id) {
  let frame = 0;
  let at = null;
  let until = performance.now() + 5000; // (a page that's still loading)
  const touched = ["touchstart", "wheel", "pointerdown", "keydown"];
  const stop = () => {
    cancelAnimationFrame(frame);
    for (const name of touched) window.removeEventListener(name, stop);
  };
  const attempt = () => {
    const target = document.getElementById(id);
    // What's above it may still be coming in and push it down, and what's under it make the page long enough to get there:
    // it's followed for a moment, unless a finger is there first.
    const now = target ? `${Math.round(target.getBoundingClientRect().top + window.scrollY)} ${document.documentElement.scrollHeight}` : null;
    if (now && !at) until = performance.now() + 1500;
    if (now && now !== at) {
      at = now;
      target.scrollIntoView({ block: "start" });
    }
    if (performance.now() < until) frame = requestAnimationFrame(attempt);
    else stop();
  };
  for (const name of touched) window.addEventListener(name, stop, { passive: true });
  frame = requestAnimationFrame(attempt);
  return stop;
}

/** The shell's half: old links, history per tab, scroll positions, and data-nav for transitions. */
export function useAppNavigation() {
  const location = useLocation();
  const type = useNavigationType();
  const navigate = useNavigate();
  const mapped = appPath(location);
  const wrong = mapped !== pathOf(location);
  // (Or it's only passed, on the way to where the last tap goes.)
  const redirecting = wrong || passing(tabOf(location.pathname));

  useEffect(() => {
    if (wrong) navigate(mapped, { replace: true, state: location.state });
  }, [wrong, mapped, navigate, location.state]);

  // How a section is changed, for the bar and for goToTab (glide.js).
  useLayoutEffect(
    () =>
      setGo((key) => {
        const { to, y } = tabTarget(key);
        setPendingRestore(y);
        navigate(to, { replace: true });
        return to.split(/[?#]/)[0];
      }),
    [navigate],
  );

  useEffect(() => {
    window.history.scrollRestoration = "manual"; // (this file does it: the browser's own comes a moment later and undoes it)
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (currentKey) scrolls.set(currentKey, window.scrollY);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  useLayoutEffect(() => {
    if (redirecting) return undefined;
    const tab = tabOf(location.pathname);
    const sameTab = tab === currentTab;
    const cameFrom = currentTab;
    // The history inside this tab, so back buttons and the edge swipe stay in it.
    if (type === "PUSH") stack = sameTab ? [...stack, location.key] : [location.key];
    else if (type === "REPLACE") stack = sameTab && stack.length ? [...stack.slice(0, -1), location.key] : [location.key];
    else {
      const at = stack.indexOf(location.key);
      stack = at >= 0 ? stack.slice(0, at + 1) : [location.key];
    }
    // (Back by the button to a page nothing in the history leads to any more: it was kept, and stands where it was left.)
    const leftAt = byButton && type !== "POP" ? scrolls.get([...pathByKey.keys()].findLast((key) => pathByKey.get(key) === location.pathname)) : 0;
    pathByKey.set(location.key, location.pathname);
    const wasOver = currentOver;
    currentOver = Boolean(location.state?.over);
    currentKey = location.key;
    currentTab = tab;
    tabs.set(tab, { path: pathOf(location), key: location.key });
    // (Another section, or a page over a kept one: glide.js moves it, and nothing of its own does.)
    document.documentElement.dataset.nav = pendingRestore || (cameFrom && !sameTab) || gliding() ? "tab" : byButton ? "back" : type.toLowerCase();
    byButton = false;
    noteHere();
    const stop = place();
    arrived(tab);
    return stop;

    function place() {
    const again = cameFrom === null ? firstPlace() : 0;
    if (again) return placeAgain(again);

    if (pendingRestore) {
      const { y } = pendingRestore;
      pendingRestore = null;
      scrolls.set(location.key, y);
      return restoreScroll(y);
    }
    if (leftAt) return restoreScroll(leftAt);
    if (location.hash.length > 1) return scrollToAnchor(decodeURIComponent(location.hash.slice(1)));
    // Back from what lay over this very page: it stayed, and it stands where it is (the canvas may have moved it to the phone).
    if (type === "POP" && sameTab && wasOver) {
      scrolls.set(location.key, window.scrollY);
      return undefined;
    }
    if (type === "POP") return restoreScroll(scrolls.get(location.key) ?? 0);
    // A sheet over this very page (a game): what's behind it stays where it is.
    if (sameTab && location.state?.over) {
      scrolls.set(location.key, window.scrollY);
      return undefined;
    }
    window.scrollTo(0, 0);
    return undefined;
    }
  }, [location.key, redirecting]); // eslint-disable-line react-hooks/exhaustive-deps

  return redirecting;
}

/**
 * Keeps body.keyboard-open while the on-screen keyboard is up, where the app's Keyboard plugin
 * isn't there to say so (Safari, the Simulator, older builds). The plugin's own events
 * (lib/native.js trackKeyboard) win inside the app.
 */
export function useKeyboardClass() {
  useEffect(() => {
    if (Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("Keyboard")) return undefined;
    const viewport = window.visualViewport;
    const touch = matchMedia("(pointer: coarse)").matches;
    const typing = (element) =>
      element?.matches?.(
        "textarea, [contenteditable=''], [contenteditable='true'], input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit], [type=reset], [type=file], [type=color], [type=image], [type=hidden])",
      ) && !element.readOnly;
    const update = () => {
      const squeezed = viewport ? window.innerHeight - viewport.height > 140 : false;
      const open = squeezed || (touch && typing(document.activeElement));
      document.body.classList.toggle("keyboard-open", Boolean(open));
    };
    const later = () => requestAnimationFrame(update);
    viewport?.addEventListener("resize", update);
    document.addEventListener("focusin", update);
    document.addEventListener("focusout", later);
    update();
    return () => {
      viewport?.removeEventListener("resize", update);
      document.removeEventListener("focusin", update);
      document.removeEventListener("focusout", later);
      document.body.classList.remove("keyboard-open");
    };
  }, []);
}

const partOf = (page, selector) => (page?.matches?.(selector) ? page : page?.querySelector(selector));

/**
 * The small frosted bar at the top of the screen. It stays out of sight while a section's large
 * title (or home's wordmark) is on screen and fades in once that scrolls under the status bar,
 * carrying the title (and the back button on a pushed screen). Tapping the title scrolls to the top.
 */
export function AppTopBar() {
  const location = useLocation();
  const [state, setState] = useState({ shown: false, title: "", mark: false, back: "", scrolled: false });
  const latest = useRef(state);

  useEffect(() => {
    let frame = 0;
    let safeTop = null;
    const measure = () => {
      frame = 0;
      // The strip behind the status bar is exactly the safe-area inset tall.
      safeTop ??= document.querySelector(".app-topbar-strip")?.getBoundingClientRect().height ?? 0;
      const page = pageShown();
      const mast = document.querySelector(".world > .world-mast");
      const screen = partOf(page, ".app-screen");
      // A page without a large title can name one element for the bar (the shrine's name, lists/101 B2).
      const heading = (screen ?? page)?.querySelector(".app-section__title, [data-bar-title]");
      const anchor = heading ?? (mast && getComputedStyle(mast).display !== "none" ? mast : null);
      const barBottom = safeTop + 44;
      const shown = anchor ? anchor.getBoundingClientRect().bottom < barBottom : window.scrollY > 40;
      const mark = !heading && Boolean(mast);
      const title = heading ? (heading.dataset.short || heading.textContent || "").trim() : "";
      const backButton = screen?.querySelector(".app-screen__back");
      const back = backButton ? (backButton.textContent || "back").trim() : "";
      // The strip behind the clock stays clear until something scrolls under it (#289 B3).
      const scrolled = window.scrollY > 0;
      const next = { shown, title, mark, back, scrolled };
      const prev = latest.current;
      if (prev.shown !== next.shown || prev.title !== next.title || prev.mark !== next.mark || prev.back !== next.back || prev.scrolled !== next.scrolled) {
        latest.current = next;
        setState(next);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Sections render after their chunk and data arrive: look again when the content changes.
    const content = document.getElementById("world-main");
    const observer = content ? new MutationObserver(schedule) : null;
    observer?.observe(content, { childList: true, subtree: true });
    schedule();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [location.key]);

  const toTop = () => {
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };
  const goBack = () => partOf(pageShown(), ".app-screen")?.querySelector(".app-screen__back")?.click();

  return (
    <>
      <div className="app-topbar-strip" data-scrolled={state.scrolled || undefined} aria-hidden="true" />
      <div className="app-topbar" data-shown={state.shown} aria-hidden={!state.shown}>
        {state.back && (
          <button type="button" className="app-screen__back app-topbar__back" onClick={goBack} tabIndex={state.shown ? 0 : -1}>
            {state.back}
          </button>
        )}
        <button
          type="button"
          className={state.mark ? "app-topbar__title app-topbar__title--mark" : "app-topbar__title"}
          onClick={toTop}
          tabIndex={state.shown ? 0 : -1}
          aria-label={`${state.mark ? "ilov3u" : state.title}, back to the top`}
        >
          {state.mark ? (
            <LogoWord />
          ) : (
            state.title
          )}
        </button>
      </div>
    </>
  );
}
