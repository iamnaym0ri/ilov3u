// The little room they move into (the head of "moving in"): it starts nearly bare, and each first of theirs puts one thing where only
// its outline was, and lights one lamp on the string. It lives (round 15): curtains, clouds, the record, the lamps, their own pet in its
// basket; whatever is touched gives a wobble and says a word, and the next dotted place glows and waits. What moves does so by
// transform and opacity alone, each on a sheet of its own, and rests when it's out of sight.
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { haptic } from "../../lib/native.js";
import { useResting } from "../../shared/resting.js";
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
        <circle cx="202" cy="59" r="8.5" fill="#ffd66e" />
        <path d="M144 84c1-7 10-9 13.5-3.5 5.5-4.5 13.5-1 13.5 5.5 5.5-1 9 3.5 8 8h-34.500c-2.5-3-2.5-8-.5-10Z" fill="#fff" />
        <path d="M184 78c1.2-4 7-4.6 8.6-1.2 4-1.2 6.9 1.2 6.9 4.200H184Z" fill="#fff" opacity=".85" />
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
        <path d="M202 50a12 12 0 1 0 8.5 18 10 10 0 0 1-8.5-18Z" fill="#ffe9a8" />
        <path d="m155 56 1.5 3.6 3.6 1.5-3.6 1.5-1.5 3.6-1.5-3.6-3.6-1.5 3.6-1.500ZM166 90l1.1 2.7 2.7 1.1-2.7 1.1-1.1 2.7-1.1-2.7-2.7-1.1 2.7-1.100ZM207 94l1 2.4 2.4 1-2.4 1-1 2.4-1-2.4-2.4-1 2.4-1Z" fill="#fff6da" />
        <circle cx="149" cy="80" r="1.4" fill="#fff6da" />
        <circle cx="174" cy="68" r="1.4" fill="#fff6da" />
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
    <path d="M180 40v76M137 78h86" className="fs-wood-line" strokeWidth="4.5" />
    <rect x="137" y="40" width="86" height="76" rx="8" fill="none" className="fs-wood-line" strokeWidth="6" />
    <rect x="134" y="37" width="92" height="82" rx="10" fill="none" className="fs-wood-edge" strokeWidth="1.3" />
    <rect x="128" y="117" width="104" height="8" rx="3.5" className="fs-wood" strokeWidth="1.3" />
    <path d="M132 119.500h56" stroke="#fff" strokeOpacity=".45" strokeWidth="1.4" />
    {/* the floor, its skirting */}
    <path d="M0 208H360V296H0Z" className="fs-floor" />
    <path d="M0 229H360M0 252H360M0 276H360M58 209v20M172 209v20M286 209v20M112 229v23M232 229v23M330 229v23M40 252v24M160 252v24M268 252v24M96 276v20M210 276v20M318 276v20" className="fs-floor-line" strokeWidth="1.2" />
    <path d="M0 197H360V209H0Z" className="fs-skirt" />
    <path d="M0 197.600H360" stroke="#fff" strokeOpacity=".5" strokeWidth="1.4" />
    <path d="M0 209H360" className="fs-floor-line" strokeWidth="1.6" />
    {/* the shelf */}
    <path d="M251 134v14c0 1.5-4 1.5-4 0v-14ZM251 145c7-1 11-5 12-11h-3.500c-1 4-4 7-8.5 7.500ZM331 134v14c0 1.5 4 1.5 4 0v-14ZM331 145c-7-1-11-5-12-11h3.500c1 4 4 7 8.5 7.500Z" className="fs-wood" strokeWidth="1.2" />
    <rect x="234" y="128.5" width="114" height="7" rx="3" className="fs-wood" strokeWidth="1.4" />
    <path d="M238 130.800h70" stroke="#fff" strokeOpacity=".45" strokeWidth="1.3" />
    {/* the rug */}
    <path d="M92 253h-9M90 247l-8-2.500M90 259l-8 2.500M268 253h9M270 247l8-2.500M270 259l8 2.5" className="fs-rug-fringe" strokeWidth="2.2" />
    <ellipse cx="180" cy="254.5" rx="92" ry="23" className="fs-rug-c" />
    <ellipse cx="180" cy="253" rx="92" ry="22.5" className="fs-rug-a" />
    <ellipse cx="180" cy="253" rx="81" ry="18.6" fill="none" className="fs-rug-stitch" strokeWidth="2" strokeDasharray="6.5 5" />
    <ellipse cx="180" cy="253" rx="66" ry="14" className="fs-rug-b" />
    {/* a low cupboard on the left */}
    <ellipse cx="53" cy="246" rx="44" ry="4" className="fs-dark" />
    <path d="M20 236v9M86 236v9" className="fs-wood-dark-line" strokeWidth="5" />
    <path d="M10 201h84a3 3 0 0 1 3 3v31a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3v-31a3 3 0 0 1 3-3Z" className="fs-wood" strokeWidth="1.6" />
    <path d="M12 209h37v24H12zM55 209h37v24H55z" className="fs-wood-in" strokeWidth="1.1" />
    <path d="M10 203.400h64" stroke="#fff" strokeOpacity=".5" strokeWidth="1.5" />
    <circle cx="44.5" cy="221" r="2.3" className="fs-brass" strokeWidth="1" />
    <circle cx="59.5" cy="221" r="2.3" className="fs-brass" strokeWidth="1" />
    {/* a little round table on the right */}
    <ellipse cx="313" cy="243" rx="27" ry="4" className="fs-dark" />
    <path d="M312 190v44M300 242c1-6 5-8 12-8s11 2 12 8" fill="none" className="fs-wood-dark-line" strokeWidth="6" />
    <path d="M312 190v44M300 242c1-6 5-8 12-8s11 2 12 8" fill="none" className="fs-wood-line" strokeWidth="3.6" />
    <rect x="270" y="186" width="84" height="8" rx="4" className="fs-wood" strokeWidth="1.5" />
    <path d="M275 188.600h48" stroke="#fff" strokeOpacity=".5" strokeWidth="1.4" />
  </svg>
);

