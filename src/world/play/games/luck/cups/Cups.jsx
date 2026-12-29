import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import "./table.css";

// The teacups on their tray, shared by the game alone and the one for two. The cups are all painted
// alike, so only the eye can follow the one with the star. A swap is a real one: one cup passes in
// front, the other behind.

export function Teacup({ x, y, size }) {
  const art = (
    <>
      <path d="M82 50C99 41 109 58 99 70C95 75 89 76 85 73" fill="none" stroke="#5b4569" strokeWidth="9" strokeLinecap="round" />
      <path d="M82 50C99 41 109 58 99 70C95 75 89 76 85 73" fill="none" stroke="#fffdf8" strokeWidth="5" strokeLinecap="round" />
      <path d="M10 84C10 52 20 30 35 25H65C80 30 90 52 90 84C90 92 10 92 10 84Z" fill="#fffdf8" stroke="#5b4569" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M72 29C83 40 88 60 88 84C88 87 78 89 66 90C74 70 77 48 72 29Z" fill="#dfe5f1" />
      <path d="M12.5 74C32 82 68 82 87.5 74L88.6 81C68 89 32 89 11.4 81Z" fill="#7d97cf" />
      <path d="M13.5 69C34 77 66 77 86.5 69" fill="none" stroke="#e0b25c" strokeWidth="1.8" />
      <path d="M34 25C34 18 37 15 41 15H59C63 15 66 18 66 25C59 29 41 29 34 25Z" fill="#eef1f8" stroke="#5b4569" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M44 58C40 63 36 64 32 63M52 60C57 65 62 65 66 62M48 58C48 63 47 66 45 69" fill="none" stroke="#7fa98a" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M48 44C51 38 57 40 56 45C62 45 62 52 56.5 53C58 59 51 60 48.5 55.5C46 60 39 59 40.5 53C35 52 35 45 41 45C40 40 46 38 48 44Z" fill="#7d97cf" stroke="#5b4569" strokeWidth="1.3" strokeLinejoin="round" />
      <circle cx="48.5" cy="49.5" r="2.8" fill="#f3cd7f" />
      <path d="M22 68C22 54 26 41 34 34" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <path d="M10 84C10 52 20 30 35 25H65C80 30 90 52 90 84C90 92 10 92 10 84Z" fill="none" stroke="#5b4569" strokeWidth="2.2" strokeLinejoin="round" />
    </>
  );
  return x === undefined ? (
    <svg className="teacup" viewBox="0 0 108 94" aria-hidden="true">
      {art}
    </svg>
  ) : (
    <svg x={x} y={y} width={size} height={(size * 94) / 108} viewBox="0 0 108 94" aria-hidden="true">
      {art}
    </svg>
  );
}

export function StarCharm({ className = "" }) {
  return (
    <svg className={`starcharm ${className}`} viewBox="0 0 60 60" aria-hidden="true">
      <path d="M30 6l7 15 16 2-12 11 3 16-14-8-14 8 3-16L7 23l16-2z" fill="#ffd166" stroke="#5b4569" strokeWidth="2.6" strokeLinejoin="round" />
      <path d="M30 6l7 15 16 2-12 11 3 16-14-8z" fill="#f3b63f" opacity="0.55" />
      <circle cx="25" cy="29" r="2" fill="#5b4569" />
      <circle cx="35" cy="29" r="2" fill="#5b4569" />
      <path d="M27 34q3 2.4 6 0" stroke="#5b4569" strokeWidth="2" strokeLinecap="round" fill="none" />
    </svg>
  );
}

const calm = () => typeof matchMedia === "function" && (matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.littleMotion === "off");

/**
 * The tray. `slotOf[cup]` is where each cup stands, `charm` the cup the star is under, `lifted` the
 * cups held up. `onPick(cup)`: they can be tapped; `onDrag(cup, slot)`: and dragged onto another.
 * `ref.swap(a, b, ms, slotOf)` moves the cups in slots a and b past each other; it settles when done.
 */
