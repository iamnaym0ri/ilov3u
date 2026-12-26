// Choosing a place. The thing hangs in the air over the place it would take; the free ones glow, on the
// ledge and by the frame. Tap a glowing one, or drag the thing there; then "leave it here".
// (The glowing places themselves are drawn by the ledge and by FrameGifts, where they really are.)
import { useCallback, useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { haptic } from "../../../lib/native.js";
import { Item } from "./gifts.jsx";
import { still } from "./motion.js";
import { placeWords } from "./places.js";
import { sceneNow, setScene } from "./scene.js";

/** Drawn twice as big as it stands, so it's sharp while it's near. */
const HAND = 108;

/** A free place: a soft pool of light to tap, 44 px and more. `box` has the size of what would stand there. */
export function Place({ where, n, chosen, makesWay = false, style }) {
  return (
    <button
      type="button"
      className="item-place"
      data-where={where}
      data-place={`${where}-${n}`}
      data-side={where === "frame" ? (n < 3 ? "left" : "right") : undefined}
      data-chosen={chosen || undefined}
      aria-pressed={chosen}
      aria-label={`${placeWords(where, n)}${makesWay ? ", the oldest makes way" : ""}`}
      style={{ ...style, "--n": n }}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={() => {
        haptic("selection");
        setScene((s) => (s.placing && !s.placing.leaving ? { placing: { ...s.placing, spot: { where, n } } } : {}));
      }}
    >
      <i className="item-place__ring" />
      <i className="item-place__light" />
      <i className="item-place__box" />
    </button>
  );
}

const placeNode = (where, n) => document.querySelector(`.shrine--stage:not(.live-shrine) [data-place="${where}-${n}"]`);
const css = ({ x, y, s }) => `translate3d(${x}px, ${y}px, 0) scale(${s})`;

const near = (a, b) => Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && Math.abs(a.s - b.s) < 0.01;

/** Where it is to the eye right now: on its way, that is somewhere between two places. */
function seen(node, at) {
  if (node.handFly?.playState !== "running") return at;
  const { a, e, f } = new DOMMatrix(getComputedStyle(node).transform);
  return { x: e, y: f, s: a };
}

/** Where the thing in the hand goes for a place: standing on the ledge, or hanging from its pin. */
function goal({ where, n }) {
  const node = placeNode(where, n)?.querySelector(".item-place__box");
  if (!node) return null;
  const box = node.getBoundingClientRect();
  // The frame leans a little, so a box there measures a touch too wide: its own width, not the measured one.
  const width = where === "ledge" ? box.width : node.offsetWidth;
  return { x: box.left + box.width / 2 - width / 2, y: where === "ledge" ? box.bottom - width * 1.25 : box.top, s: width / HAND };
}

export function InHand({ placing }) {
  const ref = useRef(null);
  const at = useRef(null);
  const drag = useRef(null);
  const { spot } = placing;

  const go = useCallback((next, first) => {
    const node = ref.current;
    if (!node || !next) return;
    const from = at.current && seen(node, at.current);
    at.current = next;
    node.style.transform = css(next);
    if (!from || still() || typeof node.animate !== "function") return;
    node.handFly?.cancel();
    // it goes in a little arc, the way a hand does
    const lift = Math.min(60, 14 + Math.abs(next.x - from.x) * 0.14 + Math.abs(next.y - from.y) * 0.08);
    const middle = { x: from.x + (next.x - from.x) * 0.62, y: from.y + (next.y - from.y) * 0.5 - lift, s: from.s + (next.s - from.s) * 0.58 };
    node.handFly = node.animate(
      [
        { transform: css(from), easing: "cubic-bezier(.4, 0, .7, .7)" },
        { transform: css(middle), offset: 0.5, easing: "cubic-bezier(.3, .4, .3, 1)" },
        { transform: css(next) },
      ],
      { duration: first ? 560 : 380 },
    );
  }, []);

  useLayoutEffect(() => {
    if (drag.current) return;
    const first = at.current === null;
    if (first && placing.from) at.current = { x: placing.from.left, y: placing.from.top, s: placing.from.width / HAND };
    go(goal(spot), first);
  }, [spot, placing.from, go]);
  useEffect(() => {
    // The page can change size while it flies (the keyboard goes after a note): only a place that moved counts.
    const again = () => {
      const next = goal(sceneNow().placing?.spot ?? spot);
      if (next && !drag.current && !(at.current && near(next, at.current))) go(next);
    };
    window.addEventListener("resize", again);
    return () => window.removeEventListener("resize", again);
  }, [go, spot]);

  const move = (event) => {
    const d = drag.current;
    if (!d) return;
    const x = d.x + event.clientX - d.px;
    const y = d.y + event.clientY - d.py;
    if (!d.moved && Math.hypot(event.clientX - d.px, event.clientY - d.py) < 5) return;
    d.moved = true;
    at.current = { ...at.current, x, y };
    ref.current.handFly?.cancel();
    ref.current.style.transform = css(at.current);
    // the nearest free place lights up as it comes by
    let best = null;
    const w = HAND * at.current.s;
    for (const node of document.querySelectorAll(".shrine--stage:not(.live-shrine) [data-place]")) {
      const [where, n] = node.dataset.place.split("-");
      const box = node.querySelector(".item-place__box").getBoundingClientRect();
      const far = Math.hypot(box.left + box.width / 2 - (x + w / 2), where === "ledge" ? box.bottom - (y + w * 1.25) : box.top - y);
      if (!best || far < best.far) best = { where, n: Number(n), far };
    }
    const now = sceneNow().placing;
    if (best && now && (best.where !== now.spot.where || best.n !== now.spot.n)) {
      haptic("selection");
      setScene({ placing: { ...now, spot: { where: best.where, n: best.n } } });
    }
  };
  const drop = () => {
    if (!drag.current) return;
    drag.current = null;
    go(goal(sceneNow().placing?.spot ?? spot));
  };

  return createPortal(
    <div
      ref={ref}
      className="in-hand"
      data-where={spot.where}
      data-up={!placing.leaving || undefined}
      aria-hidden="true"
      onPointerDown={(event) => {
        if (placing.leaving || !at.current) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        // caught in the air, it stays under the finger
        at.current = seen(ref.current, at.current);
        ref.current.handFly?.cancel();
        ref.current.style.transform = css(at.current);
        drag.current = { px: event.clientX, py: event.clientY, x: at.current.x, y: at.current.y, moved: false };
      }}
      onPointerMove={move}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      <span className="in-hand__float">
        <Item gift={placing.gift} candle={placing.candle} lit={Boolean(placing.moving?.lit)} left={placing.left ?? 1} className="in-hand__stand" offset="-2s" note={placing.text ? "new" : null} />
        {!placing.candle && <Item gift={placing.gift} pose="hang" className="in-hand__hang" offset="-2s" note={placing.text ? "new" : null} />}
      </span>
    </div>,
    document.body,
  );
}
