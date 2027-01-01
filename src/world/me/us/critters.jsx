// The little ones who stand for the two of them: on the road between them, over their days, and wherever the app wants
// a small "you". Each person picks their own (CritterSheet.jsx); it's kept in their sealed card (`critter`).
//
// Round 3: every one is a character of its own (cast.jsx) on one of four skeletons, and all of them can do the same:
// stand (breathe, blink, one habit), walk (a real round of steps for their body), sit, wave, sleep and be glad.
// Going from one to another is always a motion: every part starts from wherever it is at that moment.
import { memo, useEffect, useLayoutEffect, useRef } from "react";
import { CAST, INK, SHELVES, line } from "./cast.jsx";
import { doHabit, habitOf, roleOf, wayFor, wayOf, lidsOf } from "./critterMoves.js";
import { still as calm } from "../../../shared/edit/motion.js";
import { laid } from "../../../shared/layers.jsx";
import { MOVING } from "./moving.js";

export const CRITTERS = Object.freeze(Object.entries(CAST).map(([key, kind]) => ({ key, label: kind.label })));
/** The same, on the sheet's shelves. */
export const CRITTER_SHELVES = SHELVES.map(({ key, label, kinds }) => ({ key, label, kinds: CRITTERS.filter((c) => kinds.includes(c.key)) }));
/** Free for everybody: the ones that were here first. Every other one, new ones too, comes with plus. */
export const FREE_CRITTERS = Object.freeze(["cat", "midnight", "bunny", "bear", "panda", "fox"]);
export const isCritter = (key) => Object.hasOwn(CAST, key ?? "");
/** Round 4 said goodbye to five (the hedgehog came back in round 7). Whoever had one of the others is asked once who comes along
    now (CritterSheet.jsx). */
export const GONE = Object.freeze({ sheep: "sheep", pup: "pup", koala: "koala", frog: "frog" });
export const goneFriend = (card) => (Object.hasOwn(GONE, card?.critter ?? "") ? GONE[card.critter] : null);
/** How someone's little one waits in the picture of the two of them: "sit" or "stand". */
export const stanceOf = (card) => (card?.stance === "stand" ? "stand" : "sit");
/** Someone's own, or the one they start with (never the same as the other's). */
export const critterOf = (card, other = null, first = "cat", second = "bunny") => (isCritter(card?.critter) ? card.critter : other?.critter === first ? second : first);

const WIDE = 100; // the drawing's own width and height
const TALL = 92;
const GROUND = 86;
/** The share of a round of steps that a foot stands on the ground (critters.css says the same). */
const STANDS = { four: 0.62, two: 0.6, hop: 0.46, float: 1 };
/** Seconds for one round of steps of `name`, drawn `size` wide, when the ground goes by at `speed` (in the same unit) a second. */
export const stepTime = (name, size, speed) => ((CAST[name] ?? CAST.cat).stride * (size / WIDE)) / speed;

/** Two beside each other never blink or breathe in step. */
const SEED = Object.fromEntries(Object.keys(CAST).map((key, i) => [key, `${-((i * 1.37) % 5.3).toFixed(2)}s`]));
const part = (o) => ({ transformOrigin: `${o[0]}px ${o[1]}px` });
const r = (n) => Math.round(n * 100) / 100;

