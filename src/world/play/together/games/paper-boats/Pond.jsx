import { forwardRef, memo, useLayoutEffect, useRef } from "react";
import { boatCells } from "../../../../../../shared/duo/paper-boats.js";
import { Painted, usePicture } from "../../../games/_solo/paint.jsx";
import { night } from "../_tables/parts.jsx";
import { Flag, Green, Water } from "./Garden.jsx";
import { BoatArt, CrownArt, DropArt, RingArt, StarArt, StoneArt, boatFrame, faceAt } from "./pond-art.jsx";
import { crown } from "./water.js";

// One pond: the water and its grid in a ring of stones, any boats on it, the pebbles that landed, and whatever is
// happening right now (an aim ring, a splash). Boats and marks are placed in pond units, so the
// same pond draws big (the one you're playing on) or small (the other one, in the corner). (pond-art.jsx draws what's in it.)
const FREE = { width: null, height: null };

/**
 * A folded paper boat, `len` squares long, in its captain's colour: its hull with their print, a sail with their mark on it, and a
 * little face that's always the right way up. `small`: one of a row that's only counted.
 */
export const PaperBoat = memo(function PaperBoat({ len, dir = "h", face = "happy", owner, mark = true, small = false }) {
  const up = dir === "v", box = boatFrame(len, up), [wide, tall] = up ? [40, len * 40] : [len * 40, 40], [x, y, k] = faceAt(len, up);
  const place = { left: `${(box[0] / wide) * 100}%`, top: `${(box[1] / tall) * 100}%`, width: `${(box[2] / wide) * 100}%`, height: `${(box[3] / tall) * 100}%` };
  return (
    <span className="pb-boat__art" aria-hidden="true">
      <i className="pb-boat__shade" />
      <span className="pb-boat__top">
        <Painted now id={`pb:boat:${len}:${up}:${owner}:${mark}`} box={box} width={box[2] * (small ? 0.4 : 1.5)} style={place}><BoatArt len={len} up={up} owner={owner} mark={mark} /></Painted>
        {face && <svg style={place} viewBox={box.join(" ")} preserveAspectRatio="none"><BoatFace face={face} x={x} y={y} k={k} /></svg>}
      </span>
    </span>
  );
});

/** The little face, always upright: happy, an "o" up in the air, ">_<" when it can't go there or was hit, "x x" once it sank. */
function BoatFace({ face, x, y, k = 1 }) {
  return (
    <g className="pb-boat__face" transform={`translate(${x} ${y}) scale(${k})`}>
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
export const Star = memo(function Star() {
  return <Painted now id="pb:star" box={[0, 0, 40, 40]} width={48} className="pb-star" style={FREE}><StarArt /></Painted>;
});
/** Only water: the pebble lies there, rings round it (`dry`: just the pebble). */
export const Stone = memo(function Stone({ dry = false }) {
  const dark = night();
  return <Painted now id={`pb:stone:${dry}:${dark}`} box={dry ? [7, 7, 28, 28] : [0, 0, 40, 40]} width={48} className="pb-stone" style={FREE}><StoneArt wet={!dry} dark={dark} /></Painted>;
});
/** A pebble that landed: a stone on the ground of the pond, a little star on a boat. */
export function Mark({ shot, size, onSunk }) {
  return (
    <span className="pb-mark" data-kind={shot.hit ? "hit" : "miss"} data-sunk={onSunk || undefined} style={cellBox(shot.at, size)} aria-hidden="true">
      {shot.hit ? <Star /> : <Stone />}
    </span>
  );
}

// What a splash is made of. (`useSplashes`: painted before the first pebble flies.)
const RING = ["pb:ring", <RingArt key="r" />, [0, 0, 100, 100], 60], CROWN = ["pb:crown", <CrownArt key="c" />, [0, 0, 60, 60], 48], DROP = ["pb:drop", <DropArt key="d" />, [0, 0, 20, 20], 12];
const part = ([id, art, box, width]) => memo(() => <Painted now id={id} box={box} width={width} style={FREE}>{art}</Painted>);
const [Ring, Crown, Drop] = [RING, CROWN, DROP].map(part);
function useSplashes() {
  usePicture(...RING);
  usePicture(...CROWN);
  usePicture(...DROP);
  usePicture("pb:star", <StarArt />, [0, 0, 40, 40], 48);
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
      <span className="pb-splash__ring"><Ring /></span>
      <span className="pb-splash__ring pb-splash__ring--late"><Ring /></span>
      {kind === "miss" && <span className="pb-splash__plop"><Crown /></span>}
      {(kind === "hit" || kind === "sunk") && (
        <span className="pb-splash__bonk">
          <Star />
        </span>
      )}
      {kind !== "plip" && [0, 1, 2, 3, 4, 5, 6].map((i) => <span key={i} className="pb-splash__drop" data-big={i % 3 === 0 || undefined}><Drop /></span>)}
    </span>
  );
}

/** A long ripple or two, never quite still. */
const Ripples = () => (
  <svg className="pb-pond__ripples" viewBox="0 0 100 100" aria-hidden="true">
    <path className="pb-ripple" d="M12 30c7-3 13 3 20 0M58 14c6-2.500 11 2.500 17 0M64 66c7-3 13 3 20 0M20 78c5-2 9 2 14 0M15 31.600c4-1.400 8 1.400 12 0M67 67.600c4-1.400 8 1.400 12 0" />
  </svg>
);

/**
 * The pond itself. `boats` are { boat, len, i, sunk?, reveal?, lifted?, face?, hop? } and `shots` the pebbles on
 * it; `theirs`: by evening light. Children draw on top (aim rings, splashes). What moves a boat is its `translate`, `rotate` and `scale` (motion.js).
 */
export const Pond = forwardRef(function Pond({ size, boats = [], shots = [], hide, owner, theirs = false, cross = null, className = "", children, label, ...rest }, ref) {
  useSplashes();
  // Pebbles on a boat that went down shrink to little dents, so its face still shows.
  const sunkCells = new Set(boats.filter((entry) => entry.sunk).flatMap((entry) => boatCells(entry.boat, entry.len, size) ?? []));
  return (
    <div ref={ref} className={`pb-pond ${className}`} style={{ "--n": size }} data-owner={owner} aria-label={label} {...rest}>
      <div className="pb-pond__water" aria-hidden="true" />
      <Water theirs={theirs} />
      <Ripples />
      <div className="pb-pond__grid" aria-hidden="true" />
      <Green theirs={theirs} />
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
          <PaperBoat len={len} dir={boat.dir} face={face ?? (sunk ? "sunk" : "happy")} owner={owner} />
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
