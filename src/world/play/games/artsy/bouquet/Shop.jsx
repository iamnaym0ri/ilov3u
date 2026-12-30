// The little flower shop the bouquet is made in: the shelf on the tiled wall with the ones tied before, the tub the paper stands in,
// the zinc buckets on the counter.
import { memo, useRef } from "react";
import { useDrag } from "../../_solo/show.jsx";
import Bouquet from "./Bouquet.jsx";

const LINE = "#5b4569";

/** The shelf on the wall: `entries` stand on it (the last three), the whole shelf opens. */
export const WallShelf = memo(function WallShelf({ entries, count, onOpen, shelfRef }) {
  return (
    <button ref={shelfRef} type="button" className="bq-wall solo-touch" aria-label={`your vase shelf, ${count} bouquets`} onClick={onOpen}>
      <svg className="bq-wall__board" viewBox="0 0 380 118" aria-hidden="true">
        <path className="bq-wood-deep" d="M52 100v12c0 3-2 5-5 5M328 100v12c0 3 2 5 5 5" />
        {/* a spool of the red thread, a watering can: they live here */}
        <g>
          <path d="M22 60h30v5H22ZM22 86h30v5H22Z" className="bq-wood" />
          <path d="M25 65h24v21H25Z" fill="#e03a5c" stroke="#8d1b38" strokeWidth="2" strokeLinejoin="round" />
          <path d="M25 70h24M25 75.500h24M25 81h24" stroke="#8d1b38" strokeWidth="1.300" opacity=".55" />
          <path className="bq-thread" d="M49 82C58 84 58 96 57 108S63 126 58 136" />
        </g>
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d="M328 62h27l4 26a3 3 0 0 1-3 3h-29a3 3 0 0 1-3-3Z" fill="#f2b8c6" stroke="#9c4a62" strokeWidth="2.200" />
          <path d="M328 72 312 60M309 56l7 9" fill="none" stroke="#9c4a62" strokeWidth="4.600" />
          <path d="M328 72 312 60" fill="none" stroke="#f2b8c6" strokeWidth="1.600" />
          <path d="M354 68c14-2 15 14 3 15M331 62c0-9 21-9 21 0" fill="none" stroke="#9c4a62" strokeWidth="2.400" />
          <path d="M333 68v14" stroke="#ffe0e6" strokeWidth="2.400" />
        </g>
        {entries.length === 0 && (
          <g strokeLinejoin="round" strokeLinecap="round">
            <path d="M166 52h20c0 6 8 9 8 22 0 11-6 17-18 17s-18-6-18-17c0-13 8-16 8-22Z" className="bq-glass" />
            <path d="M160 72h32c1 11-5 17-16 17s-17-6-16-17Z" fill="#bfe0ee" opacity=".8" />
            <path d="M166 52h20c0 6 8 9 8 22 0 11-6 17-18 17s-18-6-18-17c0-13 8-16 8-22Z" className="bq-glass-line" />
            <path d="M165 76c0-5 2-9 4-12" fill="none" stroke="#fff" strokeWidth="2.200" />
          </g>
        )}
        <path className="bq-wood" d="M8 91h364a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3Z" />
        <path className="bq-wood-light" d="M12 94.500h350" />
      </svg>
      {entries.map((entry) => (
        <span key={entry.id} className="bq-wall__one" data-entry={entry.id}>
          <Bouquet bouquet={entry} label={entry.name} />
          <Vase />
        </span>
      ))}
    </button>
  );
});
const Vase = () => (
  <svg className="bq-vase__glass" viewBox="0 0 60 44" aria-hidden="true">
    <path d="M17 3h26c1 8 5 11 5 21 0 11-7 17-18 17S12 35 12 24C12 14 16 11 17 3Z" fill="#e6f4fa" opacity=".62" />
    <path d="M13 20h34c1 13-6 20-17 20S12 33 13 20Z" fill="#a9d4e6" opacity=".6" />
    <path d="M17 3h26c1 8 5 11 5 21 0 11-7 17-18 17S12 35 12 24C12 14 16 11 17 3ZM15 3h30" fill="none" stroke="#5f7f95" strokeWidth="2.600" strokeLinejoin="round" strokeLinecap="round" />
    <path d="M18 24c0-5 1.500-8 3-11" fill="none" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" />
  </svg>
);

/** The tub the paper stands in (over its lower end, in bouquet units). */
export const Tub = memo(() => (
  <svg className="bq-tub" viewBox="-20 0 340 400" aria-hidden="true">
    <path className="bq-wood" d="M103 367h94l-7 33h-80Z" />
    <path className="bq-wood-line" d="M127 369l3 30M150 369v30M173 369l-3 30" />
    <path className="bq-wood-hoop" d="M106 383h88" />
    <path className="bq-wood" d="M99 361h102a3 3 0 0 1 3 3v3a3 3 0 0 1-3 3H99a3 3 0 0 1-3-3v-3a3 3 0 0 1 3-3Z" />
    <path className="bq-wood-light" d="M102 364.500h60" />
  </svg>
));

/**
 * A bucket on the counter. A tap, or the flower pulled up out of it (sideways the row slides). `onPull` answers what carries it:
 * { to(dx, dy), end({ x, y, cancelled }) }.
 */
