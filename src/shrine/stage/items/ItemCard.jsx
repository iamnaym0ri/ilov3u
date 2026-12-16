// The little card beside a thing that was tapped: what it is, who left it and when, until when a candle
// burns; a folded note opens to its words. On the shrine you make, yours can be moved or taken back.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CANDLES, OFFERINGS } from "../../../../shared/shrine.js";
import { burnsUntil } from "./places.js";
import { setScene } from "./scene.js";

export const giftLabel = (key) => OFFERINGS.find((o) => o.key === key)?.label ?? "a little something";
export const candleLabel = (key) => ({ lavender: "a lavender candle", rose: "a rose candle" })[key] ?? CANDLES.find((c) => c.key === key)?.label ?? "a candle";

const clock = (ms) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date(ms));
const dayStart = (ms) => new Date(ms).setHours(0, 0, 0, 0);
/** "today", "yesterday", "on 3 december". */
export function dayWords(at, now = Date.now()) {
  const days = Math.round((dayStart(now) - dayStart(at)) / 86_400_000);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  return `on ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" }).format(new Date(at)).toLowerCase()}`;
}
/** "tomorrow, 22:14", or "22:14" for a candle that goes out today. */
export function untilWords(at, now = Date.now()) {
  const end = burnsUntil(at);
  return dayStart(end) === dayStart(now) ? clock(end) : `tomorrow, ${clock(end)}`;
}

function linesFor({ thing, own, name, partner }) {
  if (thing.kind === "candle") {
    const burns = thing.lit ? `burns until ${untilWords(thing.at)}` : "it burnt all the way down";
    if (own) return [`${partner} lit it ${dayWords(thing.at)}`, burns];
    return [burns, thing.thanked ? `${name} sent a heart back` : null];
  }
  if (own) return [`from ${partner}, ${dayWords(thing.at)}`, null];
  return [`you left it ${dayWords(thing.at)}`, thing.accepted ? `${name} sent a heart back` : null];
}

/** `card`: { thing, rect, hung } from the scene. `onMove(thing, rect)` and `onTakeBack(thing)`: the shrine you make. */
export function ItemCard({ card, own, name, partner, onMove, onTakeBack }) {
  const { thing, rect } = card;
  const ref = useRef(null);
  const [place, setPlace] = useState(null);
  const [out, setOut] = useState(false);
  const back = useRef(null);
  const note = thing.kind !== "candle" && thing.offering === "note" && thing.text;
  const close = useCallback(() => {
    setOut(true);
    setTimeout(() => setScene((s) => (s.card === card ? { card: null } : {})), 160);
  }, [card]);

  useLayoutEffect(() => {
    const box = ref.current.getBoundingClientRect();
    const w = ref.current.offsetWidth;
    const h = ref.current.offsetHeight;
    const middle = rect.left + rect.width / 2;
    const left = Math.max(12, Math.min(window.innerWidth - w - 12, middle - w / 2));
    const above = rect.top - h - 6 > 64;
    const top = above ? rect.top - h - 6 : Math.min(window.innerHeight - h - 12, rect.bottom + 8);
    if (box) setPlace({ left, top, above, tail: Math.max(20, Math.min(w - 20, middle - left)) });
  }, [rect]);
  useEffect(() => {
    back.current = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    const key = (event) => event.key === "Escape" && close();
    const away = (event) => {
      if (!ref.current?.contains(event.target)) close();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("scroll", close, { passive: true });
    // the tap that opened it is still on its way: listen from the next one on
    const later = setTimeout(() => document.addEventListener("pointerdown", away, true), 0);
    return () => {
      clearTimeout(later);
      window.removeEventListener("keydown", key);
      window.removeEventListener("scroll", close);
      document.removeEventListener("pointerdown", away, true);
      back.current?.focus?.({ preventScroll: true });
    };
  }, [close]);

  const title = thing.kind === "candle" ? candleLabel(thing.candle) : giftLabel(thing.offering);
  const [first, second] = linesFor({ thing, own, name, partner });
  return createPortal(
    <div
      ref={ref}
      className="item-card"
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      data-note={Boolean(note) || undefined}
      data-above={place?.above || undefined}
      data-open={(place && !out) || undefined}
      style={place ? { left: place.left, top: place.top, "--tail": `${place.tail}px` } : { left: 0, top: 0 }}
    >
      {note ? <p className="item-card__words">{thing.text}</p> : <p className="item-card__title">{title}</p>}
      <p className="item-card__line">{first}</p>
      {second && <p className="item-card__line">{second}</p>}
      {!own && thing.mine && (
        <div className="item-card__acts">
          <button type="button" onClick={() => onMove(thing, rect)}>
            move
          </button>
          <button type="button" onClick={() => onTakeBack(thing)}>
            take it back
          </button>
        </div>
      )}
    </div>,
    document.body,
  );
}
