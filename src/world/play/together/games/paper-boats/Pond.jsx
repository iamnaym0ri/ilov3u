import { forwardRef, useLayoutEffect, useRef } from "react";
import { boatCells } from "../../../../../../shared/duo/paper-boats.js";
import { Flag, Stones } from "./Garden.jsx";
import { crown } from "./water.js";

// One pond: the water and its grid in a ring of stones, any boats on it, the pebbles that landed, and whatever is
// happening right now (an aim ring, a splash). Boats and marks are placed in pond units, so the
// same pond draws big (the one you're playing on) or small (the other one, in the corner).

/** A hull seen from above: pointed at both ends, `inset` in from its box; `up`: standing up the pond. `half`: only the side away from the light. */
function hull(long, inset, up, half = false) {
  const [a, z, p, q] = [2 + inset * 1.7, long - 2 - inset * 1.7, 4 + inset, 36 - inset];
  const bend = Math.min(40, long * 0.34);
  const at = up ? (x, y) => `${y} ${x}` : (x, y) => `${x} ${y}`;
  // Straight folds, only the shoulders a little soft: paper, not a leaf.
  const near = `L${at(z - bend * 0.8, q - 2.5)}Q${at(z - bend, q)} ${at(z - bend * 1.25, q)}L${at(a + bend * 1.25, q)}Q${at(a + bend, q)} ${at(a + bend * 0.8, q - 2.5)}Z`;
  if (half) return `M${at(a, 20)}L${at(z, 20)}${near}`;
  return `M${at(a, 20)}L${at(a + bend * 0.8, p + 2.5)}Q${at(a + bend, p)} ${at(a + bend * 1.25, p)}L${at(z - bend * 1.25, p)}Q${at(z - bend, p)} ${at(z - bend * 0.8, p + 2.5)}L${at(z, 20)}${near}`;
}

/**
 * A folded paper boat, `len` squares long, in its captain's colour: the hull from above, the fold of
 * its deck, a sail with their mark on it, and a little face that's always the right way up.
 */
export function PaperBoat({ len, dir = "h", face = "happy", mark = null }) {
  const long = len * 40;
  const up = dir === "v";
  const [x, y] = up ? [20, long / 2] : [long / 2, 20];
  const seat = up ? 1 : -3; // where the sail stands: a little back, so the face has the deck to itself
  return (
    <svg className="pb-boat__art" viewBox={up ? `0 0 40 ${long}` : `0 0 ${long} 40`} preserveAspectRatio="none" aria-hidden="true">
      <path className="pb-boat__shade" d={hull(long, 0, up)} />
      <path className="pb-boat__foam" d={hull(long, 0, up)} />
      <path className="pb-boat__hull" d={hull(long, 0, up)} />
      <path className="pb-boat__hull pb-boat__hull--low" d={hull(long, 0, up, true)} />
      <path className="pb-boat__deck" d={hull(long, 5, up)} />
      <path className="pb-boat__deck pb-boat__deck--low" d={hull(long, 5, up, true)} />
      <path className="pb-boat__crease" d={up ? `M20 12L9 ${long * 0.34}M20 12L31 ${long * 0.34}M20 ${long - 12}L9 ${long * 0.66}M20 ${long - 12}L31 ${long * 0.66}` : `M12 20L${long * 0.34} 9M12 20L${long * 0.34} 31M${long - 12} 20L${long * 0.66} 9M${long - 12} 20L${long * 0.66} 31`} />
      <path className="pb-boat__edge" d={hull(long, 0, up)} />
      <g className="pb-boat__top">
        <g transform={`translate(${x} ${y + seat})`}>
          <path className="pb-boat__under" d="M-14 1.5H14L10 5H-9Z" />
          <path className="pb-boat__sail" d="M0 -26L15 1H-15Z" />
          <path className="pb-boat__sail-shade" d="M0 -26L15 1H3Z" />
          <path className="pb-boat__sail-line" d="M0 -26L15 1H-15Z" />
          {mark && (
            <path
              className="pb-boat__mark"
              transform="translate(-5.6 -13.500) scale(.44)"
              d={mark === "a" ? "M12 20C6.9 16.5 4 13.6 4 10.2 4 7.9 5.8 6 8.1 6c1.6 0 3 .9 3.9 2.3C12.9 6.9 14.3 6 15.9 6 18.2 6 20 7.900 20 10.2c0 3.4-2.900 6.3-8 9.8z" : "M12 3.8l2.4 5.1 5.6.6-4.2 3.8 1.2 5.5L12 16l-5 2.8 1.2-5.5L4 9.5l5.6-.6z"}
            />
          )}
        </g>
        {face && <BoatFace face={face} x={x} y={y + seat + 8} />}
      </g>
    </svg>
  );
}

