// The frames are the jewellery: eleven hand-made things, each modelled, lit by the shrine's one light
// (soft, warm, from above left) and drawn once into a picture (public/frames, made by the frames'
// atelier). The page only places and moves them: transform and opacity, nothing else. Where every
// piece sits is in frameArt.js, in percent of the mount, so a frame is the same thing at any size:
// 350 pt on the shrine, 70 pt in the editor's strip.
//
// What takes the photo's colour (satin, yarn, petals) is a grey relief laid over --dye (palette.js);
// without a palette it wears the app's own satin pink, so art is never black. Gold, pearl and paper
// keep their own character.
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { cropStyle } from "../../../shared/shrine.js";
import { FRAME_ART } from "./frameArt.js";

export { BackdropThumb } from "./Scene.jsx";

const many = (n, render) => Array.from({ length: n }, (_, i) => render(i));
const still = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches || globalThis.document?.documentElement.dataset.littleMotion === "off";

// ---------- pictures: fetched and decoded once, then simply there ----------
const ready = new Set();
const waiting = new Map();
/** Opens a picture ahead of time; resolves once it can be drawn at once (a missing one resolves too). */
export function openPicture(src) {
  if (!src || ready.has(src) || typeof Image === "undefined") return Promise.resolve();
  if (!waiting.has(src)) {
    const img = new Image();
    img.src = src;
    waiting.set(src, (img.decode?.() ?? Promise.resolve()).catch(() => {}).then(() => ready.add(src)));
  }
  return waiting.get(src);
}
const file = (frame, part, dye, small) => `/frames/${frame}${part ? `-${part}` : ""}${dye ? "-dye" : ""}${small ? "-s" : ""}.webp`;
const picturesOf = (frame, small) => {
  const art = FRAME_ART[frame] ?? FRAME_ART.plain;
  return [
    file(frame, null, false, small),
    ...(art.dye ? [file(frame, null, true, small)] : []),
    `/frames/${frame}-shade.webp`,
    ...art.parts.flatMap((p) => [...(p.dye === "only" ? [] : [file(frame, p.name, false, small)]), ...(p.dye ? [file(frame, p.name, true, small)] : [])]),
  ];
};
/** Opens everything a frame needs (the other shrine's, so switching shows it at once). */
export const openFrame = (frame, small = false) => Promise.all(picturesOf(FRAME_ART[frame] ? frame : "plain", small).map(openPicture));
const frameReady = (frame, small) => picturesOf(frame, small).every((src) => ready.has(src));

/** The frame to draw now: the asked one once its pictures are open, the one before until then. */
function useOpenFrame(asked, small) {
  const key = FRAME_ART[asked] ? asked : "plain";
  const [shown, setShown] = useState(key);
  const [open, setOpen] = useState(() => frameReady(key, small));
  useEffect(() => {
    let live = true;
    if (frameReady(key, small)) {
      setShown(key);
      setOpen(true);
    } else
      openFrame(key, small).then(() => {
        if (!live) return;
        setShown(key);
        setOpen(true);
      });
    return () => {
      live = false;
    };
  }, [key, small]);
  return [frameReady(key, small) ? key : shown, open || frameReady(key, small)];
}

/** One picture of a frame: as it is, or a relief over the photo's colour. */
const Picture = ({ src, className = "" }) => <img className={`fr-pic ${className}`} src={src} alt="" decoding="sync" draggable={false} />;
const Dyed = ({ src }) => <span className="fr-pic fr-dyed" style={{ "--relief": `url("${src}")` }} />;

function Part({ frame, part, small }) {
  return (
    <i className="fr-part" data-part={part.name} style={{ left: `${part.left}%`, top: `${part.top}%`, width: `${part.width}%`, aspectRatio: part.ratio, "--pivot": `${part.origin[0]}% ${part.origin[1]}%` }}>
      <b className="fr-idle">
        {part.dye !== "only" && <Picture src={file(frame, part.name, false, small)} />}
        {part.dye && <Dyed src={file(frame, part.name, true, small)} />}
      </b>
    </i>
  );
}

/** A four-pointed glint. */
export const Glint = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 0c.5 8.6 3.4 11.5 12 12-8.6.5-11.5 3.4-12 12-.5-8.6-3.4-11.5-12-12 8.6-.5 11.5-3.4 12-12Z" />
  </svg>
);
/** A soft heart. */
export const Heart = ({ className = "" }) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    <path d="M12 20.6C5.6 15.6 2.4 12.2 2.4 8.4 2.4 5.6 4.6 3.4 7.3 3.4c2 0 3.6 1.1 4.7 2.8 1.1-1.7 2.7-2.8 4.7-2.8 2.7 0 4.9 2.2 4.9 5 0 3.8-3.2 7.2-9.6 12.2Z" />
  </svg>
);