/** Before the window: a cloud or a star that's on its way, and the two curtains, which the air moves. */
const Window = ({ sky }) => (
  <span className="fs-window">
    <span className="fs-window__out">
      {sky === "night" ? (
        <svg viewBox="0 0 86 76" focusable="false" className="fs-falls">
          <path d="M60 10 44 20" stroke="#fff6da" strokeWidth="1.6" strokeLinecap="round" opacity=".7" />
          <circle cx="43.5" cy="20.3" r="1.7" fill="#fff6da" />
        </svg>
      ) : (
        <svg viewBox="0 0 86 76" focusable="false" className="fs-drifts">
          <path d="M8 30c.8-5 7-6.3 9.5-2.5 4-3 9.5-.5 9.5 4 4-.6 6.3 2.5 5.6 5.500H8.500c-1.8-2-1.8-5.5-.5-7Z" fill="#fff" opacity={sky === "dusk" ? 0.55 : 0.95} />
        </svg>
      )}
    </span>
    <svg className="fs-curtain fs-curtain--left" viewBox="124 32 36 88" focusable="false">
      <path d="M130 38c-1 26 1 50-4 78 12-3 21-19 24-42 2.5-17 6.5-25 7-36Z" className="fs-cloth" />
      <path d="M137 41c-.5 24 0 44-4.5 65M145 41c-.5 16-1.5 32-6.5 47" fill="none" className="fs-cloth-fold" strokeWidth="1.3" />
    </svg>
    <svg className="fs-curtain fs-curtain--right" viewBox="200 32 36 88" focusable="false">
      <path d="M230 38c1 26-1 50 4 78-12-3-21-19-24-42-2.5-17-6.5-25-7-36Z" className="fs-cloth" />
      <path d="M223 41c.5 24 0 44 4.5 65M215 41c.5 16 1.5 32 6.5 47" fill="none" className="fs-cloth-fold" strokeWidth="1.3" />
    </svg>
    <svg className="fs-rod" viewBox="122 30 116 12" focusable="false">
      <rect x="124" y="32" width="112" height="7.5" rx="3.7" className="fs-wood" strokeWidth="1.3" />
      <path d="M128 34.500h60" stroke="#fff" strokeOpacity=".45" strokeWidth="1.4" />
    </svg>
  </span>
);

