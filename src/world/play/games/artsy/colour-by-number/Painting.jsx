// What a painted field really looks like, on the page: `Details` lies over the drawing on the easel and holds the finely painted fields
// (one canvas, moved as a whole when somebody looks closer), `Finished` is a whole painting, for the wall, the drawer and the card.
import { useEffect, useImperativeHandle, useRef } from "react";
import { usePicture, whole } from "../../_solo/paint.jsx";
import { painting, reach } from "./finished.js";
import PictureArt from "./PictureArt.jsx";

const boxOf = (picture) => [0, 0, picture.width, picture.height];
const all = (picture) => picture.regions.map((_, i) => i);
const WIDE = 1440; // dots across the canvas on the easel: sharp for all but the closest look
const EDGE = 2.1; // (as wide as the pencil line under it: that stays free)
const DRY = 460; // ms until a field that has just been painted shows all that's in it

export const FRAMED = 0.93; // (in its frame a painting on the board is a little smaller: the frame needs room too)
export const [CARD, SHEET] = [180, 138]; // px: how wide a painting is on the card at the end, and in the drawer

/** The finished painting's address once it's ready, `width` px wide on the page; `picture` null: not yet wanted. */
export const useFinished = (picture, width) => usePicture(picture && `cbn:${picture.id}:lit`, picture && (() => ({ svg: painting(picture) })), picture ? boxOf(picture) : [0, 0, 3, 4], Math.round(width));

/** A painting on the page, as far as it has got; the plain drawing stands there until it's painted. */
export function Finished({ picture, filled, width, lines = 1.4, uid, children }) {
  const done = filled ?? all(picture), complete = done.length >= picture.regions.length, begun = done.length > 0;
  const art = () => ({ svg: complete ? painting(picture) : painting(picture, { filled: new Set(done), lines }) });
  const url = usePicture(begun ? `cbn:${picture.id}:${complete ? "lit" : [...done].sort((a, b) => a - b).join(".")}` : null, art, boxOf(picture), width);
  if (children) return children(url);
  return url ? <img src={url} alt={picture.name} draggable="false" /> : <PictureArt picture={picture} filled={done} strokeWidth={(lines * width) / picture.width} uid={uid} label={picture.name} />;
}

/**
 * The painted fields over the drawing. `size`: px for one unit of it when all of
 * it is seen; `api.current.view(box, fit)`: where the picture lies now. A field in `blooms` waits until its
 * colour has run through it, then what's in it comes out as it dries.
 */