/** Where light is caught, in percent of the mount, in the order it comes round: [x, y, size in % of the width]. */
const GLINTS = {
  pearls: [[2.6, 1.8, 8], [50, 2.2, 7], [95.6, 2, 8], [95.4, 96.2, 8], [49.2, 99.6, 5], [2.8, 96.4, 8]],
  "gold-foil": [[3.2, 2.4, 7], [49, -2.6, 8], [96, 2.4, 7], [99, 44, 5], [96, 97, 7], [50, 98.6, 5], [3.4, 97, 7], [0.6, 52, 5]],
  starry: [[20, 3.4, 4], [45, 3.8, 6], [69, 4.2, 4.5], [95.2, 4, 9], [95.4, 34.6, 6], [95.4, 73, 5], [95, 96, 9], [64.8, 96, 6], [31.5, 97.4, 5], [4.9, 96, 9], [3.6, 56, 6], [3.2, 37, 5]],
  ribbon: [[49.5, 1.5, 5], [94, 5, 4], [94, 96, 4], [5.5, 96, 4]],
  hearts: [[2.6, 94.8, 6], [11, 97, 4.5], [95.6, 95, 5], [1.6, 89, 4]],
};

/** The bulbs' light on the paper next to them (fairy lights): five strings, each warming after the last. */
const Bulbs = ({ spots }) =>
  many(5, (n) => (
    <span key={n} className="fr-bulbs" style={{ "--i": n }}>
      {spots.map(([x, y], i) => i % 5 === n && <i key={i} style={{ left: `${x}%`, top: `${y}%` }} />)}
    </span>
  ));
/** Where the lace lets candlelight through. */
const LAMPS = [[6, 96, 0], [95, 92, -2.2], [93, 6, -4.1]];

/**
 * A frame around whatever sits in its window. The box (`.shrine-portrait__frame`) is the mount's outer
 * edge, the same for every frame; pictures reach past it. From the wall forward: the shadow on the
 * wall, what hangs behind the mount, the window (`children`), the mount's shadow on the photo, the
 * frame, its moving pieces, its light, the gifts (`extra`). `sample`: small and still (the editor's strip).
 * The ref gives `nudge()`: the frame's answer to a tap.
 */
export const PortraitFrame = forwardRef(function PortraitFrame({ frame = "plain", focus = "center", sample = false, tilt = null, dragging = false, away = false, children, extra = null, frameProps = {} }, ref) {
  const [shown, open] = useOpenFrame(frame, sample);
  const art = FRAME_ART[shown];
  const box = useRef(null);
  useImperativeHandle(ref, () => ({ nudge: () => nudge(box.current) }), []);
  const small = sample;
  const behind = art.parts.filter((p) => p.under);
  const front = art.parts.filter((p) => !p.under);
  return (
    <figure className="shrine-portrait" data-frame={shown} data-focus={focus} data-sample={sample || undefined} data-dragging={dragging || undefined} data-away={away || undefined} data-open={open ? "true" : "false"}>
      <div ref={box} className="shrine-portrait__frame" style={tilt ? { "--lean-x": `${tilt.x}deg`, "--lean-y": `${tilt.y}deg` } : undefined} {...frameProps}>
        {!sample && <span className="fr-halo" aria-hidden="true" />}
        <span className="fr-shade" aria-hidden="true" style={{ "--cast": `url("/frames/${shown}-shade.webp")` }} />
        {behind.length > 0 && (
          <span className="fr-layer" aria-hidden="true">
            {behind.map((part) => (
              <Part key={part.name} frame={shown} part={part} small={small} />
            ))}
          </span>
        )}
        {children}
        <span className="fr-lip" aria-hidden="true" style={{ "--cast": `url("/frames/${shown}-shade.webp")` }} />
        <span className="fr-layer fr-front" aria-hidden="true">
          <span className="fr-body">
            <Picture src={file(shown, null, false, small)} />
            {art.dye && <Dyed src={file(shown, null, true, small)} />}
          </span>
          {front.map((part) => (
            <Part key={part.name} frame={shown} part={part} small={small} />
          ))}
          {art.spots && <Bulbs spots={art.spots} />}
          {shown === "candle-lace" && LAMPS.map(([x, y, from]) => <i key={x} className="fr-lamp" style={{ left: `${x}%`, top: `${y}%`, "--from": `${from}s` }} />)}
          {!sample && shown in GLINTS && (
            <span className="fr-glints" style={{ "--n": GLINTS[shown].length }}>
              {GLINTS[shown].map(([x, y, s], i) => (
                <i key={i} style={{ left: `${x}%`, top: `${y}%`, width: `${s}%`, "--i": i }}>
                  <Glint />
                </i>
              ))}
            </span>
          )}
          {!sample && (shown === "pearls" || shown === "gold-foil") && <i className="fr-runner" />}
          {!sample && shown === "starry" && <i className="fr-shoot" />}
          {!sample && <i className="fr-hearth" />}
        </span>
        {extra}
      </div>
    </figure>
  );
});