/** The sofa for two: its own sheet, since they sit between its back and its front at the end. */
const SofaBack = () => (
  <svg className="fs-room__sofa" viewBox="108 138 150 104" aria-hidden="true" focusable="false" strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx="183" cy="238" rx="70" ry="4" className="fs-dark" />
    <path d="M130 232v6M236 232v6" className="fs-wood-dark-line" strokeWidth="5.5" />
    <path d="M128 222v-52c0-14 8-22 21-22 13 0 20-6 34-6s21 6 34 6c13 0 21 8 21 22v52Z" className="fs-sofa" strokeWidth="1.7" />
    <path d="M237 222v-52c0-13-7-20.5-18-21.8 5 16 4 46-4 73.800Z" className="fs-sofa-side" />
    <path d="M183 143v56M150 149.500c-9 1-16 7-16.5 18" fill="none" className="fs-sofa-line" strokeWidth="1.3" />
    <path d="M136 166c1-7 5.5-11.5 12.5-13" fill="none" className="fs-sofa-lit" strokeWidth="2.4" />
    <path d="M158 168v.1M208 168v.1" className="fs-sofa-line" strokeWidth="4" />
  </svg>
);
const SofaFront = () => (
  <svg className="fs-room__sofa" viewBox="108 138 150 104" aria-hidden="true" focusable="false" strokeLinejoin="round" strokeLinecap="round">
    <path d="M131 201c0-5 3-7 8-7h41.500v20H131ZM235 201c0-5-3-7-8-7h-41.500v20H235Z" className="fs-sofa-seat" strokeWidth="1.5" />
    <path d="M136 199.500c1-1.8 2.6-2.4 5-2.400h20M191 197.100h17" fill="none" className="fs-sofa-lit" strokeWidth="1.8" />
    <path d="M124 212h118v20a3 3 0 0 1-3 3H127a3 3 0 0 1-3-3Z" className="fs-sofa" strokeWidth="1.7" />
    <path d="M241.2 213v19a2.2 2.2 0 0 1-2.2 2.200h-22c6-6 8-13 7.5-21.200Z" className="fs-sofa-side" />
    <path d="M114 190c0-9 5-14 11.5-14S137 181 137 190v42a3 3 0 0 1-3 3h-17a3 3 0 0 1-3-3ZM252 190c0-9-5-14-11.5-14S229 181 229 190v42a3 3 0 0 0 3 3h17a3 3 0 0 0 3-3Z" className="fs-sofa" strokeWidth="1.7" />
    <path d="M251.2 190v42a2.2 2.2 0 0 1-2.2 2.200h-7c3.5-14 4-33 .5-56.7 5.2.8 8.7 5.5 8.7 12.500Z" className="fs-sofa-side" />
    <path d="M118 196v-5c0-5.5 2.5-9 6.5-10M233 196v-5c0-5.5 2.5-9 6.5-10" fill="none" className="fs-sofa-lit" strokeWidth="2" />
  </svg>
);

