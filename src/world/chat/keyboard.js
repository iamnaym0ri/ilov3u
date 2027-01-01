// The composer rides on the keyboard. In the app the web view used to be resized by the
// Keyboard plugin's "native" mode, which waits for the keyboard's whole animation (+0.2 s) before
// resizing, so the composer lagged behind. While the chat is open the plugin is switched to "none"
// and the chat moves itself: keyboardWillShow arrives as the keyboard starts to rise, with its final
// height, and the composer and messages glide up with it (transform only, on the keyboard's own
// curve). Once the keyboard has settled the lift is committed into the layout (the message list
// gets shorter by the same amount and its scroll position moves with it), so nothing jumps and
// every message stays reachable. Hiding plays the same thing backwards.
//
// The emoji and GIFs live where the keyboard is (emoji/Dock.jsx): the dock asks for its room here, and the composer
// stands on whichever of the two is higher, so one can go while the other comes and nothing above them moves.
//
// Safari (the website, the Simulator) keeps following visualViewport, which is all it offers.
import { useEffect, useMemo, useRef } from "react";
import { Capacitor } from "@capacitor/core";
import { pageSlides } from "../../lib/keyboardSlide.js";
import { localStore } from "../../lib/deviceUser.js";

export const SHOW_MS = 260;
/** How tall this phone's keyboard was the last time it was up: the dock is as tall. Before that, what's usual. */
const TALL = "keyboard-tall";
const usual = () => (window.innerHeight < 700 ? 262 : 346);
const rememberedTall = () => {
  try {
    const kept = Number(localStore.getItem(TALL));
    return kept > 180 && kept < window.innerHeight * 0.62 ? kept : usual();
  } catch {
    return usual();
  }
};
const rememberTall = (height) => {
  try {
    localStore.setItem(TALL, String(Math.round(height)));
  } catch {
    // Not kept: the usual height next time.
  }
};

/** Whether the app's Keyboard plugin is here (only in the iPhone app). */
export const nativeKeyboard = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("Keyboard");

/**
 * @param shell the .chat root; it receives --chat-lift (px, applied as a transform) and
 *        --chat-settled (px, taken out of the layout) and data-kb ("up" | "down").
 * @param viewport the scrolling message list, whose scroll position follows each commit.
 * @returns { tall(), up(), dock(px), listen(fn) }: the keyboard's height, whether it's up, the room the dock asks
 *          for from the screen's bottom edge, and news of the keyboard's height.
 */
