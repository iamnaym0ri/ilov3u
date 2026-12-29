import { forwardRef } from "react";
import { boatCells } from "../../../../../../shared/duo/paper-boats.js";

// One pond: the water and its grid, any boats on it, the pebbles that landed, and whatever is
// happening right now (an aim ring, a splash). Boats and marks are placed in pond units, so the
// same pond draws big (the one you're playing on) or small (the other one, in the corner).

/** A hull seen from above: pointed at both ends, `inset` in from its box; `up`: standing up the pond. */
function hull(long, inset, up) {
  const [a, z, p, q] = [2 + inset * 1.7, long - 2 - inset * 1.7, 4 + inset, 36 - inset];
  const bend = Math.min(40, long * 0.34);
  const at = up ? (x, y) => `${y} ${x}` : (x, y) => `${x} ${y}`;
  // Straight folds, only the shoulders a little soft: paper, not a leaf.
  return `M${at(a, 20)}L${at(a + bend * 0.8, p + 2.5)}Q${at(a + bend, p)} ${at(a + bend * 1.25, p)}L${at(z - bend * 1.25, p)}Q${at(z - bend, p)} ${at(z - bend * 0.8, p + 2.5)}L${at(z, 20)}L${at(z - bend * 0.8, q - 2.5)}Q${at(z - bend, q)} ${at(z - bend * 1.25, q)}L${at(a + bend * 1.25, q)}Q${at(a + bend, q)} ${at(a + bend * 0.8, q - 2.5)}Z`;
}

/**
 * A folded paper boat, `len` squares long, in its captain's colour: the hull from above, the fold of
 * its deck, a white sail with their mark on it, and a little face that's always the right way up.
 */
export function PaperBoat({ len, dir = "h", face = "happy", mark = null }) {
  const long = len * 40;
  const up = dir === "v";
  const [x, y] = up ? [20, long / 2] : [long / 2, 20];
  const seat = up ? 1 : -4; // where the sail stands: a little back, so the face has the deck to itself
  return (
    <svg className="pb-boat__art" viewBox={up ? `0 0 40 ${long}` : `0 0 ${long} 40`} preserveAspectRatio="none" aria-hidden="true">
      <path className="pb-boat__shade" d={hull(long, 0, up)} transform="translate(0 4)" />
      <path className="pb-boat__hull" d={hull(long, 0, up)} />
      <path className="pb-boat__deck" d={hull(long, 4.5, up)} />
      <path className="pb-boat__crease" d={up ? `M20 12L9 ${long * 0.34}M20 12L31 ${long * 0.34}M20 ${long - 12}L9 ${long * 0.66}M20 ${long - 12}L31 ${long * 0.66}` : `M12 20L${long * 0.34} 9M12 20L${long * 0.34} 31M${long - 12} 20L${long * 0.66} 9M${long - 12} 20L${long * 0.66} 31`} />
      <g transform={`translate(${x} ${y + seat})`}>
        <path className="pb-boat__sail" d="M0 -25L14 0H-14Z" />
        <path className="pb-boat__sail-shade" d="M0 -25L14 0H0Z" />
        <path className="pb-boat__sail-line" d="M0 -25L14 0H-14Z" />
        {mark && (
          <path
            className="pb-boat__mark"
            transform="translate(-5 -13) scale(.42)"
            d={mark === "a" ? "M12 20C6.9 16.5 4 13.6 4 10.2 4 7.9 5.8 6 8.1 6c1.6 0 3 .9 3.9 2.3C12.9 6.9 14.3 6 15.9 6 18.2 6 20 7.9 20 10.2c0 3.4-2.9 6.3-8 9.8z" : "M12 3.8l2.4 5.1 5.6.6-4.2 3.8 1.2 5.5L12 16l-5 2.8 1.2-5.5L4 9.5l5.6-.6z"}
          />
        )}
      </g>
      {face && <BoatFace face={face} x={x} y={y + seat + 7.5} />}
    </svg>
  );
}

