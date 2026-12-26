// A photo on the page, and the shape it's cut in: a line drawn round something with a finger, or a square, round or
// heart window it's moved under. Everything is counted on the page's 800 (ink.js); a traced line belongs to the photo, so
// it stays round the same thing when the photo is moved or made bigger.
import { useRef } from "react";
import { cutPath } from "./cut.js";
import { PAGE } from "./ink.js";
import { useOwnTouch } from "./Pad.jsx";

export const ZOOM_MAX = 5;
const between = (low, value, high) => Math.min(high, Math.max(low, value));

/** Where the photo lies on the page: { x, y, w, h }. At zoom 1 it just covers it. */
export function boxOf({ image, zoom, at }) {
  const k = Math.max(PAGE / image.width, PAGE / image.height) * zoom;
  const [w, h] = [image.width * k, image.height * k];
  return { x: PAGE / 2 - w / 2 + at.x, y: PAGE / 2 - h / 2 + at.y, w, h };
}
/** Moved as far as it still covers the page. */
export function placed(shot, zoom, at) {
  const box = boxOf({ image: shot.image, zoom, at: { x: 0, y: 0 } });
  const [mx, my] = [(box.w - PAGE) / 2, (box.h - PAGE) / 2];
  return { ...shot, zoom, at: { x: between(-mx, at.x, mx), y: between(-my, at.y, my) } };
}
export const traceOf = (shot, box = boxOf(shot)) => (shot.trace ?? []).map(([x, y]) => [box.x + x * box.w, box.y + y * box.h]);
/** What cut.js needs of it, or null while there's nothing cut. */
export function sourceOf(shot) {
  const box = boxOf(shot);
  const path = shot.open ? null : cutPath(shot.cut, traceOf(shot, box));
  return path && { image: shot.image, box, path };
}

/** A picked file as a picture of a sensible size. */
export async function openPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const k = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight));
    const image = document.createElement("canvas");
    image.width = Math.max(1, Math.round(img.naturalWidth * k));
    image.height = Math.max(1, Math.round(img.naturalHeight * k));
    image.getContext("2d").drawImage(img, 0, 0, image.width, image.height);
    return { image, src: url, zoom: 1, at: { x: 0, y: 0 }, cut: "trace", trace: null };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

export default function Photo({ shot, onChange, hole }) {
  const stage = useRef(null);
  const fingers = useRef(new Map());
  const now = useRef(shot);
  now.current = shot;
  const g = useRef(null);
  useOwnTouch(stage);
  const set = (next) => {
    now.current = next;
    onChange(next);
  };
  const spot = (event) => {
    const box = stage.current.getBoundingClientRect();
    return { x: ((event.clientX - box.left) / box.width) * PAGE, y: ((event.clientY - box.top) / box.height) * PAGE };
  };
  const begin = () => {
    const points = [...fingers.current.values()];
    const { zoom, at, cut } = now.current;
    if (points.length === 1) g.current = cut === "trace" ? { trace: true } : { from: points[0], at, zoom };
    else if (points.length === 2) {
      const [a, b] = points;
      // A second finger means moving, not cutting: the line just begun goes.
      if (now.current.open) set({ ...now.current, open: false, trace: g.current?.was ?? null });
      g.current = { pinch: Math.hypot(a.x - b.x, a.y - b.y) || 1, from: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, at, zoom };
    } else g.current = null;
  };
  const down = (event) => {
    if (fingers.current.size >= 2 || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    fingers.current.set(event.pointerId, spot(event));
    begin();
  };
  const move = (event) => {
    if (!fingers.current.has(event.pointerId)) return;
    const p = spot(event);
    fingers.current.set(event.pointerId, p);
    const go = g.current;
    if (!go) return;
    if (go.trace) {
      const box = boxOf(now.current);
      const point = [(p.x - box.x) / box.w, (p.y - box.y) / box.h];
      if (!go.started) {
        go.started = true;
        go.was = now.current.trace;
        return set({ ...now.current, open: true, trace: [point] });
      }
      const [lx, ly] = now.current.trace.at(-1);
      if (Math.hypot((point[0] - lx) * box.w, (point[1] - ly) * box.h) < 9) return undefined;
      return set({ ...now.current, trace: [...now.current.trace, point] });
    }
    if (!go.pinch) return set(placed(now.current, go.zoom, { x: go.at.x + p.x - go.from.x, y: go.at.y + p.y - go.from.y }));
    const [a, b] = [...fingers.current.values()];
    if (!b) return undefined;
    const zoom = between(1, (go.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / go.pinch, ZOOM_MAX);
    const k = zoom / go.zoom;
    return set(placed(now.current, zoom, { x: go.at.x * k + (a.x + b.x) / 2 - go.from.x, y: go.at.y * k + (a.y + b.y) / 2 - go.from.y }));
  };
  const up = (event) => {
    if (!fingers.current.delete(event.pointerId)) return;
    if (now.current.open) {
      // Too small to be round anything: a tap, not a cut. What was cut before stays.
      const points = traceOf(now.current);
      const wide = Math.max(...points.map((p) => p[0])) - Math.min(...points.map((p) => p[0]));
      const high = Math.max(...points.map((p) => p[1])) - Math.min(...points.map((p) => p[1]));
      set({ ...now.current, open: false, trace: Math.max(wide, high) < 70 || points.length < 6 ? (g.current?.was ?? null) : now.current.trace });
    }
    begin();
    if (g.current?.trace) g.current = null; // one finger left of a pinch doesn't start to cut
  };
  const box = boxOf(shot);
  const line = shot.open ? null : cutPath(shot.cut, traceOf(shot, box));
  const drawing = shot.open ? `M${traceOf(shot, box).map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}` : null;
  const pc = (value) => `${(value / PAGE) * 100}%`;
  return (
    <div ref={stage} className="maker__photo" role="img" aria-label="your photo: draw round what you want, two fingers move it" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      <img src={shot.src} alt="" draggable="false" style={{ width: pc(box.w), height: pc(box.h), left: pc(box.x), top: pc(box.y) }} />
      <svg viewBox={`0 0 ${PAGE} ${PAGE}`} aria-hidden="true">
        {line && <path className="maker__aside" fillRule="evenodd" d={`M-9-9H809V809H-9Z${line}`} />}
        {line && <path ref={hole} className="maker__hole" d={line} />}
        {(line ?? drawing) && <path className="maker__cut" data-under="" d={line ?? drawing} />}
        {(line ?? drawing) && <path className="maker__cut" d={line ?? drawing} />}
      </svg>
      {shot.cut === "trace" && !line && !drawing && <p className="maker__ask">draw round it with your finger</p>}
    </div>
  );
}
