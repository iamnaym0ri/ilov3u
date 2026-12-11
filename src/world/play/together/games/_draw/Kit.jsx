import { INKS, INK_NAMES } from "../../../../../../shared/duo/drawing.js";
import "./draw.css";

// The small drawing kit both drawing games share (a small kit evens out skill): six inks, an
// eraser, thin or thick, undo, and the game's own send button at the end of the row. Every button
// is at least 44 pt. (How much ink is left shows on the paper itself: InkLevel.)

function EraserIcon() {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <g transform="rotate(-35 16 16)">
        <rect x="5" y="10" width="22" height="12" rx="3.5" fill="#ffc2d6" />
        <rect x="5" y="10" width="8" height="12" rx="3.5" fill="#8fc9f0" />
        <rect x="9.5" y="10" width="3.5" height="12" fill="#8fc9f0" />
        <rect x="5" y="10" width="22" height="12" rx="3.5" fill="none" stroke="#54385f" strokeOpacity="0.35" strokeWidth="1.4" />
      </g>
    </svg>
  );
}

function UndoIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M9 7 4.5 11.5 9 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 11.5h9a5 5 0 0 1 0 10h-3" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export default function Kit({ ink, size, eraser, onInk, onSize, onEraser, onUndo, canUndo, action = null, disabled = false }) {
  const colour = INKS[ink];
  return (
    <div className="ink-kit" data-disabled={disabled || undefined}>
      <div className="ink-kit__inks" role="radiogroup" aria-label="ink">
        {INKS.map((value, index) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={!eraser && ink === index}
            aria-label={INK_NAMES[index]}
            className="ink-kit__ink"
            style={{ "--ink": value }}
            disabled={disabled}
            onClick={() => onInk(index)}
          >
            <span />
          </button>
        ))}
        <button type="button" role="radio" aria-checked={eraser} aria-label="eraser" className="ink-kit__eraser" disabled={disabled} onClick={onEraser}>
          <EraserIcon />
        </button>
      </div>
      <div className="ink-kit__row">
        <div className="ink-kit__sizes" role="radiogroup" aria-label="brush size">
          {["thin", "thick"].map((name, index) => (
            <button key={name} type="button" role="radio" aria-checked={size === index} aria-label={name} className="ink-kit__size" data-size={name} disabled={disabled} onClick={() => onSize(index)}>
              <span style={{ "--ink": eraser ? "#b9a8c4" : colour }} />
            </button>
          ))}
        </div>
        <button type="button" className="ink-kit__undo" disabled={disabled || !canUndo} onClick={onUndo}>
          <UndoIcon />
          undo
        </button>
        <span className="ink-kit__spacer" />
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
      {level >= 0.6 && <span className="ink-level__bar" role="meter" aria-label="ink left" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(left * 100)} style={{ "--left": `${left * 100}%` }} />}
    </span>
  );
}
