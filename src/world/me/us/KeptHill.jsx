// A low hill between two places of the whole road, with what they kept in the time between them (round 13): the ground with the
// road as one still picture, then what everything hangs on, the photos on top (roadStands.jsx). How it's laid out: roadKept.js.
import { memo, useMemo } from "react";
import { Blend } from "./blend.jsx";
import { SeasonSign } from "./SeasonSign.jsx";
import { r } from "./road.jsx";
import { Far, Field, Small } from "./roadLand.jsx";
import { u } from "./roadLife.jsx";
import { Bed } from "./roadBed.jsx";
import { Joint, Line, RoadClip, RoadTones, Way } from "./roadPath.jsx";
import { useDrawn } from "./roadDraw.js";
import { layKept, signRight } from "./roadKept.js";
import { Cards, Holder, turnsOf } from "./roadStands.jsx";
import { WIDE, crossing, hill, placeIn, pointsOf, wayOf } from "./roadWay.js";
import { between, inkOn } from "./sky.js";

export const Ground = memo(function Ground({ id, row, last, next, i, x, before, after, look, spots }) {
  const { h, season, nth } = row;
  const p = look.p;
  const [land, below] = [look.land(row), look.land(next)];
  const tone = look.tones(season);
  const { lines } = look;
  const way = wayOf(x, h, 0, before, after);
  const points = useMemo(() => pointsOf(x, h, 0, before, after), [x, h, before, after]);
  const gate = crossing(points, 4);
  const key = `${look.id}${id}h${i}`;
  const upRight = spots[0].side === "right";
  return (
    <svg className="stop__land" viewBox={`0 0 ${WIDE} ${h}`} aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={`${key}c`}>
          <path d={hill(i, h + 26)} />
        </clipPath>
        <RoadClip id={`${key}b`} i={i} foot={h + 26} />
        <RoadTones id={key} h={h} tones={[i ? look.tones(last.season) : tone, tone, look.tones(next.season)]} />
        <linearGradient id={`${key}g`} gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2={h + 8}>
          <stop offset="0" stopColor={between(land.body, land.crest, 0.5)} />
          <stop offset={r(300 / h) / 10} stopColor={land.body} />
          <stop offset=".72" stopColor={land.body} />
          <stop offset="1" stopColor={between(land.foot, below.body, 0.4)} />
        </linearGradient>
      </defs>
      {i > 0 && <Far p={p} season={season} i={i} gate={gate} up={crossing(points, -32)} ground={land.body} clear={row.over ? before.x : 0} />}
      <path d={hill(i)} fill="none" stroke={look.shade} strokeWidth="9" opacity={look.night ? 0.3 : 0.1} transform="translate(0 -3)" />
      <path d={hill(i, h + 26)} fill={`url(#${key}g)`} />
      <g clipPath={`url(#${key}c)`} fill="none" stroke={land.crest}>
        <path d={hill(i)} strokeWidth="34" opacity=".2" />
        <path d={hill(i)} strokeWidth="15" opacity=".34" />
        <path d={hill(i)} strokeWidth="4.500" opacity=".9" />
      </g>
      {!row.newSeason && <Field p={p} season={season} i={i} nth={nth} x0={upRight ? 12 : gate + 30} x1={upRight ? gate - 30 : WIDE - 12} />}
      <Way ways={[way]} clip={`${key}b`} road={`url(#${key}road)`} edge={`url(#${key}edge)`} stone={between(tone.road, tone.edge, 0.55)} />
      <Line d={way} clip={`${key}b`} colour={lines.pink} rim={lines.pinkRim} glow={lines.glow} />
      {i === 0 && <Joint id={`${key}j`} x={before.x} walk={look.walk} tone={tone} lines={lines} />}
      {spots.length < 2 && <Small p={p} season={season} nth={nth} x={upRight ? 78 : WIDE - 78} y={spots[0].y - 4} />}
    </svg>
  );
});

export const KeptHill = memo(function KeptHill({ name, id, row, last, next, i, x, before: over, after: under, look: light, parts, come, watch, onOpen }) {
  const drawn = useDrawn(parts, name);
  const look = drawn ?? light;
  const { h } = row;
  const [before, after] = [useMemo(() => placeIn(over), [over]), useMemo(() => placeIn(under), [under])];
  const { body } = look.land(row);
  const spots = useMemo(() => layKept(row, x, before, after), [row, x, before, after]);
  const turns = useMemo(() => turnsOf(spots), [spots]);
  const bed = useMemo(() => wayOf(x, h, 0, before, after), [x, h, before, after]);
  return (
    <li className="stop" data-row="" data-key={name} data-kept="" data-bare={drawn ? undefined : ""} data-night={look.night || undefined} data-come={come || undefined} style={{ height: u(h), color: inkOn(body), zIndex: i + 2 }}>
      <Bed i={i} h={h} way={bed} land={light.land(row)} tone={light.tones(row.season)} lines={light.lines} />
      {drawn && <Blend look={look}>{(now) => <Ground {...{ id, row, last, next, i, x, before, after, spots }} look={now} />}</Blend>}
      {row.newSeason && <SeasonSign season={row.sign} style={signRight(before, spots[0].side) ? { right: u(12) } : { left: u(12) }}>{row.title}</SeasonSign>}
      {drawn && (
        <Blend look={look}>
          {(now) => spots.map((spot, k) => <Holder key={spot.stands[0].key} p={now.p} season={row.season} nth={turns[k]} lines={now.lines} late={k * 110} {...spot} />)}
        </Blend>
      )}
      {drawn && spots.map((spot, k) => <Cards key={spot.stands[0].key} nth={turns[k]} late={k * 110} watch={watch} onOpen={onOpen} {...spot} />)}
    </li>
  );
});
