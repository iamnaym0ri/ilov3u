// What the weather puts on them (round 4, the distance card): a scarf and small clouds of breath when it's cold, a straw hat
// or a paper fan when it's hot, an umbrella in the rain. It fits whoever they are: where the neck and the top of the head
// are is measured on the drawing itself, and what's worn is hung into the part it belongs to, so it goes with every move.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CAST } from "./cast.jsx";
import { Critter, isCritter } from "./critters.jsx";
import Fade from "./Fade.jsx";
import { r } from "./road.jsx";

const INK = "#46152a";
const line = { stroke: INK, strokeWidth: 2.1, strokeLinecap: "round", strokeLinejoin: "round" };
const SCARF = [["#d6304f", "#a81e3b", "#ffe9d9"], ["#8f78c9", "#6c569f", "#f3ecff"]];

/** The filled shapes of a part that are its body: no ears, arms, faces. */
const shapes = (part) => [...part.querySelectorAll("path")].filter((p) => p.getAttribute("fill") && p.getAttribute("fill") !== "none" && !p.closest(".cr__ear, .cr__arm, .cr__open, .cr__shut, .cr__glad, .cr__snout, .cr__swish, .cr__hat, .cr__sprig, .cr__leg, [data-worn]"));
const large = (list) => list.map((p) => [p, p.getBBox()]).sort((a, b) => b[1].width * b[1].height - a[1].width * a[1].height);

/** Where the neck and the top of the head of a drawn one are, in its own units; null when it can't be told. */
export function measure(svg, name) {
  try {
    const k = CAST[name];
    const paper = svg.matches("svg") ? svg : svg.querySelector("svg"); // (one laid out in sheets has many: any will do)
    const chest = svg.querySelector(".cr__torso .cr__breath");
    const head = svg.querySelector(".cr__head .cr__nod") ?? chest;
    if (!chest || !k?.face?.eyes) return null;
    const [eyes] = [k.face.eyes];
    const middle = (eyes[0][0] + eyes[1][0]) / 2;
    const mouth = k.face.mouth?.[1] ?? k.face.mouthOpen?.[1] ?? Math.max(...(k.face.cheeks ?? eyes).map((c) => c[1]), eyes[0][1] + 7);
    const nested = k.gait === "two" || k.gait === "float";
    let neck = null;
    if (!nested && k.head?.at) {
      const [x, y] = k.head.at;
      neck = { x1: x - 12, x2: x + 19, y: y + (k.low ? -3 : 2), slope: 3, deep: 10 };
    } else {
      const body = shapes(chest);
      const point = paper.createSVGPoint();
      const inside = (x, y) => ((point.x = x), (point.y = y), body.some((p) => p.isPointInFill(point)));
      for (let y = mouth + 6; y <= mouth + 12; y += 1.5) {
        if (!inside(middle, y)) continue;
        let [x1, x2] = [middle, middle];
        while (x1 > 2 && inside(x1 - 1, y)) x1 -= 1;
        while (x2 < 98 && inside(x2 + 1, y)) x2 += 1;
        if (!neck || x2 - x1 < neck.x2 - neck.x1 - 4) neck = { x1, x2, y, slope: 0, deep: 6 };
      }
    }
    // (Somebody who's all face: a thin one, right under the mouth.)
    if (neck && nested && neck.y > 70) Object.assign(neck, { y: mouth + 6, thin: 0.72, deep: 4 });
    // (A wing or a wave beside them isn't their neck.)
    if (neck && nested) {
      const [left, right] = [middle - neck.x1, neck.x2 - middle];
      neck.x1 = middle - Math.min(left, right * 1.9, 34);
      neck.x2 = middle + Math.min(right, left * 1.9, 34);
    }
    const [skull] = large(shapes(head));
    const box = skull?.[1];
    // (Somebody whose face lies in their fur: the top is the fur's.)
    if (box && nested) {
      const all = [...new Set([...shapes(chest), ...shapes(head)])];
      const point = paper.createSVGPoint();
      let y = 0;
      const inside = () => ((point.x = middle), (point.y = y), all.some((p) => p.isPointInFill(point)));
      while (y < box.y && !inside()) y += 1;
      if (y < box.y - 6) box.y = y;
    }
    const top = box && !svg.querySelector(".cr__hat") ? { x: r(box.x + box.width / 2 + (nested ? 0 : 1)), y: r(box.y), w: r(Math.min(46, Math.max(26, box.width * 0.74))) } : null;
    return { chest, head, neck, top, mouth: [k.face.beak ? middle + 16 : middle + 12, mouth] };
  } catch {
    return null;
  }
}

