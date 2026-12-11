import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { MARGIN, WIDTH, decodeStroke, encodeStroke, inkUsed, isEraser, simplify, widthOf } from "../../../../../../shared/duo/drawing.js";
import { fitCanvas, paintAll, paintStroke } from "./ink.js";
import "./draw.css";

/** Points closer than this (page units, ~1 pt on a phone) to the last one kept are skipped. */
const STEP = 2.5;
/** Points within this of a straight line between their neighbours are dropped at the end of a stroke. */
const TOLERANCE = 0.9;
/** The stroke in progress goes to a watching phone at most this often (signals are ~10 a second). */
const LIVE_MS = 100;

/**
 * The drawing surface for the play-together drawing games. One finger draws (a second is ignored);
 * strokes are recorded straight into the compact form the server keeps (shared/duo/drawing.js), so
 * what you see is exactly what the other phone replays. Two canvases: the dry page holds finished
 * strokes (painted once each), and a wet layer on top holds only the stroke in progress, cleared and
 * repainted each frame, so a full page draws as smoothly as an empty one. The eraser rubs the dry
 * page directly as the finger moves. `ref` gets { undo(), strokes() }.
 */
export default function Pad({ height = 1000, ink = 0, size = 0, eraser = false, disabled = false, initial = null, limits, onChange, onLive, onFull, label = "drawing paper", above = null, children, ref }) {
  const wrap = useRef(null);
  const zone = useRef(null);
  const canvas = useRef(null);
  const wet = useRef(null);
  const strokes = useRef(initial ? [...initial] : []);
  /** How many strokes the dry page shows (-1: paint it all again). */
  const dry = useRef(-1);
  const scale = useRef(1);
  const active = useRef(null);
  const frame = useRef(0);
  const lastEnd = useRef(null);
  const tool = useRef({ ink, size, eraser });
  tool.current = { ink, size, eraser };
  const handlers = useRef({ onChange, onLive, onFull });
  handlers.current = { onChange, onLive, onFull };

  const paint = useCallback(() => {
    frame.current = 0;
    const node = canvas.current;
    const top = wet.current;
    if (!node?.width || !top?.width) return;
    const s = scale.current;
    const all = strokes.current;
    const ctx = node.getContext("2d");
    const now = active.current;
    if (dry.current < 0 || dry.current > all.length) {
      paintAll(ctx, all, s);
      // A rubbing-out in progress is part of the page too: it's applied again below.
      if (now) now.erased = 0;
    } else if (dry.current < all.length) {
      ctx.setTransform(s, 0, 0, s, 0, 0);
      for (let i = dry.current; i < all.length; i += 1) paintStroke(ctx, decodeStroke(all[i]));
    }
    dry.current = all.length;
    const tctx = top.getContext("2d");
    tctx.setTransform(1, 0, 0, 1, 0, 0);
    tctx.clearRect(0, 0, top.width, top.height);
    if (!now) return;
    tctx.setTransform(s, 0, 0, s, 0, 0);
    if (isEraser(now.kit)) {
      // Rubbing out the same spot twice changes nothing, so the new bit goes straight on the page.
      ctx.setTransform(s, 0, 0, s, 0, 0);
      paintStroke(ctx, { kit: now.kit, points: now.points.slice(Math.max(0, now.erased - 1)) });
      now.erased = now.points.length;
      // A soft ring shows the eraser's size under the finger.
      const [x, y] = now.tip ?? now.points.at(-1);
      tctx.beginPath();
      tctx.arc(x, y, widthOf(now.kit) / 2, 0, Math.PI * 2);
      tctx.lineWidth = 3;
      tctx.strokeStyle = "rgb(84 56 95 / 0.35)";
      tctx.stroke();
    } else paintStroke(tctx, { kit: now.kit, points: now.points });
  }, []);
  const schedule = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(paint);
  }, [paint]);

  useLayoutEffect(() => {
    const node = wrap.current;
    const fit = () => {
      const width = node.getBoundingClientRect().width;
      if (!width || !canvas.current || !wet.current) return;
      scale.current = fitCanvas(canvas.current, width, height);
      fitCanvas(wet.current, width, height);
      dry.current = -1;
      paint();
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [height, paint]);

  const changed = () => {
    schedule();
    handlers.current.onChange?.(strokes.current.slice());
  };

  useImperativeHandle(ref, () => ({
    strokes: () => strokes.current.slice(),
    undo() {
      if (active.current || !strokes.current.length) return;
      strokes.current = strokes.current.slice(0, -1);
      dry.current = -1;
      changed();
    },
  }));

  // ---------- one finger drawing ----------
  const box = useRef(null);
  const at = (event) => {
    const rect = box.current;
    const x = Math.round(((event.clientX - rect.left) / rect.width) * WIDTH);
    const y = Math.round(((event.clientY - rect.top) / rect.height) * height);
    return [Math.min(WIDTH + MARGIN, Math.max(-MARGIN, x)), Math.min(height + MARGIN, Math.max(-MARGIN, y))];
  };
  const kitNow = () => {
    const { ink: colour, size: thick, eraser: rubbing } = tool.current;
    return (rubbing ? 6 : colour) * 2 + (thick ? 1 : 0);
  };
  // The stroke in progress, to a watching phone: at most every LIVE_MS, always ending with the latest.
  const liveTimer = useRef(0);
  const live = (force = false) => {
    const now = active.current;
    if (!now || !handlers.current.onLive) return;
    const wait = LIVE_MS - (performance.now() - now.sent);
    if (!force && wait > 0) {
      if (!liveTimer.current) liveTimer.current = setTimeout(() => {
        liveTimer.current = 0;
        live(true);
      }, wait);
      return;
    }
    clearTimeout(liveTimer.current);
    liveTimer.current = 0;
    now.sent = performance.now();
    handlers.current.onLive({ index: strokes.current.length, stroke: encodeStroke({ ink: now.kit >> 1, size: now.kit & 1, gapMs: now.gapMs, points: now.points }) });
  };
  useEffect(() => () => clearTimeout(liveTimer.current), []);

  // The app going to the background mid-stroke: iOS may never send pointercancel, so the stroke in
  // progress is let go (not kept: the finger may have been anywhere).
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState !== "hidden" || !active.current) return;
      if (isEraser(active.current.kit)) dry.current = -1;
      active.current = null;
      clearTimeout(liveTimer.current);
      liveTimer.current = 0;
      zone.current?.removeAttribute("data-drawing");
      handlers.current.onLive?.({ index: strokes.current.length, stroke: null });
      schedule();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [schedule]);

  function down(event) {
    if (disabled || active.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    if (inkUsed(strokes.current, limits) >= 1) {
      handlers.current.onFull?.();
      return;
    }
    event.currentTarget.setPointerCapture?.(event.pointerId);
    box.current = canvas.current.getBoundingClientRect();
    const start = event.timeStamp;
    const point = at(event);
    active.current = {
      id: event.pointerId,
      start,
      gapMs: lastEnd.current == null ? 0 : start - lastEnd.current,
      kit: kitNow(),
      points: [[point[0], point[1], 0]],
      tip: null,
      sent: 0,
      erased: 0,
    };
    // While a finger is down, labels on the paper fade out of the way (CSS: [data-drawing]).
    zone.current?.setAttribute("data-drawing", "");
    schedule();
    live(true);
  }
  function move(event) {
    const now = active.current;
    if (!now || event.pointerId !== now.id) return;
    const native = event.nativeEvent;
    const list = native.getCoalescedEvents?.() ?? [];
    for (const each of list.length ? list : [native]) {
      const [x, y] = at(each);
      const t = Math.max(0, each.timeStamp - now.start);
      const [lx, ly] = now.points.at(-1);
      if (Math.hypot(x - lx, y - ly) >= STEP) {
        now.points.push([x, y, t]);
        now.tip = null;
      } else now.tip = [x, y, t];
    }
    schedule();
    live();
  }
  function up(event) {
    const now = active.current;
    if (!now || event.pointerId !== now.id) return;
    active.current = null;
    zone.current?.removeAttribute("data-drawing");
    clearTimeout(liveTimer.current);
    liveTimer.current = 0;
    // Keep where the finger actually lifted, then drop the points a straight line already covers.
    if (now.tip) {
      const [lx, ly] = now.points.at(-1);
      if (now.tip[0] !== lx || now.tip[1] !== ly) now.points.push(now.tip);
    }
    const stroke = encodeStroke({ ink: now.kit >> 1, size: now.kit & 1, gapMs: now.gapMs, points: simplify(now.points, TOLERANCE) });
    const next = [...strokes.current, stroke];
    if (inkUsed(next, limits) > 1) {
      // Not kept: the page goes back to how it was (an eraser may already have rubbed it).
      dry.current = -1;
      schedule();
      handlers.current.onLive?.({ index: strokes.current.length, stroke: null });
      handlers.current.onFull?.();
      return;
    }
    strokes.current = next;
    lastEnd.current = event.timeStamp;
    changed();
  }

  // The finger is followed over the whole zone, `above` included (folded monsters' strip): a line
  // started right at the fold still lands on the page, just past its top edge.
  return (
    <div
      ref={zone}
      className="ink-zone"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onLostPointerCapture={up}
      onContextMenu={(event) => event.preventDefault()}
    >
      {above}
      <div ref={wrap} className="ink-page ink-pad" data-disabled={disabled || undefined} style={{ aspectRatio: `1000 / ${height}`, "--dots-h": `${5000 / height}%` }}>
        <canvas ref={canvas} className="ink-page__canvas" role="img" aria-label={label} />
        <canvas ref={wet} className="ink-page__canvas ink-page__wet" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}
