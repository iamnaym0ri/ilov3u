// Each step's own little scene (the rows of the list): its thing, and one or two small things that happen around it, over and over and
// never at the same time. A scene is a few sheets that only move; what's out of sight rests (the list's useResting).
import { EXTRAS } from "./extras.js";
import { HEART, THINGS, Thing } from "./things.jsx";

const ink = "#8c1b38";
const BITS = {
  heart: [14, 13, <path key="h" d={HEART} transform="translate(7 6.5) scale(.95)" fill="#e34a63" stroke={ink} strokeWidth="1" strokeLinejoin="round" />],
  spark: [14, 14, <path key="s" d="M7 0c.7 4.5 2.5 6.3 7 7-4.5.7-6.3 2.5-7 7-.7-4.5-2.5-6.3-7-7 4.5-.7 6.3-2.5 7-7Z" fill="#fff6da" stroke="#dd9c40" strokeWidth=".8" />],
  hi: [28, 22, <g key="b"><path d="M5 1.500h18a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4H12l-6 5 .5-5H5a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4Z" fill="#fffaf2" stroke="#8f6757" strokeWidth="1.2" strokeLinejoin="round" /><path d={HEART} transform="translate(14 9.3) scale(.72)" fill="#e34a63" /></g>],
  wave: [20, 20, <path key="w" d="M4 6c2 5 2 7 0 12M9.5 3.500c3 6 3 11 0 17M15 1c4 7 4 14 0 21" transform="scale(.86)" fill="none" stroke="#dd9c40" strokeWidth="2" strokeLinecap="round" />],
  tune: [13, 17, <g key="t"><path d="M4.5 13V3l7-2v10" fill="none" stroke="#614a99" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" /><ellipse cx="2.9" cy="13.4" rx="2.4" ry="1.9" fill="#9579cd" stroke="#614a99" strokeWidth=".9" /><ellipse cx="9.9" cy="11.4" rx="2.4" ry="1.9" fill="#9579cd" stroke="#614a99" strokeWidth=".9" /></g>],
  mail: [30, 21, <g key="m"><path d="M2 2h26v17H2z" fill="#fbd0d2" stroke="#a8475c" strokeWidth="1.3" strokeLinejoin="round" /><path d="m2 2 13 10L28 2" fill="#fff0ee" stroke="#a8475c" strokeWidth="1.1" strokeLinejoin="round" /><path d={HEART} transform="translate(15 10.5) scale(.6)" fill="#e34a63" stroke={ink} strokeWidth=".9" /></g>],
  what: [16, 20, <g key="q"><path d="M2 1h12a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1Z" fill="#fffaf2" stroke="#8f6757" strokeWidth="1.1" /><path d="M5.3 7.500c.3-3.6 5.7-3.4 5.5 0-.2 2-2.8 2-2.8 4.200M8 14.800v.1" fill="none" stroke="#e34a63" strokeWidth="1.9" strokeLinecap="round" /></g>],
  pen: [20, 26, <g key="p"><path d="M12.5 1.5 18 5 7 22l-5.2 3 .2-6Z" fill="#f6c866" stroke="#99591d" strokeWidth="1.2" strokeLinejoin="round" /><path d="M12.5 1.5 18 5l-1.8 2.8-5.5-3.500Z" fill="#e34a63" stroke={ink} strokeWidth="1.1" strokeLinejoin="round" /><path d="m1.8 25 .1-2.6 2.2 1.300Z" fill="#4a2434" /></g>],
  ears: [34, 20, <g key="e"><path d="M4 20C2 12 3 5 5.5 1.5 9 3 12 6 13.5 9c2.3-.6 4.7-.6 7 0C22 6 25 3 28.5 1.5 31 5 32 12 30 20Z" fill="#f0b774" stroke="#83563a" strokeWidth="1.3" strokeLinejoin="round" /><path d="M6.3 5c2 1.2 3.5 2.8 4.3 4.600L6.5 12c-.7-2.5-.7-5-.2-7ZM27.7 5c-2 1.2-3.5 2.8-4.3 4.600l4.1 2.400c.7-2.5.7-5 .2-7Z" fill="#f8d3c8" /><path d="M11.5 15.500v.1M22.5 15.500v.1" stroke="#4a2434" strokeWidth="2.8" strokeLinecap="round" /></g>],
  page: [34, 27, <g key="l"><path d="M1 1h32v22c-4 3-8 3.5-12 2.5-7-2-13-1-20 .5Z" fill="#fffaf2" stroke="#8f6757" strokeWidth="1.2" strokeLinejoin="round" /><path d={HEART} transform="translate(17 13) scale(1.1)" fill="#e34a63" /></g>],
};
/** [what, left and top in hundredths of the scene, how wide in px at 56, how it moves, when (s)] */
const SCENES = {
  name: { act: "tilts", bits: [["heart", 43, -6, 9, "pops", 0], ["spark", 88, 8, 9, "glints", 2]] },
  words: { act: "rings", bits: [["hi", 60, -24, 24, "pops", 0]] },
  kiss: { bits: [["heart", 76, 30, 11, "floats", 0], ["heart", 8, 44, 8, "floats", 1.7]] },
  feel: { act: "squish", bits: [["spark", 86, 2, 10, "glints", 0.6], ["spark", -2, 30, 8, "glints", 2.4]] },
  note: { under: [["mail", 24, 2, 28, "hops", 0]] },
  key: { act: "swings", bits: [["spark", 66, 52, 11, "glints", 1]] },
  began: { bits: [["page", 8, 36, 37, "flips", 0], ["heart", 82, -4, 9, "pops", 1.6]] },
  photo: { act: "tilts", bits: [["spark", 48, 10, 12, "glints", 0.4], ["heart", 60, 6, 9, "floats", 1.8]] },
  song: { bits: [["tune", 66, -4, 11, "floats", 0], ["tune", 22, -10, 9, "floats", 1.9]] },
  pet: { under: [["ears", 24, -10, 32, "peeks", 0]], bits: [["heart", 82, -16, 9, "floats", 2.2]] },
  question: { act: "wobbles", bits: [["what", 62, -16, 13, "pops", 0.3]] },
  draw: { bits: [["pen", 58, 22, 15, "draws", 0]] },
  ask: { act: "tilts", bits: [["what", 70, -18, 12, "pops", 0]] },
  signal: { act: "rings", bits: [["wave", 86, 14, 12, "glints", 0], ["heart", 2, 0, 9, "floats", 1.2]] },
  dated: { bits: [["heart", 30, 0, 9, "floats", 0], ["spark", 90, 30, 9, "glints", 1.8]] },
  jar: { act: "wobbles", bits: [["heart", 40, -12, 10, "floats", 0.5]] },
  emoji: { act: "squish", bits: [["heart", 80, -2, 10, "floats", 0], ["heart", 2, 8, 8, "floats", 1.5]] },
  voice: { bits: [["wave", 74, 8, 13, "glints", 0], ["wave", 80, 14, 10, "glints", 1.4]] },
  meet: { act: "wobbles", bits: [["heart", 76, -4, 10, "floats", 0.4]] },
  day: { bits: [["spark", 84, 0, 10, "glints", 0], ["heart", 2, 22, 8, "floats", 1.6]] },
  keep: { act: "tilts", bits: [["spark", 84, 10, 11, "glints", 0.5]] },
  wins: { bits: [["spark", 12, -8, 10, "glints", 0], ["spark", 78, -8, 10, "glints", 1.4]] },
  days: { bits: [["heart", 68, -12, 10, "floats", 0], ["heart", 20, -6, 8, "floats", 1.7]] },
};

const Bit = ({ of: [what, left, top, wide, act, at] }) => {
  const [w, h, art] = BITS[what];
  return (
    <svg className="fs-bit" data-act={act} viewBox={`0 0 ${w} ${h}`} style={{ left: `${left}%`, top: `${top}%`, width: `${(wide / 56) * 100}%`, animationDelay: `${at}s` }} aria-hidden="true" focusable="false">
      {art}
    </svg>
  );
};

/** `of`: whose; `alive`: it moves (what's done only stands there); `about`: things.jsx. */
export default function Scene({ of, about, alive = true }) {
  const scene = SCENES[of] ?? {};
  const [w, h] = (THINGS[of] ?? EXTRAS[of]).box;
  // (Each thing fills the same place: as wide or as tall as it may be.)
  const wide = Math.min(1, (w / h) * 0.84);
  const halves = of === "pet" || of === "note";
  return (
    <span className="fs-scene" data-of={of} data-alive={alive || undefined} style={{ "--fs-w": `${Math.round(wide * 1000) / 10}%` }}>
      <span className="fs-scene__in" style={{ aspectRatio: `${w} / ${h}` }}>
        {alive && halves && of === "pet" && <Thing of="pet" part="back" />}
        {alive && scene.under?.map((one, i) => <Bit key={i} of={one} />)}
        <span className="fs-scene__thing" data-act={scene.act}>
          <Thing of={of} about={about} part={alive && of === "pet" ? "front" : undefined} />
        </span>
        {alive && scene.bits?.map((one, i) => <Bit key={`b${i}`} of={one} />)}
      </span>
    </span>
  );
}
