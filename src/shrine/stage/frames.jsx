// The frames: flat, drawn things that wrap round the photo, some of it behind, some of it in front. Shapes and
// places are in frameArt.js, their time in frames.css (both written by design/round-2/frames/atelier), everything
// else about the portrait in portrait.css. This file puts them round a photo and lets them arrive and answer.
//
// Each frame has one slow story of its own. Every moving piece is its own small layer, and only translate, rotate,
// scale and opacity change, so the phone draws each piece once and then only moves it. A tap's answer and the
// arrival use `transform`, which the stories never touch, so neither ever cuts into the other.
import { forwardRef, memo, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { cropStyle } from "../../../shared/shrine.js";
import { FRAME_ART } from "./frameArt.js";

export { BackdropThumb } from "./Scene.jsx";

const still = () => globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches || globalThis.document?.documentElement.dataset.littleMotion === "off";
const known = (frame) => (FRAME_ART[frame] ? frame : "plain");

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
/** Opens everything a frame needs. They are shapes now, already here, so there is nothing to wait for. */
export const openFrame = () => Promise.resolve();

// ---------- drawing a frame ----------
const units = (v) => `calc(var(--u) * ${v})`;
let made = 0;

function Piece({ p, uid }) {
  const [l, t, w, h] = p.b;
  return (
    <i
      className="fp"
      data-p={p.p}
      data-clip={p.c ? "" : undefined}
      data-beat={p.m ? "" : undefined}
      data-fine={p.f ? "" : undefined}
      style={{ left: units(p.x), top: units(p.y), width: units(w), height: units(h), transformOrigin: `${((-l / w) * 100).toFixed(2)}% ${((-t / h) * 100).toFixed(2)}%`, "--beat": p.m, ...(typeof p.c === "string" ? { borderRadius: p.c } : null) }}
    >
      {p.u?.map((kid) => <Piece key={kid.p} p={kid} uid={uid} />)}
      {p.g && <b className="fp-glow" style={{ background: p.g }} />}
      {p.a && <svg viewBox={p.b.join(" ")} focusable="false" dangerouslySetInnerHTML={{ __html: p.a.replaceAll("~", uid) }} />}
      {p.k?.map((kid) => <Piece key={kid.p} p={kid} uid={uid} />)}
    </i>
  );
}

/** One side of a frame, behind the photo or before it. The same frame is never drawn twice. */
const FrameSide = memo(function FrameSide({ frame, side, live, leaving }) {
  const [uid] = useState(() => `f${(made += 1).toString(36)}-`);
  const shapes = FRAME_ART[frame].defs?.[side];
  return (
    <span className="fr" data-fr={frame} data-side={side} data-live={live ? "" : undefined} data-leaving={leaving ? "" : undefined} aria-hidden="true">
      {shapes && <svg className="fr-shapes" focusable="false" dangerouslySetInnerHTML={{ __html: shapes.replaceAll("~", uid) }} />}
      {FRAME_ART[frame][side].map((p) => (
        <Piece key={p.p} p={p} uid={uid} />
      ))}
    </span>
  );
});

const flat = (list) => list.flatMap((p) => [...flat(p.u ?? []), p, ...flat(p.k ?? [])]);
const pieces = new Map();
const piecesOf = (frame) => {
  if (!pieces.has(frame)) pieces.set(frame, new Map([...flat(FRAME_ART[frame].back), ...flat(FRAME_ART[frame].front)].map((p) => [p.p, p])));
  return pieces.get(frame);
};
const nodesOf = (box, frame) => [...box.querySelectorAll(`[data-fr="${frame}"]:not([data-leaving]) .fp`)];

/**
 * Another frame took its place. The first time it's picked in the editor (its live shrine) its pieces arrive one after
 * another; every other time, and on the shrine itself (its frame may only have loaded), it simply fades in.
 */
const met = new Set();
const OUT_MS = 180;
function arrive(box, frame) {
  if (!box || still()) return;
  if (met.has(frame) || !box.closest(".live-shrine")) return void box.querySelectorAll(`[data-fr="${frame}"]:not([data-leaving])`).forEach((el) => el.animate([{ opacity: 0, offset: 0 }], { duration: 220, fill: "backwards", easing: "ease-out" }));
  met.add(frame);
  const all = piecesOf(frame);
  let n = 0;
  for (const el of nodesOf(box, frame)) {
    const i = all.get(el.dataset.p)?.i;
    if (i) el.animate(i.k, { duration: i.t, delay: 50 + (i.d ?? Math.min(560, n++ * 32)), fill: "backwards" });
    // What flies, drives or shines through it comes once the frame stands (up to however visible its story has it).
    else if (el.parentElement.dataset.fr) el.animate([{ opacity: 0, offset: 0 }], { duration: 300, delay: 640, fill: "backwards", easing: "ease-out" });
  }
}

/** A tap: the frame gives a little and its own things answer. One that is still moving goes on from where it is. */
const answers = new WeakMap();
function nudge(box, frame) {
  if (!box || still()) return;
  const from = (el) => {
    const now = answers.get(el) ? getComputedStyle(el).transform : null;
    answers.get(el)?.cancel();
    return now && now !== "none" ? now : null;
  };
  const run = (el, frames, options) => {
    const at = from(el);
    answers.set(el, el.animate(at ? [{ ...frames[0], transform: at }, ...frames.slice(1)] : frames, options));
    answers.get(el).onfinish = () => answers.delete(el);
  };
  const body = box.querySelectorAll(".fr:not([data-leaving])");
  body.forEach((el) => run(el, [{ transform: "none" }, { transform: "scale(.988)", offset: 0.16, easing: "ease-in-out" }, { transform: "scale(1.008)", offset: 0.5, easing: "ease-in-out" }, { transform: "none" }], { duration: 560, easing: "cubic-bezier(.22,1,.36,1)" }));
  for (const el of nodesOf(box, frame)) {
    const t = piecesOf(frame).get(el.dataset.p)?.t;
    if (t) run(el, t.k, { duration: t.t, delay: t.d });
  }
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

/**
 * A frame around whatever sits in its window. The box (`.shrine-portrait__frame`) is the mount's outer
 * edge, the same for every frame; pieces reach past it. From the wall forward: the light and the shadow on
 * the wall, what is behind the photo, the window (`children`), what is before it, the gifts (`extra`).
 * `sample`: small (the editor's strip); it only moves while it's the chosen one there.
 * The ref gives `nudge()`: the frame's answer to a tap.
 */
export const PortraitFrame = forwardRef(function PortraitFrame({ frame = "plain", focus = "center", sample = false, tilt = null, dragging = false, away = false, children, extra = null, frameProps = {} }, ref) {
  const key = known(frame);
  const [state, setState] = useState({ key, gone: null, fresh: false });
  const box = useRef(null);
  // Another frame was chosen: the old one goes (quicker) while the new one comes.
  if (state.key !== key) setState({ key, gone: sample ? null : state.key, fresh: !sample });
  useLayoutEffect(() => {
    if (!state.fresh) return undefined;
    arrive(box.current, state.key);
    const timer = setTimeout(() => setState((s) => (s.key === state.key ? { ...s, gone: null, fresh: false } : s)), OUT_MS + 20);
    return () => clearTimeout(timer);
  }, [state.key]); // eslint-disable-line react-hooks/exhaustive-deps
  useImperativeHandle(ref, () => ({ nudge: () => nudge(box.current, key) }), [key]);
  const ground = FRAME_ART[key].ground;
  const sides = (side) => [
    state.gone && state.gone !== key && <FrameSide key={state.gone} frame={state.gone} side={side} live={!sample} leaving />,
    <FrameSide key={key} frame={key} side={side} live={!sample} />,
  ];
  return (
    <figure className="shrine-portrait" data-frame={key} data-focus={focus} data-sample={sample || undefined} data-dragging={dragging || undefined} data-away={away || undefined}>
      <div ref={box} className="shrine-portrait__frame" style={tilt ? { "--lean-x": `${tilt.x}deg`, "--lean-y": `${tilt.y}deg` } : undefined} {...frameProps}>
        {!sample && <span className="fr-halo" aria-hidden="true" />}
        <span className="fr-ground" aria-hidden="true" style={ground && { inset: units(ground[0]), borderRadius: units(ground[1]) }} />
        {sides("back")}
        {children}
        {sides("front")}
        {!sample && <i className="fr-hearth" aria-hidden="true" />}
        {extra}
      </div>
    </figure>
  );
});

// ---------- small, for pickers ----------
// A strip holds them all at once. They are drawn one a screen refresh, the ones in sight first, so opening it
// never holds the page up.
const queue = [];
let running = 0;
function inTurn(item) {
  queue.push(item);
  if (!running) running = requestAnimationFrame(next);
  return () => {
    const i = queue.indexOf(item);
    if (i >= 0) queue.splice(i, 1);
  };
}
function next() {
  running = 0;
  if (queue.some((item) => item.far === undefined)) {
    const middle = innerWidth / 2;
    for (const item of queue) {
      const at = item.node()?.getBoundingClientRect();
      item.far = at ? Math.abs(at.left + at.width / 2 - middle) : 0;
    }
    queue.sort((a, b) => a.far - b.far);
  }
  queue.shift()?.draw();
  if (queue.length) running = requestAnimationFrame(next);
}

/**
 * The real frame, small: `size` is its box's width in px, its height `size * 1.25`, the mount exactly in the
 * middle (no tilt). It stands still, and moves only while it's the chosen one (`chosen`, or inside something
 * with `data-on`). It carries its own colours; set the photo's (paletteVars) on a parent and it takes those.
 */
export function FrameThumb({ frame = "plain", photo = null, crop = null, size = 84, chosen = false }) {
  const root = useRef(null);
  const [drawn, setDrawn] = useState(false);
  useEffect(() => (drawn ? undefined : inTurn({ node: () => root.current, draw: () => setDrawn(true) })), [drawn]);
  const photoIn = (
    <span className="shrine-portrait__window" data-empty={!photo || undefined}>
      {photo && <img src={photo} alt="" decoding="async" draggable={false} style={crop ? cropStyle(crop) : undefined} />}
    </span>
  );
  return (
    <span ref={root} className="frame-thumb" style={{ "--thumb": `${size}px` }} data-chosen={chosen || undefined} data-drawn={drawn || undefined} aria-hidden="true">
      {drawn ? (
        <PortraitFrame frame={frame} sample>
          {photoIn}
        </PortraitFrame>
      ) : (
        <span className="shrine-portrait" data-sample>
          <span className="shrine-portrait__frame">{photoIn}</span>
        </span>
      )}
    </span>
  );
}

// ---------- a tap's answer, and the air ----------
/** What loosens from a frame when it's tapped, and what falls through its air (Air.jsx). */
export const FRAME_AIR = Object.freeze(Object.fromEntries(Object.entries(FRAME_ART).map(([key, art]) => [key, art.air])));

/** The air's small things, flat: a, b and c are three tones of --dye (portrait.css); some keep their own colour. */
const MOTES = {
  heart: <path className="a" d="M12 21C5.8 16.2 2.6 12.8 2.6 8.8 2.6 5.8 4.8 3.6 7.5 3.6c1.9 0 3.5 1 4.5 2.7 1-1.7 2.6-2.7 4.5-2.7 2.7 0 4.9 2.2 4.9 5.2 0 4-3.2 7.4-9.4 12.2Z" />,
  spark: <path className="a" d="M12 1c.7 7.4 3.6 10.3 11 11-7.4.7-10.3 3.6-11 11-.7-7.4-3.6-10.3-11-11 7.4-.7 10.3-3.6 11-11Z" />,
  star: <path className="a" d="M11 2.6q1-1.9 2 0l2.2 4.7 5 .7q2.1.4.6 2l-3.7 3.6.9 5.1q.3 2.2-1.7 1.2L12 17.5l-4.3 2.4q-2 1-1.7-1.2l.9-5.1L3.2 10q-1.5-1.6.6-2l5-.7Z" />,
  flower: <><g className="b">{[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="12" cy="6.400" rx="4.300" ry="5" transform={`rotate(${r} 12 12)`} />)}</g><circle className="c" cx="12" cy="12" r="3" /></>,
  "petal-a": <><path className="b" d="M12 2.5c5 3 7.6 8 5.6 13.2-1.3 3.3-3.7 5.3-5.6 5.8-1.9-.5-4.3-2.5-5.6-5.8C4.4 10.5 7 5.5 12 2.5Z" /><path className="a" d="M12 21.5c-1.9-.5-4.3-2.5-5.6-5.8-.8-2.2-.8-4.3-.2-6.2C7.3 14 9.4 18 12 21.5Z" /></>,
  "petal-b": <><path className="b" d="M3 14C4 7.5 10 4 20.5 5.5 21.5 14 15.5 20 9 19c-3.3-.5-5.6-2.5-6-5Z" /><path className="a" d="M3 14c4 1.5 10 0 17.5-8.5C21.5 14 15.5 20 9 19c-3.3-.5-5.6-2.5-6-5Z" /></>,
  "snow-a": <path className="l" d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5M4 11l3.4-.9L6.5 6.7M20 13l-3.4.9.9 3.4M20 11l-3.4-.9.9-3.4M4 13l3.4.9-.9 3.4" />,
  "snow-b": <circle className="b" cx="12" cy="12" r="6.500" />,
  leaf: <><path className="leaf" d="M3 20C3 10 9 3.5 21 3c0 11-6 17.5-16 17Z" /><path className="vein" d="M3.5 20.5C7 15 11 11 16 8" /></>,
  ember: <circle className="ember" cx="12" cy="12" r="5" />,
  note: <path className="ink" d="M9.5 4.8 19 3v11.3a3.3 3 0 1 1-2-2.7V7l-5.5 1.1v8.5a3.3 3 0 1 1-2-2.7Z" />,
  bubble: <><circle className="ring" cx="12" cy="12" r="8" /><path className="ring" d="M8 10.5A4.5 4.5 0 0 1 10.5 8" /></>,
  drop: <path className="water" d="M12 3c4.2 5.3 6.2 8.6 6.2 11.7a6.2 6.2 0 0 1-12.4 0C5.8 11.6 7.8 8.3 12 3Z" />,
  pixel: <path className="a" d="M4 5h5v2h2v2h2V7h2V5h5v2h2v6h-2v2h-2v2h-2v2h-2v2h-4v-2H8v-2H6v-2H4v-2H2V7h2Z" />,
  plane: <><path className="paper" d="M2 11.5 22 3l-6.5 18-4-7.5Z" /><path className="fold" d="M22 3 11.5 13.5 12 20l2.2-3.5-2.7-3Z" /></>,
};
/** One small thing of the air, in the air's colour. */
export const Mote = memo(({ kind }) => (
  <svg className="mote" data-kind={kind} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
    {MOTES[kind] ?? MOTES.heart}
  </svg>
));

/** Eight of the frame's own small things leave its edges and float up and out: never across the face. */
const LEAVE = [[4, 12, -1.2], [22, -1, -0.5], [40, -2, -0.15], [60, -2, 0.15], [78, -1, 0.5], [96, 12, 1.2], [1, 42, -1.5], [99, 42, 1.5]];
export function Burst({ frame }) {
  const kinds = FRAME_AIR[known(frame)];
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