/** An upright one's foot: webbed, a boot with a curled toe, a big furry one, a bare one, or a small shoe of its own colour. */
const FEET = {
  web: (x) => `M${x - 2.8} 77L${x - 3.2} 80.8C${x - 7.5} 82 ${x - 8.5} 86 ${x - 5} 86H${x + 8}C${x + 11.5} 86 ${x + 11.5} 83 ${x + 8} 82.5L${x + 3.2} 80.8 ${x + 2.8} 77`,
  curl: (x) => `M${x - 4.2} 72L${x - 4.6} 81C${x - 5} 84.4 ${x - 3.4} 86 ${x - 0.6} 86H${x + 6.5}C${x + 11.6} 86 ${x + 13.6} 82.2 ${x + 11.6} 79 ${x + 9.8} 76.6 ${x + 6.8} 78.6 ${x + 8} 81 ${x + 6.2} 81 ${x + 4.7} 80.3 ${x + 4.4} 78.4L${x + 4.2} 72`,
  big: (x) => `M${x - 6} 75L${x - 7.6} 81.4C${x - 8.4} 84.6 ${x - 6.4} 86 ${x - 3.4} 86H${x + 8.6}C${x + 13.6} 86 ${x + 13.4} 79.8 ${x + 8} 79.2L${x + 7} 75`,
  bare: (x) => `M${x - 4.2} 74L${x - 4.6} 81.2C${x - 5} 84.6 ${x - 3.4} 86 ${x - 0.8} 86H${x + 5.8}C${x + 10} 86 ${x + 10} 81 ${x + 5.8} 80.3 ${x + 4.6} 79.8 ${x + 4.2} 78.6 ${x + 4.2} 77L${x + 4.2} 74`,
  points: (x) => `M${x - 6.5} 73C${x - 12} 76.5 ${x - 12.5} 81.5 ${x - 9.5} 86 ${x - 7} 83.5 ${x - 6} 80.5 ${x - 2} 77M${x - 1} 74C${x - 4.5} 77.5 ${x - 4.5} 82 ${x - 1.5} 86 ${x + 1} 83 ${x + 2} 80 ${x + 4.5} 76.5M${x + 5} 73C${x + 10} 75.5 ${x + 11} 81 ${x + 8.5} 86 ${x + 5.5} 83.5 ${x + 4} 80.5 ${x + 1.5} 77`,
  fine: (x) => `M${x - 4.6} 73L${x - 4.9} 81.8C${x - 5.2} 84.8 ${x - 4} 86 ${x - 1.6} 86H${x + 8.2}C${x + 11.2} 86 ${x + 10.6} 83.6 ${x + 7.6} 82.7 ${x + 5.2} 81.9 ${x + 4.3} 80.4 ${x + 4.3} 78L${x + 4.4} 73`,
  shoe: (x) => `M${x - 5} 76L${x - 5.2} 81.5C${x - 5.6} 84.5 ${x - 4.4} 86 ${x - 1.8} 86H${x + 5.5}C${x + 9.5} 86 ${x + 9.5} 81.4 ${x + 5.2} 80.6L${x + 5} 76`,
};
const TOES = { web: (x) => `M${x + 2} 85.5l-.6-2M${x + 6} 85.5l-.6-1.8`, big: (x) => `M${x + 3.4} 85.4v-2.4M${x + 7.6} 85.2v-2.2`, bare: (x) => `M${x + 5.2} 85.4v-1.6` };
/** A big foot flat on the ground, for someone who leaps with both (the dragon). */
const PAW = (x) => `M${x - 8.5} 86C${x - 12} 85.6 ${x - 11.4} 76.6 ${x - 4} 75 ${x + 4.4} 73.6 ${x + 12} 77.6 ${x + 13} 82.4 ${x + 13.4} 85.2 ${x + 11.6} 86 ${x + 9} 86Z`;

