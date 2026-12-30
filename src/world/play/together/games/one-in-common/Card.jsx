import { memo, useRef } from "react";
import { SYMBOLS } from "../../../../../../shared/duo/one-in-common.js";
import { Painted, PaintedIn } from "../../../games/_solo/paint.jsx";
import { FrostArt, MakerArt, usePlate } from "./china.jsx";
import { cardLayout } from "./layout.js";

const FREE = { width: null, height: null }; // (common.css says how large)

/**
 * One round plate with its eight pictures (a "card" in the rules). `card` is { id, symbols } from the rules' view (null draws the back). Pictures
 * are buttons when `onTap` is given; `glow` lights one up (the one in common), `picked` marks a tap
 * on its way to the server, `wrong` wobbles a slip, `owner` tints the rim (whose card it is).
 */
function Card({ card, seed, owner, label, onTap, glow = null, glowBy, picked = null, wrong = null, disabled = false, state, className = "", style }) {
  const lastTouch = useRef(0);
  const plate = usePlate(card ? (owner ?? "gold") : "under");
  if (plate) style = { ...style, "--plate-art": `url("${plate}")` };
  if (!card) {
    return (
      <div className={`oic-card oic-card--back ${className}`.trim()} data-owner={owner} data-state={state} data-china={plate ? "" : undefined} style={style} aria-label={label ?? "a card, face down"} role="img">
        <span className="oic-card__back" aria-hidden="true">
          <span><Painted id="oic:maker" box={[0, 0, 60, 60]} width={60} style={FREE}><MakerArt /></Painted></span>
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
      data-china={plate ? "" : undefined}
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
          <PaintedIn id="oic:frost" box={[0, 0, 200, 200]} width={100} height={100} scale={1.6}><FrostArt /></PaintedIn>
        </svg>
      )}
    </div>
  );
}

export default memo(Card);
