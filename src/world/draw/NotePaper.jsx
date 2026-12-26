import { useEffect, useImperativeHandle, useRef } from "react";
import { decodeStroke } from "../../../shared/duo/drawing.js";
import { PAGE, paintPaper, paintStroke, paintStrokes, pointsShown, timeline } from "./ink.js";

/**
 * The love note's page (request 491): its paper, a bottom layer (`under`, a draw-back's), and the
 * strokes. Finished strokes stay painted on their own layer, so each frame paints only the line
 * under the finger, from every point the screen saw (coalesced) plus where the finger is heading
 * (predicted, shown only), and nothing waits behind the finger.
 *
 * With `replay`, it plays those strokes at the speed they were drawn instead (a tap ends it);
 * `onReplayDone` says when. On a screen (request 503) the page is `tall` units high, with `screen` (their
 * phone's picture) behind the ink instead of paper. `rec` (ink.js recorder) records what the finger draws.
 */
export default function NotePaper({ ref, paper, under = [], rec, ink, size, disabled = false, replay = null, onStroke, onReplayDone, onReady, label, tall = PAGE, screen = null }) {
  const wrapRef = useRef(null);
  const paperRef = useRef(null);
  const inkRef = useRef(null);
  const layer = useRef({ canvas: null, count: -1 });
  const pointer = useRef(null);
  const predicted = useRef([]);
  const frame = useRef(0);
  const play = useRef(null);
  const live = useRef({});
  live.current = { paper, under, rec, ink, size, disabled, replay, onStroke, onReplayDone, tall, screen };

  // The finished layer: the bottom layer and every finished stroke (or, in a replay, the strokes done).
  const finished = () => (live.current.replay ? (play.current?.done ?? 0) : live.current.rec?.strokes.length ?? 0);
  const paint = () => {
    const canvas = inkRef.current;
    if (!canvas?.width) return;
    const width = canvas.width;
    const back = layer.current.canvas ?? (layer.current.canvas = document.createElement("canvas"));
    if (back.width !== width || back.height !== canvas.height) {
      back.width = width;
      back.height = canvas.height;
      layer.current.count = -1;
    }
    const { replay: replaying, rec: recording, under: bottom } = live.current;
    const list = replaying ?? recording?.strokes ?? [];
    const count = Math.min(finished(), list.length);
    const bctx = back.getContext("2d");
    if (layer.current.count < 0 || layer.current.count > count) {
      bctx.setTransform(1, 0, 0, 1, 0, 0);
      bctx.clearRect(0, 0, width, back.height);
      if (bottom?.length) paintStrokes(bctx, bottom, width);
      layer.current.count = 0;
    }
    if (layer.current.count < count) {
      paintStrokes(bctx, list.slice(layer.current.count, count), width);
      layer.current.count = count;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, canvas.height);
    ctx.drawImage(back, 0, 0);
    ctx.setTransform(width / PAGE, 0, 0, width / PAGE, 0, 0);
    if (replaying && play.current?.current) {
      const { entry, shown } = play.current.current;
      paintStroke(ctx, entry.stroke, shown, false);
    } else if (recording?.active) {
      const active = recording.active;
      const points = [...active.points, ...predicted.current];
      paintStroke(ctx, { ink: active.ink, size: active.size, points }, points.length, false);
    }
  };
  const schedule = () => {
    if (frame.current) return;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      paint();
    });
  };
  const redrawAll = () => {
    layer.current.count = -1;
    schedule();
  };

  // Sized to its box at the screen's own sharpness (at most 2.5×); the paper is painted once per size.
  useEffect(() => {
    let ready = false;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.max(1, Math.round(entry.contentRect.width * Math.min(window.devicePixelRatio || 1, 2.5)));
      const height = Math.round((width * live.current.tall) / PAGE);
      for (const canvas of [paperRef.current, inkRef.current]) if (canvas && (canvas.width !== width || canvas.height !== height)) Object.assign(canvas, { width, height });
      if (paperRef.current) paintPaper(paperRef.current.getContext("2d"), live.current.paper, width);
      layer.current.count = -1;
      paint();
      if (!ready) {
        ready = true;
        requestAnimationFrame(() => onReady?.());
      }
    });
    observer.observe(wrapRef.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      if (layer.current.canvas) layer.current.canvas.width = 0;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const canvas = paperRef.current;
    if (canvas?.width) paintPaper(canvas.getContext("2d"), paper, canvas.width);
  }, [paper, Boolean(screen)]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => redrawAll(), [under]); // eslint-disable-line react-hooks/exhaustive-deps

  // The replay: every frame, the strokes done so far and the one being drawn, point by point.
  useEffect(() => {
    if (!replay) return undefined;
    const { entries, total } = timeline(replay);
    const started = performance.now();
    play.current = { done: 0, current: null, entries };
    layer.current.count = -1;
    let raf = 0;
    const step = () => {
      const t = performance.now() - started;
      const state = play.current;
      while (state.done < entries.length && t >= entries[state.done].end) state.done += 1;
      const entry = entries[state.done];
      state.current = entry && t >= entry.start ? { entry, shown: pointsShown(entry, t) } : null;
      paint();
      if (t < total + 16) raf = requestAnimationFrame(step);
      else live.current.onReplayDone?.();
    };
    raf = requestAnimationFrame(step);
    play.current.stop = () => cancelAnimationFrame(raf);
    return () => cancelAnimationFrame(raf);
  }, [replay]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Ends a replay at once: every stroke in place. */
  const skip = () => {
    if (!live.current.replay || !play.current?.entries) return;
    play.current.stop?.();
    play.current.done = play.current.entries.length;
    play.current.current = null;
    paint();
    live.current.onReplayDone?.();
  };
  useImperativeHandle(ref, () => ({ redraw: redrawAll, skip }));

  const at = (event, rect) => [((event.clientX - rect.left) / rect.width) * PAGE, ((event.clientY - rect.top) / rect.height) * live.current.tall];
  function down(event) {
    const { rec: recording, disabled: off, replay: replaying, ink: color, size: width } = live.current;
    if (off || replaying || !recording || pointer.current != null || (event.pointerType === "mouse" && event.button !== 0)) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const [x, y] = at(event, rect);
    if (!recording.begin(x, y, event.timeStamp || performance.now(), { ink: color, size: width })) {
      live.current.onStroke?.({ full: true });
      return;
    }
    event.currentTarget.setPointerCapture?.(event.pointerId);
    pointer.current = { id: event.pointerId, rect };
    predicted.current = [];
    schedule();
  }
  function move(event) {
    const recording = live.current.rec;
    if (pointer.current?.id !== event.pointerId || !recording?.active) return;
    const { rect } = pointer.current;
    const native = event.nativeEvent;
    const seen = native.getCoalescedEvents?.() ?? [];
    for (const each of seen.length ? seen : [native]) {
      const [x, y] = at(each, rect);
      recording.add(x, y, each.timeStamp || performance.now());
    }
    predicted.current = (native.getPredictedEvents?.() ?? []).slice(0, 2).map((each) => {
      const [x, y] = at(each, rect);
      return [Math.round(x), Math.round(y), 0];
    });
    schedule();
  }
  function up(event) {
    const recording = live.current.rec;
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    predicted.current = [];
    const stroke = recording?.end(event.timeStamp || performance.now());
    schedule();
    if (stroke) live.current.onStroke?.({ stroke: decodeStroke(stroke) });
  }
  function cancel(event) {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    predicted.current = [];
    live.current.rec?.cancel();
    schedule();
  }

  return (
    <div className="note-paper" ref={wrapRef} data-paper={paper} data-replay={replay ? "" : undefined} data-screen={screen ? "" : undefined} style={screen ? { aspectRatio: `${PAGE} / ${tall}` } : undefined}>
      {screen ?? <canvas ref={paperRef} className="note-paper__paper" aria-hidden="true" />}
      <canvas
        ref={inkRef}
        className="note-paper__ink"
        role="img"
        aria-label={label}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={cancel}
        onLostPointerCapture={up}
        onClick={skip}
      />
      {!screen && <span className="note-paper__ribbon" aria-hidden="true" />}
    </div>
  );
}
