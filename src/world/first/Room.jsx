// The little room they move into (the head of "moving in"): it starts nearly bare, and each first of theirs puts one thing where only
// its outline was, and lights one lamp on the string. What moves does so by transform and opacity alone, each thing on its own sheet.
import { useEffect, useRef } from "react";
import { skyNow } from "../pet/Room.jsx";
import { aboutOf } from "./about.js";
import { BoxBack, BoxFront, BoxShut, Edge, HEART, THINGS, Thing } from "./things.jsx";

/** The room's own measure: everything in it is placed in these. */
export const ROOM = [360, 296];
const pct = (v, of) => `${Math.round((v / of) * 1e4) / 100}%`;
export const placed = ([left, top, width], tall) => ({ left: pct(left, ROOM[0]), top: pct(top, ROOM[1]), width: pct(width, ROOM[0]), ...(tall ? { height: pct(tall, ROOM[1]) } : {}) });

// ---------- what's there from the start ----------

const Sky = ({ sky }) => (
  <>
    <rect x="137" y="40" width="86" height="76" rx="8" className={`fs-sky fs-sky--${sky}`} />
    {sky === "day" && (
      <>
        <circle cx="202" cy="59" r="8.500" fill="#ffd66e" />
        <path d="M144 84c1-7 10-9 13.500-3.500 5.500-4.500 13.500-1 13.500 5.500 5.500-1 9 3.500 8 8h-34.500c-2.500-3-2.500-8-.5-10Z" fill="#fff" />
        <path d="M184 78c1.200-4 7-4.600 8.600-1.200 4-1.200 6.900 1.200 6.900 4.200H184Z" fill="#fff" opacity=".85" />
      </>
    )}
    {sky === "dusk" && (
      <>
        <circle cx="181" cy="98" r="13" fill="#ffcf7a" />
        <path d="M137 97c16-6 28 3 43-1s24-2 43 0v12a8 8 0 0 1-8 8h-70a8 8 0 0 1-8-8Z" fill="#c9739b" />
        <path d="M144 62h19M184 55h21M166 71h24" stroke="#fff3df" strokeWidth="3" strokeLinecap="round" opacity=".7" />
      </>
    )}
    {sky === "night" && (
      <>
        <path d="M202 50a12 12 0 1 0 8.500 18 10 10 0 0 1-8.500-18Z" fill="#ffe9a8" />
        <path d="m155 56 1.500 3.600 3.600 1.500-3.600 1.500-1.500 3.600-1.500-3.600-3.600-1.500 3.600-1.500ZM166 90l1.100 2.700 2.700 1.100-2.700 1.100-1.100 2.700-1.100-2.700-2.700-1.100 2.700-1.100ZM207 94l1 2.400 2.400 1-2.400 1-1 2.400-1-2.400-2.400-1 2.400-1Z" fill="#fff6da" />
        <circle cx="149" cy="80" r="1.400" fill="#fff6da" />
        <circle cx="174" cy="68" r="1.400" fill="#fff6da" />
      </>
    )}
  </>
);

