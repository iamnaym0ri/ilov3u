// The composer's plus (round 2): everything that isn't words lives behind one button, so the field has
// the room. The menu grows out of the button and folds back into it; the keyboard stays where it is.
import { useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import "./plus.css";

const OUT_MS = 170;

const ICONS = {
  photos: (
    <>
      <rect x="3.6" y="6.4" width="13.6" height="11.6" rx="2.8" />
      <path d="M7 3.9h10.4a3 3 0 0 1 3 3v8.2" />
      <path className="plus__sun" d="M8 10.6h.01" strokeWidth="2.8" />
      <path d="m4.2 16.2 3.5-3 2.6 2 2.9-3.2 3.8 4" />
    </>
  ),
  emoji: (
    <>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M8.6 14.2c1.8 2.2 5 2.2 6.8 0" />
      <path className="plus__blink" d="M9.2 9.9h.01M14.8 9.9h.01" strokeWidth="2.6" />
    </>
  ),
  draw: (
    <>
      <path className="plus__pen" d="m13.8 5.4 1.3-1.3a2 2 0 0 1 2.9 0 2 2 0 0 1 0 2.9l-7.6 7.6-3.6.8.8-3.6 6.2-6.4Z" />
      <path className="plus__stroke" d="M4.4 19.6c2.6-2 4.2 1.4 6.6.2s3-2 5-.6 2.6.8 3.6.2" pathLength="1" />
    </>
  ),
  secret: (
    <>
      <path d="M3.4 9.6c2 3.2 5 5 8.6 5s6.6-1.8 8.6-5" />
      <path className="plus__lashes" d="m6 12.8-1.7 2M9.7 14.5l-.7 2.7M14.3 14.5l.7 2.7M18 12.8l1.7 2" />
    </>
  ),
};

/**
 * `items`: [{ key, label, on?, disabled?, onPick }]. `open`; `onClose()`. Picking closes it. The page
 * under it takes no tap meanwhile: the first one outside only closes.
 */
export default function PlusMenu({ open, items, onClose }) {
  const [state, setState] = useState(open ? "open" : "closed");
  const root = useRef(null);
  useEffect(() => {
    if (open) {
      setState("open");
      return undefined;
    }
    setState((now) => (now === "closed" ? now : "leaving"));
    const gone = setTimeout(() => setState("closed"), OUT_MS);
    return () => clearTimeout(gone);
  }, [open]);
  useEffect(() => {
    if (!open) return undefined;
    const outside = (event) => {
      if (root.current?.contains(event.target) || event.target.closest?.(".composer__plus")) return;
      if (event.type === "pointerdown") event.preventDefault();
      onClose();
    };
    const key = (event) => event.key === "Escape" && onClose();
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("keydown", key);
    };
  }, [open, onClose]);
  if (state === "closed") return null;
  const keepFocus = (event) => event.preventDefault();
  return (
    <div ref={root} className="plus" role="menu" aria-label="add to your message" data-leaving={state === "leaving" || undefined}>
      <span className="plus__paper" aria-hidden="true" />
      {items.map((item, i) => (
        <button
          key={item.key}
          type="button"
          role={item.on === undefined ? "menuitem" : "menuitemcheckbox"}
          aria-checked={item.on}
          className="plus__item"
          data-item={item.key}
          style={{ "--i": items.length - 1 - i }}
          disabled={item.disabled}
          onPointerDown={keepFocus}
          onMouseDown={keepFocus}
          onClick={() => {
            haptic("light");
            onClose();
            item.onPick();
          }}
        >
          <span className="plus__icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {ICONS[item.key]}
            </svg>
          </span>
          <span className="plus__label">{item.label}</span>
        </button>
      ))}
    </div>
  );
}