function Leg({ l, gait, stride }) {
  const { x, top, w } = l;
  const goes = stride * STANDS[gait]; // how far the ground takes a standing foot
  let shape = null;
  let at = [50, GROUND];
  let style = null;
  if (l.paw) {
    shape = (
      <>
        <path d={PAW(x)} fill={l.fill} {...line} />
        <path d={`M${x + 4.6} 85.2v-2.4M${x + 8.8} 85v-2.2`} fill="none" {...line} strokeWidth="1.5" />
      </>
    );
    at = l.at;
  } else if (gait === "hop" && l.foot) {
    shape = <path d={l.foot} fill={l.fill} {...line} />;
    at = l.at ?? [l.k === "bn" ? 26 : 36, 82];
  } else if (gait === "two") {
    const foot = l.web ? "web" : (l.foot ?? "shoe");
    const d = FEET[foot](x);
    shape = (
      <>
        <path d={`${d}Z`} fill={l.fill} />
        <path d={d} fill="none" {...line} />
        {TOES[foot] && <path d={TOES[foot](x)} fill="none" {...line} strokeWidth="1.5" />}
      </>
    );
    at = [x + 2, GROUND]; // (it rolls from the heel to the toes)
    style = { "--s": `${r(goes / 2)}px` };
  } else {
    const [a, b] = [r(x - w / 2), r(x + w / 2)];
    const ground = `C${r(b + 5.2)} 80.9 ${r(b + 5.4)} 86 ${r(b + 2.2)} 86H${r(a + 3.4)}C${r(a + 0.7)} 86 ${r(a - 0.7)} 84.7 ${r(a - 0.3)} 81.5Z`;
    // (Its lines begin inside the body, one lower than the other: a hip, not a post.)
    const [hip, knee] = [r(top + (gait === "four" ? 5 : 3)), r(top + (gait === "four" ? 8.5 : 6))];
    const back = `C${r(a + 0.4)} ${r(hip + 4)} ${r(a + 0.9)} 77 ${r(a - 0.1)} 80.8`;
    const front = `C${r(b - 0.8)} 79 ${r(b - 0.8)} 77 ${r(b - 0.6)} 75.5L${r(b + 0.4)} ${knee}`;
    const ankle = `C${r(a + 0.6)} 84.4 ${r(b - 1)} 84.4 ${r(b - 0.4)} 80.6`;
    const outer = `C${r(b + 0.5)} ${top - 4} ${r(a - 0.9)} ${top - 4} ${r(a - 0.7)} ${hip}Z`;
    const sock = l.sock && `M${r(a - 0.2)} 72.5L${r(a + w * 0.28)} 75.5 ${r(a + w * 0.52)} 72 ${r(a + w * 0.78)} 75.2 ${b} 72.5L${b} 76 ${r(b - 0.4)} 80.6C${r(b - 1)} 84.4 ${r(a + 0.8)} 84.4 ${r(a - 0.1)} 80.8Z`;
    // (The paw is a part of its own, and turns in the ankle: it hangs as the foot comes up, and is put down flat.)
    shape = (
      <>
        <path d={`M${r(a - 0.7)} ${hip}${back}${ankle}${front}${outer}`} fill={l.fill} />
        {sock && <path d={sock} fill={l.sock} />}
        <path d={`M${r(a - 0.7)} ${hip}${back}M${r(b - 0.5)} 80${front}`} fill="none" {...line} />
        <g className="cr2-paw" style={part([r(x - 0.4), 80])}>
          <path d={`M${r(a - 0.1)} 80.5C${r(a + 1.6)} ${l.sock ? 77.6 : 79} ${r(b - 2)} ${l.sock ? 77.6 : 79} ${r(b + 0.6)} 80.1${ground}`} fill={l.sock ?? l.toe} />
          <path d={`M${r(a - 0.1)} 80.6C${r(a - 0.7)} 84.7 ${r(a + 0.7)} 86 ${r(a + 3.4)} 86H${r(b + 2.2)}C${r(b + 5.4)} 86 ${r(b + 5.2)} 80.9 ${r(b + 1.2)} 80.2 ${r(b + 0.4)} 80 ${r(b - 0.1)} 79.6 ${r(b - 0.4)} 79`} fill="none" {...line} />
          <path d={`M${r(b + 0.9)} 85.3v-2`} fill="none" {...line} strokeWidth="1.5" />
        </g>
      </>
    );
    at = [x, top + 2];
    // A standing foot leans from in front of its hip to behind it: exactly its share of the ground (its sole
    // does: that's what is seen to slide), and it stays flat.
    if (gait === "four") style = { "--a": `${r((Math.atan(goes / 2 / (GROUND - at[1])) * 180) / Math.PI)}deg` };
  }
  return (
    <g className={`cr__leg cr__leg--${l.k}`} data-p="" style={{ ...part(at), ...style }}>
      {shape}
    </g>
  );
}

/** What four feet do when they aren't stood on: a haunch and its foot (sitting, lying), two paws under the chin (asleep). */
function Rest({ k }) {
  const near = k.legs.find((l) => l.k === "bn");
  const front = k.legs.find((l) => l.k === "fn");
  const x = near.x + (k.low ? 4 : 3);
  const w = near.w;
  const paw = (l, at) => (
    <g>
      <path d={`M${at - 6} 82C${at - 6} 78.4 ${at - 2} 77.6 ${at + 2} 77.8 ${at + 6.5} 78 ${at + 8} 79.8 ${at + 8} 82.2 ${at + 8} 85 ${at + 6} 86 ${at + 3} 86H${at - 3}C${at - 5} 86 ${at - 6} 84.6 ${at - 6} 82Z`} fill={l.sock ?? l.toe} {...line} />
      <path d={`M${at + 4} 85.5v-2`} fill="none" {...line} strokeWidth="1.5" />
    </g>
  );
  return (
    <>
      <g className="cr__haunch">
        {!k.torso.over && !k.low && (
          <>
            <path d={`M${x - 8.6} 84C${x - 13.5} 78 ${x - 8} 62.5 ${x + 2} 63.5 ${x + 11} 64.5 ${x + 14} 74 ${x + 10} 83Z`} fill={near.skin ?? near.fill} />
            <path d={`M${x + 1} 64.2C${x + 10} 65 ${x + 13.5} 73 ${x + 10} 80`} fill="none" {...line} strokeWidth="2" />
          </>
        )}
        <path d={`M${x - 7} 86C${x - 10.5} 86 ${x - 10} ${86 - w * 0.72} ${x - 5} ${86 - w * 0.74}H${x + 11}C${x + 17} ${86 - w * 0.72} ${x + 17} 86 ${x + 11} 86Z`} fill={near.sock ?? near.toe} {...line} />
        <path d={`M${x + 10} 85.5v-2.2`} fill="none" {...line} strokeWidth="1.5" />
      </g>
      <g className="cr__paws">
        {paw(k.legs.find((l) => l.k === "ff"), front.x + 19)}
        {paw(front, front.x + 9)}
      </g>
    </>
  );
}