/** The little face, always upright: happy, an "o" up in the air, ">_<" when it can't go there or was hit, "x x" once it sank. */
function BoatFace({ face, x, y }) {
  return (
    <g className="pb-boat__face" transform={`translate(${x} ${y})`}>
      {face === "sunk" ? (
        <path d="M-7.5 -3l3 3m0 -3l-3 3M4.5 -3l3 3m0 -3l-3 3" />
      ) : face === "oops" ? (
        <path d="M-8 -3.5l3.2 2.3l-3.2 2.3M8 -3.5l-3.2 2.3l3.2 2.3M-2.2 3.2q2.2 -1.6 4.4 0" />
      ) : (
        <>
          <circle cx="-5.5" cy="-1.2" r="1.8" />
          <circle cx="5.5" cy="-1.2" r="1.8" />
          {face === "up" ? <ellipse cx="0" cy="2.600" rx="1.500" ry="1.900" /> : <path d="M-2.4 2q2.4 2.4 4.8 0" />}
        </>
      )}
      {face !== "sunk" && (
        <>
          <circle className="pb-boat__blush" cx="-9" cy="2.3" r="2" />
          <circle className="pb-boat__blush" cx="9" cy="2.3" r="2" />
        </>
      )}
    </g>
  );
}

/** Where a boat sits on a pond of `size`, in percentages. */
export function boatBox(boat, len, size) {
  const row = Math.floor(boat.at / size);
  const col = boat.at % size;
  const unit = 100 / size;
  return {
    left: `${col * unit}%`,
    top: `${row * unit}%`,
    width: `${(boat.dir === "v" ? 1 : len) * unit}%`,
    height: `${(boat.dir === "v" ? len : 1) * unit}%`,
  };
}
export const cellBox = (at, size) => boatBox({ at, dir: "h" }, 1, size);

/** Where one struck a boat. */
export const Star = () => (
  <svg className="pb-star" viewBox="0 0 40 40">
    <path className="pb-star__a" d="M20 2l4.4 9.6L34 6.4l-2.6 10 7.6 4.8-8.6 4 3 10-9.4-4.4L20 39l-4.2-8.4-9.6 4.6 3-10.2-8-4.2 7.8-4.6L6.2 6.4l9.5 5z" />
    <path className="pb-star__b" d="M20 11.500l2.200 5 5.300-2.300-2 5 4.500 2.300-5 1.800 1.500 5-4.700-2.300L19.500 31l-2-4.700-5 2.200 2-5.200-4.500-2.200 4.700-2-1.700-5 4.800 2.200Z" />
  </svg>
);
/** Only water: the pebble lies on the ground, a ring over it. */
export const Stone = () => (
  <svg className="pb-stone" viewBox="0 0 40 40">
    <ellipse className="pb-stone__ring" cx="20" cy="20" rx="13" ry="12" />
    <path className="pb-stone__a" d="M12 21c0-5 3.500-8 8.500-8s8 3 8 7.500-3.500 7-8.500 7-8-2-8-6.500Z" />
    <path className="pb-stone__b" d="M15.500 18.500c1-2 2.500-3 4.500-3.200" />
  </svg>
);
/** A pebble that landed: a stone on the ground of the pond, a little star on a boat. */
export function Mark({ shot, size, onSunk }) {
  return (
    <span className="pb-mark" data-kind={shot.hit ? "hit" : "miss"} data-sunk={onSunk || undefined} style={cellBox(shot.at, size)} aria-hidden="true">
      {shot.hit ? <Star /> : <Stone />}
    </span>
  );
}

