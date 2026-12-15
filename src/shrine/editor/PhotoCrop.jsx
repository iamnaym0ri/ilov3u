// The editor's photo (request 445 B1): the shrine's own portrait (the same frame, shape and proportions,
// drawn by the same component), with the chosen photo in it at once. One finger drags it to place it,
// two pinch it bigger; what shows here is what shows on the shrine (stage/Stage.jsx cropStyle).
import { useRef } from "react";
import { PortraitFrame } from "../stage/Stage.jsx";
import { CROP_DEFAULT, cropStyle } from "../../../shared/shrine.js";

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

export default function PhotoCrop({ src, frame, crop = CROP_DEFAULT, onCrop, onPick, name }) {
  const windowRef = useRef(null);
  const img = useRef(null);
  const fingers = useRef(new Map());
  const gesture = useRef(null);
  const now = useRef(crop);
  now.current = crop;

  // How far the picture can move, in px, for each 1% of the pan (at this zoom).
  const reach = (zoom) => {
    const box = windowRef.current?.getBoundingClientRect();
    const pic = img.current;
    if (!box || !pic?.naturalWidth) return { x: 1, y: 1 };
    const cover = Math.max(box.width / pic.naturalWidth, box.height / pic.naturalHeight);
    const over = (size, natural) => natural * cover - size + size * (zoom - 1);
    return { x: Math.max(1, over(box.width, pic.naturalWidth)) / 100, y: Math.max(1, over(box.height, pic.naturalHeight)) / 100 };
  };
  const begin = () => {
    const points = [...fingers.current.values()];
    const from = now.current;
    if (points.length === 1) gesture.current = { x: points[0].x, y: points[0].y, from };
    else if (points.length >= 2) {
      const [a, b] = points;
      gesture.current = { pinch: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, from };
    } else gesture.current = null;
  };
  const follow = () => {
    const g = gesture.current;
    if (!g) return;
    const points = [...fingers.current.values()];
    let zoom = g.from.zoom;
    let at = points[0];
    if (g.pinch) {
      if (points.length < 2) return;
      const [a, b] = points;
      zoom = clamp((g.from.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / g.pinch, 1, 3);
      at = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    }
    const per = reach(zoom);
    onCrop({
      x: clamp(g.from.x - (at.x - g.x) / per.x, 0, 100),
      y: clamp(g.from.y - (at.y - g.y) / per.y, 0, 100),
      zoom: Math.round(zoom * 100) / 100,
    });
  };
  // A tap (no drag, one finger): Apple's photo picker, as on an empty frame.
  const tap = useRef(null);
  const lift = (event) => {
    if (!fingers.current.delete(event.pointerId)) return;
    const t = tap.current;
    tap.current = null;
    if (t && !t.moved && fingers.current.size === 0 && performance.now() - t.at < 350) onPick?.();
    begin();
  };

  return (
    <div className="photo-crop">
      <PortraitFrame frame={frame} focus="center">
        <div
          ref={windowRef}
          className="shrine-portrait__window photo-crop__window"
          data-empty={!src || undefined}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture?.(event.pointerId);
            fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
            tap.current = fingers.current.size === 1 ? { x: event.clientX, y: event.clientY, at: performance.now(), moved: false } : null;
            if (src) begin();
          }}
          onPointerMove={(event) => {
            if (!fingers.current.has(event.pointerId)) return;
            fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
            if (tap.current && Math.hypot(event.clientX - tap.current.x, event.clientY - tap.current.y) > 6) tap.current.moved = true;
            if (src) follow();
          }}
          onPointerUp={lift}
          onPointerCancel={lift}
        >
          {src ? (
            <img ref={img} src={src} alt={`${name}, placed`} draggable="false" style={cropStyle(crop)} />
          ) : (
            <span className="shrine-portrait__empty">
              <span>{`choose a photo of ${name}`}</span>
            </span>
          )}
        </div>
      </PortraitFrame>
      <div className="photo-crop__under">
        <button type="button" className="shrine-pill shrine-pill--quiet" onClick={onPick}>
          {src ? "choose another photo" : `choose a photo of ${name}`}
        </button>
        {src && <p className="photo-crop__hint">drag to place it · pinch to zoom</p>}
      </div>
    </div>
  );
}