/** Sitting, an upright one shows you its two soles, side by side in front of it. */
function Lap({ k }) {
  if (k.lap?.art) return <g className="cr__lap">{k.lap.art}</g>;
  const near = k.legs?.find((l) => l.k === "bn");
  const far = k.legs?.find((l) => l.k === "bf");
  const web = near?.web;
  const claws = k.lap?.claws;
  const [a, b] = k.lap?.at ?? [46, 66];
  const sole = (x, fill) => (
    <g>
      <path
        d={web ? `M${x - 3} 86C${x - 4.5} 83 ${x - 9.5} 78.5 ${x - 7.5} 75.4 ${x - 6} 73.4 ${x - 3.6} 75.4 ${x - 2.6} 74.4 ${x - 1.4} 72.6 ${x + 1.4} 72.6 ${x + 2.6} 74.4 ${x + 3.6} 75.4 ${x + 6} 73.4 ${x + 7.5} 75.4 ${x + 9.5} 78.5 ${x + 4.5} 83 ${x + 3} 86Z` : `M${x - 5.6} 86C${x - 9} 84.4 ${x - 8.8} 77.6 ${x - 5.6} 74.6 ${x - 2.6} 71.8 ${x + 2.6} 71.8 ${x + 5.6} 74.6 ${x + 8.8} 77.6 ${x + 9} 84.4 ${x + 5.6} 86Z`}
        fill={fill}
        {...line}
      />
      {!web && <path d={`M${x - 2.8} 83.4C${x - 5} 81.6 ${x - 3.4} 78.4 ${x} 78.4S${x + 5} 81.6 ${x + 2.8} 83.4 ${x - 1.4} 84.4 ${x - 2.8} 83.4Z`} fill={INK} opacity=".16" />}
      {claws && <path d={`M${x - 4.6} 75.4l.4 2M${x} 73.4v2M${x + 4.6} 75.4l-.4 2`} fill="none" stroke="#fff6dc" strokeWidth="2.2" strokeLinecap="round" />}
    </g>
  );
  return (
    <g className="cr__lap">
      {sole(b, k.lap?.far ?? far.toe ?? far.fill)}
      {sole(a, k.lap?.fill ?? near.toe ?? near.fill)}
    </g>
  );
}

function Eye({ f, x, y, far }) {
  const ink = f.ink ?? INK;
  const shine = f.ink ? INK : "#fff";
  if (f.calm)
    return (
      <g>
        <path d={`M${x - 3.4} ${y - 0.4}q3.4-2 6.8 0C${x + 3.6} ${y + 4.6} ${x - 3.6} ${y + 4.6} ${x - 3.4} ${y - 0.4}Z`} fill={ink} />
        <path d={`M${x - 4.4} ${y + 0.4}q4.4-3.4 8.8 0`} fill="none" {...line} strokeWidth="1.9" />
        <circle cx={x - 1} cy={y + 1.2} r=".9" fill="#fff" />
      </g>
    );
  if (f.big)
    return (
      <g>
        <circle cx={x} cy={y} r="5.6" fill="#fffdf3" />
        <ellipse cx={x + 0.7} cy={y + 0.3} rx="3.5" ry="4" fill={ink} />
        <circle cx={x - 0.5} cy={y - 1.5} r="1.35" fill="#fff" />
      </g>
    );
  // The ones who were drawn last look at you with more light in their eyes.
  if (f.soul)
    return (
      <g>
        <ellipse cx={x} cy={y} rx="3.7" ry="4.9" fill={ink} />
        <path d={`M${x - 2.2} ${y + 2.4}C${x - 1} ${y + 4.6} ${x + 1.6} ${y + 4.4} ${x + 2.6} ${y + 1.8}`} fill="none" stroke="#a5506c" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx={x - 1.1} cy={y - 1.9} r="1.65" fill="#fff" />
        <circle cx={x + 1.5} cy={y + 1.5} r=".75" fill="#fff" />
        {f.lash && <path d={far ? `M${x + 3} ${y - 3}l2.1-1.3` : `M${x - 3} ${y - 3}l-2.1-1.3`} fill="none" {...line} strokeWidth="1.6" />}
      </g>
    );
  const [rx, ry] = f.tall ? [2.9, 4.9] : f.small ? [2.5, 3.1] : f.iris ? [4.2, 4.7] : [3.2, 4.1];
  return (
    <g>
      <ellipse cx={x} cy={y} rx={rx} ry={ry} fill={f.iris ?? f.eyeFill ?? ink} />
      {f.iris && <ellipse cx={x + 0.3} cy={y} rx="1.7" ry="4" fill={INK} />}
      {f.pupil && <ellipse cx={x + 0.4} cy={y + 0.2} rx="1.7" ry="2.2" fill={f.pupil} />}
      <circle cx={x - rx * 0.3} cy={y - ry * 0.4} r={f.small ? 0.9 : 1.25} fill={shine} />
      {!f.small && !f.iris && <circle cx={x + rx * 0.3} cy={y + ry * 0.45} r=".6" fill={shine} opacity=".8" />}
      {f.lash && <path d={far ? `M${x + 2.6} ${y - 2.6}l2-1.2` : `M${x - 2.6} ${y - 2.6}l-2-1.2`} fill="none" {...line} strokeWidth="1.5" />}
    </g>
  );
}