export function Details({ picture, filled, blooms, api, calm, size }) {
  const ref = useRef(null);
  const url = usePicture(`cbn:${picture.id}:plain`, () => ({ svg: painting(picture, { filled: new Set(all(picture)), lit: false }) }), boxOf(picture), WIDE / Math.min(3, Math.max(1, window.devicePixelRatio || 1)));
  const paint = useRef(null), shown = useRef(new Set()), paths = useRef(null), drying = useRef(new Map()), frame = useRef(0);
  if (!paths.current) paths.current = { of: picture.regions.map((each) => ({ path: new Path2D(each.d), rule: each.rule ?? "nonzero", ...reach(each.d) })), lines: picture.lines.map((d) => new Path2D(d)) };
  useImperativeHandle(api, () => ({
    view(box, fit) {
      if (ref.current) ref.current.style.transform = `translate(${(-box.x * box.scale).toFixed(2)}px, ${(-box.y * box.scale).toFixed(2)}px) scale(${(box.scale / fit).toFixed(4)})`;
    },
  }), []);

  /** One field alone, without what lies over it, on a small canvas of its own. */
  function piece(i) {
    const { of, lines } = paths.current, one = of[i], k = WIDE / picture.width;
    const [x, y] = [Math.floor(Math.max(0, one.x) * k), Math.floor(Math.max(0, one.y) * k)];
    const canvas = Object.assign(document.createElement("canvas"), { width: Math.max(1, Math.ceil(Math.min(picture.width, one.x + one.w) * k) - x), height: Math.max(1, Math.ceil(Math.min(picture.height, one.y + one.h) * k) - y) });
    const pen = canvas.getContext("2d");
    pen.setTransform(k, 0, 0, k, -x, -y);
    pen.save();
    pen.clip(one.path, one.rule);
    pen.drawImage(paint.current, 0, 0, picture.width, picture.height);
    pen.restore();
    pen.globalCompositeOperation = "destination-out";
    pen.lineWidth = EDGE;
    pen.lineJoin = pen.lineCap = "round";
    pen.stroke(one.path);
    for (const over of of.slice(i + 1)) {
      if (over.x > one.x + one.w || over.y > one.y + one.h || over.x + over.w < one.x || over.y + over.h < one.y) continue;
      pen.fill(over.path, over.rule);
      pen.stroke(over.path);
    }
    lines.forEach((d) => pen.stroke(d));
    return { canvas, x, y, since: performance.now(), times: 0 };
  }
  function dry() {
    cancelAnimationFrame(frame.current);
    const pen = ref.current?.getContext("2d");
    if (!pen) return;
    const now = performance.now();
    for (const [i, one] of drying.current) {
      const t = Math.min(1, (now - one.since) / DRY);
      pen.globalAlpha = t < 1 ? 0.04 + 0.2 * t : 1; // (one thin coat over the other, until it's all there)
      pen.drawImage(one.canvas, one.x, one.y);
      if (t < 1) continue;
      drying.current.delete(i);
      one.canvas.width = one.canvas.height = 0;
    }
    pen.globalAlpha = 1;
    if (drying.current.size) frame.current = requestAnimationFrame(dry);
  }
  // Everything that's painted already, at once.
  useEffect(() => {
    if (!url) return undefined;
    let here = true;
    const image = new Image();
    image.src = url;
    image.decode().catch(() => {}).then(() => {
      if (!here || !ref.current) return;
      paint.current = image;
      Object.assign(ref.current, { width: WIDE, height: (WIDE * picture.height) / picture.width });
      const pen = ref.current.getContext("2d"), k = WIDE / picture.width, { of, lines } = paths.current;
      pen.setTransform(k, 0, 0, k, 0, 0);
      pen.lineWidth = EDGE;
      pen.lineJoin = pen.lineCap = "round";
      of.forEach((one, i) => {
        if (latest.current.done.has(i) && !latest.current.blooms?.[i]) {
          pen.save();
          pen.clip(one.path, one.rule);
          pen.drawImage(image, 0, 0, picture.width, picture.height);
          pen.restore();
          shown.current.add(i);
          pen.globalCompositeOperation = "destination-out";
        } else {
          pen.globalCompositeOperation = "destination-out";
          pen.fill(one.path, one.rule);
        }
        pen.stroke(one.path);
        pen.globalCompositeOperation = "source-over";
      });
      pen.globalCompositeOperation = "destination-out";
      lines.forEach((d) => pen.stroke(d));
      pen.globalCompositeOperation = "source-over";
      pen.setTransform(1, 0, 0, 1, 0, 0);
      ref.current.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: calm ? 1 : 260 });
    });
    return () => {
      here = false;
    };
  }, [url, picture]); // eslint-disable-line react-hooks/exhaustive-deps
  const latest = useRef(null);
  latest.current = { done: filled, blooms };
  // What has just been painted: as soon as its colour has run to its edges.
  useEffect(() => {
    if (!paint.current) return;
    for (const i of filled) {
      if (shown.current.has(i) || blooms?.[i]) continue;
      shown.current.add(i);
      const one = piece(i);
      if (calm) one.since -= DRY;
      drying.current.set(i, one);
    }
    if (drying.current.size) dry();
  }, [filled, blooms]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => {
    cancelAnimationFrame(frame.current);
    if (ref.current) ref.current.width = ref.current.height = 0; // (Safari keeps a canvas's memory otherwise)
  }, []);
  return <canvas ref={ref} className="cbn-details" width="1" height="1" style={{ width: picture.width * size, height: picture.height * size }} aria-hidden="true" />;
}

/** The finished painting as a big picture for the chat or the gallery. */
export const paintPicture = (picture, width = 1080) => whole([{ svg: painting(picture) }], boxOf(picture), width);
