// What the paywall and the welcome stand on: a page over everything. It's a real dialog, because the chat's looks are
// one too, and anything else would open behind them. Taps and keys end here: a sheet underneath that closes on a tap
// beside it (or on Escape) stays open, with whatever they were trying on.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const STAYS = ["pointerdown", "pointerup", "mousedown", "touchstart", "touchend", "click", "keydown", "wheel", "touchmove"];
const stop = (event) => event.stopPropagation();

export default function Over({ label, className = "", leaving = false, onClose, children }) {
  const [host] = useState(() => document.createElement("div"));
  const page = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  // (Before the dialog opens: it has to be in the page.)
  useLayoutEffect(() => {
    document.body.append(host);
    STAYS.forEach((type) => host.addEventListener(type, stop, { passive: true }));
    const dialog = page.current;
    const before = document.activeElement;
    dialog.showModal?.();
    dialog.focus({ preventScroll: true });
    const cancel = (event) => {
      event.preventDefault();
      close.current();
    };
    dialog.addEventListener("cancel", cancel);
    return () => {
      dialog.removeEventListener("cancel", cancel);
      dialog.close?.();
      host.remove();
      before?.focus?.({ preventScroll: true });
    };
  }, [host]);
  useEffect(() => {
    document.documentElement.dataset.plOver = "";
    return () => delete document.documentElement.dataset.plOver;
  }, []);
  return createPortal(
    <dialog ref={page} className={`pl-over ${className}`.trim()} aria-label={label} tabIndex={-1} data-leaving={leaving || undefined}>
      {children}
    </dialog>,
    host,
  );
}

export const Cross = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <path d="m3 3 10 10M13 3 3 13" />
  </svg>
);
