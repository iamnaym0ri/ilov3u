// Making one of the couple's own emoji (request 409): from a photo (a square crop: drag it, zoom it)
// or a doodle (the studio's own canvas, its ink on nothing), saved as a 128 px square PNG that keeps
// its see-through parts and stays under about 60 KB, with a name of 2 to 20 letters, digits or _.
import { useEffect, useRef, useState } from "react";
import DrawingCanvas from "../../studio/DrawingCanvas.jsx";
import { EMOJI_BYTES_MAX, EMOJI_SIZE, emojiName, nameProblem } from "../../../../shared/emoji.js";
import { useEmojiActions } from "../../../lib/emoji.js";
import { haptic } from "../../../lib/native.js";
import { ChatIcon } from "../parts.jsx";

// Ink for an emoji: bright enough to read at 22 pt, with one of your own on the end.
const INKS = ["#e8406a", "#ff8fb1", "#ff9f43", "#f2c14e", "#5fb49c", "#5b7fd6", "#7cc6e8", "#8a5a44", "#4e1b38", "#2b2522"];
// Line widths on the canvas's 800-wide page: an emoji is seen tiny, so even "thin" is bold.
const WIDTHS = [
  { id: "thin", size: 22 },
  { id: "medium", size: 40 },
  { id: "thick", size: 70 },
];

const toBlob = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));

/** A canvas as a PNG small enough to send: smaller sizes if it has to be. */
async function smallPng(draw) {
  for (const size of [EMOJI_SIZE, 112, 96]) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    draw(canvas.getContext("2d"), size);
    const blob = await toBlob(canvas, "image/png");
    if (blob && blob.size <= EMOJI_BYTES_MAX) return new File([blob], "emoji.png", { type: "image/png" });
  }
  throw new Error("that picture is a little too busy for an emoji. try a closer crop?");
}

/**
 * request 445 A6: a finger on the stage belongs to the stage. On the phone the panel around it can scroll
 * (short while the keyboard is up), and iOS gave the stroke to that scroll and cancelled it: nothing
 * drew. Native, non-passive listeners keep the touch (no scroll, no pull to refresh), and a name
 * field still holding the keyboard lets it go first.
 */
function useOwnTouch(ref) {
  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    const keep = (event) => {
      event.stopPropagation();
      if (event.cancelable) event.preventDefault();
    };
    const start = (event) => {
      const focused = document.activeElement;
      if (focused && focused !== document.body && focused.matches?.("input, textarea, [contenteditable='true']")) focused.blur();
      keep(event);
    };
    node.addEventListener("touchstart", start, { passive: false });
    node.addEventListener("touchmove", keep, { passive: false });
    return () => {
      node.removeEventListener("touchstart", start);
      node.removeEventListener("touchmove", keep);
    };
  }, [ref]);
}

const ZOOM_MAX = 4;
const between = (low, value, high) => Math.min(high, Math.max(low, value));