const Base = ({ sky }) => (
  <svg className="fs-room__base" viewBox="0 0 360 296" aria-hidden="true" focusable="false" strokeLinejoin="round" strokeLinecap="round">
    {/* the paper: little hearts in rows */}
    {Array.from({ length: 8 }, (_, row) =>
      Array.from({ length: 11 }, (_, i) => <path key={`${row}.${i}`} d={HEART} className="fs-paper" transform={`translate(${16 + i * 34 + (row % 2) * 17} ${36 + row * 22}) scale(.42)`} />),
    )}
    {/* the window, its curtains, the sill */}
    <Sky sky={sky} />
    {sky !== "night" && (
      <g className="fs-night">
        <Sky sky="night" />
      </g>
    )}
    <path d="M180 40v76M137 78h86" className="fs-wood-line" strokeWidth="4.500" />
    <rect x="137" y="40" width="86" height="76" rx="8" fill="none" className="fs-wood-line" strokeWidth="6" />
    <rect x="134" y="37" width="92" height="82" rx="10" fill="none" className="fs-wood-edge" strokeWidth="1.300" />
    <path d="M130 38c-1 26 1 50-4 78 12-3 21-19 24-42 2.500-17 6.500-25 7-36Z" className="fs-cloth" />
    <path d="M230 38c1 26-1 50 4 78-12-3-21-19-24-42-2.500-17-6.500-25-7-36Z" className="fs-cloth" />
    <path d="M137 41c-.5 24 0 44-4.500 65M145 41c-.5 16-1.500 32-6.500 47M223 41c.5 24 0 44 4.500 65M215 41c.5 16 1.500 32 6.500 47" fill="none" className="fs-cloth-fold" strokeWidth="1.300" />
    <rect x="124" y="32" width="112" height="7.500" rx="3.700" className="fs-wood" strokeWidth="1.300" />
    <path d="M128 34.500h60" stroke="#fff" strokeOpacity=".45" strokeWidth="1.400" />
    <rect x="128" y="117" width="104" height="8" rx="3.500" className="fs-wood" strokeWidth="1.300" />
    <path d="M132 119.500h56" stroke="#fff" strokeOpacity=".45" strokeWidth="1.400" />
    {/* the floor, its skirting */}
    <path d="M0 208H360V296H0Z" className="fs-floor" />
    <path d="M0 229H360M0 252H360M0 276H360M58 209v20M172 209v20M286 209v20M112 229v23M232 229v23M330 229v23M40 252v24M160 252v24M268 252v24M96 276v20M210 276v20M318 276v20" className="fs-floor-line" strokeWidth="1.200" />
    <path d="M0 197H360V209H0Z" className="fs-skirt" />
    <path d="M0 197.600H360" stroke="#fff" strokeOpacity=".5" strokeWidth="1.400" />
    <path d="M0 209H360" className="fs-floor-line" strokeWidth="1.600" />
    {/* the shelf */}
    <path d="M251 134v14c0 1.500-4 1.500-4 0v-14ZM251 145c7-1 11-5 12-11h-3.500c-1 4-4 7-8.500 7.500ZM331 134v14c0 1.500 4 1.500 4 0v-14ZM331 145c-7-1-11-5-12-11h3.500c1 4 4 7 8.500 7.500Z" className="fs-wood" strokeWidth="1.200" />
    <rect x="234" y="128.500" width="114" height="7" rx="3" className="fs-wood" strokeWidth="1.400" />
    <path d="M238 130.800h70" stroke="#fff" strokeOpacity=".45" strokeWidth="1.300" />
    {/* the rug */}
    <path d="M92 253h-9M90 247l-8-2.500M90 259l-8 2.500M268 253h9M270 247l8-2.500M270 259l8 2.500" className="fs-rug-fringe" strokeWidth="2.200" />
    <ellipse cx="180" cy="254.500" rx="92" ry="23" className="fs-rug-c" />
    <ellipse cx="180" cy="253" rx="92" ry="22.500" className="fs-rug-a" />
    <ellipse cx="180" cy="253" rx="81" ry="18.600" fill="none" className="fs-rug-stitch" strokeWidth="2" strokeDasharray="6.500 5" />
    <ellipse cx="180" cy="253" rx="66" ry="14" className="fs-rug-b" />
    {/* a low cupboard on the left */}
    <ellipse cx="53" cy="246" rx="44" ry="4" className="fs-dark" />
    <path d="M20 236v9M86 236v9" className="fs-wood-dark-line" strokeWidth="5" />
    <path d="M10 201h84a3 3 0 0 1 3 3v31a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3v-31a3 3 0 0 1 3-3Z" className="fs-wood" strokeWidth="1.600" />
    <path d="M12 209h37v24H12zM55 209h37v24H55z" className="fs-wood-in" strokeWidth="1.100" />
    <path d="M10 203.400h64" stroke="#fff" strokeOpacity=".5" strokeWidth="1.500" />
    <circle cx="44.500" cy="221" r="2.300" className="fs-brass" strokeWidth="1" />
    <circle cx="59.500" cy="221" r="2.300" className="fs-brass" strokeWidth="1" />
    {/* a little round table on the right */}
    <ellipse cx="313" cy="243" rx="27" ry="4" className="fs-dark" />
    <path d="M312 190v44M300 242c1-6 5-8 12-8s11 2 12 8" fill="none" className="fs-wood-dark-line" strokeWidth="6" />
    <path d="M312 190v44M300 242c1-6 5-8 12-8s11 2 12 8" fill="none" className="fs-wood-line" strokeWidth="3.600" />
    <rect x="270" y="186" width="84" height="8" rx="4" className="fs-wood" strokeWidth="1.500" />
    <path d="M275 188.600h48" stroke="#fff" strokeOpacity=".5" strokeWidth="1.400" />
  </svg>
);

