import { forwardRef } from "react";
import { boatCells } from "../../../../../../shared/duo/paper-boats.js";

// One pond: the water and its grid, any boats on it, the pebbles that landed, and whatever is
// happening right now (an aim ring, a splash). Boats and marks are placed in pond units, so the
// same pond draws big (the one you're playing on) or small (the other one, in the corner).

/**
 * A folded paper boat, `len` squares long: lying across the pond it's seen from the side (a hull and
 * a white sail, two sails on the longest); standing up the pond it's seen from above (StandingBoat).
 */
export function PaperBoat({ len, dir = "h", face = "happy" }) {
  if (dir === "v") return <StandingBoat len={len} face={face} />;
  const W = len * 40;
  const mid = W / 2;
  const sails = len >= 4 ? [W * 0.31, W * 0.69] : [mid];
  const half = len >= 4 ? 17 : Math.min(20, 8 + len * 4);
  const shape = (
    <>
      {sails.map((cx) => (
        <g key={cx} className="pb-boat__sail">
          <path className="pb-boat__sail-face" d={`M${cx - half} 21 L${cx} 3 L${cx + half} 21 Z`} />
          <path className="pb-boat__sail-shade" d={`M${cx} 3 L${cx + half} 21 H${cx} Z`} />
          <path className="pb-boat__crease" d={`M${cx} 4.5 V20.5`} />
          <path className="pb-boat__sail-line" d={`M${cx - half} 21 L${cx} 3 L${cx + half} 21`} />
        </g>
      ))}
      <path className="pb-boat__hull" d={`M2.5 20.5 H${W - 2.5} L${W - 10} 36.5 H10 Z`} />
      <path className="pb-boat__rim" d={`M4 21.8 H${W - 4} L${W - 5.6} 24.6 H5.6 Z`} />
      <path className="pb-boat__crease" d={`M10 36.5 L${mid - 4} 22 M${W - 10} 36.5 L${mid + 4} 22`} />
    </>
  );
  return (
    <svg className="pb-boat__art" viewBox={`0 0 ${W} 40`} preserveAspectRatio="none" aria-hidden="true">
      {shape}
      {face && <BoatFace face={face} x={mid} y={29} />}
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

/**
 * A boat standing up the pond, seen from above: a hull that fills its column, pointed at both ends,
 * with the white sail lying flat on it, pointing to the bow, and the face in the middle.
 */
function StandingBoat({ len, face }) {
  const H = len * 40;
  const mid = H / 2;
  const base = mid - 7;
  const apex = Math.max(7, base - 22);
  return (
    <svg className="pb-boat__art" viewBox={`0 0 40 ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <path className="pb-boat__hull" d={`M20 1.5 L36.5 12 V${H - 12} L20 ${H - 1.5} L3.5 ${H - 12} V12 Z`} />
      <path className="pb-boat__crease" d={`M3.5 12 L20 ${base} L36.5 12 M3.5 ${H - 12} L20 ${H - 9} L36.5 ${H - 12} M20 ${base} V${H - 9}`} />
      <g className="pb-boat__sail">
        <path className="pb-boat__sail-face" d={`M20 ${apex} L31 ${base} H9 Z`} />
        <path className="pb-boat__sail-shade" d={`M20 ${apex} L31 ${base} H20 Z`} />
        <path className="pb-boat__sail-line" d={`M20 ${apex} L31 ${base} H9 Z`} />
      </g>
      {face && <BoatFace face={face} x={20} y={mid + 5} />}
    </svg>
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

/** A pebble that landed: a splash ring on water, a little bonk on a boat. */
export function Mark({ shot, size, fresh, onSunk }) {
  return (
    <span className="pb-mark" data-kind={shot.hit ? "hit" : "miss"} data-fresh={fresh || undefined} data-sunk={onSunk || undefined} style={cellBox(shot.at, size)} aria-hidden="true">
      <span className="pb-mark__dot" />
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

function LilyPads() {
  return (
    <svg className="pb-pond__lilies" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <g className="pb-lily">
        <path d="M-2 95 a6.5 6.5 0 1 0 6.5 -6.5 l-0.8 5 z" />
        <path d="M97 -2 a5 5 0 1 0 5 5 l-4.2 -0.7 z" />
      </g>
    </svg>
  );
}

/**
 * The pond itself. `boats` are { boat, len, i, sunk?, reveal?, lifted? } and `shots` the pebbles on
 * it. Children draw on top (aim rings, splashes, the boat being dragged).
 */
export const Pond = forwardRef(function Pond({ size, boats = [], shots = [], hide, owner, className = "", children, label, ...rest }, ref) {
  // Pebbles on a boat that went down shrink to little dents, so its face still shows.
  const sunkCells = new Set(boats.filter((entry) => entry.sunk).flatMap((entry) => boatCells(entry.boat, entry.len, size) ?? []));
  return (
    <div ref={ref} className={`pb-pond ${className}`} style={{ "--n": size }} data-owner={owner} aria-label={label} {...rest}>
      <div className="pb-pond__water" aria-hidden="true">
        <LilyPads />
      </div>
      <div className="pb-pond__grid" aria-hidden="true" />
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
          style={{ ...boatBox(boat, len, size), ...(float ? { left: `${float.x}px`, top: `${float.y}px` } : {}), "--len": len, "--i": i }}
        >
          <PaperBoat len={len} dir={boat.dir} face={face ?? (sunk ? "sunk" : "happy")} />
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