export const CupTable = forwardRef(function CupTable({ slotOf, charm = null, lifted = [], held = null, onPick, onDrag, marks = {}, label = "teacups" }, ref) {
  const cups = slotOf.length;
  const row = useRef(null);
  const nodes = useRef([]);
  const running = useRef([]);
  const drag = useRef(null);
  const skipTap = useRef(false);
  const step = 100 / cups; // one place, in % of the row
  const at = (slot) => `translateX(${slot * 100}%)`;

  // A shuffle waits while the app is away, and goes on exactly where it was.
  useEffect(() => {
    const change = () => running.current.forEach((animation) => (document.visibilityState === "hidden" ? animation.pause() : animation.play()));
    document.addEventListener("visibilitychange", change);
    return () => {
      document.removeEventListener("visibilitychange", change);
      running.current.forEach((animation) => animation.cancel());
    };
  }, []);

  useImperativeHandle(ref, () => ({
    async swap(a, b, ms, now = slotOf) {
      const front = now.indexOf(a), back = now.indexOf(b);
      const flat = calm();
      const go = (cup, from, to, way) => {
        const node = nodes.current[cup];
        if (!node) return null;
        const start = cup === drag.current?.cup && drag.current.left ? drag.current.left : at(from);
        const middle = `translate(${((from + to) / 2) * 100}%, ${flat ? 0 : way * (10 + Math.abs(a - b) * 5)}%) scale(${flat ? 1 : 1 + way * 0.09})`;
        node.style.transform = at(to);
        const animation = node.animate(
          [
            { transform: start, zIndex: 3 + way },
            { transform: middle, zIndex: 3 + way },
            { transform: at(to), zIndex: 3 + way },
          ],
          { duration: ms, easing: "cubic-bezier(.45, .05, .55, .95)" },
        );
        return animation;
      };
      running.current = [go(front, a, b, 1), go(back, b, a, -1)].filter(Boolean);
      if (document.visibilityState === "hidden") running.current.forEach((animation) => animation.pause());
      await Promise.all(running.current.map((animation) => animation.finished.catch(() => {})));
      running.current = [];
      const next = [...now];
      next[front] = b;
      next[back] = a;
      return next;
    },
  }));

  function down(event, cup) {
    if (!onDrag) return;
    skipTap.current = false;
    drag.current = { cup, x: event.clientX, y: event.clientY, id: event.pointerId, moved: false };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }
  function move(event) {
    const now = drag.current;
    if (!now || now.id !== event.pointerId) return;
    const dx = event.clientX - now.x, dy = event.clientY - now.y;
    if (!now.moved && Math.hypot(dx, dy) < 8) return;
    now.moved = true;
    const width = row.current.getBoundingClientRect().width / cups;
    const x = Math.max(-0.35, Math.min(cups - 0.65, slotOf[now.cup] + dx / width));
    now.over = Math.round(Math.max(0, Math.min(cups - 1, x)));
    now.left = `translate(${x * 100}%, ${Math.max(-26, Math.min(16, (dy / width) * 60))}%) scale(1.06)`;
    const node = nodes.current[now.cup];
    node.style.transform = now.left;
    node.dataset.dragged = "";
  }
  function up(event) {
    const now = drag.current;
    if (!now || now.id !== event.pointerId) return;
    const node = nodes.current[now.cup];
    delete node.dataset.dragged;
    if (now.moved) {
      skipTap.current = true;
      if (event.type === "pointerup" && now.over !== slotOf[now.cup]) onDrag(now.cup, now.over);
      else {
        node.animate([{ transform: now.left }, { transform: at(slotOf[now.cup]) }], { duration: 220, easing: "ease-out" });
        node.style.transform = at(slotOf[now.cup]);
      }
    }
    drag.current = null;
  }

  return (
    <div className="cuptable">
      <span className="cuptable__tray" aria-hidden="true" />
      <div className="cuptable__row" ref={row} role="group" aria-label={label} style={{ "--cups": cups, "--step": `${step}%` }}>
        {slotOf.map((slot, cup) => (
          <button
            key={`${cups}-${cup}`}
            ref={(node) => {
              nodes.current[cup] = node;
            }}
            type="button"
            className="cuptable__cup"
            style={{ transform: at(slot) }}
            data-lifted={lifted.includes(cup) || undefined}
            data-held={held === cup || undefined}
            data-ready={(Boolean(onPick) && !onDrag) || undefined}
            disabled={!onPick}
            aria-label={`the cup in place ${slot + 1}`}
            onClick={() => {
              if (skipTap.current) skipTap.current = false;
              else onPick?.(cup);
            }}
            onPointerDown={(event) => down(event, cup)}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          >
            <span className="cuptable__shade" aria-hidden="true" />
            {cup === charm && <StarCharm />}
            <span className="cuptable__body">
              <Teacup />
            </span>
            {marks[cup] && <span className="cuptable__mark">{marks[cup]}</span>}
          </button>
        ))}
      </div>
    </div>
  );
});