/** The string of little lamps, one for every step, from hook to hook. */
function Lamps({ many, lit }) {
  const sag = (t) => 9 + Math.sin(Math.PI * ((t * 3) % 1)) * 9;
  const wire = Array.from({ length: 49 }, (_, i) => [i * 7.5, sag(i / 48)]);
  const spots = Array.from({ length: many }, (_, i) => (i + 0.5) / many).map((t) => [t * 360, sag(t)]);
  return (
    <span className="fs-lamps" aria-hidden="true">
      <svg viewBox="0 0 360 40" focusable="false">
        <path d={`M${wire.map(([x, y]) => `${x} ${Math.round(y * 10) / 10}`).join("L")}`} className="fs-wire" />
        {[0, 120, 240, 360].map((x) => (
          <circle key={x} cx={x} cy="8" r="2.6" className="fs-brass" strokeWidth="1" />
        ))}
        {spots.map(([x, y], i) => (
          <g key={i} transform={`translate(${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10})`}>
            <path d="M0 4C-5 7.5-5.5 15 0 18 5.5 15 5 7.5 0 4Z" className="fs-lamp" />
            <path d="M-2.3 0h4.600v4.500h-4.600z" className="fs-lamp__cap" />
          </g>
        ))}
      </svg>
      {spots.map(([x, y], i) => (
        <i key={i} className="fs-glow" data-on={i < lit || undefined} data-twinkles={i % 4 === 1 || undefined} style={{ left: pct(x, 360), top: pct(y + 11, 40), "--fs-i": i }}>
          <svg viewBox="-14 -14 28 28" focusable="false">
            <path d="M0-7C-5-3.5-5.5 4 0 7 5.5 4 5-3.5 0-7Z" fill="#ffd978" stroke="#c98a2b" strokeWidth="1.1" />
            <path d="M-2-2.500c-.8 1.6-.9 3.3-.3 4.8" fill="none" stroke="#fffbe6" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </i>
      ))}
    </span>
  );
}

/** Whoever moved in, in its basket: the same life as on the pages, small (pet/PetStage.jsx), fetched only then. It gets up, turns round, yawns, and lies down again. */
const Live = lazy(() => import("../pet/PetStage.jsx"));
const PetIn = ({ pet, how }) => (
  <span className="fs-pet">
    <Suspense fallback={null}>
      <Live breed={pet.breed} name={pet.name} collar={pet.collar} how={how} enter="basket" tall={86} scale={0.5} foot={10} />
    </Suspense>
  </span>
);

/** What goes on of itself around a thing once it's there. */
const Alive = ({ of }) => {
  if (of === "song")
    return (
      <>
        <span className="fs-disc">
          <svg viewBox="-23 -23 46 46" focusable="false">
            <path d="M0 0-21 -6A22 22 0 0 1 -14 -17ZM0 0 21 6A22 22 0 0 1 14 17Z" fill="#fff" opacity=".28" />
            <circle r="7.2" fill="#e34a63" stroke="#8c1b38" strokeWidth=".9" />
            <path d="M-4.5-2h5" stroke="#f68c9b" strokeWidth="1.8" strokeLinecap="round" />
            <circle r="1.3" fill="#fff6f2" />
          </svg>
        </span>
        {[0, 1].map((n) => (
          <svg key={n} className="fs-tune" data-n={n} viewBox="0 0 16 20" focusable="false">
            <path d="M5 15.500V4l8-2v11.5" fill="none" stroke="#614a99" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
            <path d="M5 15.500a2.6 2.1 0 1 1-.01 0ZM13 13.500a2.6 2.1 0 1 1-.01 0Z" transform="translate(-2.3 .5)" fill="#9579cd" stroke="#614a99" strokeWidth="1" />
          </svg>
        ))}
      </>
    );
  if (of === "photo") return <i className="fs-flame" />;
  return null;
};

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