export function useKeyboardLift({ shell, viewport, enabled }) {
  const state = useRef({ lift: 0, settled: 0, listLift: 0, timer: 0, board: 0, keyboard: 0, dock: 0, move: () => {}, ears: new Set() });
  const keys = useMemo(
    () => ({
      tall: () => state.current.board || rememberedTall(),
      up: () => state.current.board > 0,
      dock: (px) => {
        const s = state.current;
        if (s.dock === px) return;
        s.dock = px;
        s.move(Math.max(s.keyboard, px));
      },
      listen: (fn) => {
        state.current.ears.add(fn);
        return () => state.current.ears.delete(fn);
      },
    }),
    [],
  );

  useEffect(() => {
    const root = shell.current;
    if (!enabled || !root) return undefined;
    const s = state.current;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    // What the composer already keeps clear at the bottom (the tab bar and home indicator), less the
    // 8 pt it keeps between its row and whatever is under it.
    const clearance = () => {
      const composer = root.querySelector(".composer");
      return composer ? Math.max(0, (parseFloat(getComputedStyle(composer).paddingBottom) || 0) - 8) : 0;
    };
    const apply = ({ animate }) => {
      root.dataset.kbAnimate = animate && !reduced ? "1" : "0";
      root.style.setProperty("--chat-lift", `${-(s.lift - s.settled)}px`);
      root.style.setProperty("--chat-list-lift", `${-(s.listLift)}px`);
      root.style.setProperty("--chat-settled", `${s.settled}px`);
    };
    const list = () => viewport.current;

    // How far the messages must rise so the newest stays just above the composer: all the way
    // when the list is full, not at all when a short chat ends well above where the composer goes.
    const neededListLift = (amount) => {
      const node = list();
      const composer = root.querySelector(".composer");
      if (!node || !composer) return amount;
      const items = node.querySelectorAll("[data-message-id], .typing-row");
      const lastItem = items[items.length - 1];
      if (!lastItem) return 0;
      const contentBottom = Math.min(lastItem.getBoundingClientRect().bottom, node.getBoundingClientRect().bottom);
      const composerTopAfter = composer.getBoundingClientRect().top - amount;
      return Math.max(0, Math.min(amount, contentBottom - composerTopAfter + 6));
    };

    const commit = () => {
      // The keyboard has settled: move the lift into the layout and the list's scroll position.
      const node = list();
      const top = node ? node.scrollTop : 0;
      const listLift = s.listLift;
      s.settled = s.lift;
      s.listLift = 0;
      apply({ animate: false });
      if (node && listLift) node.scrollTop = top + listLift;
      root.dataset.kb = s.lift > 0 ? "up" : "down";
    };

    const move = (height) => {
      clearTimeout(s.timer);
      const target = Math.max(0, Math.round(height - clearance()));
      if (target === s.lift && s.settled === target) return;
      const node = list();
      if (s.settled > 0) {
        // Un-commit first (no animation): the list grows back and is held in place by a transform.
        // (Read the scroll position first: growing the list may already pull it back by itself.)
        const top = node ? node.scrollTop : 0;
        const back = Math.min(s.settled, top);
        s.lift = s.settled;
        s.settled = 0;
        s.listLift = back;
        apply({ animate: false });
        if (node) node.scrollTop = top - back;
        void root.offsetHeight; // the un-committed frame is laid out before the glide starts
      }
      const rising = target > s.lift;
      s.listLift = rising ? s.listLift + neededListLift(target - s.lift) : Math.min(s.listLift, target);
      s.lift = target;
      root.dataset.kb = target > 0 ? "moving" : "down";
      apply({ animate: true });
      s.timer = setTimeout(commit, reduced ? 0 : SHOW_MS + 40);
    };

    s.move = move;
    if (s.dock) move(s.dock);
    // `board` is the keyboard as it is; `keyboard` what of it the composer rides on (not for a field elsewhere).
    const board = (height, mine = true) => {
      s.board = height;
      s.keyboard = mine ? height : 0;
      if (height > 180) rememberTall(height);
      move(Math.max(s.keyboard, s.dock));
      s.ears.forEach((fn) => fn(height));
    };
    // From a field over the chat straight back to its own, the keyboard stays up and may not say so again.
    const taken = (event) => {
      if (s.board && !s.keyboard && event.target.matches?.("textarea, [contenteditable]")) board(s.board);
    };
    root.addEventListener("focusin", taken);

    let cleanup = () => {};
    let done = false;
    if (nativeKeyboard()) {
      root.dataset.kbNative = "1";
      import("@capacitor/keyboard").then(async ({ Keyboard }) => {
        if (done) return;
        // (From 1.0 (16) it's "none" everywhere: the app slides its page, lib/keyboardSlide.js.)
        if (!pageSlides()) await Keyboard.setResizeMode({ mode: "none" }).catch(() => {});
        // A field in a sheet over the chat: the whole page slides for that one, the chat with it.
        const elsewhere = () => pageSlides() && document.activeElement?.matches("input, textarea, [contenteditable]") && !root.contains(document.activeElement);
        const shown = await Keyboard.addListener("keyboardWillShow", ({ keyboardHeight }) => board(keyboardHeight, !elsewhere()));
        const hidden = await Keyboard.addListener("keyboardWillHide", () => board(0));
        // The page itself never scrolls while the chat is open (the chat moves for the keyboard on
        // its own). If iOS nudges it anyway to show the field, put it straight back.
        // (Left for another section it still hears this for a moment: that page's place is not the chat's to put back, shared/shelf.js.)
        const left = () => root.closest("[data-sx-old], [data-sx-away]");
        const settle = () => !left() && (window.scrollY || document.documentElement.scrollTop) && window.scrollTo(0, 0);
        const shownDone = await Keyboard.addListener("keyboardDidShow", settle);
        const hiddenDone = await Keyboard.addListener("keyboardDidHide", settle);
        window.addEventListener("scroll", settle, { passive: true });
        cleanup = () => {
          shown.remove();
          hidden.remove();
          shownDone.remove();
          hiddenDone.remove();
          window.removeEventListener("scroll", settle);
          if (!pageSlides()) Keyboard.setResizeMode({ mode: "native" }).catch(() => {});
        };
        if (done) cleanup();
      });
    }
    // Local development: the same glide without a phone (`__chatKeyboard(336)`, `__chatKeyboard(0)`).
    if (import.meta.env.DEV) window.__chatKeyboard = (height) => board(height);
    return () => {
      done = true;
      root.removeEventListener("focusin", taken);
      s.move = () => {};
      clearTimeout(s.timer);
      cleanup();
      if (import.meta.env.DEV) delete window.__chatKeyboard;
      s.lift = 0;
      s.settled = 0;
      s.listLift = 0;
      s.board = 0;
      s.keyboard = 0;
      s.dock = 0;
      root.style.removeProperty("--chat-lift");
      root.style.removeProperty("--chat-list-lift");
      root.style.removeProperty("--chat-settled");
      delete root.dataset.kbNative;
    };
  }, [shell, viewport, enabled]);
  return keys;
}
