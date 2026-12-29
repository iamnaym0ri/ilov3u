// "a little drawing" (round 3): a doodle on a scrap of paper. The strokes themselves are in the pin (the app's own
// compact ones: world/draw/ink.js), drawn here as paths. The first time this phone sees it, it is drawn again before
// their eyes, line by line, at about the speed it was made; a tap shows that once more.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { getStroke } from "perfect-freehand";
import { INKS, PAGE, pointsShown, timeline } from "../../../world/draw/ink.js";
import { play, still, turns } from "../items/motion.js";
import { pencil } from "../taps/board.js";
import { hash, recall, remember } from "./memory.js";
import { useStir } from "./stir.js";

const r = (n) => Math.round(n * 10) / 10;
/** A fine pen and a soft one, on a page 1000 wide that is only a column wide here (ink.js is for a bigger page). */
export const PENS = [13, 34];
/** A stroke's shape as a path: perfect-freehand's outline, its corners rounded (as ink.js paints it). */
export function strokePath(points, size, done = true) {
  if (points.length === 1) {
    const [x, y] = points[0];
    const by = PENS[size] * 0.62;
    return `M${r(x - by)} ${y}a${by} ${by} 0 1 0 ${by * 2} 0a${by} ${by} 0 1 0 ${-by * 2} 0Z`;
  }
  const width = PENS[size] ?? PENS[0];
  const long = points.reduce((sum, [x, y], i) => (i ? sum + Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0), 0);
  // (Tapered at both ends; a short dash keeps its body.)
  const taper = Math.min(width * 2.4, long * 0.28);
  const ring = getStroke(points.map(([x, y]) => [x, y]), { size: width, thinning: size ? 0.42 : 0.5, smoothing: 0.62, streamline: 0.4, simulatePressure: true, start: { taper, cap: true }, end: { taper, cap: true }, last: done });
  if (ring.length < 3) return "";
  let d = `M${r(ring[0][0])} ${r(ring[0][1])}`;
  for (let i = 1; i < ring.length; i += 1) {
    const [x, y] = ring[i];
    const [nx, ny] = ring[(i + 1) % ring.length];
    d += `Q${r(x)} ${r(y)} ${r((x + nx) / 2)} ${r((y + ny) / 2)}`;
  }
  return `${d}Z`;
}

/**
 * Strokes as they lie on the page, for a pin or for the pad. `playing`: a number that changes when they should be
 * drawn again; `onDone` once the last line is there; `led`: a small pencil goes along with the line.
 */
export function Ink({ strokes, playing = 0, onDone = null, most = 2800, className = "pin-ink", led = false }) {
  const node = useRef(null);
  const line = useMemo(() => timeline(strokes, { gapMost: 160, dtMost: 120, most }), [strokes, most]);
  const whole = useMemo(() => line.entries.map(({ stroke }) => ({ d: strokePath(stroke.points, stroke.size), fill: INKS[stroke.ink] ?? INKS[0] })), [line]);
  const latest = useRef(onDone);
  latest.current = onDone;
  useLayoutEffect(() => {
    if (!playing || still()) return undefined;
    const paths = [...node.current.children];
    paths.forEach((path) => path.setAttribute("d", ""));
    const started = performance.now();
    let frame = 0;
    let first = 0; // the first one that isn't whole yet
    // (the pencil is in the page only while it writes)
    const hand = led ? document.createElement("span") : null;
    const k = node.current.clientWidth / PAGE;
    if (hand) {
      hand.style.cssText = "position:absolute;left:0;top:0;z-index:3;pointer-events:none";
      hand.innerHTML = pencil();
      node.current.after(hand);
    }
    const draw = () => {
      const t = performance.now() - started;
      for (let i = first; i < paths.length; i += 1) {
        const entry = line.entries[i];
        if (t < entry.start) break;
        const count = pointsShown(entry, t);
        const done = count >= entry.stroke.points.length;
        const [x, y] = entry.stroke.points[Math.max(0, Math.min(count, entry.stroke.points.length) - 1)];
        if (hand) hand.style.transform = `translate(${r(x * k)}px, ${r(y * k)}px) rotate(${r(Math.sin(t / 55) * 5)}deg)`;
        paths[i].setAttribute("d", done ? whole[i].d : strokePath(entry.stroke.points.slice(0, count), entry.stroke.size, false));
        if (done && i === first) first += 1;
      }
      if (first < paths.length) frame = requestAnimationFrame(draw);
      else {
        // written: it's lifted off, and gone
        if (hand) hand.animate([{ transform: hand.style.transform, opacity: 1 }, { transform: `${hand.style.transform} translate(26px, -34px) rotate(16deg)`, opacity: 0 }], { duration: 380, easing: "ease-in", fill: "forwards" }).finished.catch(() => {}).then(() => hand.remove());
        latest.current?.();
      }
    };
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      hand?.remove();
      paths.forEach((path, i) => whole[i] && path.setAttribute("d", whole[i].d));
    };
  }, [playing, line, whole, led]);
  return (
    <svg ref={node} className={className} viewBox={`0 0 ${PAGE} ${PAGE}`} aria-hidden="true" focusable="false">
      {whole.map(({ d, fill }, i) => (
        <path key={i} d={d} fill={fill} />
      ))}
    </svg>
  );
}