/** What a thing says when it's touched: one, then the other. */
const SAYS = {
  name: () => ["hello, you two", "look at you"],
  words: () => ["ring ring", "it’s for you"],
  kiss: () => ["mwah", "one more"],
  feel: () => ["so soft", "come, sit down"],
  note: () => ["read me again", "psst"],
  key: () => ["safe and sound", "clink"],
  began: (f) => [f?.began?.words ?? "the day it began", "what a day"],
  photo: () => ["say cheese", "my favourite"],
  song: (f) => [f?.song?.title ?? "our song", "la la la"],
  pet: (f) => [f?.pet?.name ?? "hello", "home sweet home"],
  question: () => ["ask me something", "a new one tomorrow"],
  draw: () => ["a masterpiece", "this is us"],
  ask: () => ["who knows who best?", "another round?"],
};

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

/** Its word, over it, and never off the edge of the room. */
function Word({ of, words }) {
  const { at, box } = THINGS[of];
  const [x, top] = [at[0] + at[2] / 2, at[1]];
  const under = top < 62;
  return (
    <span className="fs-word" data-under={under || undefined} data-lean={x < 80 ? "left" : x > 280 ? "right" : undefined} style={{ left: pct(x, ROOM[0]), top: pct(under ? top + (at[2] * box[1]) / box[0] : top, ROOM[1]) }}>
      <b>{words}</b>
    </span>
  );
}

/** A face in a round frame: the picture, or the first letter of the name. */
const Face = ({ of, side }) => <span className="fs-face" data-side={side}>{of?.picture ? <img src={of.picture} alt="" /> : <b>{(of?.name || "·").slice(0, 1).toLowerCase()}</b>}</span>;

/**
 * `list`: the steps (steps.js listOf); `next`: the one whose place glows; `pet`, `how`: theirs (pet/usePet.js), if they have one, `awake`: it may come now (it's much to draw: not while the list still grows); `onPick`: a dotted place was tapped; `fresh`: those that come in while one looks: they drop onto their spot as they turn done;
 * `home`: everything is done and the two of them are in (`children`: who sits on the sofa); `boxes`: [{ key, state: "open" | "shut" | "gone" }].
 */
export default function Room({ list, facts, me, partner, pet = null, how = null, next = null, awake = true, fresh = [], home = false, boxes = [], onPick, children }) {
  const room = useRef(null);
  useResting(room);
  const [touched, setTouched] = useState(null); // { key, n, words }
  const turns = useRef({});
  useEffect(() => {
    if (!touched) return undefined;
    const timer = setTimeout(() => setTouched(null), 1900);
    return () => clearTimeout(timer);
  }, [touched]);
  const touch = (step) => {
    if (!step.done) return onPick?.(step);
    const n = (turns.current[step.key] = (turns.current[step.key] ?? 0) + 1);
    haptic("light");
    setTouched({ key: step.key, n, words: SAYS[step.key]?.(facts)[(n - 1) % 2] });
  };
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
      <span key={key} className="fs-spot" data-thing={key} data-done={step.done || undefined} data-comes={comes || undefined} data-hangs={HANGS.includes(key) || undefined} data-next={(!step.done && key === next) || undefined} style={{ ...placed(at), aspectRatio: `${box[0]} / ${box[1]}`, ...(from ? wayOf(THINGS[key], from) : {}) }} onClick={onPick ? () => touch(step) : undefined}>
        {!step.done && key === next && <i className="fs-waits" />}
        {(!step.done || comes) && <Edge of={key} />}
        {step.done && comes && <Burst />}
        {step.done && (
          <span className="fs-spot__fly">
            <span className="fs-spot__in">
              <span className="fs-spot__it" key={touched?.key === key ? touched.n : 0} data-touched={touched?.key === key || undefined}>
                {key === "pet" && pet ? awake && <PetIn pet={pet} how={how} /> : <Thing of={key} about={about} />}
                <Alive of={key} />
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
    <div ref={room} className="fs-room" data-home={home || undefined} data-sky={sky} aria-hidden="true">
      <Base sky={sky} />
      <Window sky={sky} />
      {sky === "day" && !home && <i className="fs-sun" />}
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
      {touched && <Word key={`${touched.key}${touched.n}`} of={touched.key} words={touched.words} />}
    </div>
  );
}