function PhotoCrop({ file, onReady, onAnother }) {
  const stage = useRef(null);
  const [image, setImage] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [at, setAt] = useState({ x: 0, y: 0 });
  const now = useRef({ zoom: 1, at: { x: 0, y: 0 } });
  now.current = { zoom, at };
  const fingers = useRef(new Map());
  const gesture = useRef(null);
  useOwnTouch(stage);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setImage(img);
      setZoom(1);
      setAt({ x: 0, y: 0 });
    };
    img.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const side = () => stage.current?.clientWidth || 260;
  // The picture covers the square at zoom 1; it may move as far as it still covers it.
  const fit = (img, z) => (Math.max(side() / img.naturalWidth, side() / img.naturalHeight) || 1) * z;
  const clamp = (img, z, p) => {
    const s = fit(img, z);
    const mx = Math.max(0, (img.naturalWidth * s - side()) / 2);
    const my = Math.max(0, (img.naturalHeight * s - side()) / 2);
    return { x: between(-mx, p.x, mx), y: between(-my, p.y, my) };
  };
  useEffect(() => {
    if (!image) return;
    onReady(() =>
      smallPng((ctx, size) => {
        const k = size / side();
        const s = fit(image, zoom) * k;
        const w = image.naturalWidth * s;
        const h = image.naturalHeight * s;
        ctx.drawImage(image, size / 2 - w / 2 + at.x * k, size / 2 - h / 2 + at.y * k, w, h);
      }),
    );
  }, [image, zoom, at]);
  // One finger moves it; two pinch it bigger or smaller (and move it with their middle).
  const begin = () => {
    const points = [...fingers.current.values()];
    const { zoom: z, at: from } = now.current;
    if (points.length === 1) gesture.current = { x: points[0].x, y: points[0].y, from, zoom: z };
    else if (points.length >= 2) {
      const [a, b] = points;
      gesture.current = { pinch: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, from, zoom: z };
    } else gesture.current = null;
  };
  const follow = () => {
    const g = gesture.current;
    if (!g || !image) return;
    const points = [...fingers.current.values()];
    if (!g.pinch) {
      setAt(clamp(image, g.zoom, { x: g.from.x + points[0].x - g.x, y: g.from.y + points[0].y - g.y }));
      return;
    }
    if (points.length < 2) return;
    const [a, b] = points;
    const z = between(1, (g.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / g.pinch, ZOOM_MAX);
    const k = z / g.zoom;
    setZoom(z);
    setAt(clamp(image, z, { x: g.from.x * k + (a.x + b.x) / 2 - g.x, y: g.from.y * k + (a.y + b.y) / 2 - g.y }));
  };
  const lift = (event) => {
    if (!fingers.current.delete(event.pointerId)) return;
    begin();
  };
  const s = image ? fit(image, zoom) : 1;
  return (
    <>
      <div
        ref={stage}
        className="make-emoji__stage make-emoji__stage--photo"
        aria-label="drag the photo to place it, pinch to zoom"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture?.(event.pointerId);
          fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          begin();
        }}
        onPointerMove={(event) => {
          if (!fingers.current.has(event.pointerId)) return;
          fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
          follow();
        }}
        onPointerUp={lift}
        onPointerCancel={lift}
      >
        {image && (
          <img
            src={image.src}
            alt=""
            draggable="false"
            style={{ width: image.naturalWidth * s, height: image.naturalHeight * s, transform: `translate(calc(-50% + ${at.x}px), calc(-50% + ${at.y}px))` }}
          />
        )}
        <span className="make-emoji__frame" aria-hidden="true" />
      </div>
      <div className="make-emoji__row">
        <label className="make-emoji__zoom">
          <span>zoom</span>
          <input
            type="range"
            min={1}
            max={ZOOM_MAX}
            step={0.05}
            value={zoom}
            onChange={(event) => {
              const z = Number(event.target.value);
              setZoom(z);
              if (image) setAt((p) => clamp(image, z, p));
            }}
          />
        </label>
        <button type="button" className="make-emoji__quiet" onClick={onAnother}>
          another photo
        </button>
      </div>
    </>
  );
}

