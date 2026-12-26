import { useLayoutEffect, useRef } from "react";
import { haptic } from "../../lib/native.js";
import { reducedMotion } from "./flight.js";
import "./picks.css";

// Lists that change softly: what's new comes up into its place, what leaves fades where it was, and its
// neighbours glide over to close the gap. Give the container's children a `data-soft` key; the same
// data draws nothing and moves nothing (a tab that's kept and shown again is just there).

const IN = "cubic-bezier(0.22, 1, 0.36, 1)";
const MOVE = "cubic-bezier(0.65, 0, 0.35, 1)";

/** `scale`: things that come and go like objects (envelopes) instead of rows. */
export function useSoft(ref, { scale = false } = {}) {
  const was = useRef(null);
  useLayoutEffect(() => {
    const box = ref.current;
    if (!box || !box.offsetParent) return;
    const now = new Map();
    for (const node of box.children) {
      const key = node.dataset?.soft;
      if (key) now.set(key, { node, x: node.offsetLeft, y: node.offsetTop, w: node.offsetWidth, h: node.offsetHeight });
    }
    const before = was.current;
    was.current = now;
    if (!before || reducedMotion()) return;
    let fresh = 0;
    for (const [key, at] of now) {
      const old = before.get(key);
      if (!old) {
        at.node.animate([{ opacity: 0, transform: scale ? "translate3d(0, 10px, 0) scale(0.9)" : "translate3d(0, 10px, 0)" }, { opacity: 1, transform: "none" }], { duration: 380, delay: Math.min(5, fresh) * 32 + (now.size > fresh + 1 ? 150 : 0), easing: IN, fill: "backwards" });
        fresh += 1;
      } else if (Math.abs(old.x - at.x) > 1 || Math.abs(old.y - at.y) > 1) {
        at.node.animate([{ transform: `translate3d(${old.x - at.x}px, ${old.y - at.y}px, 0)` }, { transform: "none" }], { duration: 380, easing: MOVE });
      }
    }
    for (const [key, old] of before) {
      if (now.has(key) || !old.w) continue;
      const ghost = old.node.cloneNode(true);
      ghost.removeAttribute("data-soft");
      ghost.setAttribute("aria-hidden", "true");
      ghost.inert = true;
      Object.assign(ghost.style, { position: "absolute", left: `${old.x}px`, top: `${old.y}px`, width: `${old.w}px`, height: `${old.h}px`, margin: "0", pointerEvents: "none" });
      box.append(ghost);
      const gone = ghost.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: scale ? "scale(0.9)" : "translate3d(-14px, 0, 0)" }], { duration: 180, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" });
      gone.finished.catch(() => {}).then(() => ghost.remove());
    }
  });
}

/** A list that does so. */
export function SoftList({ as: Tag = "ul", scale = false, className, children, ...rest }) {
  const ref = useRef(null);
  useSoft(ref, { scale });
  return (
    <Tag ref={ref} className={`soft ${className ?? ""}`.trim()} {...rest}>
      {children}
    </Tag>
  );
}

/**
 * Two or three choices in a row under one thumb that travels to the chosen one. `options`:
 * [[key, what it shows], …].
 */
export function Seg({ label, value, options, onChange, className = "" }) {
  const at = Math.max(0, options.findIndex(([key]) => key === value));
  return (
    <div className={`mail-tabs ${className}`.trim()} role="radiogroup" aria-label={label} style={{ "--n": options.length, "--at": at }}>
      <span className="mail-tabs__thumb" aria-hidden="true" />
      {options.map(([key, text]) => (
        <button key={key} type="button" role="radio" aria-checked={value === key} onClick={() => value !== key && onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/**
 * A row of drawn things to choose from, all one size, and one ring that travels to the chosen one. Wider than
 * the sheet, it scrolls, and the chosen one comes to the middle.
 */
export function Picks({ label, value, options, onChange, wide = false }) {
  const row = useRef(null);
  const at = options.findIndex(([key]) => key === value);
  // Opened on a choice further along: it's in view from the start.
  useLayoutEffect(() => {
    const node = row.current;
    const chosen = node?.querySelector('[aria-checked="true"]');
    if (chosen) node.scrollLeft = chosen.offsetLeft - (node.clientWidth - chosen.offsetWidth) / 2;
  }, []);
  return (
    <div ref={row} className="mail-picks" role="radiogroup" aria-label={label} data-wide={wide || undefined} style={{ "--n": options.length, "--at": Math.max(0, at) }}>
      <span className="mail-picks__ring" data-none={at < 0 || undefined} aria-hidden="true" />
      {options.map(([key, name, art]) => (
        <button
          key={key}
          type="button"
          role="radio"
          aria-checked={value === key}
          aria-label={name}
          className="mail-pick"
          onClick={(event) => {
            if (value !== key) {
              haptic("selection");
              onChange(key);
            }
            const chosen = event.currentTarget;
            row.current?.scrollTo?.({ left: chosen.offsetLeft - (row.current.clientWidth - chosen.offsetWidth) / 2, behavior: "smooth" });
          }}
        >
          <span className="mail-pick__art" aria-hidden="true">
            {art}
          </span>
          <span className="mail-pick__name" aria-hidden="true">
            {name}
          </span>
        </button>
      ))}
    </div>
  );
}