function Scarf({ neck, i, wind, blow }) {
  const [main, deep, light] = SCARF[i];
  const { x1, x2, y, slope, deep: hang, thin = 1 } = neck;
  const w = x2 - x1;
  const d = `M${r(x1)} ${r(y - slope * 0.4)}C${r(x1 + w * 0.22)} ${r(y + hang)} ${r(x2 - w * 0.26)} ${r(y + hang + slope)} ${r(x2)} ${r(y + slope * 0.4)}`;
  const at = [r(x1 + w * 0.36), r(y + hang * 0.72 + slope * 0.3)];
  return (
    <g data-worn="">
      <g className="worn__tail" style={{ transformOrigin: `${at[0]}px ${at[1]}px`, "--wind": wind, "--blow": blow }}>
        <g transform={thin < 1 ? `translate(${r(at[0] * (1 - thin))} ${r(at[1] * (1 - thin))}) scale(${thin})` : undefined}>
          <path d={`M${at[0] - 3.6} ${at[1]}L${at[0] - 5.4} ${at[1] + 15.5}l2.700-1.400 2.500 1.800 2.600-1.600 2.400 1.500 1.400-15.800Z`} fill={deep} {...line} strokeWidth="1.900" />
          <path d={`M${at[0] - 4.4} ${at[1] + 10}l9.200.6`} stroke={light} strokeWidth="2.200" />
        </g>
      </g>
      <path d={d} fill="none" {...line} strokeWidth={7.2 * thin + 4} />
      <path d={d} fill="none" stroke={main} strokeWidth={7.2 * thin} strokeLinecap="round" />
      <path d={d} fill="none" stroke={light} strokeWidth={7.2 * thin} strokeDasharray="2.600 8" strokeDashoffset="-5" />
    </g>
  );
}

const Hat = ({ top: { x, y, w }, i }) => (
  <g data-worn="" transform={`translate(${x} ${y + 6}) rotate(${-5}) scale(${r(w / 40)})`}>
    <path d="M-27 1.500C-26-4-14-6 0-6S26-4 27 1.500C26 6.500 14 7.500 0 7.500S-26 6.500-27 1.500Z" fill="#f7d58e" {...line} />
    <path d="M-14-1C-14.500-12-9-17.500 0-17.500S14.500-12 14-1C6 1.600-6 1.600-14-1Z" fill="#fce3aa" {...line} />
    <path d="M-14.200-4.600C-6-2.200 6-2.200 14.200-4.600L14-.6C6 2-6 2-14-.6Z" fill={SCARF[i][0]} stroke={INK} strokeWidth="1.300" strokeLinejoin="round" />
    <path d="M-20 3.200c4 1.500 8 2 13 2.200M-8-13c2-1.600 4-2.200 6.500-2.300" fill="none" stroke="#d9ac5c" strokeWidth="1.600" strokeLinecap="round" />
  </g>
);

/** Drawn over (or behind) somebody, on the same sheet of 100 by 92 with room above it. */
const Over = ({ className, children }) => (
  <svg className={`worn ${className}`} viewBox="0 0 100 92" aria-hidden="true" focusable="false">
    {children}
  </svg>
);

/** What's hung into a part of somebody: into the drawing itself, or on a sheet of its own (critters.jsx Laid). */
export const Hung = ({ on, children }) => (on instanceof SVGElement ? children : <svg className="lay__s" viewBox="0 0 100 92" aria-hidden="true" focusable="false" data-hung="">{children}</svg>);

