// The little flower shop the bouquet is made in: the shelf on the tiled wall with the ones tied before, the tub the paper stands in,
// the zinc buckets on the counter with a bunch in each. The things themselves are drawn in props.jsx.
import { memo, useRef } from "react";
import { useDrag } from "../../_solo/show.jsx";
import { usePiece } from "../../_solo/paint.jsx";
import { Bloom, Greens, Standing, StemLines } from "./Bouquet.jsx";
import { GROW, footOf } from "./flowers.jsx";
import { BUCKET_BOX, BucketBack, BucketFront, Glass, SHELF_BOX, ShelfArt, TUB_BOX, TubArt, VASE_BOX, WOOD } from "./props.jsx";

/** One of the shop's own things: small, and painted before all the flowers (`Painted` waits its turn). */
function Thing({ id, box, width, className, style, children }) {
  const url = usePiece(id, children, box, width, FIRST)?.url, size = { width, height: (width * box[3]) / box[2], ...style };
  return url ? <img className={className} style={size} src={url} alt="" draggable="false" /> : <span className={className} style={{ display: "block", ...size }} />;
}
const FIRST = { soon: true };
const scheme = () => (typeof document !== "undefined" && document.documentElement.dataset.scheme === "dark" ? "dark" : "light");

/** The shelf on the wall, `width` wide: `entries` stand on it (the last three), the whole shelf opens. */
export const WallShelf = memo(function WallShelf({ entries, count, onOpen, shelfRef, width }) {
  const k = width / 380, tone = scheme(), empty = entries.length === 0, [x, y, w] = SHELF_BOX;
  return (
    <button ref={shelfRef} type="button" className="bq-wall solo-touch" style={{ width, height: 118 * k, marginLeft: -width / 2 }} aria-label={`your vase shelf, ${count} bouquets`} onClick={onOpen}>
      <Thing id={`bqw:${tone}:${empty}`} box={SHELF_BOX} width={w * k} className="bq-wall__board" style={{ left: x * k, top: y * k }}><ShelfArt empty={empty} wood={WOOD[tone]} /></Thing>
      {entries.map((entry) => (
        <span key={entry.id} className="bq-wall__one" data-entry={entry.id}>
          <Standing bouquet={entry} label={entry.name} width={82 * k} />
          <Thing id="bqv" box={VASE_BOX} width={34 * k} className="bq-wall__vase"><Glass x={0} y={0} /></Thing>
        </span>
      ))}
    </button>
  );
});

/** The tub the paper stands in, over the paper's foot; `width`: of the whole table. */
export const Tub = memo(function Tub({ width }) {
  const k = width / 340, tone = scheme(), [x, y, w] = TUB_BOX;
  return <Thing id={`bqt:${tone}`} box={TUB_BOX} width={w * k} className="bq-tub" style={{ left: (x + 20) * k, top: y * k }}><TubArt wood={WOOD[tone]} /></Thing>;
});

/** How the flowers of a kind stand in their bucket: [k, y] how large (px for one unit) and where the middle of a head is. */
const STANDS = { bloom: [0.66, 34], daisy: [0.78, 36], forget: [0.84, 40], butterfly: [0.74, 34], "heart-pick": [0.8, 40], "star-pick": [0.8, 38], "sweet-pea": [0.72, 42] };
const HALF = 60;
/**
 * A bucket on the counter with a bunch in it; the one in front (`look`) is the very flower that comes next. A tap, or the flower pulled
 * up out of it (sideways the row slides). `onPull` answers what carries it: { to(dx, dy), end({ x, y, cancelled }) }.
 */
export const Bucket = memo(function Bucket({ flower, c, look, onAdd, onPull }) {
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
  const [k, y] = STANDS[flower.id] ?? (flower.role === "bloom" ? STANDS.bloom : [0.62, 66 - flower.base[1] * GROW * 0.62]);
  const slim = flower.box[3] > flower.box[2] * 1.15, [bx, by] = footOf(flower, look), others = flower.looks > 2 ? [1, 2] : [1, 0];
  const side = (at, lean, which, size) => (
    <g key={at} transform={`translate(${at} ${y + (slim ? 6 : 9)}) rotate(${lean}) scale(${k * size})`}>
      <g opacity="0.96"><Greens kind={flower.id} look={which % 3} /></g>
      <Bloom flower={flower} c={c} look={which} />
    </g>
  );
  return (
    <button type="button" className="bq-bucket" onClick={(event) => event.detail === 0 && onAdd(flower, front.current)} aria-label={`add ${flower.name}`} {...drag}>
      <span className="bq-bucket__all" aria-hidden="true">
        <Thing id="bqbb" box={BUCKET_BOX} width={88} className="bq-bucket__back"><BucketBack /></Thing>
        <svg className="bq-bucket__bunch" viewBox="0 0 92 124" width="92" height="124">
          {side(slim ? 31 : 25, slim ? -17 : -20, others[0], 0.92)}
          {side(slim ? 62 : 68, slim ? 16 : 18, others[1], 0.94)}
          <g transform={`translate(46 ${y + 4}) scale(${k})`}><Greens kind={flower.id} look={0} /></g>
        </svg>
        <svg ref={front} className="bq-bucket__front" viewBox={`${-HALF} ${-HALF} ${HALF * 2} ${HALF * 2}`} style={{ left: 46 - HALF * k, top: y - HALF * k, width: HALF * 2 * k, height: HALF * 2 * k }} data-side={HALF * 2}>
          <g className="bq-bucket__stem"><StemLines d={`M${bx} ${by}Q${bx * 0.6} ${by + 34} 0 ${by + 66}`} kind={flower.id} /></g>
          <Bloom flower={flower} c={c} look={look} first />
        </svg>
        <Thing id="bqbf" box={BUCKET_BOX} width={88} className="bq-bucket__zinc"><BucketFront /></Thing>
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