function Doodle({ onReady }) {
  const canvas = useRef(null);
  const stage = useRef(null);
  const [ink, setInk] = useState(INKS[0]);
  const [width, setWidth] = useState(WIDTHS[1].size);
  const [erasing, setErasing] = useState(false);
  const [history, setHistory] = useState({ count: 0, canUndo: false });
  const drawn = history.count > 0;
  useOwnTouch(stage);
  useEffect(() => {
    onReady(drawn ? async () => {
      const { file } = await canvas.current.export(EMOJI_SIZE * 2, { transparent: true });
      const img = await createImageBitmap(file);
      return smallPng((ctx, size) => ctx.drawImage(img, 0, 0, size, size));
    } : null);
  }, [drawn]);
  const pickInk = (colour) => {
    setInk(colour);
    setErasing(false);
  };
  return (
    <>
      <div ref={stage} className="make-emoji__stage" data-erasing={erasing || undefined}>
        <DrawingCanvas ref={canvas} color={ink} size={width} tool={erasing ? "eraser" : "pen"} even paper="white" aspect={1} label="draw your emoji" onChange={setHistory} />
      </div>
      <div className="make-emoji__colours" role="group" aria-label="ink">
        {INKS.map((colour) => (
          <button key={colour} type="button" style={{ "--ink": colour }} aria-label={`ink ${colour}`} aria-pressed={!erasing && ink === colour} onClick={() => pickInk(colour)} />
        ))}
        <label className="make-emoji__own" style={{ "--own": INKS.includes(ink) ? "var(--chat-menu)" : ink }} data-on={(!erasing && !INKS.includes(ink)) || undefined}>
          <input type="color" value={ink} aria-label="your own colour" onChange={(event) => pickInk(event.target.value)} />
        </label>
      </div>
      <div className="make-emoji__row make-emoji__tools">
        <div className="make-emoji__widths" role="group" aria-label="line">
          {WIDTHS.map((w) => (
            <button key={w.id} type="button" aria-label={`${w.id} line`} aria-pressed={width === w.size} style={{ "--dot": `${Math.round(w.size / 5)}px` }} onClick={() => setWidth(w.size)}>
              <i aria-hidden="true" />
            </button>
          ))}
        </div>
        <button type="button" className="make-emoji__chip" aria-pressed={erasing} onClick={() => setErasing(!erasing)}>
          eraser
        </button>
        <span className="make-emoji__spacer" />
        <button type="button" className="make-emoji__quiet" disabled={!history.canUndo} onClick={() => canvas.current?.undo()}>
          undo
        </button>
        <button type="button" className="make-emoji__quiet" disabled={!drawn} onClick={() => canvas.current?.reset()}>
          start over
        </button>
      </div>
    </>
  );
}

export default function MakeEmoji({ taken = [], onClose, onMade }) {
  const [from, setFrom] = useState(null); // "photo" | "doodle"
  const [file, setFile] = useState(null);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const make = useRef(null);
  const [ready, setReady] = useState(false);
  const picker = useRef(null);
  const { make: save } = useEmojiActions();
  const problem = name ? nameProblem(name, taken) : null;
  const onReady = (fn) => {
    make.current = fn;
    setReady(Boolean(fn));
  };
  // The keyboard goes down while making: the stage gets the room, and a finger on it isn't a scroll.
  useEffect(() => {
    const focused = document.activeElement;
    if (focused && focused !== document.body) focused.blur?.();
  }, []);
  async function go() {
    if (!make.current || busy) return;
    const why = nameProblem(name, taken);
    if (why) return setError(why);
    setBusy(true);
    setError("");
    try {
      const png = await make.current();
      await save.mutateAsync({ file: png, name, taken });
      haptic("success");
      onMade?.(name);
    } catch (e) {
      setError(e?.message ?? "that couldn’t be saved just now");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="sheet sheet--ours sheet--make" role="dialog" aria-label="make an emoji">
      <div className="sheet__bar">
        <h2 className="sheet__title">make one ✧</h2>
        <button type="button" className="sheet__close" aria-label="Close" onClick={onClose}>
          <ChatIcon name="close" size={18} />
        </button>
      </div>
      <div className="make-emoji">
        {!from ? (
          <div className="make-emoji__choices">
            <button type="button" onClick={() => picker.current?.click()}>
              <ChatIcon name="image" size={26} />
              from a photo
            </button>
            <button type="button" onClick={() => setFrom("doodle")}>
              <ChatIcon name="edit" size={26} />
              draw one
            </button>
          </div>
        ) : from === "photo" && file ? (
          <PhotoCrop file={file} onReady={onReady} onAnother={() => picker.current?.click()} />
        ) : (
          <Doodle onReady={onReady} />
        )}
        {from && (
          <>
            <label className="make-emoji__name">
              :
              <input value={name} onChange={(event) => setName(emojiName(event.target.value))} placeholder="its name" aria-label="its name" autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={20} />
              :
            </label>
            {(error || problem) && <p className="make-emoji__error">{error || problem}</p>}
            <button type="button" className="make-emoji__go" disabled={!ready || busy || Boolean(problem) || !name} onClick={go}>
              {busy ? "saving…" : "save it ♡"}
            </button>
          </>
        )}
      </div>
      <input
        ref={picker}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const picked = event.target.files?.[0];
          event.target.value = "";
          if (!picked) return;
          setFile(picked);
          setFrom("photo");
        }}
      />
    </div>
  );
}
