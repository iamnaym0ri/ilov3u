import { useEffect, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { BATTERY, BATTERY_MAX, plainWords } from "../../../../shared/feelings.js";

// The social battery picker (P1, SPEC section 4): a long battery of 8 cells you drag across. The
// level snaps to the cell under the finger (left of the first cell's middle is 0); each new cell
// pops in with a selection tick, cells dragged back over empty with a fade, a tap jumps there, and
// it saves on lift. For VoiceOver it's one adjustable element: swipe up or down to change it.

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
    <div className="us-bat">
      <p className="us-bat__now" aria-hidden="true">
        <b>{row.title}</b>
        <span>{row.line}</span>
      </p>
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