const NOSE = ([x, y]) => `M${r(x - 2.5)} ${r(y - 1.2)}c1.3-.8 3.7-.8 5 0 .6 1-1.1 3.1-2.5 3.1s-3.1-2.1-2.5-3.1Z`;
const BIG_NOSE = ([x, y]) => `M${r(x - 3.6)} ${r(y - 1.9)}c1.8-1.4 5.4-1.4 7.2 0 1 1.7-1.5 4.7-3.6 4.7s-4.6-3-3.6-4.7Z`;

function Face({ f }) {
  const ink = f.ink ?? INK;
  const mouthInk = f.mouthInk ?? ink;
  const lids = f.lids ?? ink;
  const [[ax, ay], [bx, by]] = f.eyes;
  const w = f.big ? 4.6 : f.small ? 2.9 : f.soul ? 4 : 3.6;
  // `mouth`: a small animal's; `smile`: [x, y, half its width]. Both can laugh.
  const cat = f.mouth;
  const [sx, sy, sw = 3.9] = f.smile ?? [];
  const m = cat ?? (f.smile ? [sx, sy - 0.4] : null);
  const fang = (at) => `M${r(sx + at * sw - 1.3)} ${r(sy + sw * 0.4)}h2.8l-1.4 2.9Z`;
  const lid = (from, up) => f.eyes.map(([x, y]) => `M${r(x - w)} ${y + from}q${w} ${r(w * up)} ${w * 2} 0`).join("");
  return (
    <>
      <g fill={f.cheekFill ?? "#f27d86"} opacity=".5">
        {f.cheeks.map(([x, y]) => (
          <ellipse key={x} cx={x} cy={y} rx="3.4" ry="2.2" />
        ))}
      </g>
      {f.brows && <path d={`M${ax - 2} ${ay - 7}q2.2-1.4 4.2-.2M${bx - 2} ${by - 7.2}q2.2-1.2 4.2.2`} fill="none" {...line} strokeWidth="1.7" />}
      {f.sly && <path className="cr__brow" d={`M${ax - 4.4} ${ay - 9.6}l7.2 2.5M${bx + 4.4} ${by - 9.9}l-6.8 2.7`} fill="none" {...line} strokeWidth="2" style={part([(ax + bx) / 2, ay - 8])} />}
      <g className="cr__open">
        <g className="cr__eyes" style={part([(ax + bx) / 2, ay])}>
          <Eye f={f} x={ax} y={ay} />
          <Eye f={f} x={bx} y={by} far />
        </g>
      </g>
      <path className="cr__shut" d={lid(0, 0.95)} fill="none" {...line} stroke={lids} strokeWidth="2.2" />
      <path className="cr__glad" d={lid(1.6, -1.5)} fill="none" {...line} stroke={lids} strokeWidth="2.4" />
      <g className="cr__snout" style={part(f.nose ?? cat ?? f.smile ?? [ax, ay + 8])}>
        {f.nostrils && <path d={f.nostrils.map(([x, y]) => `M${x} ${y}l.01 1`).join("")} fill="none" {...line} strokeWidth="2" />}
        {f.bigNose && (
          <>
            <path d={f.bigNose} fill="#4a4157" {...line} strokeWidth="1.7" />
            <path d="M70.7 38c.3-1 1-1.5 1.8-1.4" fill="none" stroke="#8a819c" strokeWidth="1.7" strokeLinecap="round" />
          </>
        )}
        {f.nose && <path d={(f.noseBig ? BIG_NOSE : NOSE)(f.nose)} fill={f.noseFill ?? mouthInk} />}
        {f.tongue && <path className="cr__tongue" d={f.tongue} fill="#f2788a" {...line} strokeWidth="1.7" style={part([m[0], m[1] + 2])} />}
        {f.teeth && <path className="cr__teeth" d={`M${m[0] - 1.7} ${m[1] + 1.2}h3.4v2c0 .8-3.4.8-3.4 0Z`} fill="#fff" {...line} strokeWidth="1.2" />}
        {f.smile && (
          <g className="cr__mouth">
            {f.fang && <path d={f.fang > 1 ? fang(-0.55) + fang(0.55) : fang(0.45)} fill="#fff" {...line} strokeWidth="1.2" />}
            <path d={`M${r(sx - sw)} ${sy}q${sw} ${r(sw * 1.05)} ${r(sw * 2)} 0`} fill="none" {...line} stroke={mouthInk} strokeWidth="1.9" />
          </g>
        )}
        {cat && <path className="cr__mouth" d={`M${m[0]} ${m[1] - 1}v1c-.5 2.5-3.5 2.7-4.4.6M${m[0]} ${m[1]}c.5 2.5 3.5 2.7 4.4.6`} fill="none" {...line} stroke={mouthInk} strokeWidth="1.7" />}
        {f.mouthAt && <path d={f.mouthAt} fill="none" {...line} stroke={mouthInk} strokeWidth="1.9" />}
        {f.mouthOpen && <ellipse cx={f.mouthOpen[0]} cy={f.mouthOpen[1]} rx="2.2" ry="2.8" fill={INK} />}
        {f.beak && (
          <>
            <path d={f.beak} fill={f.beakFill} {...line} strokeWidth="1.9" />
            <path d={f.beakLine} fill="none" {...line} strokeWidth="1.4" />
          </>
        )}
        {m && (
          <g className="cr__laugh" style={part([m[0], m[1] + 1])}>
            <path d={`M${m[0] - 4.2} ${m[1] + 0.2}c2.6.8 5.8.8 8.4 0 0 4.2-1.8 6.4-4.2 6.4s-4.2-2.2-4.2-6.4Z`} fill="#8f1c36" {...line} stroke={mouthInk} strokeWidth="1.6" />
            <path d={`M${m[0] - 2.3} ${m[1] + 5.2}c.8-2 3.8-2 4.6 0-1.3 1.6-3.3 1.6-4.6 0Z`} fill="#f2788a" />
          </g>
        )}
      </g>
    </>
  );
}