/** The splash, hit or sinking that plays once where a pebble lands. `plip`: only a small one, where it jumped off to (`dx`, `dy`: how many squares). */
export function Splash({ at, size, kind, dx = 0, dy = 0 }) {
  const root = useRef(null);
  useLayoutEffect(() => {
    if (kind === "plip") return;
    crown([...root.current.querySelectorAll(".pb-splash__drop")], root.current.offsetWidth, kind === "miss" ? 1 : 1.2);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const box = cellBox(at, size);
  return (
    <span ref={root} className="pb-splash" data-kind={kind} style={{ ...box, left: `calc(${box.left} + ${(dx * 100) / size}%)`, top: `calc(${box.top} + ${(dy * 100) / size}%)` }} aria-hidden="true">
      <span className="pb-splash__ring" />
      <span className="pb-splash__ring pb-splash__ring--late" />
      {kind === "miss" && <span className="pb-splash__plop" />}
      {(kind === "hit" || kind === "sunk") && (
        <span className="pb-splash__bonk">
          <Star />
        </span>
      )}
      {kind !== "plip" && [0, 1, 2, 3, 4, 5, 6].map((i) => <span key={i} className="pb-splash__drop" data-big={i % 3 === 0 || undefined} />)}
    </span>
  );
}

/** Two pads and a flower at the edge, and a long ripple or two. */
function LilyPads() {
  return (
    <svg className="pb-pond__lilies" viewBox="0 0 100 100" aria-hidden="true">
      <path className="pb-ripple" d="M12 30c7-3 13 3 20 0M58 14c6-2.500 11 2.500 17 0M64 66c7-3 13 3 20 0M20 78c5-2 9 2 14 0" />
      <g className="pb-lily">
        <path className="pb-lily__shade" d="M4 98.500a9 9 0 1 1 8.500-6.500L4 89.500zM18 100.500a5 5 0 1 1 3.800-7.800L17.500 96.500zM97 5.500a7 7 0 1 1-7.400-1.200L94 8.500z" />
        <path d="M4 97a9 9 0 1 1 8.500-6.500L4 88z" />
        <path d="M18 99a5 5 0 1 1 3.800-7.800L17.500 95z" />
        <path d="M97 4a7 7 0 1 1-7.400-1.200L94 7z" />
        <path className="pb-lily__vein" d="M4 88L-2 92M4 88L0 81M4 88L7 81.500M94 7L89 11M94 7L95 14M94 7L100 9" />
      </g>
      <g className="pb-lily__flower" transform="translate(5.5 90)">
        <path d="M0 0C-3.500-1-4.500-4-3-5.500-1 -5 0-3 0 0M0 0C3.500-1 4.500-4 3-5.500 1-5 0-3 0 0M0 0C-1.800-2.500-1.500-5.500 0-7 1.500-5.500 1.800-2.500 0 0" />
      </g>
    </svg>
  );
}

/**
 * The pond itself. `boats` are { boat, len, i, sunk?, reveal?, lifted?, face?, hop? } and `shots` the pebbles on
 * it. Children draw on top (aim rings, splashes). What moves a boat is its `translate`, `rotate` and `scale` (motion.js).
 */
export const Pond = forwardRef(function Pond({ size, boats = [], shots = [], hide, owner, cross = null, className = "", children, label, ...rest }, ref) {
  // Pebbles on a boat that went down shrink to little dents, so its face still shows.
  const sunkCells = new Set(boats.filter((entry) => entry.sunk).flatMap((entry) => boatCells(entry.boat, entry.len, size) ?? []));
  return (
    <div ref={ref} className={`pb-pond ${className}`} style={{ "--n": size }} data-owner={owner} aria-label={label} {...rest}>
      <div className="pb-pond__water" aria-hidden="true">
        <LilyPads />
      </div>
      <div className="pb-pond__grid" aria-hidden="true" />
      <Stones />
      <Flag owner={owner} />
      {/* The aimed row and column: seen on every side of the finger. */}
      {cross != null && (
        <span className="pb-cross" style={{ "--row": Math.floor(cross / size), "--col": cross % size }} aria-hidden="true">
          <i />
          <i />
        </span>
      )}
      {boats.map(({ boat, len, i, sunk, reveal, lifted, invalid, face, hop }) => (
        <span
          key={`boat-${i}`}
          className="pb-boat"
          data-i={i}
          data-dir={boat.dir}
          data-hop={hop || undefined}
          data-sunk={sunk || undefined}
          data-reveal={reveal || undefined}
          data-lifted={lifted || undefined}
          data-invalid={invalid || undefined}
          style={{ ...boatBox(boat, len, size), "--i": i }}
        >
          <PaperBoat len={len} dir={boat.dir} face={face ?? (sunk ? "sunk" : "happy")} mark={owner} />
          {hop === "sink" && (
            <span className="pb-bubbles" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          )}
        </span>
      ))}
      {shots.map((shot) => (hide?.has(shot.at) ? null : <Mark key={`shot-${shot.at}`} shot={shot} size={size} onSunk={sunkCells.has(shot.at)} />))}
      {children}
    </div>
  );
});

/** Every square a list of boats covers. */
export function coveredBy(boats, fleet, size, skip = -1) {
  const taken = new Set();
  boats.forEach((boat, i) => {
    if (i === skip) return;
    for (const cell of boatCells(boat, fleet[i], size) ?? []) taken.add(cell);
  });
  return taken;
}
