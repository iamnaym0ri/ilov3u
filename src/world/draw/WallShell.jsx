// The sheet for this phone's wallpaper: it comes up over everything, with one phone, a few words and one button (WallpaperSheet.jsx,
// WholeScreen.jsx). And the photo somebody picks for it, moved and pinched until it sits as on their real screen.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { screenSize, toneOf } from "../../lib/drawnScreens.js";
import { CloseMark } from "../sketchbook/Colours.jsx";
import { GO, LEAVE, glide, place } from "../sketchbook/glide.js";
import { phoneTall } from "../sketchbook/Phone.jsx";
import { cutOf, MIDDLE, movedSpot, wallStyle } from "./doors.js";
import "./wallpaper.css";

/** This phone's height for a width of 1000. */
export const myTall = () => {
  const { width, height } = screenSize();
  return Math.round((height / width) * 1000);
};

/** `head`: beside the close mark. `phone`, `foot`: what's in it; each a function that gets `close(answer)`. `onClose(answer)`. */
export function WallShell({ label, head = null, tall, onClose, phone, foot, children }) {
  const root = useRef(null);
  const ground = useRef(null);
  const sheet = useRef(null);
  const leaving = useRef(false);
  useLayoutEffect(() => {
    place(ground.current, { opacity: "0" });
    place(sheet.current, { transform: "translateY(60px)", opacity: "0" });
    glide(ground.current, {}, { ms: 240, ease: "linear" });
    glide(sheet.current, {}, { ms: 460, ease: GO, fade: [180, 0] });
    root.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const swipe = (enabled) => window.webkit?.messageHandlers?.appSwipeBack?.postMessage(enabled);
    swipe(false);
    const before = document.activeElement;
    return () => {
      swipe(true);
      before?.focus?.({ preventScroll: true });
    };
  }, []);
  const close = async (answer = false) => {
    if (leaving.current) return;
    leaving.current = true;
    glide(ground.current, { opacity: "0" }, { ms: 240, ease: "linear" });
    await glide(sheet.current, { transform: "translateY(50px)", opacity: "0" }, { ms: 220, ease: LEAVE });
    onClose(answer);
  };
  return createPortal(
    <div ref={root} className="wallsheet" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} onKeyDown={(event) => event.key === "Escape" && close()}>
      <div ref={ground} className="wallsheet__ground" aria-hidden="true" />
      <div ref={sheet} className="wallsheet__sheet">
        <header>
          {head}
          <button type="button" className="wallsheet__close" aria-label="Close" onClick={() => close()}><CloseMark /></button>
        </header>
        <div className="wallsheet__stage" style={{ "--ratio": phoneTall(tall) }}>
          <div className="wallsheet__phone" aria-hidden="true">{phone}</div>
        </div>
        <div className="wallsheet__foot">{foot(close)}</div>
      </div>
      {children}
    </div>,
    document.body,
  );
}

/**
 * The photo being placed. `photo`: { file, screen (for Phone), size } or null; `spot`: where it sits (doors.js cutOf);
 * `style`: that, for the phone; `place(bitmap)`: where it sits, if somebody knows (a spot, or null); `choose()` opens the photos; `input` and `hold` are to be rendered (hold over the phone).
 */
export function usePlacing({ onTrouble, place: find = null }) {
  const [photo, setPhoto] = useState(null);
  const [spot, setSpot] = useState(MIDDLE);
  const input = useRef(null);
  const fingers = useRef(new Map());
  useEffect(() => () => photo && URL.revokeObjectURL(photo.screen.url), [photo]);

  const pick = async (event) => {
    const [file] = event.target.files;
    event.target.value = "";
    if (!file) return;
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) return void onTrouble("that picture couldn’t be read. try another?");
    onTrouble("");
    setSpot((await find?.(bitmap).catch(() => null)) ?? MIDDLE);
    setPhoto({ file, size: { width: bitmap.width, height: bitmap.height }, screen: { url: URL.createObjectURL(file), wall: true, tone: toneOf(bitmap, cutOf(bitmap, screenSize())) } });
    bitmap.close?.();
  };
  /** The fingers' middle and how far apart they are, in parts of the screen. */
  const grip = (box) => {
    const all = [...fingers.current.values()];
    const middle = (key) => all.reduce((sum, at) => sum + at[key], 0) / all.length;
    return { at: { x: (middle("x") - box.left) / box.width, y: (middle("y") - box.top) / box.height }, wide: all.length > 1 ? Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y) : 0 };
  };
  const gone = (event) => fingers.current.delete(event.pointerId);
  const hold = photo && (
    <span
      className="wallsheet__hold"
      onPointerDown={(event) => {
        if (fingers.current.size > 1) return;
        event.currentTarget.setPointerCapture?.(event.pointerId);
        fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
      }}
      onPointerMove={(event) => {
        if (!fingers.current.has(event.pointerId)) return;
        const box = event.currentTarget.getBoundingClientRect();
        const was = grip(box);
        fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
        const now = grip(box);
        setSpot((spot) => movedSpot(photo.size, screenSize(), spot, { from: was.at, to: now.at, grow: was.wide > 0 ? now.wide / was.wide : 1 }));
      }}
      onPointerUp={gone}
      onPointerCancel={gone}
    />
  );
  return {
    photo,
    spot,
    hold,
    style: photo ? wallStyle(photo.size, cutOf(photo.size, screenSize(), spot)) : undefined,
    choose: () => input.current?.click(),
    drop: () => setPhoto(null),
    input: <input ref={input} type="file" accept="image/*" hidden onChange={pick} />,
  };
}
export const PLACE_IT = "move it and pinch it until it sits as on yours. the clock helps.";
