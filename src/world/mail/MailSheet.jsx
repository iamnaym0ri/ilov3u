import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Glyph } from "./art.jsx";

// The bottom sheet of notes & letters (2l): the write chooser, the letter's ritual, the sticky
// note and ticket sheet, and the open-when nudge. Portalled to the body, over the reveal layer.

/** A bottom sheet: a header with a corner button each side, a body, an optional foot. */
export function MailSheet({ open, title, onClose, left, right, full = false, foot, children, label }) {
  const panel = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && onClose?.();
    window.addEventListener("keydown", onKey);
    panel.current?.focus();
    try {
      window.webkit?.messageHandlers?.appSwipeBack?.postMessage(false);
    } catch {
      // older builds
    }
    return () => {
      window.removeEventListener("keydown", onKey);
      try {
        window.webkit?.messageHandlers?.appSwipeBack?.postMessage(true);
      } catch {
        // older builds
      }
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open) return null;
  return createPortal(
    <div className="mail-sheet" data-full={full || undefined} onClick={(event) => event.target === event.currentTarget && onClose?.()}>
      <div ref={panel} className="mail-sheet__panel" role="dialog" aria-modal="true" aria-label={label ?? title} tabIndex={-1}>
        <div className="mail-sheet__grabber" aria-hidden="true" />
        <header className="mail-sheet__head">
          {left ?? (
            <button type="button" className="mail-sheet__corner" onClick={onClose} aria-label="close">
              <Glyph name="close" size={18} />
            </button>
          )}
          <h2>{title}</h2>
          {right ?? <span />}
        </header>
        <div className="mail-sheet__body">{children}</div>
        {foot && <div className="mail-sheet__foot">{foot}</div>}
      </div>
    </div>,
    document.body,
  );
}

