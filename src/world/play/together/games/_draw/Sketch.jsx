import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { INKS, decodeStroke } from "../../../../../../shared/duo/drawing.js";
import { Pen, inkTones } from "./Pens.jsx";
import { fitCanvas, paintAll, paintStroke, reducedMotion, strokeAt, timeline, wideOf } from "./ink.js";
import "./draw.css";

/**
 * A drawing on its paper, three ways:
 * - `mode="still"`: the finished drawing;
 * - `mode="replay"`: drawn again stroke by stroke at the speed it was made, with the pen it was drawn
 *   with (`kind`); a tap skips to the end (`onEnd` either way). A new `playKey` plays it again;
 * - `mode="live"`: `strokes` plus the stroke in progress (`live`, a compact stroke), as it streams in;
 * - `mode="blank"`: just the paper (before a replay begins, so nothing is given away).
 * `height` is the page's height in units (the width is always 1000).
 */
export default function Sketch({ strokes, height = 1000, mode = "still", live = null, playKey = 0, onEnd, kind = "felt", label = "a drawing", className = "", children }) {
  const wrap = useRef(null);
  const canvas = useRef(null);
  const scale = useRef(0);
  const [size, setSize] = useState(0);
  const list = useMemo(() => strokes ?? [], [strokes]);

  useLayoutEffect(() => {
    const node = wrap.current;
    if (!node) return undefined;
    const measure = () => setSize(wideOf(node));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // Still, live and blank: paint everything whenever it changes.
  useEffect(() => {
    if (mode === "replay" || !size || !canvas.current) return;
    scale.current = fitCanvas(canvas.current, size, height);
    const ctx = canvas.current.getContext("2d");
    paintAll(ctx, mode === "blank" ? [] : list, scale.current);
    if (mode === "live" && live?.length >= 4) {
      const stroke = decodeStroke(live);
      paintStroke(ctx, stroke);
      penAt(ctx, stroke.points.at(-1), stroke);
    }
  }, [mode, size, height, list, live]);

  return (
    <div ref={wrap} className={`ink-page ${className}`.trim()} style={{ aspectRatio: `1000 / ${height}`, "--dots-h": `${5000 / height}%` }}>
      <canvas ref={canvas} className="ink-page__canvas" role="img" aria-label={label} />
      {mode === "replay" && size > 0 && <Replay canvas={canvas} strokes={list} size={size} height={height} playKey={playKey} onEnd={onEnd} kind={kind} />}
      {children}
    </div>
  );
}

/**
 * The replay's clock, its wet layer and its tap-to-skip button. Finished strokes go onto the
 * Sketch's own canvas once each; the stroke being drawn (and the pen) on a wet layer on top, cleared
 * each frame. An eraser being drawn rubs the page itself (rubbing a spot twice changes nothing).
 */
function Replay({ canvas, strokes, size, height, playKey, onEnd, kind }) {
  const plan = useMemo(() => timeline(strokes), [strokes]);
  const bar = useRef(null);
  const pen = useRef(null);
  const wet = useRef(null);
  const state = useRef({ started: 0, count: 0, width: 0, done: false, frame: 0 });
  const endRef = useRef(onEnd);
  endRef.current = onEnd;
  const [finished, setFinished] = useState(false);

  const paintAt = useCallback(
    (t) => {
      const node = canvas.current;
      const top = wet.current;
      if (!node) return;
      const run = state.current;
      const scale = fitCanvas(node, size, height);
      const ctx = node.getContext("2d");
      if (run.width !== node.width) {
        // A new size (or a fresh start) clears the page: paint what's finished again.
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, node.width, node.height);
        run.width = node.width;
        run.count = 0;
      }
      const { items } = plan;
      let done = 0;
      while (done < items.length && items[done].end <= t) done += 1;
      if (run.count > done) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, node.width, node.height);
        run.count = 0;
      }
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      for (let i = run.count; i < done; i += 1) paintStroke(ctx, items[i].stroke);
      run.count = done;
      if (top) {
        fitCanvas(top, size, height);
        const tctx = top.getContext("2d");
        tctx.setTransform(1, 0, 0, 1, 0, 0);
        tctx.clearRect(0, 0, top.width, top.height);
        const item = items[done];
        if (item && item.start <= t) {
          const { count, tail, tip } = strokeAt(item, t);
          const eraser = item.stroke.eraser;
          tctx.setTransform(scale, 0, 0, scale, 0, 0);
          paintStroke(eraser ? ctx : tctx, item.stroke, count, tail);
          if (eraser) penAt(tctx, tip, item.stroke);
        }
      }
      if (pen.current) hold(pen.current, handAt(items, done, t, height), size / 1000);
      if (bar.current) bar.current.style.transform = `scaleX(${plan.total ? Math.min(1, t / plan.total) : 1})`;
    },
    [canvas, size, height, plan],
  );

  const finish = useCallback(() => {
    const run = state.current;
    if (run.done) return;
    run.done = true;
    cancelAnimationFrame(run.frame);
    paintAt(Infinity);
    leave(pen.current);
    setFinished(true);
    endRef.current?.();
  }, [paintAt]);

  // (Re)start on a new drawing or a new playKey.
  useEffect(() => {
    const run = state.current;
    run.done = false;
    run.count = 0;
    run.width = 0;
    run.started = performance.now();
    setFinished(false);
    const tick = (now) => {
      const t = now - run.started;
      if (t >= plan.total) {
        finish();
        return;
      }
      paintAt(t);
      run.frame = requestAnimationFrame(tick);
    };
    run.frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(run.frame);
  }, [plan, playKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // A resize while finished: paint it all again at the new size.
  useEffect(() => {
    if (state.current.done) paintAt(Infinity);
  }, [size, paintAt]);

  const hand = (
    <span ref={pen} className="ink-tip" data-kind={kind} aria-hidden="true">
      <i className="ink-tip__shade" />
      <span className="ink-tip__pen">
        <Pen kind={kind} />
        <Pen rubber />
      </span>
    </span>
  );
  return (
    <>
      {hand}
      {!finished && (
        <>
          <canvas ref={wet} className="ink-page__canvas ink-page__wet" aria-hidden="true" />
          <button type="button" className="ink-page__skip" onClick={finish} aria-label="skip to the finished drawing">
            <span className="ink-page__bar" aria-hidden="true">
              <span ref={bar} />
            </span>
            <span className="ink-page__hint" aria-hidden="true">
              tap to see it all ♡
            </span>
          </button>
        </>
      )}
    </>
  );
}

/**
 * Where the pen is at `t`: on the paper while a stroke is drawn, in the air on its way to the next one (it comes in from the
 * lower right). `{ x, y, up }` in page units, `up` 0 on the paper to 1 high above it, and the stroke it's about.
 */
function handAt(items, done, t, height) {
  const item = items[done];
  if (!item) return null;
  if (item.start <= t) {
    const [x, y] = strokeAt(item, t).tip;
    return { x, y, up: 0, stroke: item.stroke };
  }
  const last = items[done - 1];
  const from = last ? last.stroke.points.at(-1) : [1120, height * 0.96];
  const begun = last ? last.end : 0;
  const f = Math.min(1, Math.max(0, (t - begun) / Math.max(1, item.start - begun)));
  const go = f * f * (3 - 2 * f);
  const to = item.stroke.points[0];
  return { x: from[0] + (to[0] - from[0]) * go, y: from[1] + (to[1] - from[1]) * go, up: last ? Math.sin(Math.PI * f) : 1 - go, stroke: f < 0.5 && last ? last.stroke : item.stroke };
}
/** Puts the pen there: only transforms, and its colour when it's another one. */
function hold(node, at, scale) {
  if (!at) return;
  if (node.leaving) (node.leaving.cancel(), (node.leaving = null));
  const { x, y, up, stroke } = at;
  node.style.opacity = "1";
  node.style.transform = `translate3d(${(x * scale).toFixed(1)}px, ${(y * scale).toFixed(1)}px, 0)`;
  node.lastElementChild.style.transform = `translate(${(up * 5).toFixed(1)}px, ${(-up * 13).toFixed(1)}px) rotate(${(217 + up * 5).toFixed(1)}deg)`;
  const which = stroke.eraser ? "rubber" : String(stroke.ink);
  if (node.dataset.ink === which) return;
  node.dataset.ink = which;
  if (!stroke.eraser) for (const [name, value] of Object.entries(inkTones(stroke.ink))) node.style.setProperty(name, value);
}
/** Done: the pen goes off the way it came. */
function leave(node) {
  if (!node || node.style.opacity !== "1") return;
  const from = node.style.transform;
  node.style.opacity = "0";
  if (reducedMotion()) return;
  node.leaving = node.animate([{ transform: from, opacity: 1 }, { transform: `${from} translate(60px, 34px)`, opacity: 0 }], { duration: 300, easing: "cubic-bezier(0.5, 0, 0.9, 0.6)" });
}

/** The pen: a soft glow in the ink's colour at the tip, so it feels like someone is drawing right now. */
function penAt(ctx, tip, stroke) {
  if (!tip) return;
  const eraser = stroke.eraser;
  ctx.globalCompositeOperation = "source-over";
  ctx.beginPath();
  ctx.arc(tip[0], tip[1], eraser ? 40 : 28, 0, Math.PI * 2);
  ctx.globalAlpha = eraser ? 0.5 : 0.24;
  ctx.fillStyle = eraser ? "#ffffff" : INKS[stroke.ink];
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 4;
  ctx.strokeStyle = eraser ? "rgb(84 56 95 / 0.4)" : "rgb(255 255 255 / 0.95)";
  ctx.stroke();
}

/** Paints a drawing (or a few stacked on one page) once into a plain canvas: thumbnails. */
export function paintThumb(node, cssWidth, parts, partHeight) {
  const scale = fitCanvas(node, cssWidth, partHeight * parts.length);
  const ctx = node.getContext("2d");
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, node.width, node.height);
  // Each part on its own layer, so an eraser in one part never cuts into another.
  const layer = document.createElement("canvas");
  layer.width = node.width;
  layer.height = Math.ceil(partHeight * scale);
  const lctx = layer.getContext("2d");
  parts.forEach((strokes, index) => {
    paintAll(lctx, strokes, scale);
    ctx.drawImage(layer, 0, Math.round(index * partHeight * scale));
  });
  layer.width = layer.height = 0;
}
