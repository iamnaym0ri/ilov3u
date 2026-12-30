import { INKS, INK_NAMES } from "../../../../../../shared/duo/drawing.js";
import { Tool } from "../../../games/_solo/Solo.jsx";
import { useShelf } from "../_tables/parts.jsx";
import { Pen, inkTones } from "./Pens.jsx";
import "./draw.css";

// The small drawing kit both drawing games share (a small kit evens out skill): six pens and a rubber
// standing in a tray, thin or thick, undo, and the game's own send button at the end of the row. Every
// button is at least 44 pt. (How much ink is left shows on the paper itself: InkLevel.)

export default function Kit({ kind = "felt", ink, size, eraser, onInk, onSize, onEraser, onUndo, canUndo, action = null, disabled = false }) {
  const wood = useShelf();
  return (
    <div className="ink-kit" style={wood} data-disabled={disabled || undefined}>
      <div className="ink-tray" role="radiogroup" aria-label="ink">
        {INKS.map((value, index) => (
          <button key={value} type="button" role="radio" aria-checked={!eraser && ink === index} aria-label={INK_NAMES[index]} className="ink-pen" style={inkTones(index)} disabled={disabled} onClick={() => onInk(index)}>
            <Pen kind={kind} cap />
          </button>
        ))}
        <button type="button" role="radio" aria-checked={eraser} aria-label="eraser" className="ink-pen" disabled={disabled} onClick={onEraser}>
          <Pen rubber />
        </button>
        <i className="ink-tray__front" aria-hidden="true" />
      </div>
      <div className="ink-kit__row">
        <Tool icon="undo" label="undo" disabled={disabled || !canUndo} onClick={onUndo} />
        <div className="ink-kit__sizes" role="radiogroup" aria-label="brush size" data-at={size} style={eraser ? { "--ink": "#b9a8c4" } : inkTones(ink)}>
          <i className="ink-kit__here" aria-hidden="true" />
          {["thin", "thick"].map((name, index) => (
            <button key={name} type="button" role="radio" aria-checked={size === index} aria-label={name} className="ink-kit__size" disabled={disabled} onClick={() => onSize(index)}>
              <svg viewBox="0 0 36 24" aria-hidden="true">
                <path d="M6 15C9 6 14 6 17 12S25 18 30 9" strokeWidth={index ? 7 : 2.6} />
              </svg>
            </button>
          ))}
        </div>
        {action}
      </div>
    </div>
  );
}

/**
 * A slim gauge along the bottom of the paper once a drawing is getting big (from 60% of the limit),
 * and `alert` (a stroke that didn't fit) said right there, with a little wiggle.
 */
export function InkLevel({ level, alert = null, alertKey = 0 }) {
  if (level < 0.6 && !alert) return null;
  const left = Math.max(0, 1 - level);
  const note = alert ?? (level >= 0.9 ? (left >= 0.04 ? "almost out of ink ♡" : "out of ink ♡") : null);
  return (
    <span className="ink-level" data-low={level >= 0.9 || undefined}>
      {note && (
        <span className="ink-level__note" key={alertKey} data-alert={alert ? true : undefined} role={alert ? "alert" : undefined}>
          {note}
        </span>
      )}
      {level >= 0.6 && <span className="ink-level__bar" role="meter" aria-label="ink left" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(left * 100)} style={{ "--left": left }} />}
    </span>
  );
}
