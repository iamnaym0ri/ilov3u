import { memo, useRef } from "react";
import { SYMBOLS } from "../../../../../../shared/duo/one-in-common.js";
import { cardLayout } from "./layout.js";

/**
 * One round plate with its eight pictures (a "card" in the rules). `card` is { id, symbols } from the rules' view (null draws the back). Pictures
 * are buttons when `onTap` is given; `glow` lights one up (the one in common), `picked` marks a tap
 * on its way to the server, `wrong` wobbles a slip, `owner` tints the rim (whose card it is).
 */
function Card({ card, seed, owner, label, onTap, glow = null, glowBy, picked = null, wrong = null, disabled = false, state, className = "", style }) {
  const lastTouch = useRef(0);
  if (!card) {
    return (
      <div className={`oic-card oic-card--back ${className}`.trim()} data-owner={owner} data-state={state} style={style} aria-label={label ?? "a card, face down"} role="img">
        <span className="oic-card__back" aria-hidden="true">
          <svg viewBox="0 0 24 22">
            <path d="M12 20S3 14.4 3 8.2A4.7 4.7 0 0 1 12 6a4.7 4.7 0 0 1 9 2.2C21 14.4 12 20 12 20Z" />
          </svg>
        </span>
      </div>
    );
  }
  const layout = cardLayout(seed, card.id);
  // Touch goes to the picture whose centre is nearest the finger (sized by the picture), not to
  // whichever button happens to be on top where two hit areas overlap.
  const onPointerDown = (event) => {
    if (!onTap || disabled || event.button > 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * 100;
    const y = ((event.clientY - box.top) / box.height) * 100;
    const reach = (22 / box.width) * 100; // at least a 44 pt circle around each picture
    let best = null;
    for (const slot of layout) {
      const distance = Math.hypot(x - slot.x, y - slot.y);
      const radius = Math.max(slot.size / 2, reach);
      const score = distance / radius;
      if (distance <= radius * 1.2 && (!best || score < best.score)) best = { slot, score };
    }
    if (!best) return;
    event.preventDefault();
    lastTouch.current = Date.now();
    onTap(card.symbols[best.slot.pick]);
  };
  return (
    <div
      className={`oic-card ${className}`.trim()}
      data-owner={owner}
      data-state={state}
      data-glow-by={glowBy}
      data-live={(onTap && !disabled) || undefined}
      style={style}
      role="group"
      aria-hidden={state === "covered" || undefined}
      aria-label={label}
      onPointerDown={onTap ? onPointerDown : undefined}
    >
      {layout.map((slot) => {
        const symbol = card.symbols[slot.pick];
        const info = SYMBOLS[symbol];
        const style = { left: `${slot.x}%`, top: `${slot.y}%`, "--s": slot.size, "--r": `${slot.rot}deg` };
        const flags = { "data-glow": glow === symbol || undefined, "data-picked": picked === symbol || undefined, "data-wrong": wrong === symbol || undefined };
        return onTap ? (
          <button
            key={slot.pick}
            type="button"
            className="oic-sym"
            style={style}
            {...flags}
            aria-label={info?.name}
            aria-disabled={disabled || undefined}
            onClick={(event) => {
              // Keyboards and VoiceOver (a click with no touch on the card just before it).
              if (event.detail === 0 && !disabled && Date.now() - lastTouch.current > 500) onTap(symbol);
            }}
          >
            <span className="oic-sym__glyph">{info?.emoji}</span>
          </button>
        ) : (
          <span key={slot.pick} className="oic-sym" style={style} {...flags} aria-label={info?.name} role="img">
            <span className="oic-sym__glyph">{info?.emoji}</span>
          </span>
        );
      })}
      {state === "frozen" && (
        <svg className="bo-oic-frost" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="49" />
          <path d="M50 26v48M29 38l42 24M71 38 29 62M44 30l6 6 6-6M44 70l6-6 6 6M29.500 46.500l8-1.500-2.700-7.700M70.500 53.500l-8 1.500 2.700 7.700M70.500 46.500l-8-1.500 2.700-7.700M29.500 53.500l8 1.500-2.700 7.700" />
          <path className="bo-oic-frost__shine" d="M14 40C18 26 28 17 40 13M87 58c-3 13-11 22-22 27" />
        </svg>
      )}
    </div>
  );
}

export default memo(Card);