/** The little face, always upright: happy, ">_<" when it can't go there, "x x" once it sank. */
function BoatFace({ face, x, y }) {
  return (
    <g className="pb-boat__face" transform={`translate(${x} ${y})`}>
      {face === "sunk" ? (
        <path d="M-7.5 -3l3 3m0 -3l-3 3M4.5 -3l3 3m0 -3l-3 3" />
      ) : face === "oops" ? (
        <path d="M-8 -3.5l3.2 2.3l-3.2 2.3M8 -3.5l-3.2 2.3l3.2 2.3M-2.2 3.2q2.2 -1.6 4.4 0" />
      ) : (
        <>
          <circle cx="-5.5" cy="-1.2" r="1.7" />
          <circle cx="5.5" cy="-1.2" r="1.7" />
          <path d="M-2.4 2q2.4 2.4 4.8 0" />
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
/** The same for a boat itself, which glides: moved by `transform`, one square being a share of its own size. */
export function boatPlace(boat, len, size, float) {
  const { width, height } = boatBox(boat, len, size);
  const [wide, tall] = boat.dir === "v" ? [1, len] : [len, 1];
  return { width, height, transform: float ? `translate(${float.x}px, ${float.y}px)` : `translate(${((boat.at % size) * 100) / wide}%, ${(Math.floor(boat.at / size) * 100) / tall}%)` };
}
export const cellBox = (at, size) => boatBox({ at, dir: "h" }, 1, size);

/** A pebble that landed: a splash ring on water, a little bonk on a boat. */
export function Mark({ shot, size, fresh, onSunk }) {
  return (
    <span className="pb-mark" data-kind={shot.hit ? "hit" : "miss"} data-fresh={fresh || undefined} data-sunk={onSunk || undefined} style={cellBox(shot.at, size)} aria-hidden="true">
      {shot.hit ? (
        <svg className="pb-mark__star" viewBox="0 0 40 40">
          <path d="M20 2l4.4 9.6L34 6.4l-2.6 10 7.6 4.8-8.6 4 3 10-9.4-4.4L20 39l-4.2-8.4-9.6 4.6 3-10.2-8-4.2 7.8-4.6L6.2 6.4l9.5 5z" />
          <circle cx="20" cy="20.5" r="5" />
        </svg>
      ) : (
        <span className="pb-mark__dot" />
      )}
    </span>
  );
}

/** The splash, hit or sinking that plays once where a pebble lands. */
export function Splash({ at, size, kind }) {
  return (
    <span className="pb-splash" data-kind={kind} style={cellBox(at, size)} aria-hidden="true">
      <span className="pb-splash__ring" />
      <span className="pb-splash__ring pb-splash__ring--late" />
      {[0, 1, 2, 3, 4].map((i) => (
        <span key={i} className="pb-splash__drop" style={{ "--i": i }} />
      ))}
      {kind !== "miss" && <span className="pb-splash__bonk" />}
    </span>
  );
}

/** Two pads and a flower at the edge, and a long ripple or two. */
function LilyPads() {
  return (
    <svg className="pb-pond__lilies" viewBox="0 0 100 100" aria-hidden="true">
      <path className="pb-ripple" d="M12 30c7-3 13 3 20 0M58 14c6-2.5 11 2.5 17 0M64 66c7-3 13 3 20 0M20 78c5-2 9 2 14 0" />
      <g className="pb-lily">
        <path d="M4 97a9 9 0 1 1 8.5-6.5L4 88z" />
        <path d="M18 99a5 5 0 1 1 3.8-7.8L17.5 95z" />
        <path d="M97 4a7 7 0 1 1-7.4-1.200L94 7z" />
      </g>
      <g className="pb-lily__flower" transform="translate(5.5 90)">
        <path d="M0 0C-3.5-1-4.5-4-3-5.5-1 -5 0-3 0 0M0 0C3.5-1 4.5-4 3-5.5 1-5 0-3 0 0M0 0C-1.8-2.5-1.5-5.5 0-7 1.5-5.5 1.8-2.5 0 0" />
      </g>
    </svg>
  );
}

/**
 * The pond itself. `boats` are { boat, len, i, sunk?, reveal?, lifted? } and `shots` the pebbles on
 * it. Children draw on top (aim rings, splashes, the boat being dragged).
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
      {/* The aimed row and column: seen on every side of the finger. */}
      {cross != null && (
        <span className="pb-cross" style={{ "--row": Math.floor(cross / size), "--col": cross % size }} aria-hidden="true">
          <i />
          <i />
        </span>
      )}
      {boats.map(({ boat, len, i, sunk, reveal, lifted, invalid, face, float, hop, wobble }) => (
        <span
          key={`boat-${i}`}
          className="pb-boat"
          data-i={i}
          data-dir={boat.dir}
          data-hop={hop || undefined}
          data-wobble={wobble || undefined}
          data-sunk={sunk || undefined}
          data-reveal={reveal || undefined}
          data-lifted={lifted || undefined}
          data-invalid={invalid || undefined}
          style={{ ...boatPlace(boat, len, size, float), "--len": len, "--i": i }}
        >
          <PaperBoat len={len} dir={boat.dir} face={face ?? (sunk ? "sunk" : "happy")} mark={owner} />
          {sunk && (
            <span className="pb-bubbles" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
        </span>
      ))}
      {shots.map((shot) => (hide?.has(shot.at) ? null : <Mark key={`shot-${shot.at}`} shot={shot} size={size} fresh={shot.fresh} onSunk={sunkCells.has(shot.at)} />))}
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
