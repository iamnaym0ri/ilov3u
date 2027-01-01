// One hill of the whole road with its place, and day one at the end of it (round 4 and 5 in ThreadSheet.jsx; round 6: here,
// with the feeling of its season and its day). Back to front: the ground with the road and the thread, what stands around it
// (each part grows out of the ground once, as it comes into sight), the photo, the place, the words, the air.
import { memo, useMemo } from "react";
import { haptic } from "../../../lib/native.js";
import { Blend } from "./blend.jsx";
import { Tap } from "./celebrate.jsx";
import { nice } from "./DaysCard.jsx";
import { Landmark } from "./landmarks.jsx";
import { airOf, moodLand } from "./moodLand.jsx";
import { BigTree, Bush, House, Lamp, r } from "./road.jsx";
import { Bow, Far, Field, Small, Strewn, Yard, setOf } from "./roadLand.jsx";
import { Bed } from "./roadBed.jsx";
import { Air, Birds, Smoke, u } from "./roadLife.jsx";
import { Bridge, Joint, Lake, Line, RoadClip, RoadTones, Stream, Way, braid, bridgeOf, fordOf, streamOf } from "./roadPath.jsx";
import { FIRST, highSign } from "./roadRows.js";
import { Cards, Holder, turnsOf } from "./roadStands.jsx";
import { WIDE, besideOf, crossing, hill, lowOf, placeIn, pointsOf, wayOf, wordsFrom } from "./roadWay.js";
import { useDrawn } from "./roadDraw.js";
import { SeasonSign } from "./SeasonSign.jsx";
import { between, inkOn } from "./sky.js";

const FULL = { weekday: "short", day: "numeric", month: "long", year: "numeric" };
const SHORT = { weekday: "short", day: "numeric", month: "short", year: "numeric" };
const PLAIN = { day: "numeric", month: "short", year: "numeric" }; // (beside the largest there's less room)
const number = (n) => n.toLocaleString("en-GB");

/** Where what they kept on that very day hangs, on the outer side of the hill (roadStands.jsx). */
const ownSpot = ({ h, kept }, right) => {
  const w = kept[0].pieces[0].kind === "video" ? 96 : 80;
  return { stands: kept, w, x: right ? WIDE - w / 2 - 5 : w / 2 + 5, y: r(h / 2 + 50) };
};

/** One part of what stands on a hill. `box`: where it is, `art`: the still part of it, `hang`: what sways from the height `y`
    where it's tied, `live`: what moves on it. */
const Part = ({ box: [x, y, w, h], art, hang, live, late = 0, sway = false, rise = false }) => (
  <div className={`rd-grow ${rise ? "rd-grow--rise" : ""}`} style={{ transformOrigin: `${u(x + w / 2)} ${u(y + h - 6)}`, "--rd-late": `${late}ms` }}>
    {art && (
      <svg className={`rd-piece ${sway ? "rd-sway" : ""}`} viewBox={`${r(x)} ${r(y)} ${r(w)} ${r(h)}`} style={{ left: u(x), top: u(y), width: u(w), height: u(h) }} aria-hidden="true" focusable="false">
        {art}
      </svg>
    )}
    {hang && (
      <svg className="rd-piece rd-sway" viewBox={`${r(x)} ${r(y)} ${r(w)} ${r(h)}`} style={{ left: u(x), top: u(y), width: u(w), height: u(h), transformOrigin: `50% ${r(((hang.y - y) / h) * 100)}%` }} aria-hidden="true" focusable="false">
        {hang.art}
      </svg>
    )}
    {live}
  </div>
);