/** Everything `name` is made of. Drawn once: what it does is the svg's `data-pose` alone. */
const Body = memo(function Body({ name }) {
  const k = CAST[name];
  if (k.Body) return <k.Body />; // (the magic beasts: castBeasts.jsx)
  const legs = (...keys) => keys.map((key) => { const l = k.legs?.find((one) => one.k === key); return l && <Leg key={key} l={l} gait={k.gait} stride={k.stride} />; });
  const upright = k.gait === "two" || k.gait === "float" || k.upright; // the head and the arms go with the body
  const neck = part(k.head?.at ?? k.torso.at);
  const head = (
    <g className="cr__head" data-p="" style={neck}>
      <g className="cr__nod" data-p={k.flows} style={neck}>
        {!k.face.under && k.head?.art}
        {k.face.Own ? <k.face.Own f={k.face} /> : <Face f={k.face} />}
        {k.face.under && k.head?.art}
        {k.head?.front}
      </g>
    </g>
  );
  const arm = (key) =>
    k.arms?.[key] && (
      <g className={`cr__arm cr__arm--${key}`} data-p="" style={part(k.arms[key].at)}>
        <g className="cr__flap" style={part(k.arms[key].at)}>
          {k.arms[key].art}
        </g>
      </g>
    );
  const tail = k.tail && (
    <g className="cr__tail" data-p="" style={part(k.tail.at)}>
      <g className="cr__swish" data-p={k.flows} style={part(k.tail.at)}>
        {k.tail.art}
      </g>
    </g>
  );
  return (
    <>
      {k.base}
      <g className="cr__all" data-p="" style={part([50, GROUND])}>
        {!upright && tail}
        {legs("bf", "ff")}
        {(k.torso.over || k.gait === "two") && legs("bn", "fn")}
        <g className="cr__torso" data-p="" style={part(upright ? [50, GROUND] : k.torso.at)}>
          <g className="cr__breath" data-p={k.flows} style={part([50, upright ? GROUND - 4 : 78])}>
            {upright && tail}
            {k.back}
            {arm("far")}
            {k.torso.art}
            {upright && head}
            {arm("near")}
          </g>
        </g>
        {!k.torso.over && k.gait !== "two" && legs("bn", "fn")}
        {k.gait === "four" && <Rest k={k} />}
        {(k.lap ?? k.gait === "two") && <Lap k={k} />}
        {!upright && head}
      </g>
      {k.fx}
    </>
  );
});

