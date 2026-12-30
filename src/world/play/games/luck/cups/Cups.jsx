import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { places, settle, spring, squash, stillness } from "../../_solo/motion.js";
import "./table.css";

// The teacups on their tray, shared by the game alone and the one for two. The cups are all painted
// alike, so only the eye can follow the one with the star. A swap is a real one: both go round each other in a bow, one passes in
// front, the other behind, and each leans into its way as something pushed over a table does.

const BODY = "M10 84C10 52 20 30 35 25H65C80 30 90 52 90 84C90 92 10 92 10 84Z";
export function Teacup({ x, y, size }) {
  const art = (
    <>
      <path d="M82 50C99 41 109 58 99 70C95 75 89 76 85 73" fill="none" stroke="#3f4f80" strokeWidth="9" strokeLinecap="round" />
      <path d="M82 50C99 41 109 58 99 70C95 75 89 76 85 73" fill="none" stroke="#fffdf8" strokeWidth="4.600" strokeLinecap="round" />
      <path d={BODY} fill="#fffdf8" stroke="#3f4f80" strokeWidth="2.400" strokeLinejoin="round" />
      <path d="M72 29C83 40 88 60 88 84C88 87 78 89 66 90C74 70 77 48 72 29Z" fill="#dbe4f6" />
      <path d="M12.500 74C32 82 68 82 87.500 74L88.600 81C68 89 32 89 11.400 81Z" fill="#7f9bdc" />
      <path d="M13.500 69C34 77 66 77 86.500 69" fill="none" stroke="#e8b95c" strokeWidth="1.900" />
      <path d="M34 25C34 18 37 15 41 15H59C63 15 66 18 66 25C59 29 41 29 34 25Z" fill="#edf2fc" stroke="#3f4f80" strokeWidth="2.400" strokeLinejoin="round" />
      <path d="M44 58C40 63 36 64 32 63M52 60C57 65 62 65 66 62M48 58C48 63 47 66 45 69" fill="none" stroke="#7bb08a" strokeWidth="2.400" strokeLinecap="round" />
      <path d="M48 44C51 38 57 40 56 45C62 45 62 52 56.500 53C58 59 51 60 48.500 55.500C46 60 39 59 40.500 53C35 52 35 45 41 45C40 40 46 38 48 44Z" fill="#7f9bdc" stroke="#3f4f80" strokeWidth="1.600" strokeLinejoin="round" />
      <circle cx="48.500" cy="49.500" r="3" fill="#ffd879" />
      <path d="M22 68C22 54 26 41 34 34" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <path d={BODY} fill="none" stroke="#3f4f80" strokeWidth="2.400" strokeLinejoin="round" />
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
      <path d="M30 5.500c1.800 0 5.600 12.500 7.900 14.200s15.300 1.500 15.900 3.200-10 9.600-10.900 12.300 3.500 14.900 2 16S33 44.500 30 44.500 16.500 52.300 15 51.200s2.900-13.200 2-16S5.600 24.700 6.200 22.900s13.700-1.500 15.900-3.200S28.200 5.500 30 5.500Z" fill="#ffd368" stroke="#94610c" strokeWidth="2.800" strokeLinejoin="round" />
      <path d="M43 22.500c4 .3 7 .4 8 1-2 3-7.500 8-9 11-.7 3 2 11 1.700 14-3-.8-7-4-10.700-5.500 5-6 8.500-13 10-20.500Z" fill="#f3b63f" opacity="0.7" />
      <circle cx="25" cy="29" r="2.200" fill="#5b3208" />
      <circle cx="35" cy="29" r="2.200" fill="#5b3208" />
      <path d="M27 33.500q3 3 6 0" stroke="#5b3208" strokeWidth="2.200" strokeLinecap="round" fill="none" />
      <path d="M19.500 33.500h3M37.500 33.500h3" stroke="#f08a6a" strokeWidth="2.600" strokeLinecap="round" />
    </svg>
  );
}

/**
 * The tray. `slotOf[cup]` is where each cup stands, `charm` the cup the star is under, `lifted` the
 * cups held up. `onPick(cup)`: they can be tapped; `onDrag(cup, slot)`: and dragged onto another.
 * `ref.swap(a, b, ms, slotOf)` moves the cups in slots a and b past each other; it settles when done.
 * `ref.cup(cup)`: its body, for a wiggle.
 */