/** A tap: the frame gives a little, its pieces swing once from where they're tied. */
function nudge(box) {
  if (!box || still()) return;
  const soft = "cubic-bezier(.3, 1.5, .5, 1)";
  box.animate([{ scale: 1 }, { scale: 0.985, offset: 0.2 }, { scale: 1.012, offset: 0.55 }, { scale: 1 }], { duration: 620, easing: "ease-out" });
  box.querySelectorAll(".fr-part").forEach((el, i) => el.animate([{ rotate: "0deg", scale: 1 }, { rotate: `${i % 2 ? -9 : 9}deg`, scale: 1.04, offset: 0.25 }, { rotate: `${i % 2 ? 5 : -5}deg`, offset: 0.55 }, { rotate: `${i % 2 ? -2 : 2}deg`, offset: 0.8 }, { rotate: "0deg", scale: 1 }], { duration: 1500, easing: "ease-in-out" }));
  box.querySelectorAll(".fr-glints i").forEach((el, i) => el.firstElementChild?.animate([{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1.25, offset: 0.35 }, { opacity: 0, scale: 0.6 }], { duration: 900, delay: i * 35, easing: soft }));
}

/**
 * A still of the real frame, small, for pickers: `size` is its box's width in px, its height `size *
 * 1.25`, the mount exactly in the middle (no tilt, so nothing leans out to one side). It carries its
 * own colours; set the photo's (paletteVars) on a parent and it takes those.
 */
export function FrameThumb({ frame = "plain", photo = null, crop = null, size = 84 }) {
  return (
    <span className="frame-thumb" style={{ "--thumb": `${size}px` }} aria-hidden="true">
      <PortraitFrame frame={frame} sample>
        <span className="shrine-portrait__window" data-empty={!photo || undefined}>
          {photo && <img src={photo} alt="" decoding="async" draggable={false} style={crop ? cropStyle(crop) : undefined} />}
        </span>
      </PortraitFrame>
    </span>
  );
}

// ---------- a tap's answer ----------
/** What loosens from a frame when it's tapped, and what falls through its air (Air.jsx). */
export const FRAME_AIR = {
  plain: ["snow-a", "heart", "spark", "flower"],
  crochet: ["heart", "flower", "snow-b", "spark"],
  ribbon: ["heart", "spark", "flower", "snow-a"],
  "candle-lace": ["flower", "snow-a", "heart", "snow-b"],
  "gold-foil": ["spark", "star", "spark", "heart"],
  vine: ["petal-a", "petal-b", "petal-a", "flower"],
  starry: ["star", "spark", "star", "spark"],
  hearts: ["heart", "heart", "heart", "spark"],
  pearls: ["spark", "snow-a", "heart", "snow-b"],
  "fairy-lights": ["snow-a", "spark", "snow-b", "star"],
  petals: ["petal-a", "petal-b", "petal-a", "petal-b"],
};
/** One small thing of the air: a relief in the air's colour. */
export const Mote = ({ kind }) => <span className="mote" data-kind={kind} style={{ "--relief": `url("/frames/air-${kind}-dye.webp")` }} />;

/** Eight of the frame's own small things leave its edges and float up and out: never across the face. */
const LEAVE = [[4, 12, -1.2], [22, -1, -0.5], [40, -2, -0.15], [60, -2, 0.15], [78, -1, 0.5], [96, 12, 1.2], [1, 42, -1.5], [99, 42, 1.5]];
export function Burst({ frame }) {
  const kinds = FRAME_AIR[frame] ?? FRAME_AIR.plain;
  return (
    <span className="shrine-burst" aria-hidden="true">
      {LEAVE.map(([x, y, out], i) => (
        <i key={i} style={{ left: `${x}%`, top: `${y}%`, "--out": out, "--i": i }}>
          <Mote kind={kinds[i % kinds.length]} />
        </i>
      ))}
    </span>
  );
}

/** Counts taps and answers them: `[burst, answer]`. */
export function useTapAnswer(ref) {
  const [burst, setBurst] = useState(0);
  const answer = useCallback(() => {
    setBurst((n) => n + 1);
    ref.current?.nudge();
  }, [ref]);
  return [burst, answer];
}
