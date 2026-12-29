// The little card beside a thing that was tapped: what it is, who left it and when, until when a candle
// burns; a folded note opens to its words. On the shrine you make, yours can be moved or taken back.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CANDLES, OFFERINGS } from "../../../../shared/shrine.js";
import { performing } from "../taps/perform.js";
import { roomUnder } from "../taps/room.js";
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

/** The folded paper, as a small icon. */
export const Paper = () => (
  <svg viewBox="0 0 20 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true" focusable="false">
    <path d="M3 1.8H17Q18.4 1.8 18.4 3.2V12.8Q18.4 14.2 17 14.2H3Q1.6 14.2 1.6 12.8V3.2Q1.6 1.8 3 1.8ZM2.2 2.6L8.9 8.2Q10 9 11.1 8.2L17.8 2.6" />
  </svg>
);

/** `card`: { thing, rect, hung } from the scene. `onMove(thing, rect)` and `onTakeBack(thing)`: the shrine you make. */
export function ItemCard({ card, own, name, partner, onMove, onTakeBack, onNote }) {
  const { thing, rect } = card;
  const ref = useRef(null);
  const [place, setPlace] = useState(null);
  const [out, setOut] = useState(false);
  const back = useRef(null);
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
    // under it if there's room: what it does when it's pressed goes up, not down
    const above = !roomUnder(rect.bottom, h) && rect.top - h - 6 > 64;
    const top = above ? rect.top - h - 6 : Math.min(window.innerHeight - h - 12, rect.bottom + 8);
    if (box) setPlace({ left, top, above, tail: Math.max(20, Math.min(w - 20, middle - left)) });
  }, [rect]);
  useEffect(() => {
    back.current = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    const key = (event) => event.key === "Escape" && close();
    const away = (event) => {
      // (pressed again in the middle of its show: the card stays, the show goes on)
      if (ref.current?.contains(event.target) || (card.node?.contains(event.target) && performing(card.node))) return;
      close();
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
  }, [close, card]);

  const title = thing.kind === "candle" ? candleLabel(thing.candle) : giftLabel(thing.offering);
  const [first, second] = linesFor({ thing, own, name, partner });
  return createPortal(
    <div
      ref={ref}
      className="item-card"
      role="dialog"
      aria-label={title}
      tabIndex={-1}
      data-above={place?.above || undefined}
      data-open={(place && !out) || undefined}
      style={place ? { left: place.left, top: place.top, "--tail": `${place.tail}px` } : { left: 0, top: 0 }}
    >
      <p className="item-card__title">{title}</p>
      <p className="item-card__line">{first}</p>
      {second && <p className="item-card__line">{second}</p>}
      {!own && thing.mine && (
        <div className="item-card__acts">
          <button type="button" className="item-card__note" onClick={() => onNote(thing)}>
            <Paper />
            {thing.offering === "note" ? "write in it" : "add a note"}
          </button>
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