export function Drawing({ pin, name, own, spot, editing, front }) {
  const root = useRef(null);
  const strokes = pin.ink ?? [];
  const id = useMemo(() => hash(JSON.stringify(strokes)), [strokes]);
  // (Seen for the first time by the one it's for: the paper is empty until it's in sight.)
  const [fresh, setFresh] = useState(() => own && !editing && front && strokes.length > 0 && !still() && !recall("drawn", id));
  const [playing, setPlaying] = useState(0);
  const again = useCallback(() => setPlaying((n) => n + 1), []);
  useEffect(() => {
    if (!fresh || !root.current || typeof IntersectionObserver === "undefined") return undefined;
    let timer = 0;
    const eye = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (!entry.isIntersecting) return;
        timer = setTimeout(() => {
          eye.disconnect();
          remember("drawn", id);
          setFresh(false);
          again();
        }, 420);
      },
      { threshold: 0.7 },
    );
    eye.observe(root.current);
    return () => {
      clearTimeout(timer);
      eye.disconnect();
    };
  }, [fresh, id, again]);
  // A breath gets under the paper.
  useStir(root, () => play(root.current, turns([0, 1.4, -1, 0.5, 0]), { duration: 2200 }));
  return (
    <figure
      ref={root}
      className="shrine-pin shrine-pin--drawing"
      {...spot}
      data-lively="own"
      data-fresh={fresh || undefined}
      style={{ "--tilt": `${(pin.tilt || 1) > 0 ? 1.2 : -1.2}deg` }}
      onClick={() => {
        if (editing || fresh) return;
        haptic("light");
        play(root.current, turns([0, -1.6, 1.1, -0.4, 0]), { duration: 700 });
        again();
      }}
      role="img"
      aria-label={`a little drawing for ${name}`}
    >
      <svg className="pin-scrap" viewBox="0 0 184 184" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path className="pin-scrap__paper" d={SCRAP} />
        <path className="pin-scrap__lines" d={LINES} />
        <path className="pin-scrap__edge" d={SCRAP} />
      </svg>
      <i className="pin-scrap__tape" aria-hidden="true" />
      <i className="pin-scrap__tape" aria-hidden="true" />
      <Ink strokes={strokes} playing={playing} led />
    </figure>
  );
}

/** Torn off a squared pad: straight on three sides, torn along the foot. */
const SCRAP = (() => {
  const teeth = Array.from({ length: 24 }, (_, i) => `L${r(183 - (i + 0.5) * (182 / 24))} ${r(178.5 + [0, 3, 1, 4, 2, 3.6, 0.6, 2.8][i % 8])}`).join("");
  return `M1 4Q1 1 4 1H180Q183 1 183 4V179${teeth}L1 180Z`;
})();
const LINES = Array.from({ length: 9 }, (_, i) => `M${r(18.4 * (i + 1))} 1V182M1 ${r(18.4 * (i + 1))}H183`).join("");
