// Spoilers in the chat (after Threads, X and Telegram). Words hide under
// random drifting dust in the shape of their own lines; photos and videos blur under white dust
// with a small frosted "spoiler" label. A tap anywhere on the message shows every hidden part of
// it at once, the dust clearing in a ring from the finger (dust.js). Once shown it stays shown,
// even scrolled away and back, until a minute has gone by without a touch on it; then the dust
// settles back over it.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { createDust, lineAreas } from "./dust.js";

export const COVER_AFTER_MS = 60_000;

/** Spoilers shown on this phone: clientId → when it was last touched. */
export const revealedSpoilers = new Map();

/** A spoiler's photos (`spoiler` on a photo message), its words (`spoiler` on words) or its caption (`spoilerCaption`). */
export function spoilerParts(message) {
  if (!message || message.kind === "deleted" || message.locked) return { media: false, words: false };
  if (message.kind === "image") return { media: Boolean(message.spoiler) && !message.once, words: Boolean(message.spoilerCaption) && Boolean(message.body) };
  return { media: false, words: message.kind === "text" && Boolean(message.spoiler) };
}

/**
 * The message's spoiler, kept by its row: `shown`, `reveal()`, `touch(event)` (any touch on the
 * message: where the finger came down, and the minute starts again) and `point` (that place, for
 * the ring).
 */
export function useSpoiler(message) {
  const parts = spoilerParts(message);
  const key = parts.media || parts.words ? (message.clientId ?? message.id) : null;
  const [shown, setShown] = useState(() => Boolean(key) && Date.now() - (revealedSpoilers.get(key) ?? -Infinity) < COVER_AFTER_MS);
  const point = useRef(null);
  const timer = useRef(0);
  const arm = useCallback(() => {
    clearTimeout(timer.current);
    if (!key || !revealedSpoilers.has(key)) return;
    const wait = revealedSpoilers.get(key) + COVER_AFTER_MS - Date.now();
    timer.current = setTimeout(() => {
      // Not while one of its photos is open full screen: the minute starts again when it closes.
      if (document.querySelector(".pswp--open")) {
        revealedSpoilers.set(key, Date.now());
        arm();
        return;
      }
      revealedSpoilers.delete(key);
      setShown(false);
    }, Math.max(0, wait));
  }, [key]);
  useEffect(() => {
    if (shown) arm();
    return () => clearTimeout(timer.current);
  }, [shown, arm]);
  const reveal = useCallback(() => {
    if (!key) return;
    revealedSpoilers.set(key, Date.now());
    setShown(true);
    haptic("light");
  }, [key]);
  const touch = useCallback(
    (event) => {
      point.current = { x: event.clientX, y: event.clientY, at: performance.now() };
      if (!key || !revealedSpoilers.has(key)) return;
      revealedSpoilers.set(key, Date.now());
      arm();
    },
    [key, arm],
  );
  return { media: parts.media, words: parts.words, shown: !key || shown, reveal, touch, point };
}

/** A point on screen, in CSS px from `node`'s corner (unscaled, so a pop-in animation doesn't skew it). */
export function pointIn(point, node) {
  if (!point || !node) return null;
  const box = node.getBoundingClientRect();
  const scale = box.width / (node.clientWidth || node.offsetWidth || box.width) || 1;
  return { x: (point.x - box.left) / scale, y: (point.y - box.top) / scale };
}

/**
 * Where one hidden part is: "hidden", "revealing" (the ring spreading), "shown" or "covering" (the
 * dust settling back). The dust lives on `canvas` while it's anything but shown. `options()` gives
 * the dust's options when it's made; `onStart(at)` (the finger's point on screen, or null for the
 * middle) and `onRing(radius)` follow the ring.
 */
export function useDust({ shown, canvas, point, options, onStart, onRing }) {
  const [phase, setPhase] = useState(shown ? "shown" : "hidden");
  const field = useRef(null);
  const live = phase !== "shown";
  useEffect(() => {
    setPhase((now) => (shown ? (now === "hidden" || now === "covering" ? "revealing" : now) : now === "shown" || now === "revealing" ? "covering" : now));
  }, [shown]);
  useLayoutEffect(() => {
    if (!live || !canvas.current) return undefined;
    const dust = createDust(canvas.current, { ...options(), alpha: phase === "covering" ? 0 : 1 });
    field.current = dust;
    return () => {
      dust.destroy();
      if (field.current === dust) field.current = null;
    };
  }, [live]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const dust = field.current;
    if (!dust) return;
    if (phase === "revealing") {
      // The finger's place if it came down on this message just now; the middle otherwise.
      const at = point?.current && performance.now() - point.current.at < 2000 ? point.current : null;
      onStart?.(at);
      dust.reveal(pointIn(at, canvas.current), onRing).then(() => setPhase((now) => (now === "revealing" ? "shown" : now)));
    } else if (phase === "covering") dust.cover().then(() => setPhase((now) => (now === "covering" ? "hidden" : now)));
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  return phase;
}

/** Hidden words: still laid out (the bubble keeps its size), unreadable under dust in their own ink. */
export function SpoilerWords({ spoiler, children }) {
  const host = useRef(null);
  const words = useRef(null);
  const canvas = useRef(null);
  const phase = useDust({
    shown: spoiler.shown,
    canvas,
    point: spoiler.point,
    options: () => ({
      density: 0.1,
      stillDensity: 0.25,
      max: 4000,
      areas: (node) => lineAreas(words.current, node),
      color: () => (host.current ? getComputedStyle(host.current).color : "#888"),
      watch: [words.current],
    }),
    onStart: (at) => {
      const node = words.current;
      const where = pointIn(at, node) ?? { x: (node?.clientWidth ?? 0) / 2, y: (node?.clientHeight ?? 0) / 2 };
      host.current?.style.setProperty("--sx", `${where.x.toFixed(1)}px`);
      host.current?.style.setProperty("--sy", `${where.y.toFixed(1)}px`);
      host.current?.style.setProperty("--sr", "0px");
    },
    onRing: (radius) => host.current?.style.setProperty("--sr", `${radius.toFixed(1)}px`),
  });
  const hidden = phase === "hidden" || phase === "covering";
  return (
    <span ref={host} className="spoiler" data-phase={phase}>
      <span ref={words} className="spoiler__words" aria-hidden={hidden ? "true" : undefined}>
        {children}
      </span>
      {phase !== "shown" && <canvas ref={canvas} className="spoiler__dust" aria-hidden="true" />}
    </span>
  );
}

/** A shut eye with lashes (the composer's switch when it's on): hidden. Centred for small sizes. */
export function EyeShut({ size = 15 }) {
  return (
    <svg width={size} height={size} viewBox="0 2 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.2 10.2C5.4 13.4 8.5 15.2 12 15.2s6.6-1.8 8.8-5M5.9 13.4l-2 2.3M9.6 15l-.8 2.9M14.4 15l.8 2.9M18.1 13.4l2 2.3" />
    </svg>
  );
}

/** The frosted "spoiler" label over hidden photos and videos (Threads-like). */
export function SpoilerPill({ shown }) {
  return (
    <span className="spoiler-pill" data-shown={shown || undefined} aria-hidden="true">
      <EyeShut size={16} /> spoiler
    </span>
  );
}
