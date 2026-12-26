// The page an emoji is drawn on (from the studio's DrawingCanvas, its own copy: one size, one kind of line). Finished
// lines are kept painted on a layer of their own, so a frame only draws the one in the finger. A finger on it belongs to
// it: iOS never takes the stroke for a scroll.
import { useEffect, useImperativeHandle, useLayoutEffect, useRef } from "react";
import { PAGE, paintInk } from "./ink.js";

export function useOwnTouch(ref) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const keep = (event) => event.cancelable && event.preventDefault();
    node.addEventListener("touchstart", keep, { passive: false });
    node.addEventListener("touchmove", keep, { passive: false });
    return () => {
      node.removeEventListener("touchstart", keep);
      node.removeEventListener("touchmove", keep);
    };
  }, [ref]);
}

/** `side`: its width in points. `strokes`: what's on it at first. `onChange(strokes)` after every finished one. */
export default function Pad({ ref, side, strokes: first, ink, width, rub, onStart, onChange }) {
  const canvas = useRef(null);
  const strokes = useRef(first ?? []);
  const line = useRef(null);
  const finger = useRef(null);
  const frame = useRef(0);
  const layer = useRef({ node: null, count: -1 });
  useOwnTouch(canvas);

  const paint = () => {
    const node = canvas.current;
    if (!node?.width) return;
    const done = layer.current;
    done.node ??= document.createElement("canvas");
    const back = done.node;
    const set = (ctx) => ctx.setTransform(node.width / PAGE, 0, 0, node.width / PAGE, 0, 0);
    const ctx = back.getContext("2d");
    if (back.width !== node.width) {
      back.width = back.height = node.width;
      done.count = -1;
    }
    const all = strokes.current;
    if (done.count < 0 || done.count > all.length || all.at(-1)?.clear) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, back.width, back.width);
      set(ctx);
      paintInk(ctx, all);
    } else if (done.count < all.length) {
      set(ctx);
      paintInk(ctx, all.slice(done.count));
    }
    done.count = all.length;
    const page = node.getContext("2d");
    page.setTransform(1, 0, 0, 1, 0, 0);
    page.clearRect(0, 0, node.width, node.width);
    page.drawImage(back, 0, 0);
    if (line.current) {
      set(page);
      paintInk(page, [line.current]);
    }
  };
  const soon = () => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(paint);
  };
  useLayoutEffect(() => {
    const px = Math.round(side * Math.min(window.devicePixelRatio || 1, 3));
    if (canvas.current.width !== px) canvas.current.width = canvas.current.height = px;
    paint();
    return () => cancelAnimationFrame(frame.current);
  }, [side]); // eslint-disable-line react-hooks/exhaustive-deps

  const change = () => {
    soon();
    onChange?.(strokes.current);
  };
  useImperativeHandle(ref, () => ({
    node: () => canvas.current,
    undo() {
      if (line.current || !strokes.current.length) return;
      strokes.current = strokes.current.slice(0, -1);
      layer.current.count = -1;
      change();
    },
    /** A fresh page; undo brings the old one back. */
    clear() {
      if (line.current) return;
      strokes.current = [...strokes.current, { clear: true }];
      change();
    },
  }));

  const point = (event) => {
    const box = canvas.current.getBoundingClientRect();
    return [Math.round(((event.clientX - box.left) / box.width) * PAGE * 10) / 10, Math.round(((event.clientY - box.top) / box.height) * PAGE * 10) / 10];
  };
  const down = (event) => {
    if (line.current || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    finger.current = event.pointerId;
    line.current = { points: [point(event)], size: width, ...(rub ? { rub: true } : { color: ink }), done: false };
    onStart?.();
    soon();
  };
  const move = (event) => {
    if (!line.current || event.pointerId !== finger.current) return;
    const all = event.nativeEvent.getCoalescedEvents?.() ?? [];
    line.current.points.push(...(all.length ? all : [event.nativeEvent]).map(point));
    soon();
  };
  const up = (event) => {
    if (!line.current || event.pointerId !== finger.current) return;
    const { done: _done, ...stroke } = line.current; // eslint-disable-line no-unused-vars
    line.current = null;
    finger.current = null;
    strokes.current = [...strokes.current, stroke];
    change();
  };
  return (
    <canvas ref={canvas} className="maker__ink" role="img" aria-label="draw your emoji" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} />
  );
}