/** The sofa for two: its own sheet, since they sit between its back and its front at the end. */
const SofaBack = () => (
  <svg className="fs-room__sofa" viewBox="108 138 150 104" aria-hidden="true" focusable="false" strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="183" cy="238" rx="70" ry="4" className="fs-dark" />
    <path d="M130 232v6M236 232v6" className="fs-wood-dark-line" strokeWidth="5.500" />
    <path d="M128 222v-52c0-14 8-22 21-22 13 0 20-6 34-6s21 6 34 6c13 0 21 8 21 22v52Z" className="fs-sofa" strokeWidth="1.700" />
    <path d="M237 222v-52c0-13-7-20.500-18-21.800 5 16 4 46-4 73.800Z" className="fs-sofa-side" />
    <path d="M183 143v56M150 149.500c-9 1-16 7-16.500 18" fill="none" className="fs-sofa-line" strokeWidth="1.300" />
    <path d="M136 166c1-7 5.500-11.500 12.500-13" fill="none" className="fs-sofa-lit" strokeWidth="2.400" />
    <path d="M158 168v.1M208 168v.1" className="fs-sofa-line" strokeWidth="4" />
  </svg>
);
const SofaFront = () => (
  <svg className="fs-room__sofa" viewBox="108 138 150 104" aria-hidden="true" focusable="false" strokeLinejoin="round" strokeLinecap="round">
    <path d="M131 201c0-5 3-7 8-7h41.500v20H131ZM235 201c0-5-3-7-8-7h-41.500v20H235Z" className="fs-sofa-seat" strokeWidth="1.500" />
    <path d="M136 199.500c1-1.800 2.600-2.400 5-2.400h20M191 197.100h17" fill="none" className="fs-sofa-lit" strokeWidth="1.800" />
    <path d="M124 212h118v20a3 3 0 0 1-3 3H127a3 3 0 0 1-3-3Z" className="fs-sofa" strokeWidth="1.700" />
    <path d="M241.200 213v19a2.200 2.200 0 0 1-2.200 2.200h-22c6-6 8-13 7.500-21.200Z" className="fs-sofa-side" />
    <path d="M114 190c0-9 5-14 11.500-14S137 181 137 190v42a3 3 0 0 1-3 3h-17a3 3 0 0 1-3-3ZM252 190c0-9-5-14-11.500-14S229 181 229 190v42a3 3 0 0 0 3 3h17a3 3 0 0 0 3-3Z" className="fs-sofa" strokeWidth="1.700" />
    <path d="M251.200 190v42a2.200 2.200 0 0 1-2.200 2.200h-7c3.500-14 4-33 .5-56.700 5.200.8 8.700 5.500 8.700 12.500Z" className="fs-sofa-side" />
    <path d="M118 196v-5c0-5.500 2.500-9 6.500-10M233 196v-5c0-5.500 2.500-9 6.500-10" fill="none" className="fs-sofa-lit" strokeWidth="2" />
  </svg>
);

/** The string of little lamps, one for every step, from hook to hook. */
function Lamps({ many, lit }) {
  const sag = (t) => 9 + Math.sin(Math.PI * ((t * 3) % 1)) * 9;
  const wire = Array.from({ length: 49 }, (_, i) => [i * 7.500, sag(i / 48)]);
  const spots = Array.from({ length: many }, (_, i) => (i + 0.5) / many).map((t) => [t * 360, sag(t)]);
  return (
    <span className="fs-lamps" aria-hidden="true">
      <svg viewBox="0 0 360 40" focusable="false">
        <path d={`M${wire.map(([x, y]) => `${x} ${Math.round(y * 10) / 10}`).join("L")}`} className="fs-wire" />
        {[0, 120, 240, 360].map((x) => (
          <circle key={x} cx={x} cy="8" r="2.600" className="fs-brass" strokeWidth="1" />
        ))}
        {spots.map(([x, y], i) => (
          <g key={i} transform={`translate(${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10})`}>
            <path d="M0 4C-5 7.500-5.500 15 0 18 5.500 15 5 7.500 0 4Z" className="fs-lamp" />
            <path d="M-2.300 0h4.600v4.500h-4.600z" className="fs-lamp__cap" />
          </g>
        ))}
      </svg>
      {spots.map(([x, y], i) => (
        <i key={i} className="fs-glow" data-on={i < lit || undefined} style={{ left: pct(x, 360), top: pct(y + 11, 40), "--fs-i": i }}>
          <svg viewBox="-14 -14 28 28" focusable="false">
            <path d="M0-7C-5-3.500-5.500 4 0 7 5.500 4 5-3.500 0-7Z" fill="#ffd978" stroke="#c98a2b" strokeWidth="1.100" />
            <path d="M-2-2.500c-.8 1.600-.9 3.300-.3 4.800" fill="none" stroke="#fffbe6" strokeWidth="1.500" strokeLinecap="round" />
          </svg>
        </i>
      ))}
    </span>
  );
}

/** Whoever moved in, asleep in the basket: drawn by the pet's own hand (pet/body/still.js), which is fetched only then. */
function PetIn({ breed }) {
  const canvas = useRef(null);
  useEffect(() => {
    let live = true;
    import("../pet/body/still.js").then(({ drawStill }) => live && canvas.current && drawStill(canvas.current, { breed, pose: "curl", width: 92, tall: 60, scale: 0.56, sleeps: true, at: [46, 56] })).catch(() => {});
    return () => {
      live = false;
    };
  }, [breed]);
  return <canvas ref={canvas} className="fs-pet" aria-hidden="true" />;
}

