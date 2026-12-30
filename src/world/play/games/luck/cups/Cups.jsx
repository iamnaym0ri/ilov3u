import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { places, settle, spring, squash, stillness } from "../../_solo/motion.js";
import { Painted, PaintedIn, Still } from "../../_solo/paint.jsx";
import { CupArt, StarArt, TrayArt } from "./porcelain.jsx";
import "./table.css";

// The teacups on their tray, shared by the game alone and the one for two. The cups are all painted
// alike, so only the eye can follow the one with the star. A swap is a real one: both go round each other in a bow, one passes in
// front, the other behind, and each leans into its way as something pushed over a table does.

const FREE = { width: null, height: null }; // (table.css says how large)
const night = () => document.documentElement.dataset.scheme === "dark";
/** A cup, 108 by 94; with `x`, `y`, `size`: inside another drawing. */
export function Teacup({ x, y, size }) {
  if (x === undefined) return <Painted now id="teacup" box={[0, 0, 108, 94]} width={130} className="teacup" style={FREE}><CupArt /></Painted>;
  return <PaintedIn id="teacup" box={[0, 0, 108, 94]} scale={1.2} x={x} y={y} width={size} height={(size * 94) / 108}><CupArt /></PaintedIn>;
}
export function StarCharm({ className = "" }) {
  return <Painted now id="starcharm" box={[0, 0, 60, 60]} width={60} className={`starcharm ${className}`} style={FREE}><StarArt /></Painted>;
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
      <Still id={`tray:${night()}`} box={[-14, 0, 428, 128]} width={428} className="cuptable__tray" style={FREE}><TrayArt dark={night()} /></Still>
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
