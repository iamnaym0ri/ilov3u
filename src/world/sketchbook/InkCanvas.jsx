import { useEffect, useRef } from "react";
import { prefersLessMotion } from "../../shared/effects.js";
import { renderPaper } from "../studio/drawingTools.js";
import { PAGE, paintPaper, paintStroke, paintStrokes, pointsShown, timeline } from "../draw/ink.js";

/**
 * A drawing painted from its strokes, as wide as its box: crisp at any size, no file to wait for. `paper`: under the
 * ink (a love note's, or "book:" and one of the sketchbook's), or none. `play`: a number; whenever it changes to another one above 0 the drawing draws
 * itself, as it was drawn but within `most` ms, and `onPlayed` says when it's done; 0 is simply there, -1 is blank.
 * A small one gets a bolder pen, so its lines still read. `edge`: over somebody's wallpaper, with a soft edge.
 */
export default function InkCanvas({ strokes, under = null, h = PAGE, paper = null, play = 0, most = 2600, onPlayed, className = "", bold = null, edge = false }) {
  const ref = useRef(null);
  const live = useRef({});
  live.current = { strokes, under, h, paper, play, most, onPlayed, bold, edge };

  useEffect(() => {
    const canvas = ref.current;
    let raf = 0;
    let gone = false;
    // [the fine pen, the soft one]: the fine one needs it most.
    const penOf = (css) => live.current.bold ?? [Math.min(2.6, Math.max(1, 250 / Math.max(1, css))), Math.min(1.5, Math.max(1, 150 / Math.max(1, css)))];
    const ground = (ctx) => {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const on = live.current.paper;
      if (on?.startsWith("book:")) renderPaper(ctx, on.slice(5), canvas.width, canvas.height);
      else if (on) paintPaper(ctx, on, canvas.width, canvas.height);
      if (live.current.under?.length) paintStrokes(ctx, live.current.under, canvas.width, { bold: penOf(canvas.clientWidth), edge: live.current.edge });
    };
    const still = () => {
      if (!canvas.width || gone) return;
      const ctx = canvas.getContext("2d");
      ground(ctx);
      if (live.current.play >= 0) paintStrokes(ctx, live.current.strokes, canvas.width, { bold: penOf(canvas.clientWidth), edge: live.current.edge });
    };
    const size = () => {
      const css = canvas.clientWidth;
      if (!css) return false;
      const width = Math.round(css * Math.min(3, window.devicePixelRatio || 1));
      const height = Math.round((width * live.current.h) / PAGE);
      if (canvas.width === width && canvas.height === height) return false;
      Object.assign(canvas, { width, height });
      return true;
    };
    const film = () => {
      const ctx = canvas.getContext("2d");
      const { entries, total } = timeline(live.current.strokes, { gapMost: 240, most: live.current.most });
      const bold = penOf(canvas.clientWidth);
      const start = performance.now();
      let done = 0;
      // What's finished stays on a layer of its own: each frame paints only the line being drawn.
      const layer = document.createElement("canvas");
      Object.assign(layer, { width: canvas.width, height: canvas.height });
      const kept = layer.getContext("2d");
      ground(kept);
      kept.setTransform(canvas.width / PAGE, 0, 0, canvas.width / PAGE, 0, 0);
      const step = () => {
        if (gone || layer.width !== canvas.width) return still();
        const t = performance.now() - start;
        for (; done < entries.length && t >= entries[done].end; done += 1) paintStroke(kept, entries[done].stroke, undefined, true, bold[entries[done].stroke.size], live.current.edge);
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(layer, 0, 0);
        const entry = entries[done];
        if (entry && t >= entry.start) {
          ctx.setTransform(canvas.width / PAGE, 0, 0, canvas.width / PAGE, 0, 0);
          paintStroke(ctx, entry.stroke, pointsShown(entry, t), false, bold[entry.stroke.size], live.current.edge);
        }
        if (t < total + 16) raf = requestAnimationFrame(step);
        else {
          layer.width = 0;
          live.current.onPlayed?.();
        }
        return undefined;
      };
      step();
    };
    size();
    // With less motion a drawing is simply there.
    const calm = play > 0 && prefersLessMotion();
    if (play > 0 && !calm) film();
    else still();
    if (calm) live.current.onPlayed?.();
    const watcher = new ResizeObserver(() => size() && still());
    watcher.observe(canvas);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      watcher.disconnect();
    };
  }, [strokes, under, h, paper, play]); // eslint-disable-line react-hooks/exhaustive-deps

  return <canvas ref={ref} className={`ink-canvas ${className}`} style={{ aspectRatio: `${PAGE} / ${h}` }} aria-hidden="true" />;
}
