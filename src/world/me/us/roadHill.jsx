// One hill of the whole road with its place, and day one at the end of it (round 4 and 5 in ThreadSheet.jsx; round 6: here,
// with the feeling of its season and its day). Back to front: the ground with the road and the thread, what stands around it
// (each part grows out of the ground once, as it comes into sight), the photo, the place, the words, the air.
import { memo, useMemo } from "react";
import { useMediaUrl } from "../../../lib/chatMedia.js";
import { haptic } from "../../../lib/native.js";
import { picturesOf } from "../../chat/memories/useMemories.js";
import { Blend } from "./blend.jsx";
import { Tap } from "./celebrate.jsx";
import { nice } from "./DaysCard.jsx";
import { Landmark } from "./landmarks.jsx";
import { airOf, moodLand } from "./moodLand.jsx";
import { BigTree, Bush, House, Lamp, r } from "./road.jsx";
import { Bow, Far, Field, Small, Strewn, Yard, setOf } from "./roadLand.jsx";
import { Air, Birds, Smoke, u } from "./roadLife.jsx";
import { Bridge, Joint, Lake, Line, RoadClip, RoadTones, Stream, Way, braid, bridgeOf, fordOf, streamOf } from "./roadPath.jsx";
import { FIRST } from "./roadRows.js";
import { WIDE, besideOf, crossing, hill, lowOf, pointsOf, wayOf, wordsFrom } from "./roadWay.js";
import { between, inkOn } from "./sky.js";

const FULL = { weekday: "short", day: "numeric", month: "long", year: "numeric" };
const SHORT = { weekday: "short", day: "numeric", month: "short", year: "numeric" };
const PLAIN = { day: "numeric", month: "short", year: "numeric" }; // (beside the largest there's less room)
const number = (n) => n.toLocaleString("en-GB");

/** A photo kept around then, pinned beside the road. */
function Snap({ item, count, onOpen, words }) {
  const src = useMediaUrl(item.type === "video" ? item.poster : item);
  return (
    <button type="button" className="stop__snap" onClick={onOpen} aria-label={`${count === 1 ? "a picture" : `${count} pictures`} you kept around ${words}`}>
      <span>{src && <img src={src} alt="" loading="lazy" draggable={false} />}</span>
      {count > 1 && <b>{count}</b>}
    </button>
  );
}

/** The little post a photo is pinned to, with its foot in the grass. (The photo itself is a button on top of it.) */
const PhotoPost = ({ p, x, y }) => (
  <g>
    <ellipse cx={x} cy={y + 1.500} rx="12" ry="3.200" fill={p.ink} opacity=".2" />
    <path d={`M${x} ${y}V${y - 104}`} {...p.line} strokeWidth="8.400" />
    <path d={`M${x} ${y}V${y - 104}`} stroke={p.t("#c08a58")} strokeWidth="5.200" strokeLinecap="round" />
    <path d={`M${x - 1.2} ${y - 3}V${y - 9}M${x + 1.2} ${y - 99}V${y - 104}`} stroke={p.t("#94633a")} strokeWidth="1.100" strokeLinecap="round" />
    <path d={`M${x - 5} ${y + 2}q-3.500-4-5.500-9M${x - 3} ${y + 3}q-1-4-1-8M${x + 5} ${y + 2.5}q2.500-4 5.500-7`} fill="none" stroke={p.t("#5a9f55")} strokeWidth="2" strokeLinecap="round" />
  </g>
);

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
        {picture && <PhotoPost p={p} x={right ? WIDE - 45 : 45} y={r(y + 48)} />}
        {plain && !special.foot && <Small p={p} season={season} nth={nth} x={free + dir * 6} y={h - (row.brook ? 66 : 9)} />}
      </svg>
      {set && <Part box={outBox} art={<>{set.still}</>} live={set.live} late={40} />}
      {set?.after && <svg className="stop__land" viewBox={`0 0 ${WIDE} ${h}`} aria-hidden="true" focusable="false">{set.after}</svg>}
      {special.top && <Part {...special.top} late={0} />}
      {special.out && !picture && <Part {...special.out} late={60} />}
      {special.way && <Part {...special.way} late={90} rise />}
      {special.foot && <Part {...special.foot} late={170} />}
      {special.party}
    </>
  );
});

