// A photo or film on its way. In the message: one ring for the whole of it, where a film's play button stands, with a
// cross that takes it back; it runs through every step once (lib/sendJobs.js) and gives its place to the play button. In
// the tray: a thin ring while one is being got ready.
import { useEffect, useRef, useState } from "react";
import { ChatIcon } from "./parts.jsx";
import "./going.css";

export const isGoing = (item) => typeof item?.progress === "number" && item.progress < 100;

/** The line itself, `value` 0 to 100. */
export function Ring({ value, size, width = 2.5 }) {
  const r = (size - width) / 2 - 2;
  const round = 2 * Math.PI * r;
  return (
    <svg className="snd-ring" viewBox={`0 0 ${size} ${size}`} width={size} height={size} fill="none" strokeWidth={width} aria-hidden="true">
      <circle cx={size / 2} cy={size / 2} r={r} />
      <circle cx={size / 2} cy={size / 2} r={r} strokeDasharray={round} strokeDashoffset={round * (1 - Math.max(0.05, Math.min(100, value) / 100))} />
    </svg>
  );
}

const LEAVE_MS = 260;

export function Going({ items, onStop, waits = false, small = false }) {
  const on = items.some(isGoing);
  const value = on ? items.reduce((sum, item) => sum + (item.progress ?? 100), 0) / items.length : 100;
  // It stays a moment after the last step: full, then gone, with the play button under it already.
  const [left, setLeft] = useState(!on);
  const was = useRef(on);
  useEffect(() => {
    if (on) {
      was.current = true;
      setLeft(false);
      return undefined;
    }
    if (!was.current) return undefined;
    was.current = false;
    const timer = setTimeout(() => setLeft(true), LEAVE_MS);
    return () => clearTimeout(timer);
  }, [on]);
  if (!on && left) return null;
  const size = small ? 34 : 52;
  return (
    <button
      type="button"
      className="snd-going"
      data-small={small || undefined}
      data-leaving={!on || undefined}
      data-waits={waits || undefined}
      disabled={!on}
      aria-label={`on its way, ${Math.round(value)}%. stop it`}
      onClick={(event) => {
        event.stopPropagation();
        onStop?.();
      }}
    >
      <Ring value={value} size={size} width={small ? 2 : 2.5} />
      <ChatIcon name="close" size={small ? 11 : 15} stroke={2.4} />
    </button>
  );
}