/** Asleep. */
const Zzz = () => (
  <g className="cr__zzz" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M80 30h6L80 37h6" />
    <path d="M88 17h7.5L88 25.5h7.5" />
  </g>
);

// Laid out in sheets (shared/layers.jsx), each part that moves on one of its own: for the ones that are on the screen for long, the pair that walks
// their road and the two on Us. The screen moves those by itself, so they cost the page nothing, however much they do.
const BOX = `0 0 ${WIDE} ${TALL}`;
const LAID = { moves: MOVING, whole: new Set(["cf-loose", "cr__zzz", "cr__steam", "cr__rain", "cr2-twinkle"]), box: BOX };
const Laid = memo(function Laid({ name }) {
  return laid(<Body name={name} />, LAID);
});

/** A motion that has begun already: left to itself it would wait a frame or two, and what it starts from would flash by. */
const atOnce = (run) => {
  if (run && document.timeline?.currentTime != null) run.startTime = document.timeline.currentTime;
  return run;
};

/** How it stands, and how it gets there: each part goes on from wherever it was, on its own way (critterMoves.js). */
function usePose(ref, pose, still) {
  const blends = useRef([]);
  const habit = useRef([]);
  useLayoutEffect(() => {
    const node = ref.current;
    const was = node.dataset.pose;
    if (was === pose) return;
    if (still || calm() || document.hidden || !node.animate) {
      node.dataset.pose = pose;
      return;
    }
    const parts = [...node.querySelectorAll("[data-p]")];
    const from = parts.map((p) => getComputedStyle(p).transform);
    const lid = getComputedStyle(node.querySelector(".cr__eyes") ?? node).transform;
    const lights = [...node.querySelectorAll(".cf-loose g")].map((g) => [g, getComputedStyle(g).opacity, getComputedStyle(g).transform]);
    const lit = parts.map((p) => (p.dataset.o == null ? 0 : Number(getComputedStyle(p).opacity))); // (a spark, a puff: seen or not)
    for (const run of [...blends.current, ...habit.current]) run.cancel();
    [blends.current, habit.current] = [[], []];
    node.dataset.pose = pose;
    // (The new pose's own motions are begun first, here: begun together, they'd lie on top of the way there for a frame.)
    const to = parts.map((p) => getComputedStyle(p).transform);
    // (Loose magic that was in the air goes out where it is, and what's in the air now comes in softly after it.)
    for (const [g, opacity, transform] of lights) {
      const now = getComputedStyle(g);
      if (now.transform === transform && Math.abs(opacity - now.opacity) < 0.03) continue;
      const [seen, time] = [opacity > 0.03, { duration: 240, easing: "ease-out" }];
      blends.current.push(atOnce(g.animate([{ opacity: 0 }, {}], { ...time, delay: seen ? 240 : 0, fill: "backwards" })));
      if (seen) blends.current.push(atOnce(g.animate([{ opacity, transform }, { opacity: 0, transform }], time)));
    }
    const { gait, upright, flows, stands } = CAST[node.dataset.kind];
    if (flows != null) blends.current.push(...lidsOf(node, was, pose, lid).map(atOnce));
    const way = wayOf(was, pose, gait, gait === "two" || Boolean(upright), stands ? false : undefined);
    blends.current.push(...parts.flatMap((p, i) => {
      if (p.dataset.o != null) return lit[i] > 0.02 ? [atOnce(p.animate([{ opacity: lit[i], transform: from[i] }, { opacity: 0, transform: from[i] }], { duration: 200 }))] : [];
      const one = wayFor(p, roleOf(p), way, from[i], to[i], was, pose);
      return one ? [atOnce(p.animate(one.frames, one.options))] : [];
    }));
  }, [ref, pose, still]);
  // Now and then it does something small of its own, never two things at once, and never while nobody can see it.
  useEffect(() => {
    if (still || calm() || (pose !== "stand" && pose !== "sit")) return undefined;
    const node = ref.current;
    const kind = CAST[node.dataset.kind];
    let turn = Math.floor(Math.random() * 12);
    let timer = 0;
    const next = (wait) => {
      timer = setTimeout(() => {
        const what = !document.hidden && !node.closest("[data-resting], [data-covered]") && !calm() && habitOf(kind, pose, turn++);
        if (what && node.animate) habit.current = doHabit(node, what);
        next(8000 + Math.random() * 9000);
      }, wait);
    };
    next(3200 + Math.random() * 6000);
    return () => clearTimeout(timer);
  }, [ref, pose, still]);
}