const SIGNS = {
  spring: <><path d="M8 8C5 4 6 1.500 8 1.500S11 4 8 8C11 4 14 4.500 14.500 6.500S12 10 8 8C12 10 12.500 13 11 14S7.500 13 8 8C7.500 13 5 15 3.500 13.500S4 10 8 8C4 10 1.500 9 1.500 7S4.500 4.500 8 8Z" fill="#ff9db5" /><circle cx="8" cy="8" r="1.900" fill="#f0a83c" /></>,
  summer: <><path d="M8 .8V3M8 13V15.200M.8 8H3M13 8H15.200M2.900 2.900 4.500 4.500M11.500 11.500 13.100 13.100M2.900 13.100 4.500 11.500M11.500 4.500 13.100 2.900" stroke="#ef9a2a" strokeWidth="1.700" strokeLinecap="round" /><circle cx="8" cy="8" r="3.900" fill="#ffc53d" /></>,
  autumn: <><path d="M8 1.500 9.800 4.500 13.500 3.800 12.300 7.300 15 9.300 11.300 10.200 11 13 8 11.300 5 13 4.700 10.200 1 9.300 3.700 7.300 2.500 3.800 6.200 4.500Z" fill="#e2672f" /><path d="M8 5V15" stroke="#96401f" strokeWidth="1.300" strokeLinecap="round" /></>,
  winter: <path d="M8 1.200V14.800M2.100 4.600 13.900 11.400M13.900 4.600 2.100 11.400M6 2.500 8 4.200 10 2.500M6 13.500 8 11.800 10 13.500M2.300 7.200 4.600 6.200 4.300 3.700M13.700 8.800 11.400 9.800 11.700 12.300M13.700 7.200 11.400 6.200 11.700 3.700M2.300 8.800 4.600 9.800 4.300 12.300" fill="none" stroke="#4f8fcf" strokeWidth="1.400" strokeLinecap="round" strokeLinejoin="round" />,
};
/** The board where a season begins, on two legs in the edge of the hill (roadPage.css). */
const SeasonSign = ({ season, children, ...rest }) => (
  <span className="stop__season" {...rest}>
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" focusable="false">{SIGNS[season === "bare" ? "winter" : season]}</svg>
    {children}
  </span>
);

/** The place above or below, from "x h low high" (a word, so nothing is drawn again for it). */
const at = (words) => (([x, h, low, high]) => ({ x, h, low, high }))(words.split(" ").map(Number));

/** One hill with its piece of the road and one place on it. */
export const Hill = memo(function Hill({ name, id, row, last, next, i, x, high, before: over, after: under, look, day, drawn, come, onOpen, onPicture, onUnfold }) {
  const { h, season, title, newSeason, size } = row;
  const ink = inkOn(look.land(row).body);
  const right = x > WIDE / 2; // the road is on the right here: the words are on the left
  const dir = right ? -1 : 1;
  const y = h / 2;
  const picture = row.kept?.[0];
  const [before, after] = [useMemo(() => at(over), [over]), useMemo(() => at(under), [under])];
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
    <li className="stop" data-row="" data-key={name} data-big={row.big || undefined} data-mood={row.mood} data-come={come || undefined} style={{ height: u(h), color: ink, zIndex: i + 2 }}>
      {drawn && <Blend look={look}>{(now) => <Scene {...{ id, row, last, next, i, x, high, before, after, picture }} look={now} />}</Blend>}
      {newSeason && <SeasonSign season={row.sign} style={right !== outer ? { left: u(12) } : { right: u(12) }}>{title}</SeasonSign>}
      {drawn && picture && (
        <span className="stop__kept" style={right ? { right: u(9), top: u(y - 44) } : { left: u(9), top: u(y - 44) }}>
          <Snap item={picturesOf(picture.memory)[0]} count={row.kept.length} words={nice(row.date ?? row.items[0].date)} onOpen={(event) => onPicture(picture.memory, event.currentTarget)} />
        </span>
      )}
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
const FirstLand = memo(function FirstLand({ id, row, last, i, before: over, look }) {
  const { season } = row;
  const p = look.p;
  const land = look.land(row);
  const tone = look.tones(season);
  const { lines } = look;
  const mid = WIDE / 2;
  const before = at(over);
  const [from, a] = [-before.h / 2 + before.low, (before.h / 2 - before.low + 78) * 0.56];
  const up = `M${before.x} ${r(from - before.low)}V${r(from)}C${before.x} ${r(from + a)} ${mid} ${r(78 - a)} ${mid} 78`;
  const [left, right] = [`M${mid} ${MEET}C${mid} 292 142 262 92 284S22 316-22 318`, `M${mid} ${MEET}C${mid} 292 248 262 298 284S368 316 412 318`];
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
export function DayOne({ id, row, last, i, before, look, story, come, onStory }) {
  const { season, date } = row;
  const land = look.land(row);
  return (
    <li className="stop stop--first" data-row="" data-come={come || undefined} style={{ color: inkOn(land.body), zIndex: i + 2, "--ground": land.body }}>
      <span className="stop__first" style={{ height: u(FIRST) }}>
        <Blend look={look}>
          {(now) => (
            <>
              <FirstLand {...{ id, row, last, i, before }} look={now} />
              <Smoke p={now.p} x={74} y={182} s={0.8} i={2} />
              <Birds p={now.p} x={112} y={74} s={0.62} />
            </>
          )}
        </Blend>
      </span>
      <span className="stop__place rd-grow" style={{ left: u(WIDE / 2 - 68), top: u(24), width: u(136), "--i": 0 }}>
        <Blend look={look}>{(now) => <Landmark m={row} p={now.p} season={season} />}</Blend>
          <Tap m={row} />
      </span>
      <button type="button" className="stop__begin" onClick={() => (haptic("light"), onStory())} aria-label={`day one, ${nice(date, FULL)}. ${story ? `${story}. change it` : "how did it begin? write it down"}`}>
        <b>day one</b>
        <span>{nice(date, FULL)}</span>
        {story ? <q>{story}</q> : <em>how did it begin? write your line</em>}
      </button>
      <Blend look={look} className="rd-airs">{(now) => <Air kinds={airOf({ ...row, mood: "year" }, now.light)} p={now.p} h={FIRST} nth={row.nth} />}</Blend>
    </li>
  );
}