/** The ground of one hill with all that lies on it, and everything that stands on it. `last`: the hill above it, `next`: below. */
const Scene = memo(function Scene({ id, row, last, next, i, x, high, before, after, look, picture }) {
  const { h, season, mood, fold, nth } = row;
  const p = look.p;
  const [land, below] = [look.land(row), look.land(next)];
  const tone = look.tones(season);
  const { lines } = look;
  const right = x > WIDE / 2;
  const dir = right ? -1 : 1;
  const y = h / 2;
  const way = wayOf(x, h, lowOf(row), before, after, high);
  const points = useMemo(() => pointsOf(x, h, lowOf(row), before, after, 9, -14, high), [x, h, high, row, before, after]);
  // (The bridge is on the road between this hill and the one above it; on a lake the whole of it.)
  const fine = useMemo(() => (row.ford || fold ? pointsOf(x, h, lowOf(row), before, after, 3, -46, high) : null), [x, h, high, row, fold, before, after]);
  const ford = row.ford ? fordOf(fine) : null;
  const span = row.ford ? { ...bridgeOf(nth, season), p, points: fine, y: 0, long: 52 } : fold ? { ...bridgeOf(nth, season), kind: "wood", p, points: fine, y: y + 14, long: 92, lamps: true } : null;
  const gate = crossing(points, 4);
  const foot = between(land.foot, below.body, 0.4);
  const free = WIDE - x; // the middle of the words' side
  const special = useMemo(() => (fold ? {} : moodLand(row, { p, h, x, right, points })), [fold, row, p, h, x, right, points]);
  const set = useMemo(() => (fold || picture || special.out || mood === "year" ? null : setOf({ p, season, nth, y: y + 16, right })), [fold, picture, special, mood, p, season, nth, y, right]);
  const plain = !special.top && !fold;
  const key = `${look.id}${id}h${i}`;
  const outBox = [right ? WIDE - 98 : -8, y - 92, 106, 140];
  // The free stretch along the top of the hill, on the side of the words.
  const [f0, f1] = right ? [12, gate - 30] : [gate + 30, WIDE - 12];
  return (
    <>
      <svg className="stop__land" viewBox={`0 0 ${WIDE} ${h}`} aria-hidden="true" focusable="false">
        <defs>
          <clipPath id={`${key}c`}>
            <path d={hill(i, h + 26)} />
          </clipPath>
          <RoadClip id={`${key}b`} i={i} foot={h + 26} over={ford ? 46 : undefined} />
          <RoadTones id={key} h={h} tones={[i ? look.tones(last.season) : tone, tone, look.tones(next.season)]} />
          <linearGradient id={`${key}g`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2={h + 8}>
            <stop offset="0" stopColor={between(land.body, land.crest, 0.5)} />
            <stop offset={r(300 / h) / 10} stopColor={land.body} />
            <stop offset=".72" stopColor={land.body} />
            <stop offset="1" stopColor={foot} />
          </linearGradient>
        </defs>
        {ford && <Stream p={p} season={season} d={streamOf(ford)} />}
        {i > 0 && <Far p={p} season={season} i={i} gate={gate} up={crossing(points, -32)} ground={land.body} clear={row.over ? before.x : 0} />}
        <path d={hill(i)} fill="none" stroke={look.shade} strokeWidth="9" opacity={look.night ? 0.3 : 0.1} transform="translate(0 -3)" />
        <path d={hill(i, h + 26)} fill={`url(#${key}g)`} />
        <g clipPath={`url(#${key}c)`}>
          <path d={hill(i)} fill="none" stroke={land.crest} strokeWidth="34" opacity=".2" />
          <path d={hill(i)} fill="none" stroke={land.crest} strokeWidth="15" opacity=".34" />
          <path d={hill(i)} fill="none" stroke={land.crest} strokeWidth="4.500" opacity=".9" />
          {plain && !ford && !(row.newSeason && i > 0) && <Field p={p} season={season} i={i} nth={nth} x0={f0} x1={f1} />}
          {special.under}
          {!fold && p.lit > 0.35 && <ellipse cx={x + dir * besideOf(row)} cy={y + 14} rx={row.size.w * 0.95} ry={row.size.w * 0.5} fill="url(#rd-lamp)" opacity={r(p.lit * (row.big ? 6 : 4)) / 10} />}
          {!fold && <Yard x={x} y={y + 18} dir={dir} far={besideOf(row)} wide={row.size.w} colour={tone.road} edge={tone.edge} />}
          {ford && <Stream p={p} season={season} d={streamOf(ford)} />}
          {fold && <Lake p={p} season={season} x={x} y={y + 14} />}
        </g>
        {span && <Bridge {...span} part="shade" />}
        <Way ways={[way]} clip={`${key}b`} road={`url(#${key}road)`} edge={`url(#${key}edge)`} stone={between(tone.road, tone.edge, 0.55)} />
        {span && <Bridge {...span} part="under" />}
        <Line d={way} clip={`${key}b`} colour={lines.pink} rim={lines.pinkRim} glow={lines.glow} />
        {i === 0 && <Joint id={`${key}j`} x={before.x} walk={look.walk} tone={tone} lines={lines} />}
        {span && <Bridge {...span} part="over" />}
        {row.big && !fold && <Bow p={p} x={x} y={y + 2} s={0.84} colour={lines.pink} />}
        {plain && !special.foot && <Small p={p} season={season} nth={nth} x={free + dir * 6} y={h - (row.brook ? 66 : 9)} />}
      </svg>
      {set && <Part box={outBox} art={<>{set.still}</>} live={set.live} late={40} />}
      {set?.after && <svg className="stop__land" viewBox={`0 0 ${WIDE} ${h}`} aria-hidden="true" focusable="false">{set.after}</svg>}
      {special.top && <Part {...special.top} late={0} />}
      {special.out && !picture && <Part {...special.out} late={60} />}
      {special.way && <Part {...special.way} late={90} rise />}
      {special.foot && <Part {...special.foot} late={170} />}
      {picture && <Holder p={p} season={season} nth={turnsOf([picture])[0]} lines={lines} late={90} {...picture} />}
      {special.party}
    </>
  );
});

/** One hill with its piece of the road and one place on it. `parts`: says when it's drawn, and in which light (roadDraw.js). */
export const Hill = memo(function Hill({ name, id, row, last, next, i, x, high, before: over, after: under, look: light, day, parts, come, watch, onOpen, onPicture, onUnfold }) {
  const drawn = useDrawn(parts, name);
  const look = drawn ?? light;
  const { h, season, title, newSeason, size } = row;
  const { body } = look.land(row);
  const ink = inkOn(body);
  const right = x > WIDE / 2; // the road is on the right here: the words are on the left
  const dir = right ? -1 : 1;
  const y = h / 2;
  const picture = useMemo(() => (row.kept ? ownSpot(row, right) : null), [row, right]);
  const [before, after] = [useMemo(() => placeIn(over), [over]), useMemo(() => placeIn(under), [under])];
  const bed = useMemo(() => wayOf(x, h, lowOf(row), before, after, high), [x, h, row, before, after, high]);
  const from = wordsFrom(row);
  const edge = right ? { right: u(WIDE - (x - from)) } : { left: u(x + from) };
  const outer = row.big && !["own", "half"].includes(row.mood); // the sign stands where no string hangs
  const words = row.fold ? (
    <>
      <b>{number(row.items.length)} more along here</b>
      <span>
        {nice(row.items[0].date, { month: "short", year: "numeric" })} to {nice(row.items.at(-1).date, { month: "short", year: "numeric" })}
      </span>
    </>
  ) : (
    <>
      <b>{row.label}</b>
      <span>{row.day === day ? "today" : nice(row.date, row.size.w > 120 ? PLAIN : row.big ? SHORT : FULL)}</span>
    </>
  );
  const wide = size.w;
  return (
    <li className="stop" data-row="" data-key={name} data-big={row.big || undefined} data-mood={row.mood} data-bare={drawn ? undefined : ""} data-night={look.night || undefined} data-come={come || undefined} style={{ height: u(h), color: ink, zIndex: i + 2 }}>
      <Bed i={i} h={h} way={bed} land={light.land(row)} tone={light.tones(season)} lines={light.lines} />
      {drawn && <Blend look={look}>{(now) => <Scene {...{ id, row, last, next, i, x, high, before, after, picture }} look={now} />}</Blend>}
      {newSeason && <SeasonSign season={row.sign} style={{ ...(right !== outer ? { left: u(12) } : { right: u(12) }), ...(highSign(row, last) ? { top: u(-33) } : {}) }}>{title}</SeasonSign>}
      {drawn && picture && <Cards nth={turnsOf([picture])[0]} late={90} watch={watch} onOpen={onPicture} {...picture} />}
      {drawn && !row.fold && (
        <span className="stop__place rd-grow" style={{ left: u(x + dir * besideOf(row) - wide / 2), top: u(y + 19 - size.h + size.foot), width: u(wide), "--i": i % 5, "--rd-late": "20ms" }}>
          <Blend look={look}>{(now) => <Landmark m={row} p={now.p} season={season} />}</Blend>
          <Tap m={row} />
        </span>
      )}
      {row.own || row.fold ? (
        <button type="button" className="stop__words" data-side={right ? "left" : "right"} style={{ top: u(y + 2), ...edge }} onClick={() => (haptic("light"), row.fold ? onUnfold(row) : onOpen(row))} aria-label={row.fold ? `${row.items.length} more places along here. show them.` : `${row.label}, ${nice(row.date)}. change it`}>
          {words}
        </button>
      ) : (
        <span className="stop__words" data-side={right ? "left" : "right"} style={{ top: u(y + 2), ...edge }}>
          {words}
        </span>
      )}
      {drawn && <Blend look={look} className="rd-airs">{(now) => <Air kinds={airOf(row, now.light)} p={now.p} h={h} nth={row.nth} />}</Blend>}
    </li>
  );
});
/**
 * Day one: two ways from two homes, one with a red line and one with a white one. Where they meet the lines wind round each
 * other, under the arch and out behind it, and from there on it's one road with one line: pink.
 */
const MEET = 238; // where the two ways meet
/** The way up from there, and the two that come to it. `before`: the place above. */
const homeWays = (before) => {
  const [mid, from, a] = [WIDE / 2, -before.h / 2 + before.low, (before.h / 2 - before.low + 78) * 0.56];
  return [`M${before.x} ${r(from - before.low)}V${r(from)}C${before.x} ${r(from + a)} ${mid} ${r(78 - a)} ${mid} 78`, `M${mid} ${MEET}C${mid} 292 142 262 92 284S22 316-22 318`, `M${mid} ${MEET}C${mid} 292 248 262 298 284S368 316 412 318`];
};
const FirstLand = memo(function FirstLand({ id, row, last, i, before: over, look }) {
  const { season } = row;
  const p = look.p;
  const land = look.land(row);
  const tone = look.tones(season);
  const { lines } = look;
  const mid = WIDE / 2;
  const before = placeIn(over);
  const [up, left, right] = homeWays(before);
  const wound = useMemo(() => braid(mid, MEET, 74, 6, 6.6), [mid]);
  const key = `${look.id}${id}first`;
  /** From its own colour into the one they share, as they go up. */
  const Melt = ({ name, of }) => (
    <linearGradient id={`${key}${name}`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1={MEET - 20} y2="86">
      <stop offset="0" stopColor={of} />
      <stop offset="1" stopColor={name.endsWith("Rim") ? lines.pinkRim : lines.pink} />
    </linearGradient>
  );
  return (
    <svg className="stop__land" viewBox={`0 0 ${WIDE} ${FIRST}`} style={{ height: u(FIRST) }} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={key}>
          <path d={hill(i, FIRST + 26)} />
        </clipPath>
        <RoadClip id={`${key}b`} i={i} foot={FIRST + 26} />
        <RoadTones id={key} h={FIRST} tones={[last ? look.tones(last.season) : tone, tone, tone]} />
        {["red", "redRim", "white", "whiteRim"].map((name) => <Melt key={name} name={name} of={lines[name]} />)}
        <linearGradient id={`${key}g`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="60">
          <stop offset="0" stopColor={between(land.body, land.crest, 0.5)} />
          <stop offset="1" stopColor={land.body} />
        </linearGradient>
      </defs>
      {last && <Far p={p} season={season} i={i} gate={before.x + (mid - before.x) * 0.7} up={before.x} ground={land.body} clear={row.over ? before.x : 0} />}
      <path d={hill(i)} fill="none" stroke={look.shade} strokeWidth="9" opacity={look.night ? 0.3 : 0.1} transform="translate(0 -3)" />
      <path d={hill(i, FIRST + 4)} fill={`url(#${key}g)`} />
      <g clipPath={`url(#${key})`} fill="none" strokeLinejoin="round" strokeLinecap="round">
        <path d={hill(i)} stroke={land.crest} strokeWidth="34" opacity=".2" />
        <path d={hill(i)} stroke={land.crest} strokeWidth="15" opacity=".34" />
        <path d={hill(i)} stroke={land.crest} strokeWidth="4.500" opacity=".9" />
        {look.night && <ellipse cx={mid} cy="132" rx="156" ry="112" fill="url(#rd-lamp)" opacity=".6" />}
        <Strewn p={p} x={mid} y={128} rx={122} ry={30} n={44} colours={["#ff9db0", "#fff0ea", "#e8455f"]} seed={3} />
        <Strewn p={p} x={mid} y={250} rx={70} ry={40} n={18} colours={["#ff9db0", "#fff0ea"]} seed={7} />
      </g>
      <Way ways={[`${up}V${MEET + 1}`, left, right]} clip={`${key}b`} road={`url(#${key}road)`} edge={`url(#${key}edge)`} stone={between(tone.road, tone.edge, 0.55)} />
      <Line d={left} colour={lines.red} rim={lines.redRim} glow={lines.glow} />
      <Line d={right} colour={lines.white} rim={lines.whiteRim} glow={lines.glow} />
      <Line d={up} clip={`${key}b`} colour={lines.pink} rim={lines.pinkRim} glow={lines.glow} />
      <Line d={wound.red} colour={`url(#${key}red)`} rim={`url(#${key}redRim)`} glow={lines.glow} w={3.6} />
      <Line d={wound.white} colour={`url(#${key}white)`} rim={`url(#${key}whiteRim)`} glow={lines.glow} w={3.6} />
      <Line d={wound.over} colour={`url(#${key}red)`} rim={`url(#${key}redRim)`} w={3.6} cap="butt" />
      {!last && <Joint id={`${key}j`} x={before.x} walk={look.walk} tone={tone} lines={lines} />}
      <BigTree p={p} season={season} x={47} y={136} s={0.94} />
      <Bush p={p} season={season} x={90} y={146} s={0.74} />
      <BigTree p={p} season={season} x={345} y={134} s={0.86} flip />
      <Bush p={p} season={season} x={302} y={148} s={0.6} />
      <Lamp p={p} x={112} y={130} s={0.7} />
      <Lamp p={p} x={278} y={130} s={0.7} />
      <House p={p} season={season} kind="red" x={56} y={252} s={0.84} />
      <House p={p} season={season} kind="lavender" x={334} y={252} s={0.84} />
      <Bush p={p} season={season} x={101} y={256} s={0.56} />
      <Bush p={p} season={season} x={291} y={257} s={0.56} />
    </svg>
  );
});
export function DayOne({ id, row, last, i, before, look: light, parts, story, come, onStory }) {
  const drawn = useDrawn(parts, "first");
  const look = drawn ?? light;
  const { season, date } = row;
  const land = look.land(row);
  const bed = useMemo(() => homeWays(placeIn(before)), [before]);
  return (
    <li className="stop stop--first" data-row="" data-part="first" data-bare={drawn ? undefined : ""} data-come={come || undefined} style={{ color: inkOn(land.body), zIndex: i + 2, "--ground": land.body }}>
      <Bed i={i} h={FIRST} way={`${bed[0]}V${MEET}${bed[1]}${bed[2]}`} land={light.land(row)} tone={light.tones(season)} lines={light.lines} />
      <span className="stop__first" style={{ height: u(FIRST) }}>
        {drawn && (
          <Blend look={look}>
            {(now) => (
              <>
                <FirstLand {...{ id, row, last, i, before }} look={now} />
                <Smoke p={now.p} x={74} y={182} s={0.8} i={2} />
                <Birds p={now.p} x={112} y={74} s={0.62} />
              </>
            )}
          </Blend>
        )}
      </span>
      {drawn && (
        <span className="stop__place rd-grow" style={{ left: u(WIDE / 2 - 68), top: u(24), width: u(136), "--i": 0 }}>
          <Blend look={look}>{(now) => <Landmark m={row} p={now.p} season={season} />}</Blend>
          <Tap m={row} />
        </span>
      )}
      <button type="button" className="stop__begin" onClick={() => (haptic("light"), onStory())} aria-label={`day one, ${nice(date, FULL)}. ${story ? `${story}. change it` : "how did it begin? write it down"}`}>
        <b>day one</b>
        <span>{nice(date, FULL)}</span>
        {story ? <q>{story}</q> : <em>how did it begin? write your line</em>}
      </button>
      {drawn && <Blend look={look} className="rd-airs">{(now) => <Air kinds={airOf({ ...row, mood: "year" }, now.light)} p={now.p} h={FIRST} nth={row.nth} />}</Blend>}
    </li>
  );
}