/** An umbrella that stands behind them and covers their head. */
export const Umbrella = ({ i, wide = 1, shaft = "M24 0C22-34 16-66 8-104" }) => (
  <Over className="worn--umbrella">
    <g transform={`translate(50 88) scale(${wide})`}>
      <path d={shaft} fill="none" {...line} strokeWidth="4.600" />
      <path d={shaft} fill="none" stroke="#e9c9a0" strokeWidth="1.800" strokeLinecap="round" />
      <path d="M-46-72C-46-96-24-112 4-111 32-110 50-94 50-72 45-78 38-78 33-73 28-79 20-80 14-74 8-80-1-80-7-74-13-79-22-79-27-73-32-78-41-78-46-72Z" fill={SCARF[i][0]} {...line} />
      <path d="M4-111C-6-102-8-88-7-74M4-111C12-102 15-88 14-74M4-111C-16-104-26-90-27-73M4-111C24-104 32-90 33-73" fill="none" stroke={SCARF[i][1]} strokeWidth="1.700" strokeLinecap="round" />
      <path d="M-38-88C-32-98-22-104-10-106" fill="none" stroke={SCARF[i][2]} strokeWidth="2.600" strokeLinecap="round" opacity=".8" />
      <path d="M4-111l-.8-6" {...line} strokeWidth="3" />
    </g>
  </Over>
);

/** What was there is kept until it has faded away: [it, whether it's leaving]. */
function useLeaving(now, ms = 520) {
  const kept = useRef(now);
  const [, gone] = useState(0);
  if (now) kept.current = now;
  const there = Boolean(now);
  useEffect(() => {
    if (there || !kept.current) return undefined;
    const timer = setTimeout(() => ((kept.current = null), gone((n) => n + 1)), ms);
    return () => clearTimeout(timer);
  }, [there, ms]);
  return [now ?? kept.current, !now];
}

/**
 * One of the little ones, dressed for the weather over them. `i`: 0 this person, 1 the partner (their own colours);
 * `air`: { cold, hot, wet, wind, night } or null. Everything else goes to Critter as it is.
 */
export function Dressed({ name, i, air: over, flip, sit, umbrella = true, ...rest }) {
  const [air, leaving] = useLeaving(over);
  const box = useRef(null);
  const [at, setAt] = useState(null);
  const worn = Boolean(air?.cold || air?.hot);
  useLayoutEffect(() => {
    if (!worn) return void setAt(null);
    const svg = box.current?.querySelector(".cr");
    setAt(svg ? { ...measure(svg, isCritter(name) ? name : "cat"), svg } : null);
  }, [name, worn]);
  const here = at?.svg?.isConnected ? at : null;
  const hat = air?.hot && !air.night && here?.top;
  const asleep = rest.mood === "asleep";
  const back = sit && CAST[name]?.gait === "four" ? 11 : 0; // (the head goes back a little as they sit down)
  return (
    <span ref={box} className="worn__box" data-flip={flip || undefined} data-leaving={leaving || undefined}>
      <Fade by={over?.wet && umbrella ? "open" : null} cross ms={520}>
        <Umbrella i={i} />
      </Fade>
      <Critter key={name} name={name} flip={flip} sit={sit} {...rest} />
      {air?.cold && here?.neck && createPortal(<Hung on={here.chest}><Scarf neck={here.neck} i={i} wind={air.wind} blow={flip ? 1 : -1} /></Hung>, here.chest)}
      {hat && createPortal(<Hung on={here.head}><Hat top={here.top} i={i} /></Hung>, here.head)}
      {air?.hot && !hat && !asleep && (
        <Over className="worn--fan">
          <g className="worn__fan" transform="translate(28 18) scale(.8)">
            <path d="M88 84 84 64" {...line} strokeWidth="4.800" />
            <path d="M88 84 84 64" stroke="#e9c9a0" strokeWidth="2" strokeLinecap="round" />
            <path d="M70 52C69 40 77 34 85 35S99 44 96 55 85 67 79 65 70.500 59 70 52Z" fill="#fff8ee" {...line} />
            <path d="M83.500 59.500S75.500 55 76 49.500A4.200 4.200 0 0 1 83.500 47.600 4.200 4.200 0 0 1 91 49C91.300 54.500 83.500 59.500 83.500 59.500Z" fill={SCARF[i][0]} />
          </g>
        </Over>
      )}
      {air?.cold && !air.wet && !asleep && here?.mouth && (
        <span className="worn__breath" style={{ left: `${here.mouth[0] - back}%`, top: `${(here.mouth[1] / 92) * 100}%` }} aria-hidden="true">
          <svg viewBox="0 0 26 20">
            <path d="M5 15C0 15 0 9 4 8.500 4 4 10 2 13 5 17 2 23 5 22 10 25 12 23 16 19 15.500Z" fill="#fff" />
          </svg>
        </span>
      )}
    </span>
  );
}
