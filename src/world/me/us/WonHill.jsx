// A low hill between two places of the road with the little victories of that time (round 15): each a small flag or a paper lantern with its
// sign on it, more of them on a line from post to post, and under it what it was. It lies as the hills of memories do (KeptHill.jsx,
// roadKept.js), so the road stays the same road. A tap opens what stands there (WinSheet.jsx).
import { memo, useEffect, useMemo, useRef, useState } from "react";
import { haptic } from "../../../lib/native.js";
import { Blend } from "./blend.jsx";
import { Burst } from "./celebrate.jsx";
import { Ground } from "./KeptHill.jsx";
import { r } from "./road.jsx";
import { Bed } from "./roadBed.jsx";
import { useDrawn } from "./roadDraw.js";
import { layKept, signRight, whenWords } from "./roadKept.js";
import { u } from "./roadLife.jsx";
import { WIDE, placeIn, wayOf } from "./roadWay.js";
import { SeasonSign } from "./SeasonSign.jsx";
import { inkOn } from "./sky.js";
import { heartAt } from "./stopParts.jsx";
import { WON } from "./trophies.jsx";
import "./wins.css";

const CLOTH = { talk: ["#7aa7d9", "#5585bb"], letter: ["#e8556f", "#c32344"], note: ["#f4a5b4", "#dd7f92"], hug: ["#e8556f", "#c32344"], play: ["#a58bd8", "#8068b8"], flame: ["#f3ae4a", "#d98a2c"], answer: ["#7aa7d9", "#5585bb"], cards: ["#a58bd8", "#8068b8"], paw: ["#86b981", "#649a60"] };
const HIGH = 86; // how high a pole is
const WIND = 110; // how wide the words may be

/** The sign of one of them, small, its middle on 0 0. */
const Sign = ({ icon, s }) => {
  const One = WON[icon];
  return <g transform={`scale(${s}) translate(0 23)`}><One s={1} /></g>;
};
const Pole = ({ p, x = 0, h = HIGH, tip = true }) => (
  <>
    <path d={`M${x} 2V${-h}`} {...p.line} strokeWidth="5" />
    <path d={`M${x} 1V${-h + 1}`} stroke={p.t("#d6a172")} strokeWidth="2.400" strokeLinecap="round" />
    {tip && <circle cx={x} cy={-h - 2} r="4" fill={p.t("#f7c04a")} {...p.thin} strokeWidth="1.300" />}
  </>
);
/** A flag on its pole. */
const Flag = ({ p, icon }) => {
  const [cloth, deep] = CLOTH[icon] ?? CLOTH.hug;
  return (
    <>
      <path d="M1-82C14-88 26-76 46-82L38-63 46-44C26-38 14-50 1-44Z" fill={p.t(cloth)} {...p.line} strokeWidth="1.800" />
      <path d="M1-50C14-56 26-44 43.300-49.500L46-44C26-38 14-50 1-44Z" fill={p.t(deep)} opacity=".75" />
      <circle cx="20" cy="-63" r="14.500" fill={p.t("#fffaf2")} {...p.thin} strokeWidth="1.200" />
      <g transform="translate(20 -63)"><Sign icon={icon} s={0.46} /></g>
    </>
  );
};
/** A paper lantern on its hook; in the dark it's lit. */
const Lantern = ({ p, icon, y = -64, s = 1 }) => {
  const [cloth] = CLOTH[icon] ?? CLOTH.hug;
  return (
    <g transform={`translate(0 ${y}) scale(${s})`}>
      {p.lit > 0.35 && <circle r="34" fill="url(#rd-lamp)" opacity={r(p.lit * 7) / 10} />}
      <path d="M0-27V-20" {...p.thin} strokeWidth="1.500" />
      <path d="M-14-15C-22-7-22 9-14 16H14C22 9 22-7 14-15Z" fill={p.lit > 0.35 ? "#fff3cf" : p.t("#fff6e4")} {...p.line} strokeWidth="1.800" />
      <path d="M-14-15H14M-14 16H14" {...p.line} strokeWidth="6" />
      <path d="M-13.500-15H13.500M-13.500 16H13.500" stroke={p.t(cloth)} strokeWidth="3.200" strokeLinecap="round" />
      <g transform="translate(0 1)"><Sign icon={icon} s={0.46} /></g>
      <path d="M0 19V27M-3 26 0 31 3 26" {...p.thin} strokeWidth="1.500" fill="none" />
    </g>
  );
};
/** What stands still of it, and what sways (by the point it's tied to). */
function artOf(p, won, w) {
  const some = won.slice(-3);
  if (some.length === 1) {
    const [one] = some;
    // (Every other step is a lantern: the road is no row of the same flags.)
    if (one.level % 2) return { still: <Pole p={p} />, sway: <Flag p={p} icon={one.icon} />, at: "0 0" };
    return { still: <><path d={`M0 2V-78C0-98 22-98 22-90`} fill="none" {...p.line} strokeWidth="5" /><path d="M0 1V-78C0-98 22-98 22-90" fill="none" stroke={p.t("#d6a172")} strokeWidth="2.400" strokeLinecap="round" /></>, sway: <g transform="translate(22 0)"><Lantern p={p} icon={one.icon} /></g>, at: "62% 10%" };
  }
  const half = w / 2 - 5;
  const step = (2 * half) / some.length;
  const sag = (x) => -74 + 9 * (1 - (x / half) ** 2);
  return {
    still: <><Pole p={p} x={-half} h={78} /><Pole p={p} x={half} h={78} /></>,
    sway: (
      <>
        <path d={`M${-half} -74Q0 -56 ${half} -74`} fill="none" {...p.thin} strokeWidth="1.600" />
        {some.map((one, i) => {
          const x = r(-half + step * (i + 0.5));
          return <g key={one.name} transform={`translate(${x} ${r(sag(x))})`}><Lantern p={p} icon={one.icon} y={26} s={0.84} /></g>;
        })}
      </>
    ),
    at: "50% 20%",
  };
}

