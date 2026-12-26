// The photo and its frame (shrine v3): the portrait above is the photo at its real size, in its real frame; a
// finger anywhere over it moves the photo, two pinch it (around where they are), and what's shown is what's
// kept. Under it: the photo's own buttons and the frames, each with this photo in it.
import { useEffect, useMemo, useRef, useState } from "react";
import { CROP_DEFAULT, FRAMES, cleanCrop, cropStyle } from "../../../shared/shrine.js";
import { haptic } from "../../lib/native.js";
import { FrameThumb } from "../stage/frames.jsx";
import { Icon, still } from "./parts.jsx";
import { Picker } from "./Picker.jsx";
import { grouped } from "./groups.js";
import { useGate } from "./gate.jsx";

const ZOOM_MOST = 3;
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
/** Past an end: a third of the way, less and less. */
const soft = (over) => Math.sign(over) * 34 * (1 - Math.exp(-Math.abs(over) / 90));

/**
 * How a crop and a place on the glass belong together. The photo covers a window `W` by `H`; at zoom `z` it is
 * `w` by `h`, and its left edge is at `x * (W - w)` (x from 0 to 1): the CSS of shared/shrine.js `cropStyle`.
 */
export function photoSize({ W, H, nw, nh }, z = 1) {
  const cover = Math.max(W / nw, H / nh);
  return { w: nw * cover * z, h: nh * cover * z };
}
export const edgeOf = (at, window, size) => (at / 100) * (window - size);
export const atOf = (edge, window, size) => (size - window < 0.5 ? 50 : clamp((edge / (window - size)) * 100, 0, 100));

/** Laid out whole, at its own size from the window's corner, so moving it is only ever a transform. */
function lift(pic, b) {
  const { w, h } = photoSize(b);
  Object.assign(pic.style, { position: "absolute", left: "0", top: "0", width: `${w}px`, height: `${h}px`, maxWidth: "none", objectFit: "fill", transformOrigin: "0 0", willChange: "transform", transition: "none" });
}
const LIFTED = ["position", "left", "top", "width", "height", "max-width", "object-fit", "will-change", "transition"];
/** Back to how the shrine shows it (shared/shrine.js `cropStyle`): the very same picture. */
function settle(pic, crop) {
  for (const name of LIFTED) pic.style.removeProperty(name);
  Object.assign(pic.style, cropStyle(crop));
}

/**
 * Moving and pinching the photo over the whole live shrine. The picture itself is moved while the fingers are
 * down (nothing is drawn again), and the crop goes into the draft when they lift. Past its edge it gives a
 * little, and springs back.
 */
export function usePhotoHands({ glass, img, crop, scale, onCrop, onStart, enabled }) {
  const latest = useRef({});
  latest.current = { crop, scale, onCrop, onStart };
  useEffect(() => {
    const node = glass.current;
    if (!node || !enabled) return undefined;
    let hold = null;
    let landing = null; // let go past an edge: { next, timer }, on its way back
    const points = (event) => [...event.touches].map((t) => ({ x: t.clientX, y: t.clientY }));
    const middle = (p) => (p.length > 1 ? { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.max(20, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)) } : { ...p[0], d: 0 });
    const box = () => {
      const pic = img.current;
      if (!pic?.naturalWidth) return null;
      const s = latest.current.scale();
      const r = pic.parentElement.getBoundingClientRect();
      const [W, H] = [pic.parentElement.clientWidth, pic.parentElement.clientHeight];
      // (The frame leans by two degrees: the window's middle is the sure point, its corners aren't.)
      return { W, H, s, nw: pic.naturalWidth, nh: pic.naturalHeight, left: r.left + r.width / 2 - (W * s) / 2, top: r.top + r.height / 2 - (H * s) / 2 };
    };
    const land = () => {
      if (!landing) return;
      clearTimeout(landing.timer);
      const { next } = landing;
      landing = null;
      if (img.current) settle(img.current, next);
      latest.current.onCrop(next);
    };
    /** Takes hold of the photo where it is now, under one finger or two. */
    const grab = (event) => {
      const b = box();
      if (!b) return (hold = null);
      const now = hold?.crop ?? latest.current.crop;
      const size = photoSize(b, now.zoom);
      hold = { moved: hold?.moved ?? false, over: false, b, at: middle(points(event)), crop: now, start: { z: now.zoom, left: edgeOf(now.x, b.W, size.w), top: edgeOf(now.y, b.H, size.h) } };
      return hold;
    };
    const begin = () => {
      hold.moved = true;
      lift(img.current, hold.b);
      img.current.style.transform = `translate3d(${hold.start.left}px, ${hold.start.top}px, 0) scale(${hold.start.z})`;
      latest.current.onStart?.();
    };
    const down = (event) => {
      if (event.touches.length > 2) return;
      land();
      grab(event);
      if (hold && event.touches.length > 1 && !hold.moved) begin();
    };
    const move = (event) => {
      if (!hold) return;
      event.preventDefault();
      const p = middle(points(event));
      if (!hold.moved) {
        if (Math.hypot(p.x - hold.at.x, p.y - hold.at.y) < 5) return;
        hold.at = p; // (from here on: the first five points aren't a jump)
        return begin();
      }
      const { b, at, start } = hold;
      const raw = at.d && p.d ? start.z * (p.d / at.d) : start.z;
      const z = clamp(raw, 1, ZOOM_MOST);
      const seen = raw < 1 ? Math.max(0.86, 1 - (1 - raw) * 0.4) : raw > ZOOM_MOST ? ZOOM_MOST + Math.min(0.35, (raw - ZOOM_MOST) * 0.2) : raw;
      const size = photoSize(b, seen);
      // The bit of the photo under the fingers stays under them; past its edge it follows less and less.
      const along = (finger, moved, from, window, whole) => {
        const want = finger + moved - (finger - from) * (seen / start.z);
        const edge = whole < window ? (window - whole) / 2 : clamp(want, window - whole, 0);
        return { edge, shown: edge + soft(want - edge) };
      };
      const x = along((at.x - b.left) / b.s, (p.x - at.x) / b.s, start.left, b.W, size.w);
      const y = along((at.y - b.top) / b.s, (p.y - at.y) / b.s, start.top, b.H, size.h);
      hold.over = seen !== z || Math.abs(x.shown - x.edge) > 0.5 || Math.abs(y.shown - y.edge) > 0.5;
      hold.crop = { x: atOf(x.edge, b.W, size.w), y: atOf(y.edge, b.H, size.h), zoom: z };
      img.current.style.transform = `translate3d(${x.shown.toFixed(2)}px, ${y.shown.toFixed(2)}px, 0) scale(${seen})`;
    };
    const up = (event) => {
      if (!hold) return;
      if (event.touches.length) return void grab(event); // one finger left: it goes on moving
      const { moved, over, b, crop: last } = hold;
      hold = null;
      if (!moved || !img.current) return;
      const next = cleanCrop(last);
      landing = { next, timer: 0 };
      if (!over || still()) return land();
      const size = photoSize(b, next.zoom);
      img.current.style.transition = "transform 260ms cubic-bezier(.25, 1, .4, 1)";
      img.current.style.transform = `translate3d(${edgeOf(next.x, b.W, size.w)}px, ${edgeOf(next.y, b.H, size.h)}px, 0) scale(${next.zoom})`;
      landing.timer = setTimeout(land, 270);
    };
    node.addEventListener("touchstart", down, { passive: true });
    node.addEventListener("touchmove", move, { passive: false });
    node.addEventListener("touchend", up);
    node.addEventListener("touchcancel", up);
    return () => {
      node.removeEventListener("touchstart", down);
      node.removeEventListener("touchmove", move);
      node.removeEventListener("touchend", up);
      node.removeEventListener("touchcancel", up);
      land();
    };
  }, [enabled]); // eslint-disable-line react-hooks/exhaustive-deps
}