/** Looking the other way: it turns like a paper figure, and is never seen from its thin side. */
function useTurn(ref, flip, still) {
  const was = useRef(flip);
  useLayoutEffect(() => {
    if (was.current === flip) return;
    was.current = flip;
    if (still || calm() || document.hidden) return;
    const [from, to] = flip ? [1, -1] : [-1, 1];
    atOnce(ref.current.animate?.([{ transform: `scaleX(${from})`, easing: "cubic-bezier(.5, 0, .9, .5)" }, { transform: `scaleX(${from * 0.42})`, offset: 0.46, easing: "steps(1, end)" }, { transform: `scaleX(${to * 0.42})`, offset: 0.47, easing: "cubic-bezier(.1, .6, .3, 1.3)" }, { transform: `scaleX(${to})` }], { duration: 280 }));
  }, [ref, flip, still]);
}

/**
 * `mood`: "awake" | "asleep" | "happy"; `walking`: on its way (`step`: seconds for one round of steps, stepTime);
 * `sit`; `wave`; `flip`: looks the other way (it turns round); `still`: a picture of it (lists).
 * `size`: how wide, in points or any CSS length; `lead`: how far on in its round of steps it begins (0 to 1), so two never
 * step like twins. `sheets`: for one that lives on the page for long (Laid, above).
 */
export function Critter({ name, size = 60, mood = "awake", walking = false, step = null, sit = false, wave = false, flip = false, still = false, lead = 0, className = "", sheets = false }) {
  const root = useRef(null);
  const who = isCritter(name) ? name : "cat";
  const { gait, stride, low, upright, down, head, face, own, whole = !head?.art || face.under } = CAST[who];
  const side = useRef(null);
  useTurn(side, flip, still);
  const pose = mood === "asleep" ? "sleep" : walking ? "walk" : mood === "happy" ? "happy" : wave ? "wave" : sit ? "sit" : "stand";
  const first = useRef(pose).current; // (it's there from the first drawing on; from then on usePose says it)
  usePose(root, pose, still);
  const inSheets = sheets && !still;
  // (How large it is, when only its place knows: said before it's ever painted.)
  const fluid = inSheets && typeof size !== "number";
  useLayoutEffect(() => {
    if (!fluid || typeof ResizeObserver === "undefined") return undefined;
    const eye = new ResizeObserver(([box]) => box.contentRect.width && root.current?.style.setProperty("--lay-k", (box.contentRect.width / WIDE).toFixed(4)));
    eye.observe(root.current);
    return () => eye.disconnect();
  }, [fluid]);
  const Root = inSheets ? "span" : "svg";
  return (
    <Root
      ref={root}
      className={`cr ${className}`.trim()}
      data-kind={who}
      data-pose={first}
      data-gait={gait}
      data-low={low || undefined}
      data-upright={upright || undefined}
      data-whole={whole || undefined}
      data-small={(typeof size === "number" && size < 60) || undefined}
      data-still={still || undefined}
      data-sheets={inSheets || undefined}
      viewBox={inSheets ? undefined : BOX}
      style={{ "--own": SEED[who], ...(inSheets && !fluid && { "--lay-k": r(size / WIDE) }), ...(down != null && { "--down": `${down}px` }), width: typeof size === "number" ? `${size}px` : size, "--step": `${(step ?? stride / 38).toFixed(3)}s`, "--goes": `${r((stride * STANDS[gait]) / 2)}px`, "--cr2-lead": lead || undefined, ...own }}
      aria-hidden="true"
      focusable={inSheets ? undefined : "false"}
    >
      {inSheets ? (
        <span className="lay cr__in">
          <span ref={side} className="lay__p cr__turn" data-flip={flip || undefined}>
            <Laid name={who} />
          </span>
          <svg className="lay__s" viewBox={BOX} aria-hidden="true" focusable="false">
            <Zzz />
          </svg>
        </span>
      ) : (
        <g className="cr__in">
          <g ref={side} className="cr__turn" data-flip={flip || undefined}>
            <Body name={who} />
          </g>
          {!still && <Zzz />}
        </g>
      )}
    </Root>
  );
}