/** One pole (or a line) with what hangs there, and its words. `fresh`: it's seen for the first time. */
const Stand = memo(function Stand({ p, won, x, y, w, late, fresh, onOpen }) {
  const { still, sway, at } = artOf(p, won, w);
  const [seen, setSeen] = useState(0);
  const node = useRef(null);
  useEffect(() => {
    if (!fresh || typeof IntersectionObserver === "undefined") return undefined;
    let timer = 0;
    const eye = new IntersectionObserver((reports) => {
      if (!reports.at(-1).isIntersecting) return;
      eye.disconnect();
      timer = setTimeout(() => (haptic("success"), setSeen(1)), 620);
    }, { threshold: 0.6 });
    eye.observe(node.current);
    return () => (clearTimeout(timer), eye.disconnect());
  }, [fresh]);
  const wide = w + 44;
  const [last, more] = [won.at(-1), won.length - 1];
  const when = whenWords({ from: won[0].on, to: last.on });
  const cheered = won.some((one) => one.cheer);
  return (
    <button ref={node} type="button" className="fs-won" data-new={fresh || undefined} style={{ left: u(x - wide / 2), top: u(y - 104), width: u(wide), "--rd-late": `${late}ms` }} onClick={() => (haptic("light"), onOpen(won))} aria-label={`${won.map((one) => one.words).join(", ")}. ${when}. ${cheered ? "celebrated together. " : ""}open`}>
      <span className="fs-won__art" aria-hidden="true">
        <span className="rd-grow">
        {[still, sway].map((art, i) => (
          <svg key={i} className={i ? "fs-won__sway" : undefined} style={i ? { transformOrigin: at } : undefined} viewBox={`${r(-wide / 2)} -104 ${r(wide)} 110`} focusable="false">
            {!i && p.lit > 0.35 && <ellipse cx="0" cy="-30" rx={r(w * 0.6)} ry="52" fill="url(#rd-lamp)" opacity={r(p.lit * 4) / 10} />}
            {!i && <ellipse cx="3" cy="2" rx="17" ry="4" fill={p.ink} opacity={p.lit > 0.5 ? 0.24 : 0.13} />}
            {art}
            {!i && cheered && <path d={heartAt(won.length > 1 ? -w / 2 + 5 : 0, -22, 1)} fill={p.t("#e0405e")} {...p.thin} strokeWidth="1.200" />}
          </svg>
        ))}
        </span>
        <Burst kind="hearts" n={seen} many={11} wide={0.8} />
      </span>
      <span className="fs-won__words" aria-hidden="true">
        <b>{more ? `${won.length} little victories` : last.words}</b>
        <span>{when}</span>
      </span>
    </button>
  );
});

export const WonHill = memo(function WonHill({ name, id, row, last, next, i, x, before: over, after: under, look: light, parts, come, fresh, onOpen }) {
  const drawn = useDrawn(parts, name);
  const look = drawn ?? light;
  const { h } = row;
  const [before, after] = [useMemo(() => placeIn(over), [over]), useMemo(() => placeIn(under), [under])];
  const { body } = look.land(row);
  const spots = useMemo(() => layKept(row, x, before, after).map((spot) => {
    const w = spot.stands[0].won.length > 1 ? 100 : 62;
    const edge = WIND / 2 + 6;
    return { ...spot, w, x: spot.side === "right" ? Math.min(WIDE - edge, spot.x) : Math.max(edge, spot.x) };
  }), [row, x, before, after]);
  const bed = useMemo(() => wayOf(x, h, 0, before, after), [x, h, before, after]);
  return (
    <li className="stop" data-row="" data-key={name} data-won="" data-bare={drawn ? undefined : ""} data-night={look.night || undefined} data-come={come || undefined} style={{ height: u(h), color: inkOn(body), zIndex: i + 2 }}>
      <Bed i={i} h={h} way={bed} land={light.land(row)} tone={light.tones(row.season)} lines={light.lines} />
      {drawn && <Blend look={look}>{(now) => <Ground {...{ id, row, last, next, i, x, before, after, spots }} look={now} />}</Blend>}
      {row.newSeason && <SeasonSign season={row.sign} style={signRight(before, spots[0].side) ? { right: u(12) } : { left: u(12) }}>{row.title}</SeasonSign>}
      {drawn && spots.map((spot, k) => <Stand key={spot.stands[0].key} p={look.p} won={spot.stands[0].won} x={spot.x} y={spot.y} w={spot.w} late={k * 110} fresh={spot.stands[0].won.some((one) => fresh?.has(one.name))} onOpen={onOpen} />)}
    </li>
  );
});