export const CupTable = forwardRef(function CupTable({ slotOf, charm = null, lifted = [], held = null, onPick, onDrag, marks = {}, label = "teacups" }, ref) {
  const cups = slotOf.length;
  const row = useRef(null);
  const nodes = useRef([]);
  const running = useRef([]);
  const drag = useRef(null);
  const skipTap = useRef(false);
  const at = (slot) => `${(slot * 100) / cups}%`;
  const body = (cup) => nodes.current[cup]?.querySelector(".cuptable__body");

  // Another cup joins: those that are there move over, the new one is slid on from the side.
  const count = useRef(cups);
  const was = useRef(null);
  if (count.current !== cups) was.current ??= places(nodes.current);
  useLayoutEffect(() => {
    if (count.current === cups) return;
    const before = count.current;
    count.current = cups;
    if (was.current) settle(was.current, { kind: "soft" });
    was.current = null;
    for (let cup = before; cup < cups; cup++) spring(nodes.current[cup], { x: 130, rotate: 9, opacity: 0 }, {}, { kind: "soft", delay: 120 });
  }, [cups]);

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
    cup: body,
    async swap(a, b, ms, now = slotOf) {
      const front = now.indexOf(a), back = now.indexOf(b);
      const flat = stillness();
      const wide = row.current.clientWidth / cups;
      const deep = wide * (0.15 + 0.045 * Math.abs(a - b));
      const go = (cup, from, to, way) => {
        const node = nodes.current[cup];
        if (!node) return null;
        const mine = cup === drag.current?.cup && drag.current.left ? drag.current : null;
        const n = Math.max(10, Math.round(ms / 16.67));
        const frames = [];
        for (let i = 0; i <= n; i++) {
          const t = i / n;
          const e = t < 0.5 ? 2 * t * t * 0.86 + t * 0.14 : 1 - (2 * (1 - t) * (1 - t) * 0.86 + (1 - t) * 0.14);
          const turn = Math.PI * e;
          const bow = Math.sin(turn);
          const x = ((from - to) * (1 + Math.cos(turn)) * wide) / 2;
          // (Dragged there by a finger: from where the finger left it.)
          const [px, py] = mine ? [(mine.at.x) * (1 - e), mine.at.y * (1 - e)] : [0, 0];
          frames.push({
            translate: `${(x + px).toFixed(2)}px ${(way * deep * bow + py).toFixed(2)}px`,
            scale: flat ? "1" : (1 + way * 0.085 * bow).toFixed(4),
            rotate: flat ? "0deg" : `${(-Math.sign(to - from) * 5.500 * Math.sin(2 * Math.PI * t)).toFixed(2)}deg`,
            zIndex: way > 0 ? 6 : 1,
          });
        }
        Object.assign(node.style, { left: at(to), translate: "", scale: "" });
        return node.animate(frames, { duration: ms });
      };
      running.current = [go(front, a, b, 1), go(back, b, a, -1)].filter(Boolean);
      if (document.visibilityState === "hidden") running.current.forEach((animation) => animation.pause());
      await Promise.all(running.current.map((animation) => animation.finished.catch(() => {})));
      running.current = [];
      squash(body(front), { hard: 0.32 });
      squash(body(back), { hard: 0.32 });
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
    const width = row.current.clientWidth / cups;
    const x = Math.max(-0.35, Math.min(cups - 0.65, slotOf[now.cup] + dx / width));
    now.over = Math.round(Math.max(0, Math.min(cups - 1, x)));
    now.left = true;
    now.at = { x: (x - slotOf[now.cup]) * width, y: Math.max(-width * 0.3, Math.min(width * 0.2, dy * 0.6)) };
    const node = nodes.current[now.cup];
    Object.assign(node.style, { translate: `${now.at.x}px ${now.at.y}px`, scale: "1.06" });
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
        Object.assign(node.style, { translate: "", scale: "" });
        spring(node, { ...now.at, scale: 1.06 }, {});
      }
    }
    drag.current = null;
  }

  return (
    <div className="cuptable">
      <svg className="cuptable__tray" viewBox="0 0 400 118" preserveAspectRatio="none" aria-hidden="true">
        <path className="ct-grip" d="M14 40C-14 40-14 84 14 84M386 40c28 0 28 44 0 44" />
        <path className="ct-grip ct-grip--in" d="M14 40C-14 40-14 84 14 84M386 40c28 0 28 44 0 44" />
        <ellipse className="ct-edge" cx="200" cy="64" rx="194" ry="50" />
        <ellipse className="ct-wood" cx="200" cy="54" rx="194" ry="50" />
        <ellipse className="ct-in" cx="200" cy="55" rx="178" ry="41" />
        <path className="ct-grain" d="M70 47c60-9 110-9 150-6M190 72c50 2 90 0 130-8M96 78c22 3 40 4 58 4" />
      </svg>
      <div className="cuptable__row" ref={row} role="group" aria-label={label} style={{ "--cups": cups, "--step": `${100 / cups}%` }}>
        {slotOf.map((slot, cup) => (
          <button
            key={cup}
            ref={(node) => {
              nodes.current[cup] = node;
            }}
            type="button"
            className="cuptable__cup"
            style={{ left: at(slot) }}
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
            <span className="cuptable__lift">
              <span className="cuptable__body">
                <Teacup />
              </span>
            </span>
            {marks[cup] && <span className="cuptable__mark">{marks[cup]}</span>}
          </button>
        ))}
      </div>
    </div>
  );
});
