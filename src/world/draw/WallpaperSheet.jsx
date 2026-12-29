// "that's my wallpaper" (request 568): one sheet. This person's phone, the photo that is their wallpaper on it, and one
// button. It comes up from their settings, or from the partner's wish. What's given is sealed on this phone first
// (lib/drawnScreens.js useGiveWallpaper).
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { haptic } from "../../lib/native.js";
import { screenSize, toneOf, useGiveWallpaper } from "../../lib/drawnScreens.js";
import { CloseMark } from "../sketchbook/Colours.jsx";
import { GO, LEAVE, glide, place } from "../sketchbook/glide.js";
import Phone, { phoneTall } from "../sketchbook/Phone.jsx";
import { cutOf } from "./doors.js";
import "./wallpaper.css";

/** `which`: "lock" (it stands for both screens until there's a second) or "home". `screen`: the one given now, or null. `onClose(given)`. */
export default function WallpaperSheet({ which = "lock", screen = null, name, onClose }) {
  const give = useGiveWallpaper();
  const [photo, setPhoto] = useState(null); // { file, url, slack, tone }
  const [along, setAlong] = useState(0.5);
  const [trouble, setTrouble] = useState("");
  const root = useRef(null);
  const ground = useRef(null);
  const sheet = useRef(null);
  const input = useRef(null);
  const drag = useRef(null);
  const leaving = useRef(false);
  const { width, height } = screenSize();
  const tall = Math.round((height / width) * 1000);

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
  useEffect(() => () => photo && URL.revokeObjectURL(photo.url), [photo]);

  const close = async (given = false) => {
    if (leaving.current) return;
    leaving.current = true;
    glide(ground.current, { opacity: "0" }, { ms: 240, ease: "linear" });
    await glide(sheet.current, { transform: "translateY(50px)", opacity: "0" }, { ms: 220, ease: LEAVE });
    onClose(given);
  };
  const pick = async (event) => {
    const [file] = event.target.files;
    event.target.value = "";
    if (!file) return;
    const bitmap = await createImageBitmap(file).catch(() => null);
    if (!bitmap) return void setTrouble("that picture couldn’t be read. try another?");
    const cut = cutOf(bitmap, screenSize());
    const slack = Math.max(1 - cut.w / bitmap.width, 1 - cut.h / bitmap.height);
    setTrouble("");
    setAlong(0.5);
    setPhoto({ file, url: URL.createObjectURL(file), slack: slack > 0.03 ? { sideways: 1 - cut.w / bitmap.width > 0.03, by: slack } : null, tone: toneOf(bitmap, cut) });
    bitmap.close?.();
  };
  const giveIt = async () => {
    haptic("light");
    setTrouble("");
    try {
      await give.mutateAsync({ which, file: photo.file, at: along });
      haptic("success");
      close(true);
    } catch (error) {
      setTrouble(error?.message || "that didn’t work. try again?");
    }
  };
  const hold = photo?.slack && {
    onPointerDown: (event) => {
      event.currentTarget.setPointerCapture?.(event.pointerId);
      drag.current = { id: event.pointerId, from: photo.slack.sideways ? event.clientX : event.clientY, along };
    },
    onPointerMove: (event) => {
      if (drag.current?.id !== event.pointerId) return;
      const box = event.currentTarget.getBoundingClientRect();
      const over = ((photo.slack.sideways ? box.width : box.height) * photo.slack.by) / (1 - photo.slack.by);
      setAlong(Math.min(1, Math.max(0, drag.current.along - ((photo.slack.sideways ? event.clientX : event.clientY) - drag.current.from) / over)));
    },
    onPointerUp: () => (drag.current = null),
    onPointerCancel: () => (drag.current = null),
  };
  const shown = photo ? { url: photo.url, wall: true, tone: photo.tone } : screen;
  return createPortal(
    <div ref={root} className="wallsheet" role="dialog" aria-modal="true" aria-label={`your wallpaper, for ${name} to draw on`} tabIndex={-1} onKeyDown={(event) => event.key === "Escape" && close()}>
      <div ref={ground} className="wallsheet__ground" aria-hidden="true" />
      <div ref={sheet} className="wallsheet__sheet">
        <header>
          <button type="button" className="wallsheet__close" aria-label="Close" onClick={() => close()}><CloseMark /></button>
        </header>
        <div className="wallsheet__stage" style={{ "--ratio": phoneTall(tall) }}>
          <div className="wallsheet__phone" aria-hidden="true">
            <Phone which={which} screen={shown} tall={tall} style={photo ? { "--along": photo.slack?.sideways === false ? `50% ${along * 100}%` : `${along * 100}% 50%` } : undefined} />
            {photo && <span className="wallsheet__hold" data-free={photo.slack ? "" : undefined} {...hold} />}
          </div>
        </div>
        <div className="wallsheet__foot">
          <h1>{photo ? "is that it?" : `show ${name} your ${which === "home" ? "home screen" : "wallpaper"}`}</h1>
          <p>{photo?.slack ? "drag it to where it sits on yours." : `then ${name} draws right on it. it’s sealed before it leaves your phone.`}</p>
          <p className="wallsheet__trouble" role="alert">{trouble}</p>
          <button type="button" className="wallsheet__go" disabled={give.isPending} onClick={photo ? giveIt : () => input.current?.click()}>
            {give.isPending ? "sealing it…" : photo ? "that’s my wallpaper" : "pick the photo"}
          </button>
          <button type="button" className="wallsheet__other" data-hidden={photo ? undefined : ""} inert={!photo} disabled={give.isPending} onClick={() => input.current?.click()}>another photo</button>
        </div>
      </div>
      <input ref={input} type="file" accept="image/*" hidden onChange={pick} />
    </div>,
    document.body,
  );
}
