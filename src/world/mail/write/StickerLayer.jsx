import { useRef } from "react";
import { STICKER_SIZE } from "../../../../shared/letters.js";
import { Sticker, stickerName, stuckAt } from "../stickers/Sticker.jsx";

// The stickers on a page while it's written: a finger moves one, the handle at its corner (or a second finger) turns and
// sizes it, the small x takes it off. The one in the hand comes out on top. Where they are is only written down when
// the hand lets go; until then the finger moves the drawing itself.

const clamp = (n, low, high) => Math.min(high, Math.max(low, n));
const angle = (a, b) => (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
const far = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
/** Straight again when it's nearly straight. */
const straighten = (turn) => {
  const t = ((((turn + 180) % 360) + 360) % 360) - 180;
  return Math.abs(t) < 4 ? 0 : t;
};

export default function StickerLayer({ stickers, chosen, onLift, onChange, onRemove }) {
  const hold = useRef(null);
  const points = useRef(new Map());

  const sheetOf = (node) => node.closest(".page__sheet").getBoundingClientRect();
  const draw = () => {
    const h = hold.current;
    if (!h) return;
    const { s, now, sheet, node } = h;
    node.style.transform = `translate3d(${(now.x - s.x) * sheet.width}px, ${(now.y - s.y) * sheet.width}px, 0) rotate(${now.turn}deg) scale(${now.size / s.size})`;
    node.style.setProperty("--k", String(s.size / now.size));
    node.style.setProperty("--turn", `${-now.turn}deg`);
  };

  const begin = (event, s, how) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    document.activeElement?.matches?.("input, textarea") && document.activeElement.blur();
    const node = event.currentTarget.closest(".mail-stick");
    if (hold.current && hold.current.s.id !== s.id) return;
    points.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (!hold.current) {
      const sheet = sheetOf(node);
      hold.current = { s, now: { x: s.x, y: s.y, size: s.size, turn: s.turn }, sheet, node, how, first: event.pointerId };
      // A second finger may come down anywhere: it's meant for this one.
      window.addEventListener("pointerdown", second, true);
      window.addEventListener("pointermove", move, { passive: false });
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
      onLift(s.id);
    }
    anchor();
  };
  const second = (event) => {
    if (!hold.current || points.current.has(event.pointerId) || points.current.size > 1) return;
    event.preventDefault();
    event.stopPropagation();
    points.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    hold.current.how = "pinch";
    anchor();
  };
  /** From here on, everything is measured against how the fingers and the sticker are now. */
  const anchor = () => {
    const h = hold.current;
    const [a, b] = [...points.current.values()];
    const middle = b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a;
    const centre = { x: h.sheet.left + h.now.x * h.sheet.width, y: h.sheet.top + h.now.y * h.sheet.width };
    h.from = { ...h.now, middle, centre, spread: b ? far(a, b) : far(centre, a), lean: b ? angle(a, b) : angle(centre, a), two: Boolean(b) };
  };
  const move = (event) => {
    const h = hold.current;
    if (!h || !points.current.has(event.pointerId)) return;
    if (event.cancelable) event.preventDefault();
    points.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const [a, b] = [...points.current.values()];
    const { from, sheet, now } = h;
    const tall = sheet.height / sheet.width;
    if (h.how === "size" && !b) {
      now.size = clamp((from.size * far(from.centre, a)) / Math.max(12, from.spread), STICKER_SIZE.min, STICKER_SIZE.max);
      now.turn = straighten(from.turn + angle(from.centre, a) - from.lean);
    } else {
      const middle = b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 } : a;
      now.x = clamp(from.x + (middle.x - from.middle.x) / sheet.width, 0.02, 0.98);
      now.y = clamp(from.y + (middle.y - from.middle.y) / sheet.width, 0.02, tall - 0.02);
      if (b && from.two) {
        now.size = clamp((from.size * far(a, b)) / Math.max(12, from.spread), STICKER_SIZE.min, STICKER_SIZE.max);
        now.turn = straighten(from.turn + angle(a, b) - from.lean);
      }
    }
    draw();
  };
  const end = (event) => {
    const h = hold.current;
    if (!h || !points.current.delete(event.pointerId)) return;
    if (points.current.size) {
      h.how = "move";
      anchor();
      return;
    }
    window.removeEventListener("pointerdown", second, true);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", end);
    window.removeEventListener("pointercancel", end);
    hold.current = null;
    const { x, y, size, turn } = h.now;
    // (Put down and picked up again without a frame between: what the finger drew is what's laid out next.)
    onChange(h.s.id, { x, y, size, turn: Math.round(turn) });
    requestAnimationFrame(() => {
      h.node.style.transform = `rotate(${Math.round(turn)}deg)`;
      h.node.style.removeProperty("--k");
      h.node.style.setProperty("--turn", `${-Math.round(turn)}deg`);
    });
  };
  const keys = (event, s) => {
    const step = event.shiftKey ? 0.05 : 0.015;
    const by = { ArrowLeft: { x: s.x - step }, ArrowRight: { x: s.x + step }, ArrowUp: { y: s.y - step }, ArrowDown: { y: s.y + step }, "+": { size: s.size * 1.08 }, "-": { size: s.size / 1.08 }, "]": { turn: s.turn + 6 }, "[": { turn: s.turn - 6 } }[event.key];
    if (event.key === "Backspace" || event.key === "Delete") return void onRemove(s.id);
    if (!by) return;
    event.preventDefault();
    onChange(s.id, by);
  };

  // (Which one lies on top is a number, not their place in the page: nothing is moved about under a finger.)
  const laid = stickers.map((s, i) => [s, i + 1]).sort(([a], [b]) => Number(a.id.slice(1)) - Number(b.id.slice(1)));
  return laid.map(([s, z]) => (
    <div key={s.id} className="mail-stick" data-chosen={chosen === s.id || undefined} data-coming={s.coming || undefined} style={{ ...stuckAt(s), zIndex: z, "--turn": `${-s.turn}deg` }}>
      <div className="mail-stick__grip" role="button" tabIndex={0} aria-label={`${stickerName(s.key)} sticker. drag to move it`} onPointerDown={(event) => begin(event, s, "move")} onKeyDown={(event) => keys(event, s)}>
        <Sticker name={s.key} />
      </div>
      {chosen === s.id && (
        <>
          <span className="mail-stick__frame" aria-hidden="true" />
          <button type="button" className="mail-stick__off" aria-label="take it off" onPointerDown={(event) => event.stopPropagation()} onClick={() => onRemove(s.id)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7.5 7.5l9 9M16.5 7.5l-9 9" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" />
            </svg>
          </button>
          <span className="mail-stick__turn" role="presentation" onPointerDown={(event) => begin(event, s, "size")}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M17.5 9.5A7 7 0 1 0 18.5 14M18.3 5v4.8h-4.8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </>
      )}
    </div>
  ));
}