// ---------- the things of it ----------

/** Where each box's opening is (first.css, .fs-crate), and a thing's way from there to its own spot, in hundredths of the room's width. */
const OPENINGS = [[312, 238], [256, 241], [308, 207]];
const wayOf = ({ at: [left, top, width], box }, [x, y]) => {
  const [cx, cy] = [left + width / 2, top + (width * box[1]) / box[0] / 2];
  const [dx, dy] = [x - cx, y - cy];
  const peak = Math.max(Math.min(0, dy) - 44, 40 - cy);
  return Object.fromEntries([["--fs-dx", dx], ["--fs-dy", dy], ["--fs-peak", Math.min(peak, dy)]].map(([name, v]) => [name, `${Math.round((v / 3.6) * 10) / 10}cqw`]));
};
/** What hangs swings a little when it's there; what stands gives a little. */
const HANGS = ["name", "draw", "began", "kiss", "key"];

/** What bursts out around a thing as it arrives. */
const Burst = () => (
  <svg className="fs-burst" viewBox="-40 -40 80 80" focusable="false">
    {[-64, -20, 24, 68, 200, 248, 292, 156].map((turn, i) => (
      <g key={turn} transform={`rotate(${turn})`}>
        <g className="fs-burst__one" data-heart={i % 3 === 1 || undefined}>
          {i % 3 === 1 ? <path d={HEART} transform={`translate(0 -18) rotate(${-turn}) scale(.62)`} /> : <path d="M0-15v-6" />}
        </g>
      </g>
    ))}
  </svg>
);

/** A face in a round frame: the picture, or the first letter of the name. */
const Face = ({ of, side }) => <span className="fs-face" data-side={side}>{of?.picture ? <img src={of.picture} alt="" /> : <b>{(of?.name || "·").slice(0, 1).toLowerCase()}</b>}</span>;

/**
 * `list`: the steps (steps.js listOf); `fresh`: those that come in while one looks: they drop onto their spot as they turn done;
 * `home`: everything is done and the two of them are in (`children`: who sits on the sofa); `boxes`: [{ key, state: "open" | "shut" | "gone" }].
 */
export default function Room({ list, facts, me, partner, fresh = [], home = false, boxes = [], onPick, children }) {
  const lit = list.filter((step) => step.done).length;
  const sky = skyNow();
  const has = new Map(list.map((step) => [step.key, step]));
  const thing = (key) => {
    const step = has.get(key);
    if (!step) return null;
    const { at, box } = THINGS[key];
    const comes = fresh.includes(key);
    const about = aboutOf(key, facts);
    const from = comes ? OPENINGS[Math.max(0, boxes.findIndex((one) => one.key === step.group)) % OPENINGS.length] : null;
    return (
      <span key={key} className="fs-spot" data-thing={key} data-done={step.done || undefined} data-comes={comes || undefined} data-hangs={HANGS.includes(key) || undefined} style={{ ...placed(at), aspectRatio: `${box[0]} / ${box[1]}`, ...(from ? wayOf(THINGS[key], from) : {}) }} onClick={onPick ? () => onPick(step) : undefined}>
        {(!step.done || comes) && <Edge of={key} />}
        {step.done && comes && <Burst />}
        {step.done && (
          <span className="fs-spot__fly">
            <span className="fs-spot__in">
              <span className="fs-spot__it">
                {key === "pet" ? (
                  <>
                    <Thing of="pet" part="back" />
                    {facts?.pet && <PetIn breed={facts.pet.breed} />}
                    <Thing of="pet" part="front" />
                  </>
                ) : (
                  <Thing of={key} about={about} />
                )}
                {key === "name" && (
                  <>
                    <Face of={me} side="mine" />
                    <Face of={partner} side="theirs" />
                  </>
                )}
              </span>
            </span>
          </span>
        )}
      </span>
    );
  };
  return (
    <div className="fs-room" data-home={home || undefined} data-sky={sky} aria-hidden="true">
      <Base sky={sky} />
      {["name", "draw", "began", "kiss", "key", "photo", "note", "song"].map(thing)}
      <SofaBack />
      {children}
      <SofaFront />
      {["feel", "words", "question", "ask", "pet"].map(thing)}
      {boxes.map(({ key, state }, i) => (
        <span key={key} className="fs-crate" data-n={i} data-state={state}>
          {state === "shut" ? (
            <BoxShut />
          ) : (
            <>
              <BoxBack />
              <BoxFront />
            </>
          )}
        </span>
      ))}
      <i className="fs-evening" />
      <Lamps many={list.length} lit={lit} />
    </div>
  );
}