export const Bucket = memo(function Bucket({ flower, c, onAdd, onPull }) {
  const [x, y, w, h] = flower.box;
  const side = Math.max(w, h);
  const colour = flower.colors[c] ?? flower.colors[0];
  const front = useRef(null), carried = useRef(null);
  const drag = useDrag({
    slack: 7,
    start({ x: x0, y: y0, event }) {
      if (Math.abs(event.clientX - x0) > y0 - event.clientY) return false;
      carried.current = onPull(flower, front.current);
      return Boolean(carried.current);
    },
    move: ({ dx, dy }) => carried.current?.to(dx, dy),
    end: (at) => (carried.current?.end(at), (carried.current = null)),
    tap: () => onAdd(flower, front.current),
  });
  const [bx, by] = flower.base ?? [0, 16];
  const stem = `M${bx} ${by}Q${bx * 0.6} ${y + h + 22} 0 ${y + h + 62}`;
  const box = `${x + w / 2 - side / 2} ${y + h / 2 - side / 2} ${side} ${side}`;
  return (
    <button type="button" className="bq-bucket" onClick={(event) => event.detail === 0 && onAdd(flower, front.current)} aria-label={`add ${flower.name}`} {...drag}>
      <span className="bq-bucket__all" aria-hidden="true">
        <svg className="bq-bucket__back" viewBox="0 0 96 50"><path d="M12 9c0-5 16-8 36-8s36 3 36 8-16 8-36 8-36-3-36-8Z" fill="#7d8aa0" stroke={LINE} strokeWidth="2.200" /></svg>
        <svg className="bq-bucket__side" viewBox={box}><flower.Draw c={colour} /></svg>
        <svg className="bq-bucket__side bq-bucket__side--b" viewBox={box}><flower.Draw c={colour} /></svg>
        <svg ref={front} className="bq-bucket__front" viewBox={box} data-side={side}>
          <g className="bq-bucket__stem">
            <path d={stem} stroke="#4d5a3f" strokeWidth="4.400" />
            <path d={stem} stroke="#6f9f62" strokeWidth="2.600" />
          </g>
          <flower.Draw c={colour} />
        </svg>
        <svg className="bq-bucket__zinc" viewBox="0 0 96 54">
          <path d="M12 8c3 5 17 7.500 36 7.500S81 13 84 8L77 48c-1 3.500-13 5-29 5s-28-1.500-29-5Z" fill="#d3dce8" stroke={LINE} strokeWidth="2.400" strokeLinejoin="round" />
          <path d="M71 14.500 66 51c6-.7 10.300-1.700 11-3.500L83 12c-2 1-6 1.900-12 2.500Z" fill="#a9b7ca" opacity=".7" />
          <path d="M22 17l4.500 28" stroke="#f6f9fc" strokeWidth="3.400" strokeLinecap="round" />
        </svg>
      </span>
      <span className="bq-bucket__name" data-long={flower.name.length > 10 || undefined}>{flower.name}</span>
    </button>
  );
});

const line = { fill: "none", stroke: "currentColor", strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round", width: 20, height: 20, viewBox: "0 0 24 24", "aria-hidden": "true" };
export const BackIcon = () => <svg {...line}><path d="M14.500 5.500 8 12l6.500 6.500" /></svg>;
export const VaseIcon = () => (
  <svg {...line}>
    <path d="M9 9.500h6c0 2 2.500 3.200 2.500 6.300 0 3.100-2.400 4.900-5.500 4.900s-5.500-1.800-5.500-4.900C6.500 12.700 9 11.500 9 9.500Z" />
    <path d="M12 9.500V5.500M12 6.500C10.800 4.500 8.800 4 7.800 5c1 1.600 2.600 1.900 4.200 1.500Zm0-.8c1-1.800 3-2.400 4.200-1.600-.8 1.600-2.600 2-4.200 1.600Z" />
  </svg>
);
export const FluffIcon = () => (
  <svg {...line} strokeWidth="1.900">
    {[0, 72, 144, 216, 288].map((a) => <path key={a} d="M12 10C8.700 8.500 8.800 4.300 12 3c3.200 1.300 3.300 5.500 0 7Z" transform={`rotate(${a} 12 12)`} />)}
    <circle cx="12" cy="12" r="1.700" fill="currentColor" />
  </svg>
);
export const BowIcon = () => (
  <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
    <path d="M12 10.800C9.200 7 4.400 6 3.800 8.500c-.7 2.700 4 4.500 8.200 2.300Zm0 0C14.800 7 19.600 6 20.200 8.500c.7 2.700-4 4.500-8.200 2.300Zm-1.200 1.400L7.800 20l2.600-.9 1.200 2 .8-8.600Zm2.400 0 3 7.800-2.600-.9-1.200 2-.8-8.600Z" fill="currentColor" />
  </svg>
);
export const LayerIcon = ({ up = false }) => (
  <svg {...line} width="24" height="24">
    <path d="M4 14l8 4.500 8-4.500M4 17.500l8 4 8-4" opacity=".45" />
    <path d={up ? "M12 3v10M8.500 6.500 12 3l3.500 3.500" : "M12 3v10M8.500 9.500 12 13l3.500-3.500"} />
  </svg>
);
export const TwoIcon = () => (
  <svg {...line} width="24" height="24">
    <path d="M9 12.500V20M9 12.500C5.500 11 5.500 6 9 4.500c3.500 1.500 3.500 6.500 0 8ZM16.500 14v6M16.500 14c-2.800-1.200-2.800-5.300 0-6.500 2.800 1.200 2.800 5.300 0 6.500Z" />
  </svg>
);
export const OutIcon = () => (
  <svg {...line} width="24" height="24">
    <path d="M5 13h14l-1.600 7.500H6.600ZM12 10V3M8.800 6.200 12 3l3.200 3.200" />
  </svg>
);
