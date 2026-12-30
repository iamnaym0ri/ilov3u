import { memo, useLayoutEffect, useRef } from "react";
import { idColour } from "./logic.js";

export const INK = "#5b4569";
const PAPER = "#fffdfd";

// Paint doesn't run in a circle: a drop's edge, once round, 1 wide. Every field gets one of these, turned another way.
const DROP = (() => {
  const n = 26;
  const at = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const r = 1 + 0.07 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 8 + 2.4) + 0.035 * Math.sin(a * 13);
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
  const mid = (i) => [(at[i % n][0] + at[(i + 1) % n][0]) / 2, (at[i % n][1] + at[(i + 1) % n][1]) / 2];
  const f = (p) => p.map((v) => v.toFixed(3)).join(" ");
  return `M${f(mid(n - 1))}${at.map((p, i) => `Q${f(p)} ${f(mid(i))}`).join("")}Z`;
})();

/** Colour running into a field from under the finger: fast at first, slower towards its edges, a wet rim ahead of it. */
function Bloom({ i, d, rule, bloom, fill, uid }) {
  const paint = useRef(null), rim = useRef(null);
  useLayoutEffect(() => {
    const start = performance.now();
    let frame = 0;
    const draw = (now) => {
      const t = Math.min(1, (now - start) / bloom.ms);
      const r = Math.max(0.01, bloom.r * (1 - (1 - t) ** 2.4));
      const way = `translate(${bloom.x.toFixed(1)} ${bloom.y.toFixed(1)}) rotate(${(i * 47) % 360}) scale(${r.toFixed(2)})`;
      paint.current?.setAttribute("transform", way);
      rim.current?.setAttribute("transform", way);
      rim.current?.setAttribute("stroke-opacity", (0.5 * (1 - t * t)).toFixed(2));
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    draw(start);
    return () => cancelAnimationFrame(frame);
  }, [bloom, i]);
  return (
    <g pointerEvents="none">
      <clipPath id={`${uid}-bloom-${i}`}><path d={d} clipRule={rule} /></clipPath>
      <g clipPath={`url(#${uid}-bloom-${i})`}>
        <path ref={paint} d={DROP} fill={fill} />
        <path ref={rim} d={DROP} fill="none" stroke={deepOf(fill)} strokeWidth="5" vectorEffect="non-scaling-stroke" />
      </g>
      <path d={d} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </g>
  );
}
/** A deeper tone of a paint, for its rim and its pan. */
export function deepOf(hex, t = 0.3) {
  const n = parseInt(hex.slice(1), 16);
  return `#${[[n >> 16, 0x5d], [(n >> 8) & 255, 0x2f], [n & 255, 0x54]].map(([v, to]) => Math.round(v + (to - v) * t).toString(16).padStart(2, "0")).join("")}`;
}

const Region = memo(function Region({ i, d, rule, fill, bloom, bloomFill, uid, strokeWidth, pulse }) {
  return (
    <>
      <path data-i={i} d={d} fill={fill} fillRule={rule} stroke={INK} strokeWidth={strokeWidth} strokeLinejoin="round" vectorEffect="non-scaling-stroke" className={pulse ? "cbn-pulse" : undefined} />
      {bloom && <Bloom i={i} d={d} rule={rule} bloom={bloom} fill={bloomFill} uid={uid} />}
    </>
  );
});

/**
 * One picture as SVG: painted regions, the hatched hint for the chosen number, the numbers, and the
 * line details. Used large on the easel and small on the picker's cards.
 */
export default function PictureArt({ picture, filled, selected = -1, spots, labelScale = 0, uid = "cbn", blooms, pulse = -1, soft = false, strokeWidth = 2, svgRef, viewBox, className, label, shadow = false }) {
  const done = filled instanceof Set ? filled : new Set(filled);
  const hatch = selected >= 0 ? picture.palette[selected]?.hex : null;
  return (
    <svg
      ref={svgRef}
      className={className}
      viewBox={viewBox ?? `0 0 ${picture.width} ${picture.height}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={label ?? picture.name}
    >
      {hatch && (
        <defs>
          <pattern id={`${uid}-hatch`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="8" height="8" fill={PAPER} />
            <rect width="3.2" height="8" fill={hatch} opacity="0.5" />
          </pattern>
        </defs>
      )}
      {shadow && <rect x="5" y="7" width={picture.width} height={picture.height} rx="3" fill="#5a3222" opacity="0.22" />}
      <g opacity={soft ? 1 : undefined}>
        {picture.regions.map((region, i) => {
          const isDone = done.has(i);
          const bloom = blooms?.[i];
          const fill = isDone && !bloom ? picture.palette[region.c].hex : region.c === selected && !isDone ? `url(#${uid}-hatch)` : PAPER;
          return (
            <Region
              key={i}
              i={i}
              d={region.d}
              rule={region.rule}
              fill={fill}
              bloom={bloom}
              bloomFill={picture.palette[region.c].hex}
              uid={uid}
              strokeWidth={soft ? strokeWidth * 0.6 : strokeWidth}
              pulse={pulse === i}
            />
          );
        })}
      </g>
      <g fill="none" stroke={INK} strokeWidth={strokeWidth * 0.8} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none">
        {picture.lines.map((d, i) => (
          <path key={i} d={d} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
      {spots && labelScale > 0 && (
        <g className="cbn-numbers" pointerEvents="none" textAnchor="middle" dominantBaseline="central">
          {picture.regions.map((region, i) => {
            const spot = spots[i];
            if (done.has(i) || !spot || spot.r <= 0) return null;
            const size = Math.min(19, Math.max(3.8, spot.r * 1.1));
            if (size * labelScale < 7) return null;
            const chosen = region.c === selected;
            return (
              <text key={i} data-n={i} x={spot.x} y={spot.y} fontSize={size} fill={chosen ? "#3d2850" : "#9d8fae"} fontWeight="700">
                {region.c + 1}
              </text>
            );
          })}
        </g>
      )}
    </svg>
  );
}

// ---------- where the numbers go (needs a canvas, so it runs in the browser) ----------

const spotCache = new Map();
/** Paints each region in its own code colour, outlines in black, and reads the map back. */
export async function regionSpots(picture, labelSpots, decodeIds) {
  if (spotCache.has(picture.id)) return spotCache.get(picture.id);
  const k = 2; // two map pixels per picture unit
  const w = picture.width * k, h = picture.height * k;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.scale(k, k);
  ctx.lineWidth = 1.4;
  ctx.lineJoin = "round";
  ctx.strokeStyle = "#000";
  picture.regions.forEach((region, i) => {
    const path = new Path2D(region.d);
    ctx.fillStyle = `rgb(${idColour(i).join(",")})`;
    ctx.fill(path, region.rule ?? "nonzero");
    ctx.stroke(path);
  });
  ctx.lineWidth = 1.2;
  for (const d of picture.lines) ctx.stroke(new Path2D(d));
  const ids = decodeIds(ctx.getImageData(0, 0, w, h).data, picture.regions.length);
  const spots = labelSpots(ids, w, h, picture.regions.length).map((spot) => ({ x: spot.x / k, y: spot.y / k, r: spot.r / k, area: spot.area / (k * k) }));
  spotCache.set(picture.id, spots);
  return spots;
}

/** The finished picture as a big PNG for the chat or partner A's doodle gallery. */
export function paintPicture(picture, width = 1080) {
  const scale = width / picture.width;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round(picture.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.scale(scale, scale);
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.strokeStyle = INK;
  for (const region of picture.regions) {
    const path = new Path2D(region.d);
    ctx.fillStyle = picture.palette[region.c].hex;
    ctx.fill(path, region.rule ?? "nonzero");
    ctx.lineWidth = 1.8;
    ctx.stroke(path);
  }
  ctx.lineWidth = 1.5;
  for (const d of picture.lines) ctx.stroke(new Path2D(d));
  return canvas;
}
