import { useEffect, useId, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { BATTERY, BATTERY_MAX, plainWords } from "../../../../shared/feelings.js";

// The social battery picker (P1, SPEC section 4): a long battery of 8 cells you drag across. The
// level snaps to the cell under the finger (left of the first cell's middle is 0); each new cell
// pops in with a selection tick, cells dragged back over empty with a fade, a tap jumps there, and
// it saves on lift. For VoiceOver it's one adjustable element: swipe up or down to change it. Beside its words
// stands the battery itself, a small person of its own: it fills, and its face says the rest.

const MOUTHS = { hiding: "M19.5 38h5", low: "M20.3 38.5a1.7 1.9 0 1 0 3.4 0 1.7 1.9 0 1 0-3.4 0", mid: "M18.5 37q3.5 3 7 0", high: "M17.5 36.5h9q-.5 5-4.5 5t-4.5-5Z" };
const EYES = { hiding: "M13 31.5h5M26 31.5h5", low: "M12.8 30.5q2.7 2.6 5.4 0M25.8 30.5q2.7 2.6 5.4 0", mid: "M15.5 30v1.5M28.5 30v1.5", high: "M12.8 32q2.7-3.4 5.4 0M25.8 32q2.7-3.4 5.4 0" };

/** The social battery as someone: hiding, tired, fine, or all smiles. */
export function BatteryBuddy({ level, size = 60 }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const face = level === 0 ? "hiding" : (BATTERY[level]?.band ?? "mid");
  return (
    <svg className="us-buddy" data-face={face} width={(size * 44) / 60} height={size} viewBox="0 0 44 60" aria-hidden="true" focusable="false">
      <clipPath id={id}>
        <rect x="6" y="9" width="32" height="46" rx="9" />
      </clipPath>
      <path d="M17 8V5.5A2.5 2.5 0 0 1 19.5 3h5A2.5 2.5 0 0 1 27 5.5V8" fill="var(--border-strong)" />
      <rect x="4" y="7" width="36" height="50" rx="11" fill="var(--surface-raised)" stroke="var(--border-strong)" strokeWidth="2.2" />
      <g clipPath={`url(#${id})`}>
        <rect className="us-buddy__fill" x="6" y="9" width="32" height="46" fill="var(--bat)" style={{ transform: `scaleY(${level / BATTERY_MAX})` }} />
      </g>
      <g className="us-buddy__face" fill="none" stroke="var(--bat-ink)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path className="us-buddy__eyes" d={EYES[face]} strokeWidth={face === "mid" ? 3.4 : 2.2} />
        <path d={MOUTHS[face]} fill={face === "high" ? "var(--bat-ink)" : "none"} />
      </g>
      {face !== "hiding" && <path d="M10.8 35.5h1.6M31.6 35.5h1.6" stroke="var(--mat-ruby)" strokeWidth="3.2" strokeLinecap="round" opacity=".45" />}
    </svg>
  );
}

/** The level under `x` (px from the battery's left), from the cells' middles. */
export function levelAt(x, cells) {
  let level = 0;
  for (const cell of cells) if (x >= cell.left + cell.width / 2) level += 1;
  return Math.min(BATTERY_MAX, level);
}

export default function BatteryPicker({ value, onChange, label = "social battery" }) {
  const [level, setLevel] = useState(value ?? 0);
  const [fresh, setFresh] = useState(-1);
  const root = useRef(null);
  const dragging = useRef(false);
  const latest = useRef(level);
  latest.current = level;
  useEffect(() => {
    if (!dragging.current) setLevel(value ?? 0);
  }, [value]);

  const row = BATTERY[level];
  const set = (next) => {
    if (next === latest.current) return;
    if (next > latest.current) setFresh(next - 1);
    setLevel(next);
    haptic("selection");
  };
  const measure = (clientX) => {
    const cells = [...root.current.querySelectorAll(".us-bat__cell")].map((cell) => cell.getBoundingClientRect());
    return levelAt(clientX, cells);
  };
  const onPointerDown = (event) => {
    dragging.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    set(measure(event.clientX));
  };
  const onPointerMove = (event) => dragging.current && set(measure(event.clientX));
  const finish = () => {
    if (!dragging.current) return;
    dragging.current = false;
    if (latest.current !== value) onChange?.(latest.current);
  };
  const onKeyDown = (event) => {
    const step = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[event.key];
    const jump = event.key === "Home" ? 0 : event.key === "End" ? BATTERY_MAX : null;
    if (step == null && jump == null) return;
    event.preventDefault();
    const next = jump ?? Math.max(0, Math.min(BATTERY_MAX, latest.current + step));
    set(next);
    if (next !== value) onChange?.(next);
  };

  return (
    <div className="us-bat" data-band={row.band}>
      <div className="us-bat__now" aria-hidden="true">
        <BatteryBuddy level={level} />
        <p>
          <b>{row.title}</b>
          <span>{row.line}</span>
        </p>
      </div>
      <div
        ref={root}
        className="us-bat__shell"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={BATTERY_MAX}
        aria-valuenow={level}
        aria-valuetext={`${level} of ${BATTERY_MAX}, ${plainWords(row.say ?? row.word)}. ${plainWords(row.line)}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
        onKeyDown={onKeyDown}
      >
        <span className="us-bat__cells">
          {BATTERY.slice(1).map((_, i) => (
            <span key={i} className={`us-bat__cell${i < level ? " is-on" : ""}${i === fresh && i < level ? " is-new" : ""}`} onAnimationEnd={() => i === fresh && setFresh(-1)} />
          ))}
        </span>
        <span className="us-bat__nub" aria-hidden="true" />
      </div>
      <p className="us-bat__ends" aria-hidden="true">
        <span>0%</span>
        <span>fully charged</span>
      </p>
    </div>
  );
}
