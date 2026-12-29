import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { prefersLessMotion } from "../../../shared/effects.js";
import { closeDoor, openDoor } from "./door.js";
import "./GameSheet.css";

// The full-screen sheet every game (and the sketchbook) opens in: above the header and the tab bar, safe areas padded, a 44 pt top bar with "‹ play" and
// the title, and a stage the game fills. Nothing behind it scrolls while it's open. Portalled to
// <body>, because the content column is its own stacking context.

const EXIT_MS = 240;

/** Where a game's own buttons go in the bar, at the right (a node for a portal; null until it's there). */
const Slot = createContext(null);
export const useSheetSlot = () => useContext(Slot);

/** Tells the iPhone app to pause its edge swipe-back while a game is open (if the build supports it). */
function setSwipeBack(enabled) {
  try {
    window.webkit?.messageHandlers?.appSwipeBack?.postMessage(enabled);
  } catch {
    // Older builds have no such handler; the swipe then simply closes the game.
  }
}

export default function GameSheet({ open, title, backLabel = "play", onClose, children, stageClassName = "", trailing = null, door = null }) {
  const [mounted, setMounted] = useState(open);
  const [leaving, setLeaving] = useState(false);
  const [slot, setSlot] = useState(null);
  const panel = useRef(null);
  // Which picture on the shelf it opened from (kept while it closes: by then the address has let go of it).
  const from = useRef(door);
  if (door) from.current = door;

  useEffect(() => {
    if (open) {
      setMounted(true);
      setLeaving(false);
      if (mounted) panel.current?.getAnimations?.().forEach((each) => each.cancel()); // opened again on its way out
      return undefined;
    }
    if (!mounted) return undefined;
    const back = closeDoor(from.current, panel.current);
    setLeaving(back ? "door" : "fall");
    const timer = setTimeout(() => {
      setMounted(false);
      setLeaving(false);
    }, prefersLessMotion() ? 0 : back ? 140 : EXIT_MS);
    return () => clearTimeout(timer);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // Out of its picture when that's on the screen; otherwise it rises (GameSheet.css).
  useLayoutEffect(() => {
    if (mounted && open && openDoor(from.current, panel.current)) panel.current.dataset.opened = "";
  }, [mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!mounted) return undefined;
    const root = document.documentElement;
    root.classList.add("game-sheet-open");
    setSwipeBack(false);
    const previous = document.activeElement;
    panel.current?.focus({ preventScroll: true });
    const onKey = (event) => {
      if (event.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      root.classList.remove("game-sheet-open");
      setSwipeBack(true);
      document.removeEventListener("keydown", onKey);
      previous?.focus?.({ preventScroll: true });
    };
  }, [mounted]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mounted) return null;
  return createPortal(
    <div
      ref={panel}
      className="game-sheet"
      data-leaving={leaving || undefined}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      tabIndex={-1}
    >
      <header className="game-sheet__bar">
        <button type="button" className="game-sheet__back" onClick={onClose}>
          {backLabel}
        </button>
        <h2 className="game-sheet__title">{title}</h2>
        <div className="game-sheet__trailing">
          <span className="game-sheet__slot" ref={setSlot} />
          {trailing}
        </div>
      </header>
      <div className={`game-sheet__stage ${stageClassName}`.trim()}>
        <Slot.Provider value={slot}>{children}</Slot.Provider>
      </div>
    </div>,
    document.body,
  );
}