const FRAME_GROUPS = grouped("frame", FRAMES);

export function PhotoTools({ shrine, name, draft, set, pickerRef }) {
  const gate = useGate(shrine, "frame");
  const [busy, setBusy] = useState(false);
  const [all, setAll] = useState(false);
  const src = draft.down ? null : draft.src;
  const nudge = (change) => set({ crop: cleanCrop({ ...draft.crop, ...change }) });
  // (Drawn again only for another photo or another place of it, not each time a frame is chosen.)
  const { x, y, zoom } = draft.crop;
  const render = useMemo(() => (item) => <FrameThumb frame={item.key} photo={src} crop={{ x, y, zoom }} size={60} />, [src, x, y, zoom]);
  return (
    <>
      {!all && (
        <div className="tool-row">
          <button type="button" className="tool-button" data-main={!src || undefined} onClick={() => pickerRef.current?.click()} disabled={busy}>
            <Icon name="photo" />
            {busy ? "opening…" : src ? "change the photo" : "choose a photo"}
          </button>
          {src ? (
            <button type="button" className="tool-quiet" onClick={() => (haptic("light"), set({ down: true, file: null }))}>
              take it down
            </button>
          ) : (
            <span className="tool-help">{draft.down && shrine.hero ? "it’s gone once you save" : draft.frame === "plain" ? "then pick its frame" : "the frame waits for a photo"}</span>
          )}
        </div>
      )}
      {src && (
        <div className="sr-only" role="group" aria-label="where the photo sits in its frame">
          <button type="button" onClick={() => nudge({ zoom: draft.crop.zoom + 0.2 })}>Bigger</button>
          <button type="button" onClick={() => nudge({ zoom: draft.crop.zoom - 0.2 })}>Smaller</button>
          <button type="button" onClick={() => nudge({ x: draft.crop.x - 10 })}>Show more of the left</button>
          <button type="button" onClick={() => nudge({ x: draft.crop.x + 10 })}>Show more of the right</button>
          <button type="button" onClick={() => nudge({ y: draft.crop.y - 10 })}>Show more of the top</button>
          <button type="button" onClick={() => nudge({ y: draft.crop.y + 10 })}>Show more of the bottom</button>
        </div>
      )}
      <Picker
        groups={FRAME_GROUPS}
        value={draft.frame}
        onPick={(key) => gate.pick(FRAMES.find((f) => f.key === key), () => set({ frame: key }))}
        render={render}
        width={76}
        height={88}
        label="frame"
        open={all}
        setOpen={setAll}
        className="frame-choices"
      />
      {gate.note}
      <input
        ref={pickerRef}
        type="file"
        accept="image/*"
        hidden
        aria-label={`Choose a photo of ${name}`}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          const next = URL.createObjectURL(file);
          // Ready before it takes the old one's place, so nothing blinks (a big photo takes a moment).
          setBusy(true);
          const pic = new Image();
          pic.src = next;
          await pic.decode?.().catch(() => {});
          setBusy(false);
          haptic("light");
          set({ file, src: next, crop: { ...CROP_DEFAULT }, down: false });
        }}
      />
    </>
  );
}
